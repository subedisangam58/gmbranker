# app/database/models/ranking.py
from sqlalchemy import Column, Integer, Float, Date, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database.database import Base
from .base import IdMixin, TimestampMixin

class Ranking(Base, IdMixin, TimestampMixin):
    __tablename__ = "rankings"

    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    keyword_id = Column(Integer, ForeignKey("keywords.id", ondelete="CASCADE"), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    scan_id = Column(Integer, ForeignKey("scans.id", ondelete="CASCADE"), index=True)
    rank = Column(Integer, nullable=True)          # rank position (1 = first)
    search_volume = Column(Integer, nullable=True)  # optional
    visibility_score = Column(Float, nullable=True) # computed score
    rank_date = Column(Date, nullable=False)        # date of the scan

    __table_args__ = (
        UniqueConstraint("scan_id", "keyword_id", "lat", "lng", name="uq_scan_point"),
    )

    # Relationships
    business = relationship("Business", back_populates="rankings")
    keyword = relationship("Keyword", back_populates="rankings")
