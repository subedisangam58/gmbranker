# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api import auth, business, keyword, ranking, competitor, report, prediction, dashboard

app = FastAPI(title=settings.APP_NAME, debug=settings.DEBUG)

# CORS configuration
# In development, you can allow all origins for simplicity.
# For production, specify the exact frontend URL.
allowed_origins = [
    settings.FRONTEND_URL,
    "http://localhost:5173",  # fallback for Vite default
    "http://127.0.0.1:5173",
]
# Remove empty or None values
allowed_origins = [origin for origin in allowed_origins if origin]

# For development, you may also use ["*"] but then allow_credentials must be False.
# We'll keep it strict but allow localhost variants.
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(business.router)
app.include_router(keyword.router)
app.include_router(ranking.router)
app.include_router(competitor.router)
app.include_router(report.router)
app.include_router(prediction.router)
app.include_router(dashboard.router)

@app.get("/health")
async def health_check():
    return {"status": "ok"}

from fastapi import Depends, HTTPException
from pydantic import BaseModel, Field
from app.database.database import get_db


class Preferences(BaseModel):
    emailNotifications: bool = False
    weeklyReport: bool = False
    dailyScan: bool = False
    radius: int = Field(5, ge=1, le=10)
    step: int = Field(1, ge=1, le=5)


@app.get("/settings")
async def preferences(user=Depends(auth.get_current_user)):
    return dict(**Preferences(**(user.preferences or {})).model_dump(),
                scheduled=settings.USE_CELERY, mail=bool(user.verified and settings.SMTP_HOST and settings.SMTP_USER),
                cap=settings.MAX_SCAN_REQUESTS)


@app.put("/settings")
async def save_settings(data: Preferences, user=Depends(auth.get_current_user), db=Depends(get_db)):
    if (data.dailyScan or data.weeklyReport) and not settings.USE_CELERY:
        raise HTTPException(422, "Enable scheduled workers first")
    if (data.weeklyReport or data.emailNotifications) and not (user.verified and settings.SMTP_HOST and settings.SMTP_USER):
        raise HTTPException(422, "Configure SMTP first")
    user.preferences = data.model_dump()
    await db.commit()
    return await preferences(user)


@app.get("/ready")
async def ready(db=Depends(get_db)):
    from sqlalchemy import text
    try:
        await db.execute(text("SELECT 1 FROM scans LIMIT 1"))
        if settings.USE_CELERY:
            from redis.asyncio import from_url
            async with from_url(settings.CELERY_BROKER_URL, socket_connect_timeout=2, socket_timeout=2) as client:
                await client.ping()
    except Exception:
        raise HTTPException(503, "Storage or broker unavailable")
    return {"status":"ready"}
