# app/workers/celery_worker.py
from celery import Celery
from app.core.config import settings

celery_app = Celery(
    "gbr_tracker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

from celery.schedules import crontab

celery_app.conf.update(
    imports=("app.workers.ranking_jobs", "app.workers.report_jobs"),
    beat_schedule={
        "daily-scans": {"task": "tracking.daily", "schedule": crontab(hour=1, minute=0)},
        "weekly-reports": {"task": "tracking.weekly", "schedule": crontab(day_of_week=1, hour=4, minute=0)},
    },
)
