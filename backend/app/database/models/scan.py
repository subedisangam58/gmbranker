from sqlalchemy import Column, DateTime, Integer, String, JSON, ForeignKey, Index, text
from app.database.database import Base
from .base import IdMixin, TimestampMixin


class Scan(Base, IdMixin, TimestampMixin):
    __tablename__ = "scans"
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(20), nullable=False)
    total = Column(Integer, nullable=False)
    completed = Column(Integer, nullable=False, default=0)
    options = Column(JSON, nullable=False)
    finished_at = Column(DateTime)
    __table_args__ = (Index("one_active_scan", "business_id", unique=True,
                             postgresql_where=text("status in ('queued','running')")),)


class Comparison(Base, IdMixin, TimestampMixin):
    __tablename__ = "comparisons"
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    keyword = Column(String(255), nullable=False)
    radius = Column(Integer, nullable=False)
    results = Column(JSON, nullable=False)
