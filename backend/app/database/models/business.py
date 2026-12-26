from sqlalchemy.types import TypeDecorator
from app.utils.categories import normalize_categories
# app/database/models/business.py
from sqlalchemy import UniqueConstraint, Column, String, Float, Integer, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database.database import Base
from .base import IdMixin, TimestampMixin

class CategoryList(TypeDecorator):
    """Read legacy nested categories without modifying stored profile history."""
    impl = JSON
    cache_ok = True

    def process_result_value(self, value, dialect):
        return normalize_categories(value)

    def process_bind_param(self, value, dialect):
        return normalize_categories(value)


class Business(Base, IdMixin, TimestampMixin):
    __tablename__ = "businesses"

    __table_args__ = (UniqueConstraint("user_id", "place_id", name="uq_owner_place"),)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    place_id = Column(String(255), nullable=False)  # Google Places ID
    name = Column(String(255), nullable=False)
    address = Column(String(500))
    lat = Column(Float)
    lng = Column(Float)
    phone = Column(String(50))
    website = Column(String(255))
    rating = Column(Float, default=0.0)
    total_reviews = Column(Integer, default=0)
    categories = Column(CategoryList(), default=list)  # list of category strings
    # Additional metadata from Places API can be stored as JSON
    grid = Column(JSON)
    raw_data = Column(JSON, default=dict)

    # Relationships
    user = relationship("User", back_populates="businesses")
    keywords = relationship("Keyword", back_populates="business", cascade="all, delete-orphan")
    rankings = relationship("Ranking", back_populates="business", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="business", cascade="all, delete-orphan")
