from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
from database import get_db
from models import (
    AfterlifeSettings, LegalDocument, NotificationLog,
    WillEntry, FamilyMember, Asset, LiveHolding,
    AfterlifeSettingsUpdate, AfterlifeStatusResponse,
    LegalDocumentCreate, LegalDocumentResponse,
    NotificationLogResponse,
    EstatePacketLetter, EstatePacketPreview,
)
from services.price_service import (
    get_stock_price, get_exchange_rate, get_mf_nav
)

router = APIRouter(prefix="/afterlife", tags=["afterlife"])


# --- Helpers ---

def _get_or_create_settings(db: Session) -> AfterlifeSettings:
    s = db.query(AfterlifeSettings).filter(AfterlifeSettings.id == 1).first()
    if not s:
        s = AfterlifeSettings(id=1, last_checkin_at=datetime.utcnow())
        db.add(s)
        db.commit()
        db.refresh(s)
    return s


def _compute_state(s: AfterlifeSettings) -> dict:
    now = datetime.utcnow()
    days_since = (now - s.last_checkin_at).days
    days_remaining = s.check_in_interval_days - days_since
    next_trigger_at = s.last_checkin_at + timedelta(days=s.check_in_interval_days)

    if not s.enabled:
        state = "disabled"
    elif s.triggered:
        state = "triggered"
    elif days_remaining < 0:
        state = "overdue"
    elif days_remaining <= s.warning_days_before:
        state = "warning"
    else:
        state = "healthy"

    return {
        "days_since": days_since,
        "days_remaining": days_remaining,
        "next_trigger_at": next_trigger_at,
        "state": state,
    }


def _compute_total_estate_inr(db: Session) -> float:
    """Sum manual assets + live holdings (best-effort live prices)."""
    assets = db.query(Asset).all()
    manual_total = sum(a.value for a in assets)

    holdings = db.query(LiveHolding).all()
    usd_inr = get_exchange_rate("USDINR=X") or 84.0
    gbp_inr = get_exchange_rate("GBPINR=X") or 107.0

    live_total = 0.0
    for h in holdings:
        if h.quantity <= 0:
            continue
        price_inr = None
        if h.holding_type == "mf":
            if h.mf_scheme_code:
                nav = get_mf_nav(h.mf_scheme_code)
                price_inr = nav
        else:
            price = get_stock_price(h.symbol)
            if price is not None:
                if h.currency == "INR":
                    price_inr = price
                elif h.currency == "USD":
                    price_inr = price * usd_inr
                elif h.currency == "GBP":
                    price_inr = price * gbp_inr
        if price_inr is not None:
            live_total += price_inr * h.quantity

    return manual_total + live_total


def _build_letter(
    member: FamilyMember,
    percentage: float,
    amount_inr: float,
    settings: AfterlifeSettings,
    docs: List[LegalDocument],
    all_entries: List[dict],
) -> tuple[str, str]:
    """Return (subject, body) for a family member's estate packet letter."""
    user_name = settings.user_full_name or "Your family member"
    subject = f"Important: Message from {user_name} — Estate & Will Information"

    lines = []
    lines.append(f"Dear {member.name},")
    lines.append("")
    lines.append(
        f"This message has been automatically sent because {user_name} has not "
        f"responded to WealthWise check-ins for {settings.check_in_interval_days} days. "
        f"If you are receiving this, please verify {user_name}'s well-being first, "
        f"and treat the following information as sensitive and confidential."
    )
    lines.append("")

    # Personal letter
    if settings.last_letter:
        lines.append("─── A message from " + user_name + " ───")
        lines.append("")
        lines.append(settings.last_letter)
        lines.append("")

    # Inheritance
    lines.append("─── Your Inheritance ───")
    lines.append("")
    lines.append(f"Share: {percentage:.2f}% of the total estate")
    lines.append(f"Estimated value: ₹{amount_inr:,.0f}")
    lines.append(
        "(This is an estimate based on live portfolio prices at the time of this letter. "
        "Final values will depend on market conditions and valuation at the time of distribution.)"
    )
    lines.append("")

    # Full will breakdown
    if all_entries:
        lines.append("─── Full Will Distribution ───")
        lines.append("")
        for e in all_entries:
            lines.append(
                f"  • {e['name']} ({e['relationship']}): {e['percentage']:.2f}% — ₹{e['amount_inr']:,.0f}"
            )
        lines.append("")

    # Legal advisor
    if settings.legal_advisor_name or settings.legal_advisor_email:
        lines.append("─── Legal Advisor Contact ───")
        lines.append("")
        if settings.legal_advisor_name:
            lines.append(f"Name: {settings.legal_advisor_name}")
        if settings.legal_advisor_firm:
            lines.append(f"Firm: {settings.legal_advisor_firm}")
        if settings.legal_advisor_email:
            lines.append(f"Email: {settings.legal_advisor_email}")
        if settings.legal_advisor_phone:
            lines.append(f"Phone: {settings.legal_advisor_phone}")
        if settings.legal_advisor_notes:
            lines.append(f"Notes: {settings.legal_advisor_notes}")
        lines.append("")
        lines.append(
            "Please contact the legal advisor above to begin the estate execution process. "
            "They have context on the relevant documents and procedures."
        )
        lines.append("")

    # Legal documents
    if docs:
        lines.append("─── Legal Documents ───")
        lines.append("")
        for d in docs:
            lines.append(f"  • {d.name} [{d.doc_type}]")
            if d.storage_location:
                lines.append(f"      Location: {d.storage_location}")
            if d.link_url:
                lines.append(f"      Link: {d.link_url}")
            if d.access_notes:
                lines.append(f"      Access: {d.access_notes}")
        lines.append("")

    lines.append("─── Next Steps ───")
    lines.append("")
    lines.append(
        "1. Verify this notification is accurate — reach out to " + user_name + " immediately.\n"
        "2. If confirmed, contact the legal advisor listed above.\n"
        "3. Collect the documents listed and share them with the advisor.\n"
        "4. The advisor will guide you through the formal distribution process.\n"
        "5. Do not share this message publicly — it contains financial information."
    )
    lines.append("")
    lines.append("With care,")
    lines.append(f"The WealthWise estate notification system (on behalf of {user_name})")

    return subject, "\n".join(lines)


def _generate_packet(db: Session) -> EstatePacketPreview:
    settings = _get_or_create_settings(db)
    total_inr = _compute_total_estate_inr(db)
    usd_inr = get_exchange_rate("USDINR=X") or 84.0

    entries = db.query(WillEntry).all()
    docs = db.query(LegalDocument).all()

    # Build the summary of all entries first (shown in each letter)
    all_entries_summary = []
    total_pct = 0.0
    for e in entries:
        m = db.query(FamilyMember).filter(FamilyMember.id == e.family_member_id).first()
        if not m:
            continue
        amt = total_inr * (e.percentage / 100)
        all_entries_summary.append({
            "name": m.name,
            "relationship": m.relationship,
            "percentage": e.percentage,
            "amount_inr": amt,
        })
        total_pct += e.percentage

    # Build letters
    letters: List[EstatePacketLetter] = []
    for e in entries:
        m = db.query(FamilyMember).filter(FamilyMember.id == e.family_member_id).first()
        if not m:
            continue
        amt = total_inr * (e.percentage / 100)
        subject, body = _build_letter(m, e.percentage, amt, settings, docs, all_entries_summary)
        letters.append(EstatePacketLetter(
            recipient_name=m.name,
            recipient_relationship=m.relationship,
            recipient_email=m.email,
            percentage=e.percentage,
            amount_inr=amt,
            subject=subject,
            body=body,
        ))

    return EstatePacketPreview(
        total_estate_inr=total_inr,
        total_estate_usd=total_inr / usd_inr if usd_inr else 0,
        letters=letters,
        unassigned_percentage=round(100 - total_pct, 2),
    )


def _auto_trigger_if_needed(db: Session, s: AfterlifeSettings) -> bool:
    """If auto mode + overdue + not already triggered → trigger and generate packets."""
    if not s.enabled or s.mode != "auto" or s.triggered:
        return False
    computed = _compute_state(s)
    if computed["days_remaining"] >= 0:
        return False
    _do_trigger(db, s, note="auto-triggered after absence")
    return True


def _do_trigger(db: Session, s: AfterlifeSettings, note: str = ""):
    """Mark triggered and persist all packet letters to the notification log."""
    s.triggered = 1
    s.triggered_at = datetime.utcnow()
    db.commit()

    packet = _generate_packet(db)
    for letter in packet.letters:
        log = NotificationLog(
            recipient_name=letter.recipient_name,
            recipient_email=letter.recipient_email,
            notification_type="estate_packet",
            subject=letter.subject,
            body=letter.body,
            status="simulated_sent",
        )
        db.add(log)
    db.commit()


# --- Endpoints ---

@router.get("/status", response_model=AfterlifeStatusResponse)
def get_status(db: Session = Depends(get_db)):
    s = _get_or_create_settings(db)
    _auto_trigger_if_needed(db, s)
    # Re-fetch state after possible auto-trigger
    computed = _compute_state(s)
    return AfterlifeStatusResponse(
        enabled=bool(s.enabled),
        mode=s.mode,
        triggered=bool(s.triggered),
        triggered_at=s.triggered_at,
        last_checkin_at=s.last_checkin_at,
        check_in_interval_days=s.check_in_interval_days,
        warning_days_before=s.warning_days_before,
        days_since_checkin=computed["days_since"],
        days_remaining=computed["days_remaining"],
        next_trigger_at=computed["next_trigger_at"],
        state=computed["state"],
        user_full_name=s.user_full_name,
        legal_advisor_name=s.legal_advisor_name,
        legal_advisor_firm=s.legal_advisor_firm,
        legal_advisor_email=s.legal_advisor_email,
        legal_advisor_phone=s.legal_advisor_phone,
        legal_advisor_notes=s.legal_advisor_notes,
        last_letter=s.last_letter,
    )


@router.patch("/settings")
def update_settings(body: AfterlifeSettingsUpdate, db: Session = Depends(get_db)):
    s = _get_or_create_settings(db)
    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        if k == "enabled":
            s.enabled = 1 if v else 0
        else:
            setattr(s, k, v)
    db.commit()
    return {"message": "Settings updated"}


@router.post("/checkin")
def checkin(db: Session = Depends(get_db)):
    s = _get_or_create_settings(db)
    s.last_checkin_at = datetime.utcnow()
    # A check-in clears a triggered state too (if user comes back)
    s.triggered = 0
    s.triggered_at = None
    db.commit()
    return {"message": "Checked in. Timer reset.", "last_checkin_at": s.last_checkin_at}


@router.post("/trigger")
def manual_trigger(db: Session = Depends(get_db)):
    s = _get_or_create_settings(db)
    if s.triggered:
        raise HTTPException(status_code=400, detail="Already triggered. Reset first.")
    _do_trigger(db, s, note="manual trigger")
    return {"message": "Triggered. Estate packets have been generated and logged."}


@router.post("/reset")
def reset_trigger(db: Session = Depends(get_db)):
    s = _get_or_create_settings(db)
    s.triggered = 0
    s.triggered_at = None
    s.last_checkin_at = datetime.utcnow()
    db.commit()
    return {"message": "Reset. Timer restarted."}


@router.get("/preview", response_model=EstatePacketPreview)
def preview_packet(db: Session = Depends(get_db)):
    return _generate_packet(db)


# Advance / rewind the last_checkin date (for demo)
@router.post("/simulate-absence")
def simulate_absence(days: int, db: Session = Depends(get_db)):
    """Backdates last_checkin_at by N days so you can test warning/overdue/trigger states."""
    s = _get_or_create_settings(db)
    s.last_checkin_at = datetime.utcnow() - timedelta(days=days)
    db.commit()
    return {"message": f"Backdated last check-in by {days} days.", "last_checkin_at": s.last_checkin_at}


# --- Legal documents ---

@router.get("/documents", response_model=List[LegalDocumentResponse])
def list_documents(db: Session = Depends(get_db)):
    return db.query(LegalDocument).order_by(LegalDocument.created_at.desc()).all()


@router.post("/documents", response_model=LegalDocumentResponse)
def create_document(doc: LegalDocumentCreate, db: Session = Depends(get_db)):
    d = LegalDocument(**doc.model_dump())
    db.add(d)
    db.commit()
    db.refresh(d)
    return d


@router.delete("/documents/{doc_id}")
def delete_document(doc_id: int, db: Session = Depends(get_db)):
    d = db.query(LegalDocument).filter(LegalDocument.id == doc_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Document not found")
    db.delete(d)
    db.commit()
    return {"message": "Deleted"}


# --- Notification log ---

@router.get("/notifications", response_model=List[NotificationLogResponse])
def list_notifications(db: Session = Depends(get_db)):
    return db.query(NotificationLog).order_by(NotificationLog.created_at.desc()).all()


@router.delete("/notifications")
def clear_notifications(db: Session = Depends(get_db)):
    db.query(NotificationLog).delete()
    db.commit()
    return {"message": "Notification log cleared"}
