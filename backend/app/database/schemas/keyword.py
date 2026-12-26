# app/database/schemas/keyword.py
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class KeywordBase(BaseModel):
    monthly_volume: int | None = Field(None, ge=0, le=2147483647)
    text: str = Field(min_length=1, max_length=255, pattern=r"\S")

class KeywordCreate(KeywordBase):
    pass

class KeywordUpdate(BaseModel):
    text: Optional[str] = None

class KeywordResponse(KeywordBase):
    archived: bool = False
    id: int
    business_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
