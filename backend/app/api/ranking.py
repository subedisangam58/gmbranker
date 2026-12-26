from datetime import datetime, date
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy import select, update
from app.api.auth import get_current_user
from app.database.database import get_db
from app.database.models import Ranking, Business, Scan
from app.database.schemas.ranking import RankingResponse
from app.services.rank_tracker import enqueue, run_scan
from app.core.config import settings
from app.services.google_places import GooglePlacesService
from app.services.local_positions import local_positions

router = APIRouter(prefix="/rankings", tags=["rankings"])


@router.get("/nearby/{business_id}")
async def nearby(business_id: int, query: str = Query(min_length=1, max_length=150),
                 user=Depends(get_current_user), db=Depends(get_db)):
    business = await db.get(Business, business_id)
    if not business or business.user_id != user.id:
        raise HTTPException(404, "Business not found")
    if business.lat is None or business.lng is None:
        raise HTTPException(422, "Refresh your business profile to load its location.")
    if not query.strip():
        raise HTTPException(422, "Enter a business category.")
    async with GooglePlacesService() as provider:
        places = await provider.search_places(query.strip(), f"{business.lat},{business.lng}")
    return local_positions(business, places)


@router.get("/business/{business_id}", response_model=list[RankingResponse])
async def history(business_id: int, keyword_id: int = None, start: date = None, end: date = None,
                  limit: int = Query(500, ge=1, le=1000), offset: int = Query(0, ge=0),
                  user=Depends(get_current_user), db=Depends(get_db)):
    q = select(Ranking).join(Business).where(Business.id == business_id, Business.user_id == user.id)
    if keyword_id:
        q = q.where(Ranking.keyword_id == keyword_id)
    if start:
        q = q.where(Ranking.rank_date >= start)
    if end:
        q = q.where(Ranking.rank_date <= end)
    return (await db.scalars(q.order_by(Ranking.rank_date.desc(), Ranking.id.desc()).offset(offset).limit(limit))).all()


def public(scan):
    return {key: getattr(scan,key) for key in ("id","business_id","status","total","completed","created_at","finished_at")}


@router.post("/scan/{business_id}", status_code=202)
async def start_scan(business_id: int, tasks: BackgroundTasks, user=Depends(get_current_user), db=Depends(get_db)):
    business = await db.get(Business, business_id)
    if not business or business.user_id != user.id:
        raise HTTPException(404, "Business not found")
    scan = await enqueue(db, business, user.preferences or {})
    if settings.USE_CELERY:
        from app.workers.ranking_jobs import scan_rankings_for_business
        try:
            scan_rankings_for_business.delay(scan.id)
        except Exception:
            scan.status = "failed"
            scan.finished_at = datetime.utcnow()
            await db.commit()
            raise HTTPException(503, "Scan queue unavailable")
    else:
        tasks.add_task(run_scan, scan.id)
    return public(scan)


def owned(user):
    return select(Scan).join(Business).where(Business.user_id == user.id)


@router.get("/scans")
async def scans(business_id: int, user=Depends(get_current_user), db=Depends(get_db)):
    q = owned(user).where(Scan.business_id == business_id).order_by(Scan.id.desc()).limit(30)
    return [public(item) for item in await db.scalars(q)]


@router.get("/status/{scan_id}")
async def status(scan_id: int, user=Depends(get_current_user), db=Depends(get_db)):
    scan = await db.scalar(owned(user).where(Scan.id == scan_id))
    if not scan:
        raise HTTPException(404, "Scan not found")
    return public(scan)


@router.delete("/scans/{scan_id}")
async def cancel(scan_id: int, user=Depends(get_current_user), db=Depends(get_db)):
    result = await db.execute(update(Scan).where(Scan.id == scan_id, Scan.status.in_(["running","queued"]),
        Scan.business_id.in_(select(Business.id).where(Business.user_id == user.id)))
        .values(status="cancelled", finished_at=datetime.utcnow()))
    if not result.rowcount:
        raise HTTPException(404, "No active scan found")
    await db.commit()
    return {"status":"cancelled"}
