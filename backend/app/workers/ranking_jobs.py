import asyncio
from fastapi import HTTPException
from sqlalchemy import select
from app.workers.celery_worker import celery_app
from app.database.database import AsyncSessionLocal, engine
from app.database.models import Business, User
from app.services.rank_tracker import run_scan, enqueue


async def isolated(coro):
    try:
        return await coro
    finally:
        await engine.dispose()


@celery_app.task
def scan_rankings_for_business(scan_id):
    asyncio.run(isolated(run_scan(scan_id)))


async def daily():
    async with AsyncSessionLocal() as db:
        pairs = (await db.execute(select(Business.id, User.preferences).join(User).where(User.is_active))).all()
        for business_id, prefs in pairs:
            if (prefs or {}).get("dailyScan"):
                try:
                    scan = await enqueue(db, await db.get(Business, business_id), prefs)
                    scan_rankings_for_business.delay(scan.id)
                except HTTPException:
                    await db.rollback()


@celery_app.task(name="tracking.daily")
def schedule():
    asyncio.run(isolated(daily()))
