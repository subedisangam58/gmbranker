from fastapi import APIRouter, Depends, HTTPException, Query
from collections import OrderedDict
from time import monotonic
from pydantic import ValidationError
from sqlalchemy.exc import DataError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional

from app.database.database import get_db
from app.database.models import Business, User
from app.database.schemas.business import BusinessCreate, BusinessResponse
from app.services.google_places import GooglePlacesService
from app.api.auth import get_current_user
from pydantic import BaseModel, Field, field_validator, HttpUrl
from sqlalchemy.exc import IntegrityError

router = APIRouter(prefix="/businesses", tags=["businesses"])


# Only cache server-supplied search results, scoped to the signed-in account.
_recent_places = OrderedDict()


def remember(user_id, place):
    key = (user_id, place["place_id"])
    _recent_places[key] = (monotonic() + 300, place)
    _recent_places.move_to_end(key)
    while len(_recent_places) > 256:
        _recent_places.popitem(last=False)


async def save_profile(db, business):
    try:
        await db.flush()
        await db.refresh(business)
        response = BusinessResponse.model_validate(business)
        await db.commit()
        return response
    except (ValidationError, DataError):
        await db.rollback()
        raise HTTPException(502, "The map provider returned invalid business details. Try a different listing.") from None
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409, "Already tracking this place") from None


@router.post("/", response_model=BusinessResponse)
async def add_business(
    data: BusinessCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a new business by its Google Place ID."""
    if await db.scalar(select(Business.id).where(Business.user_id == current_user.id, Business.place_id == data.place_id)):
        raise HTTPException(409, "Already tracking this place")
    expires, details = _recent_places.get((current_user.id, data.place_id), (0, None))
    if expires <= monotonic():
        async with GooglePlacesService() as places:
            details = await places.get_place_details(data.place_id)
    if not details:
        raise HTTPException(400, "Invalid place_id")

    business = Business(
        user_id=current_user.id,
        place_id=data.place_id,
        name=details.get("name"),
        address=details.get("formatted_address"),
        lat=details.get("geometry", {}).get("location", {}).get("lat"),
        lng=details.get("geometry", {}).get("location", {}).get("lng"),
        phone=details.get("formatted_phone_number"),
        website=details.get("website"),
        rating=details.get("rating", 0.0),
        total_reviews=details.get("user_ratings_total", 0),
        categories=details.get("types", []),
        raw_data=details,
    )
    db.add(business)
    return await save_profile(db, business)


@router.get("/", response_model=list[BusinessResponse])
async def list_businesses(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all businesses for the current user."""
    result = await db.execute(select(Business).where(Business.user_id == current_user.id))
    return result.scalars().all()


@router.get("/search")
async def search_businesses(
    query: str = Query(..., min_length=1, description="Search query (business name, category, etc.)"),
    location: Optional[str] = Query(
        None,
        description="Optional location bias, e.g., '37.7749,-122.4194' (lat,lng)",
    ),
    current_user: User = Depends(get_current_user),
):
    """
    Search for businesses via Google Places Text Search API.
    Returns a list of candidate places with place_id, name, address, etc.
    The user can then select one and call POST /businesses to save it.
    """
    async with GooglePlacesService() as places:
        results = await places.search_places(query, location_bias=location)
        use_search_profile = bool(places.serp)

    # Return only the most relevant fields (and limit to 10 results)
    simplified = []
    for place in results[:10]:
        location = (place.get("geometry") or {}).get("location") or {}
        if use_search_profile and place.get("place_id") and place.get("name") and all(
                location.get(axis) is not None for axis in ("lat", "lng")):
            remember(current_user.id, place)
        simplified.append({
            "place_id": place.get("place_id"),
            "name": place.get("name"),
            "address": place.get("formatted_address"),
            "lat": place.get("geometry", {}).get("location", {}).get("lat"),
            "lng": place.get("geometry", {}).get("location", {}).get("lng"),
            "rating": place.get("rating"),
            "total_reviews": place.get("user_ratings_total"),
            "types": place.get("types", []),
        })
    return simplified


# Optional: DELETE endpoint for completeness
@router.delete("/{business_id}")
async def delete_business(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a business (and all its associated data)."""
    business = await db.get(Business, business_id)
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")
    if business.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this business")
    await db.delete(business)
    await db.commit()
    return {"message": "Business deleted successfully"}


class Grid(BaseModel):
    radius: int = Field(ge=1, le=10)
    step: int = Field(ge=1, le=5)


class EditBusiness(BaseModel):
    grid: Grid | None = None
    address: str | None = Field(None, max_length=500)
    phone: str | None = Field(None, max_length=50)
    website: str | None = Field(None, max_length=255)

    @field_validator("website")
    @classmethod
    def validate_link(cls, value):
        if value:
            HttpUrl(value)
        return value

    name: str = Field(min_length=1, max_length=255, pattern=r"\S")


@router.get("/{business_id}", response_model=BusinessResponse)
async def owned_business(business_id: int, user=Depends(get_current_user), db=Depends(get_db)):
    business = await db.get(Business, business_id)
    if not business or business.user_id != user.id:
        raise HTTPException(404, "Business not found")
    return business


@router.put("/{business_id}", response_model=BusinessResponse)
async def rename(data: EditBusiness, business=Depends(owned_business), db=Depends(get_db)):
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(business, key, value.strip() if isinstance(value,str) else value)
    await db.commit()
    await db.refresh(business)
    return business


@router.post("/{business_id}/refresh", response_model=BusinessResponse)
async def refresh(business=Depends(owned_business), db=Depends(get_db)):
    async with GooglePlacesService() as places:
        details = await places.get_place_details(business.place_id)
    if not details:
        raise HTTPException(502, "Place details unavailable")
    for key, field in {"name":"name", "formatted_address":"address", "rating":"rating",
                       "user_ratings_total":"total_reviews", "types":"categories",
                       "formatted_phone_number":"phone", "website":"website"}.items():
        if key in details:
            setattr(business, field, details[key])
    location = details.get("geometry", {}).get("location", {})
    if "lat" in location and "lng" in location:
        business.lat, business.lng = location["lat"], location["lng"]
    business.raw_data = details
    return await save_profile(db, business)
