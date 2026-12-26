# app/database/models/user.py
from sqlalchemy import DateTime, JSON, Integer, Column, String, Boolean
from sqlalchemy.orm import relationship
from app.database.database import Base
from .base import IdMixin, TimestampMixin

class User(Base, IdMixin, TimestampMixin):
    __tablename__ = "users"

    verified = Column(Boolean, default=False, nullable=False)
    verification_sent = Column(DateTime)
    preferences = Column(JSON, default=dict)
    session_version = Column(Integer, nullable=False, default=0, server_default="0")
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)

    # Relationships
    businesses = relationship("Business", back_populates="user", cascade="all, delete-orphan")
