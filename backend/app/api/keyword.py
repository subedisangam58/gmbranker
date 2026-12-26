from sqlalchemy.exc import IntegrityError
from app.api.business import owned_business
from app.algorithms.tfidf import compute_tfidf
from app.algorithms.cosine_similarity import cosine_similarity_matrix
from app.database.models import Ranking, Scan
# app/api/keyword.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.database import get_db
from app.database.models import Keyword, Business
from app.database.schemas.keyword import KeywordCreate, KeywordResponse
from app.api.business import get_current_user
from sqlalchemy import select

router = APIRouter(prefix="/keywords", tags=["keywords"])

@router.post("/", response_model=KeywordResponse)
async def add_keyword(
    business_id: int,
    data: KeywordCreate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Check ownership
    business = await db.get(Business, business_id)
    if not business or business.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Business not found")
    keyword = Keyword(monthly_volume=data.monthly_volume, business_id=business_id, text=data.text.strip())
    db.add(keyword)
    await save(db)
    await db.refresh(keyword)
    return keyword

@router.get("/business/{business_id}", response_model=list[KeywordResponse])
async def get_keywords_for_business(business_id: int, current_user=Depends(get_current_user), db=Depends(get_db)):
    business = await db.get(Business, business_id)
    if not business or business.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Business not found")
    result = await db.execute(select(Keyword).where(Keyword.business_id == business_id))
    return result.scalars().all()


async def save(db):
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409, "Keyword already tracked")


async def owned_keyword(keyword_id: int, user=Depends(get_current_user), db=Depends(get_db)):
    item = await db.scalar(select(Keyword).join(Business).where(
        Keyword.id == keyword_id, Business.user_id == user.id))
    if not item:
        raise HTTPException(404, "Keyword not found")
    if await db.scalar(select(Scan.id).where(Scan.business_id == item.business_id,
                                           Scan.status.in_(["running","queued"]))):
        raise HTTPException(409, "Wait for the scan to finish")
    return item


@router.delete("/{keyword_id}")
async def delete_keyword(item=Depends(owned_keyword), db=Depends(get_db)):
    await db.delete(item)
    await db.commit()
    return {"deleted": True}


@router.put("/{keyword_id}", response_model=KeywordResponse)
async def edit_keyword(data: KeywordCreate, item=Depends(owned_keyword), db=Depends(get_db)):
    if item.archived:
        raise HTTPException(409, "Archived keywords are read-only")
    if item.text != data.text.strip() and await db.scalar(select(Ranking.id).where(Ranking.keyword_id == item.id).limit(1)):
        raise HTTPException(409, "This keyword has history. Add a new keyword to preserve it.")
    if "monthly_volume" in data.model_fields_set:
        item.monthly_volume = data.monthly_volume
    item.text = data.text.strip()
    await save(db)
    await db.refresh(item)
    return item


@router.post("/bulk")
async def bulk(data: list[KeywordCreate], business=Depends(owned_business), db=Depends(get_db)):
    if not 1 <= len(data) <= 100:
        raise HTTPException(422, "Import 1–100 terms")
    db.add_all([Keyword(business_id=business.id, text=item.text.strip()) for item in data])
    await save(db)
    return {"added":len(data)}


def cluster(terms):
    if not terms:
        return []
    try:
        matrix = cosine_similarity_matrix(compute_tfidf(terms))
    except ValueError:
        return [[t] for t in terms]
    groups = []
    for i, term in enumerate(terms):
        match = next((g for g in groups if all(matrix[i,j] >= 0.3 for j in g)), None)
        if match is None:
            groups.append([i])
        else:
            match.append(i)
    return [[terms[i] for i in group] for group in groups]


@router.get("/clusters")
async def clusters(business=Depends(owned_business), db=Depends(get_db)):
    terms = (await db.scalars(select(Keyword.text).where(Keyword.business_id == business.id, ~Keyword.archived)
                              .order_by(Keyword.id).limit(1001))).all()
    if len(terms) > 1000:
        raise HTTPException(422, "Clustering supports up to 1000 keywords")
    return {"clusters":cluster(terms)}
