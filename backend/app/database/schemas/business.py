# app/database/schemas/business.py
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any

class BusinessBase(BaseModel):
    place_id: str
    name: Optional[str] = None
    address: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    rating: Optional[float] = 0.0
    total_reviews: Optional[int] = 0
    categories: Optional[List[str]] = []
    raw_data: Optional[Dict[str, Any]] = {}

class BusinessCreate(BusinessBase):
    pass

class BusinessUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    rating: Optional[float] = None
    total_reviews: Optional[int] = None
    categories: Optional[List[str]] = None
    raw_data: Optional[Dict[str, Any]] = None

class BusinessResponse(BusinessBase):
    grid: Optional[dict] = None
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class BusinessDetail(BusinessResponse):
    # For detail views: include keywords and rankings summary?
    keywords: Optional[List['KeywordResponse']] = []
    # we can add more later
