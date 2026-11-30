from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship as sa_relationship
from datetime import datetime
from pydantic import BaseModel
from typing import Optional, List
from database import Base


# --- SQLAlchemy ORM Models ---

class LiveHolding(Base):
    __tablename__ = "live_holdings"

    id = Column(Integer, primary_key=True, index=True)
    display_name = Column(String, nullable=False)
    symbol = Column(String, nullable=False)        # e.g. RELIANCE.NS, QQQ, VALU.L
    holding_type = Column(String, nullable=False)  # stock / mf / etf
    broker = Column(String, nullable=False)        # zerodha / indmoney / ibkr
    quantity = Column(Float, default=0.0)
    currency = Column(String, default="INR")       # INR / USD / GBP
    mf_scheme_code = Column(String, nullable=True) # AMFI scheme code for MFs
    created_at = Column(DateTime, default=datetime.utcnow)

class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    asset_type = Column(String, nullable=False)  # bank/stocks/mutual_funds/real_estate/gold/crypto/other
    value = Column(Float, nullable=False)
    currency = Column(String, default="INR")
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class FamilyMember(Base):
    __tablename__ = "family_members"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    relationship = Column(String, nullable=False)  # spouse/child/parent/sibling/other
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    will_entries = sa_relationship("WillEntry", back_populates="family_member")


class WillEntry(Base):
    __tablename__ = "will_entries"

    id = Column(Integer, primary_key=True, index=True)
    family_member_id = Column(Integer, ForeignKey("family_members.id"), nullable=False)
    percentage = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    family_member = sa_relationship("FamilyMember", back_populates="will_entries")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    role = Column(String, nullable=False)  # user/assistant
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class AfterlifeSettings(Base):
    __tablename__ = "afterlife_settings"

    id = Column(Integer, primary_key=True, index=True)  # singleton (id=1)
    enabled = Column(Integer, default=1)                # 0/1
    mode = Column(String, default="auto")               # auto / manual
    check_in_interval_days = Column(Integer, default=30)
    warning_days_before = Column(Integer, default=7)
    last_checkin_at = Column(DateTime, default=datetime.utcnow)
    triggered = Column(Integer, default=0)              # 0/1
    triggered_at = Column(DateTime, nullable=True)
    legal_advisor_name = Column(String, nullable=True)
    legal_advisor_firm = Column(String, nullable=True)
    legal_advisor_email = Column(String, nullable=True)
    legal_advisor_phone = Column(String, nullable=True)
    legal_advisor_notes = Column(Text, nullable=True)
    last_letter = Column(Text, nullable=True)
    user_full_name = Column(String, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class LegalDocument(Base):
    __tablename__ = "legal_documents"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    doc_type = Column(String, nullable=False)          # will / insurance / property / bank / other
    storage_location = Column(String, nullable=True)   # e.g. "Google Drive", "Physical safe"
    access_notes = Column(Text, nullable=True)
    link_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class NotificationLog(Base):
    __tablename__ = "notification_log"

    id = Column(Integer, primary_key=True, index=True)
    recipient_name = Column(String, nullable=False)
    recipient_email = Column(String, nullable=True)
    notification_type = Column(String, nullable=False)  # estate_packet / warning / self_reminder / test
    subject = Column(String, nullable=False)
    body = Column(Text, nullable=False)
    status = Column(String, default="simulated_sent")   # simulated_sent / previewed
    created_at = Column(DateTime, default=datetime.utcnow)


# --- Pydantic Schemas ---

class AssetCreate(BaseModel):
    name: str
    asset_type: str
    value: float
    currency: str = "INR"
    description: Optional[str] = None


class AssetUpdate(BaseModel):
    name: Optional[str] = None
    asset_type: Optional[str] = None
    value: Optional[float] = None
    currency: Optional[str] = None
    description: Optional[str] = None


class AssetResponse(BaseModel):
    id: int
    name: str
    asset_type: str
    value: float
    currency: str
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class FamilyMemberCreate(BaseModel):
    name: str
    relationship: str
    email: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = None


class FamilyMemberResponse(BaseModel):
    id: int
    name: str
    relationship: str
    email: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class WillEntryCreate(BaseModel):
    family_member_id: int
    percentage: float
    notes: Optional[str] = None


class WillEntryResponse(BaseModel):
    id: int
    family_member_id: int
    family_member_name: str
    percentage: float
    notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatMessageCreate(BaseModel):
    role: str
    content: str


class ChatMessageResponse(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class EstateSimulationMember(BaseModel):
    name: str
    relationship: str
    percentage: float
    amount_inr: float


class EstateSimulationResponse(BaseModel):
    total_value: float
    per_member: List[EstateSimulationMember]


class PortfolioSummary(BaseModel):
    total_value: float
    by_type: dict
    asset_count: int


# --- Afterlife schemas ---

class AfterlifeSettingsUpdate(BaseModel):
    enabled: Optional[bool] = None
    mode: Optional[str] = None  # auto / manual
    check_in_interval_days: Optional[int] = None
    warning_days_before: Optional[int] = None
    legal_advisor_name: Optional[str] = None
    legal_advisor_firm: Optional[str] = None
    legal_advisor_email: Optional[str] = None
    legal_advisor_phone: Optional[str] = None
    legal_advisor_notes: Optional[str] = None
    last_letter: Optional[str] = None
    user_full_name: Optional[str] = None


class AfterlifeStatusResponse(BaseModel):
    enabled: bool
    mode: str
    triggered: bool
    triggered_at: Optional[datetime]
    last_checkin_at: datetime
    check_in_interval_days: int
    warning_days_before: int
    days_since_checkin: int
    days_remaining: int           # negative if overdue
    next_trigger_at: datetime
    state: str                    # 'healthy' / 'warning' / 'overdue' / 'triggered' / 'disabled'
    user_full_name: Optional[str] = None
    legal_advisor_name: Optional[str] = None
    legal_advisor_firm: Optional[str] = None
    legal_advisor_email: Optional[str] = None
    legal_advisor_phone: Optional[str] = None
    legal_advisor_notes: Optional[str] = None
    last_letter: Optional[str] = None


class LegalDocumentCreate(BaseModel):
    name: str
    doc_type: str
    storage_location: Optional[str] = None
    access_notes: Optional[str] = None
    link_url: Optional[str] = None


class LegalDocumentResponse(BaseModel):
    id: int
    name: str
    doc_type: str
    storage_location: Optional[str]
    access_notes: Optional[str]
    link_url: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationLogResponse(BaseModel):
    id: int
    recipient_name: str
    recipient_email: Optional[str]
    notification_type: str
    subject: str
    body: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class EstatePacketLetter(BaseModel):
    recipient_name: str
    recipient_relationship: str
    recipient_email: Optional[str]
    percentage: float
    amount_inr: float
    subject: str
    body: str


class EstatePacketPreview(BaseModel):
    total_estate_inr: float
    total_estate_usd: float
    letters: List[EstatePacketLetter]
    unassigned_percentage: float
