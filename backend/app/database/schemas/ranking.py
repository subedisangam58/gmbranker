# app/database/schemas/ranking.py
from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional

class RankingBase(BaseModel):
    lat: float
    lng: float
    rank: Optional[int]
    scan_id: Optional[int] = None
    search_volume: Optional[int] = None
    visibility_score: Optional[float] = None
    rank_date: date

class RankingCreate(RankingBase):
    business_id: int
    keyword_id: int

class RankingUpdate(BaseModel):
    rank: Optional[int] = None
    search_volume: Optional[int] = None
    visibility_score: Optional[float] = None

class RankingResponse(RankingBase):
    id: int
    business_id: int
    keyword_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
