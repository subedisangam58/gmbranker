# app/database/models/report.py
from sqlalchemy import Column, String, Integer, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database.database import Base
from .base import IdMixin, TimestampMixin

class Report(Base, IdMixin, TimestampMixin):
    __tablename__ = "reports"

    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    report_type = Column(String(50), nullable=False)  # e.g., "weekly", "monthly", "custom"
    parameters = Column(JSON, default=dict)           # filters used
    file_url = Column(String(500), nullable=True)     # URL to stored PDF/CSV
    data = Column(JSON, default=dict)                 # cached summary data

    business = relationship("Business", back_populates="reports")