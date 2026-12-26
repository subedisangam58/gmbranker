from collections import defaultdict
from app.services.competitor_service import grid_visibility
import asyncio
from datetime import datetime, timedelta
import httpx
from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from app.database.database import AsyncSessionLocal
from app.database.models import Business, Keyword, Ranking, Scan
from app.services.google_places import GooglePlacesService
from app.algorithms.geo_grid import generate_grid_points
from app.algorithms.visibility_score import compute_visibility_score
from app.core.config import settings


async def enqueue(db, business, options):
    if business.lat is None or business.lng is None:
        raise HTTPException(422, "Business needs coordinates")
    options = business.grid or options
    points = generate_grid_points(business.lat, business.lng, options.get("radius", 5), options.get("step", 1))
    keywords = (await db.scalars(select(Keyword).where(Keyword.business_id == business.id, ~Keyword.archived))).all()
    if not keywords:
        raise HTTPException(422, "Add keywords before scanning")
    total = len(points) * len(keywords)
    if total > settings.MAX_SCAN_REQUESTS:
        raise HTTPException(422, f"{total} requests exceeds scan limit of {settings.MAX_SCAN_REQUESTS}")
    await db.execute(update(Scan).where(Scan.business_id == business.id,
        Scan.status.in_(["queued","running"]), Scan.updated_at < datetime.utcnow()-timedelta(hours=1))
        .values(status="failed", finished_at=datetime.utcnow()))
    scan = Scan(business_id=business.id, total=total, status="queued",
                options=dict(points=points, keywords=[[k.id, k.text, k.monthly_volume] for k in keywords]))
    db.add(scan)
    try:
        await db.commit()
        await db.refresh(scan)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409, "A scan is already active")
    return scan


async def lookup(places, business, scan, keyword, point):
    for attempt in range(3):
        try:
            results = await places.nearby_search(**point, keyword=keyword[1])
            break
        except (httpx.TimeoutException, httpx.NetworkError):
            if attempt == 2:
                raise
            await asyncio.sleep(2 ** attempt)
    rank = next((item.get("position",i) for i, item in enumerate(results, 1) if item.get("place_id") == business.place_id), None)
    return results, Ranking(search_volume=keyword[2] if len(keyword)>2 else None, business_id=business.id, keyword_id=keyword[0], scan_id=scan.id,
                   rank=rank, rank_date=scan.created_at.date(), **point,
                   visibility_score=compute_visibility_score(rank or 0))


async def run_scan(scan_id):
    async with AsyncSessionLocal() as db:
        claim = await db.execute(update(Scan).where(Scan.id == scan_id, Scan.status == "queued")
                                 .values(status="running"))
        await db.commit()
        if not claim.rowcount:
            return
        try:
            scan = await db.get(Scan, scan_id)
            business = await db.get(Business, scan.business_id)
            work = [(k,p) for k in scan.options["keywords"] for p in scan.options["points"]]
            rows = []
            observations = defaultdict(list)
            async with GooglePlacesService() as places:
                for i in range(0, len(work), 4):
                    batch = await asyncio.gather(*(lookup(places, business, scan, k, p)
                                                   for k,p in work[i:i+4]), return_exceptions=True)
                    for result in batch:
                        if isinstance(result, BaseException):
                            raise result
                        places_found, ranking = result
                        rows.append(ranking)
                        observations[ranking.keyword_id].append(places_found)
                    progress = await db.execute(update(Scan).where(Scan.id == scan_id, Scan.status == "running")
                                                .values(completed=len(rows)))
                    if progress.rowcount == 0:
                        return
                    await db.commit()
            visibility = [grid_visibility(k[1], observations[k[0]], business.place_id) for k in scan.options["keywords"]]
            complete = await db.execute(update(Scan).where(Scan.id == scan_id, Scan.status == "running")
                                        .values(status="completed", options={**scan.options, "visibility":visibility}, finished_at=datetime.utcnow()))
            if complete.rowcount:
                db.add_all(rows)
                await db.commit()
        except Exception:
            await db.rollback()
            await db.execute(update(Scan).where(Scan.id == scan_id, Scan.status == "running")
                             .values(status="failed", finished_at=datetime.utcnow()))
            await db.commit()
            return
        if complete.rowcount and settings.SMTP_HOST:
            from app.services.notification_service import notify_change
            await notify_change(db, business, scan_id)
