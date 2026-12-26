# app/api/prediction.py
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.database import get_db
from app.database.models import Ranking, Business
from app.services.report_service import daily, average
from app.algorithms.linear_regression import forecast
from app.database.models import Keyword
from fastapi import HTTPException, Query
from app.api.business import get_current_user
from sqlalchemy import select

router = APIRouter(prefix="/predictions", tags=["predictions"])

@router.get("/business/{business_id}/keyword/{keyword_id}")
async def predict_ranking_trend(
    business_id: int,
    keyword_id: int,
    steps: int = Query(7, ge=1, le=90),
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    owner = await db.scalar(select(Business.id).join(Keyword).where(
        Business.id == business_id, Business.user_id == current_user.id, Keyword.id == keyword_id))
    if not owner:
        raise HTTPException(404, "Keyword not found")
    result = await db.execute(
        select(Ranking).where(
            Ranking.business_id == business_id,
            Ranking.keyword_id == keyword_id,
        ).order_by(Ranking.rank_date)
    )
    rankings = result.scalars().all()
    groups = daily(rankings)
    if not groups:
        return forecast({}, steps)
    def geometry(group):
        return {(round(p.lat,5),round(p.lng,5)) for p in group}
    latest = geometry(groups[max(groups)])
    comparable = {day: average(p.rank for p in points) for day,points in groups.items()
                  if geometry(points) == latest}
    return dict(excluded_days=len(groups)-len(comparable), **forecast(comparable, steps))
