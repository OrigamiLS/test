from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_admin
from app.models.post import Tag
from app.schemas.post import TagCreate, TagResponse

router = APIRouter()

@router.get("/", response_model=List[TagResponse])
def list_tags(db: Session = Depends(get_db)):
    return db.query(Tag).all()

@router.post("/", response_model=TagResponse)
def create_tag(
    tag_in: TagCreate,
    db: Session = Depends(get_db),
    current_admin = Depends(get_current_admin)
):
    existing = db.query(Tag).filter(Tag.slug == tag_in.slug).first()
    if existing:
        raise HTTPException(status_code=400, detail="Tag slug already exists")
    
    db_tag = Tag(**tag_in.model_dump())
    db.add(db_tag)
    db.commit()
    db.refresh(db_tag)
    return db_tag

@router.delete("/{tag_id}")
def delete_tag(
    tag_id: int,
    db: Session = Depends(get_db),
    current_admin = Depends(get_current_admin)
):
    tag = db.query(Tag).filter(Tag.id == tag_id).first()
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    
    db.delete(tag)
    db.commit()
    return {"message": "Tag deleted successfully"}
