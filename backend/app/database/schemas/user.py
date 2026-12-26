from pydantic import BaseModel, EmailStr, Field, field_validator
from datetime import datetime
from typing import Optional

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = Field(None, max_length=100)
    is_active: Optional[bool] = True
    is_superuser: Optional[bool] = False

class UserCreate(UserBase):
    # Password must be at least 6 characters and not exceed 72 bytes (bcrypt limit)
    password: str = Field(..., min_length=6, max_length=128)  # frontend can allow up to 128 chars, but we'll check bytes later

    @field_validator('password')
    def validate_password_length(cls, v: str) -> str:
        # bcrypt has a 72-byte limit on the password
        if len(v.encode('utf-8')) > 72:
            raise ValueError('Password must not exceed 72 bytes (approx 72 ASCII characters)')
        return v

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    is_active: Optional[bool] = None
    is_superuser: Optional[bool] = None

class UserResponse(UserBase):
    verified: bool = False
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
