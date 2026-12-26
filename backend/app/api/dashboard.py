from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from app.api.auth import get_current_user
from app.api.business import owned_business
from app.database.models import Scan, Keyword, Business, Report, Ranking
from app.database.database import get_db
from app.services.report_service import daily, average
from datetime import date, timedelta

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/activities")
async def activities(business=Depends(owned_business), db=Depends(get_db)):
    items = []
    for model in (Scan, Keyword, Report):
        rows = await db.scalars(select(model).where(model.business_id == business.id)
                                .order_by(model.id.desc()).limit(10))
        for row in rows:
            if model is Scan:
                message = f"Scan #{row.id} {row.status} ({row.completed}/{row.total} points)"
            elif model is Keyword:
                message = f"Added keyword {row.text}"
            else:
                message = f"Generated {row.title}"
            items.append(dict(time=row.created_at, message=message))
    return sorted(items, key=lambda item:item["time"], reverse=True)[:10]


@router.get("/summary")
async def summary(user=Depends(get_current_user), db=Depends(get_db)):
    ids = select(Business.id).where(Business.user_id == user.id)
    today = date.today()
    rows = await db.scalars(select(Ranking).join(Keyword).where(~Keyword.archived, Ranking.business_id.in_(ids),
                                                  Ranking.rank_date >= today-timedelta(days=6)))
    days = daily(rows)
    return dict(businesses=await db.scalar(select(func.count()).select_from(ids.subquery())),
                keywords=await db.scalar(select(func.count(Keyword.id)).where(Keyword.business_id.in_(ids), ~Keyword.archived)),
                average_rank_today=average(p.rank for p in days.get(today,[])),
                visibility_trend=[dict(date=d, visibility=average(p.visibility_score for p in group))
                                  for d,group in days.items()])
