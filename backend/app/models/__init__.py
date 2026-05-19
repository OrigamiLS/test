from app.models.user import User
from app.models.post import Post, Category, Tag, PostTag
from sqlalchemy.orm import relationship

User.posts = relationship("Post", order_by="Post.id", back_populates="author")
