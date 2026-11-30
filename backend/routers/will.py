from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import (
    WillEntry, FamilyMember, Asset,
    WillEntryCreate, WillEntryResponse,
    EstateSimulationResponse, EstateSimulationMember,
)

router = APIRouter(prefix="/will", tags=["will"])


@router.get("", response_model=List[WillEntryResponse])
def list_will_entries(db: Session = Depends(get_db)):
    entries = db.query(WillEntry).all()
    result = []
    for entry in entries:
        member = db.query(FamilyMember).filter(FamilyMember.id == entry.family_member_id).first()
        result.append(WillEntryResponse(
            id=entry.id,
            family_member_id=entry.family_member_id,
            family_member_name=member.name if member else "Unknown",
            percentage=entry.percentage,
            notes=entry.notes,
            created_at=entry.created_at,
        ))
    return result


@router.post("", response_model=WillEntryResponse)
def upsert_will_entry(entry: WillEntryCreate, db: Session = Depends(get_db)):
    member = db.query(FamilyMember).filter(FamilyMember.id == entry.family_member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Family member not found")

    # Upsert by family_member_id
    existing = db.query(WillEntry).filter(WillEntry.family_member_id == entry.family_member_id).first()
    if existing:
        existing.percentage = entry.percentage
        existing.notes = entry.notes
        db.commit()
        db.refresh(existing)
        db_entry = existing
    else:
        db_entry = WillEntry(**entry.model_dump())
        db.add(db_entry)
        db.commit()
        db.refresh(db_entry)

    return WillEntryResponse(
        id=db_entry.id,
        family_member_id=db_entry.family_member_id,
        family_member_name=member.name,
        percentage=db_entry.percentage,
        notes=db_entry.notes,
        created_at=db_entry.created_at,
    )


@router.delete("/{entry_id}")
def delete_will_entry(entry_id: int, db: Session = Depends(get_db)):
    db_entry = db.query(WillEntry).filter(WillEntry.id == entry_id).first()
    if not db_entry:
        raise HTTPException(status_code=404, detail="Will entry not found")
    db.delete(db_entry)
    db.commit()
    return {"message": "Will entry deleted"}


@router.get("/simulate", response_model=EstateSimulationResponse)
def simulate_estate(db: Session = Depends(get_db)):
    assets = db.query(Asset).all()
    total_value = sum(a.value for a in assets)

    entries = db.query(WillEntry).all()
    per_member = []
    for entry in entries:
        member = db.query(FamilyMember).filter(FamilyMember.id == entry.family_member_id).first()
        if member:
            per_member.append(EstateSimulationMember(
                name=member.name,
                relationship=member.relationship,
                percentage=entry.percentage,
                amount_inr=total_value * (entry.percentage / 100),
            ))

    return EstateSimulationResponse(total_value=total_value, per_member=per_member)
