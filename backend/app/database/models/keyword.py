# app/database/models/keyword.py
from sqlalchemy import Boolean, Index, func, Column, String, Integer, ForeignKey
from sqlalchemy.orm import relationship
from app.database.database import Base
from .base import IdMixin, TimestampMixin

class Keyword(Base, IdMixin, TimestampMixin):
    __tablename__ = "keywords"

    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    archived = Column(Boolean, nullable=False, default=False, server_default="false")
    monthly_volume = Column(Integer)
    text = Column(String(255), nullable=False)

    __table_args__ = (Index("uq_keyword_normalized", business_id, func.lower(func.trim(text)), unique=True, postgresql_where=~archived),)

    # Relationships
    business = relationship("Business", back_populates="keywords")
    rankings = relationship("Ranking", back_populates="keyword", cascade="all, delete-orphan")
