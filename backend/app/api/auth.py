import asyncio
from datetime import datetime, timedelta
from app.core.config import settings
from app.services.notification_service import send
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from time import monotonic
from collections import OrderedDict
from fastapi import Request

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.database import get_db
from app.database.models import User
from app.database.schemas.user import UserCreate, UserResponse
from app.core.security import verify_password, get_password_hash
from app.core.jwt import create_access_token, decode_access_token

router = APIRouter(prefix="/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


# ---------- Dependency to get current user ----------
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
        user_id: int = payload.get("id")
        if user_id is None:
            raise credentials_exception
    except Exception:
        raise credentials_exception

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None or not user.is_active or payload.get("version", 0) != user.session_version:
        raise credentials_exception
    return user


# ---------- Endpoints ----------
@router.post("/register", response_model=UserResponse)
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == user_data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        hashed_password=hashed,
        full_name=user_data.full_name,
    )
    db.add(user)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409, "Email already registered")
    await db.refresh(user)
    return user


attempts = OrderedDict()


@router.post("/login")
async def login(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    key = request.client.host if request.client else "unknown"
    now = monotonic()
    recent = [t for t in attempts.pop(key, []) if now - t < 60]
    attempts[key] = recent
    if len(attempts) > 10000:
        attempts.popitem(last=False)
    if len(recent) >= 20:
        raise HTTPException(429, "Too many attempts. Try again in a minute.")
    recent.append(now)
    result = await db.execute(select(User).where(User.email == form_data.username))
    user = result.scalar_one_or_none()
    if not user or not user.is_active or len(form_data.password.encode()) > 72 or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.email, "id": user.id, "version": user.session_version})
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user: User = Depends(get_current_user)):
    """Get the current authenticated user's profile."""
    return current_user


class Profile(BaseModel):
    full_name: str = Field(max_length=100)
    email: EmailStr


class Password(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=72)


@router.put("/me", response_model=UserResponse)
async def profile(data: Profile, user=Depends(get_current_user), db=Depends(get_db)):
    if data.email != user.email:
        raise HTTPException(422, "Email changes require verification")
    user.full_name = data.full_name.strip()
    await db.commit()
    await db.refresh(user)
    return user


@router.post("/logout")
async def logout(user=Depends(get_current_user), db=Depends(get_db)):
    await db.execute(update(User).where(User.id == user.id).values(session_version=User.session_version+1))
    await db.commit()
    return {"signed_out": True}


@router.put("/change-password")
async def change_password(data: Password, user=Depends(get_current_user), db=Depends(get_db)):
    if len(data.current_password.encode()) > 72 or not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(400, "Incorrect current password")
    if len(data.new_password.encode()) > 72:
        raise HTTPException(422, "Password exceeds 72 bytes")
    user.hashed_password = get_password_hash(data.new_password)
    return await logout(user, db)


@router.post("/renew")
async def renew(user=Depends(get_current_user)):
    return {"access_token": create_access_token({"id": user.id, "version": user.session_version, "sub": user.email})}


class Verification(BaseModel):
    code: str = Field(max_length=1024)


@router.post("/verification")
async def send_verification(user=Depends(get_current_user), db=Depends(get_db)):
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        raise HTTPException(503, "Email delivery is not configured")
    if user.verified:
        raise HTTPException(409, "Already verified")
    now = datetime.utcnow()
    if user.verification_sent and (now-user.verification_sent).total_seconds() < 60:
        raise HTTPException(429, "Please wait a minute before requesting a new code")
    user.verification_sent = now
    await db.commit()
    code = create_access_token({"verify":user.id, "email":user.email, "sent":now.isoformat()}, timedelta(minutes=15))
    try:
        await asyncio.to_thread(send, user.email, "Verify your GBR Tracker email",
                                "Paste this code into Profile within 15 minutes.\n\n"+code)
    except Exception:
        raise HTTPException(503, "Could not send verification email")
    return {"sent":True}


@router.post("/verify", response_model=UserResponse)
async def verify(data: Verification, user=Depends(get_current_user), db=Depends(get_db)):
    try:
        claims = decode_access_token(data.code.strip())
    except Exception:
        claims = {}
    if not user.verification_sent or claims.get("verify") != user.id or claims.get("email") != user.email or claims.get("sent") != user.verification_sent.isoformat():
        raise HTTPException(400, "Invalid or expired verification code")
    user.verified = True
    user.verification_sent = None
    await db.commit()
    await db.refresh(user)
    return user


class DeleteAccount(BaseModel):
    password: str


@router.delete("/me")
async def remove_account(data: DeleteAccount, user=Depends(get_current_user), db=Depends(get_db)):
    if len(data.password.encode()) > 72 or not verify_password(data.password,user.hashed_password):
        raise HTTPException(400, "Incorrect password")
    await db.delete(user)
    await db.commit()
    return {"deleted":True}
