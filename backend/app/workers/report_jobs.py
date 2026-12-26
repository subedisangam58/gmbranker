import asyncio
from datetime import date, timedelta
from sqlalchemy import select
from app.workers.celery_worker import celery_app
from app.workers.ranking_jobs import isolated
from app.database.database import AsyncSessionLocal
from app.database.models import Business, User
from app.services.notification_service import send
from app.services.report_service import ReportService


async def weekly():
    async with AsyncSessionLocal() as db:
        pairs = await db.execute(select(Business.id, User.preferences).join(User).where(User.is_active))
        for business_id, prefs in pairs:
            if (prefs or {}).get("weeklyReport"):
                report.delay(business_id)


async def generate(business_id):
    async with AsyncSessionLocal() as db:
        user = await db.scalar(select(User).join(Business).where(Business.id == business_id, User.is_active))
        if not user or not (user.preferences or {}).get("weeklyReport"):
            return
        service = ReportService()
        today = date.today()
        data = await service.generate_business_report(business_id, db, today-timedelta(days=7), today-timedelta(days=1))
        await service.save_report(business_id, data, db)
        await asyncio.to_thread(send, user.email, "Weekly ranking summary",
            f"{data['business']} · {data['start']} to {data['end']}\nAverage rank {data['average_rank']}\n"
            f"Ranked locations {data['ranked']} of {data['samples']}. See Reports for details.")


@celery_app.task
def report(business_id):
    asyncio.run(isolated(generate(business_id)))


@celery_app.task(name="tracking.weekly")
def schedule():
    asyncio.run(isolated(weekly()))
