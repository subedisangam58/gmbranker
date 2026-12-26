# app/database/models/base.py
from datetime import datetime
from sqlalchemy import Column, Integer, DateTime, func
from sqlalchemy.orm import declarative_mixin, declared_attr

@declarative_mixin
class TimestampMixin:
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)

@declarative_mixin
class IdMixin:
    id = Column(Integer, primary_key=True, index=True)