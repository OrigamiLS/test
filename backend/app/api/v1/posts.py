from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from app.core.database import get_db
from app.core.redis import get_redis
from app.api.deps import get_current_user, get_current_admin
from app.models.user import User
from app.models.post import Post, Category, Tag, PostTag
from app.schemas.post import PostCreate, PostUpdate, PostResponse, PostList
import json

router = APIRouter()

def get_post_or_404(db: Session, post_id: int):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post

@router.get("/", response_model=List[PostList])
def list_posts(
    skip: int = 0,
    limit: int = 20,
    category_slug: Optional[str] = None,
    tag_slug: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Post).filter(Post.is_published == True)
    
    if category_slug:
        query = query.join(Category).filter(Category.slug == category_slug)
    if tag_slug:
        query = query.join(Post.tags).filter(Tag.slug == tag_slug)
    if search:
        query = query.filter(
            Post.title.contains(search) | Post.content.contains(search)
        )
    
    posts = query.order_by(desc(Post.created_at)).offset(skip).limit(limit).all()
    return posts

@router.get("/{post_id}", response_model=PostResponse)
def get_post(post_id: int, db: Session = Depends(get_db)):
    post = get_post_or_404(db, post_id)
    if not post.is_published:
        raise HTTPException(status_code=404, detail="Post not found")
    
    post.view_count += 1
    db.commit()
    return post

@router.get("/slug/{slug}", response_model=PostResponse)
def get_post_by_slug(slug: str, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.slug == slug).first()
    if not post or not post.is_published:
        raise HTTPException(status_code=404, detail="Post not found")
    
    post.view_count += 1
    db.commit()
    return post

@router.post("/", response_model=PostResponse)
def create_post(
    post_in: PostCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing = db.query(Post).filter(Post.slug == post_in.slug).first()
    if existing:
        raise HTTPException(status_code=400, detail="Slug already exists")
    
    db_post = Post(
        title=post_in.title,
        slug=post_in.slug,
        content=post_in.content,
        summary=post_in.summary,
        featured_image=post_in.featured_image,
        is_published=post_in.is_published,
        author_id=current_user.id,
        category_id=post_in.category_id
    )
    db.add(db_post)
    db.commit()
    db.refresh(db_post)
    
    if post_in.tag_ids:
        tags = db.query(Tag).filter(Tag.id.in_(post_in.tag_ids)).all()
        db_post.tags = tags
        db.commit()
    
    return db_post

@router.put("/{post_id}", response_model=PostResponse)
def update_post(
    post_id: int,
    post_in: PostUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    post = get_post_or_404(db, post_id)
    if post.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    update_data = post_in.model_dump(exclude_unset=True)
    tag_ids = update_data.pop("tag_ids", None)
    
    for field, value in update_data.items():
        setattr(post, field, value)
    
    if tag_ids is not None:
        tags = db.query(Tag).filter(Tag.id.in_(tag_ids)).all()
        post.tags = tags
    
    db.commit()
    db.refresh(post)
    return post

@router.delete("/{post_id}")
def delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    post = get_post_or_404(db, post_id)
    if post.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    db.delete(post)
    db.commit()
    return {"message": "Post deleted successfully"}
