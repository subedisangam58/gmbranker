from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from app.api.business import owned_business
from app.database.models.scan import Comparison
from app.database.database import get_db
from app.services.google_places import GooglePlacesService
from app.services.competitor_service import compare
from app.database.models import Scan

router = APIRouter(prefix="/competitors", tags=["competitors"])


@router.get("/{business_id}")
async def competitors(business=Depends(owned_business), radius: int = Query(5000, ge=100, le=50000),
                      keyword: str = Query("", max_length=255), k: int = Query(5, ge=1, le=20),
                      db=Depends(get_db)):
    if business.lat is None or business.lng is None:
        raise HTTPException(422, "Missing coordinates")
    term = keyword.strip() or next((c.replace("_"," ") for c in business.categories or []
                                    if c not in ("point_of_interest","establishment")), business.name)
    try:
        async with GooglePlacesService() as places:
            results = await places.nearby_search(business.lat, business.lng, radius, term)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502, "Places search unavailable")
    return compare(business, results, radius, k)


@router.post("/{business_id}/save")
async def save(business=Depends(owned_business), radius: int = Query(5000, ge=100, le=50000),
               keyword: str = Query("", max_length=255), k: int = Query(5, ge=1, le=20), db=Depends(get_db)):
    results = await competitors(business, radius, keyword, k, db)
    db.add(Comparison(business_id=business.id, radius=radius, keyword=keyword or "Business category", results=results))
    await db.commit()
    return results


@router.get("/{business_id}/history")
async def history(business=Depends(owned_business), db=Depends(get_db)):
    return (await db.scalars(select(Comparison).where(Comparison.business_id == business.id)
                             .order_by(Comparison.id.desc()).limit(30))).all()


@router.get("/{business_id}/visibility")
async def visibility(business=Depends(owned_business), db=Depends(get_db)):
    scans = await db.scalars(select(Scan).where(Scan.business_id == business.id, Scan.status == "completed")
                             .order_by(Scan.id.desc()).limit(30))
    return [dict(id=s.id,date=s.created_at,keywords=s.options["visibility"]) for s in scans if "visibility" in s.options]
