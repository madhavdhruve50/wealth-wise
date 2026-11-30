from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import FamilyMember, FamilyMemberCreate, FamilyMemberResponse

router = APIRouter(prefix="/family", tags=["family"])


@router.get("", response_model=List[FamilyMemberResponse])
def list_family_members(db: Session = Depends(get_db)):
    return db.query(FamilyMember).order_by(FamilyMember.created_at.asc()).all()


@router.post("", response_model=FamilyMemberResponse)
def create_family_member(member: FamilyMemberCreate, db: Session = Depends(get_db)):
    db_member = FamilyMember(**member.model_dump())
    db.add(db_member)
    db.commit()
    db.refresh(db_member)
    return db_member


@router.delete("/{member_id}")
def delete_family_member(member_id: int, db: Session = Depends(get_db)):
    db_member = db.query(FamilyMember).filter(FamilyMember.id == member_id).first()
    if not db_member:
        raise HTTPException(status_code=404, detail="Family member not found")
    db.delete(db_member)
    db.commit()
    return {"message": "Family member deleted"}
