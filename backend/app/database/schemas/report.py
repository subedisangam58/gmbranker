from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, Dict, Any

class ReportBase(BaseModel):
    title: Optional[str] = "Monthly Report"  # default
    report_type: Optional[str] = "monthly"   # default
    parameters: Optional[Dict[str, Any]] = {}
    file_url: Optional[str] = None
    data: Optional[Dict[str, Any]] = {}

class ReportCreate(BaseModel):
    start: Optional[date] = None
    end: Optional[date] = None
    keyword_id: Optional[int] = None
    business_id: int

class ReportUpdate(BaseModel):
    title: Optional[str] = None
    report_type: Optional[str] = None
    parameters: Optional[Dict[str, Any]] = None
    file_url: Optional[str] = None
    data: Optional[Dict[str, Any]] = None

class ReportResponse(ReportBase):
    id: int
    business_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
