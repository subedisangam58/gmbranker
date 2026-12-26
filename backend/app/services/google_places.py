from app.services.serp_maps import SerpMaps
from fastapi import HTTPException
import httpx
from typing import Optional, Dict, Any, List
from app.core.config import settings
from app.core.constants import (
    PLACES_SEARCH_URL,
    PLACES_DETAILS_URL,
    PLACES_NEARBY_URL,
    PLACES_TEXTSEARCH_URL,
)

class GooglePlacesService:
    def __init__(self):
        self.api_key = settings.GOOGLE_PLACES_API_KEY
        self.client = httpx.AsyncClient(timeout=30.0)
        key = settings.SERPAPI_KEY.get_secret_value().strip() if settings.SERPAPI_KEY else ""
        self.serp = SerpMaps(self.client,key) if key else None

    # ---------- Context manager support (for async with) ----------
    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.client.aclose()

    async def _business_request(self, endpoint, params):
        # Never expose a request URL (contains the key) or an upstream error verbatim.
        try:
            response = await self.client.get(endpoint, params=params, timeout=12)
            data = response.json()
        except httpx.TimeoutException:
            raise HTTPException(504, "Google Places timed out. Try again.") from None
        except (httpx.HTTPError, ValueError):
            raise HTTPException(502, "Could not reach Google Places or read its response.") from None
        if not isinstance(data, dict):
            raise HTTPException(502, "Unexpected response from Google Places.")
        status = data.get("status")
        reason = str(data.get("error_message", "")).lower()
        if "billing" in reason:
            raise HTTPException(503, "Google Places denied access. Check billing for the Google Cloud project that owns the backend API key.")
        if status in ("OVER_QUERY_LIMIT", "OVER_DAILY_LIMIT") or response.status_code == 429:
            raise HTTPException(503, "Google Places usage limit reached. Check the project's quota and billing.")
        if status == "REQUEST_DENIED" or response.status_code in (401, 403):
            raise HTTPException(503, "Google Places denied access. Check the server API key, its restrictions and Places API access.")
        if not response.is_success or status not in ("OK", "ZERO_RESULTS", "NOT_FOUND", "INVALID_REQUEST"):
            raise HTTPException(502, "Google Places is unavailable. Try again later.")
        return data
    async def search_place(self, query: str) -> Optional[Dict[str, Any]]:
        """Search for a business by name/address and return the first result."""
        if self.serp:
            places = await self.serp.search(query)
            return places[0] if places else None
        params = {
            "input": query,
            "inputtype": "textquery",
            "fields": "place_id,name,formatted_address,geometry,rating,user_ratings_total,types,formatted_phone_number,website",
            "key": self.api_key,
        }
        resp = await self.client.get(PLACES_SEARCH_URL, params=params)
        data = resp.json()
        if data.get("status") == "OK" and data.get("candidates"):
            return data["candidates"][0]
        return None

    async def get_place_details(self, place_id: str) -> Optional[Dict[str, Any]]:
        """Fetch detailed information for a given place_id."""
        if self.serp:
            return await self.serp.details(place_id)
        params = {
            "place_id": place_id,
            "fields": "place_id,name,formatted_address,geometry,rating,user_ratings_total,types,formatted_phone_number,website,reviews,opening_hours",
            "key": self.api_key,
        }
        data = await self._business_request(PLACES_DETAILS_URL, params)

        if data.get("status") in ("ZERO_RESULTS", "NOT_FOUND", "INVALID_REQUEST"):
            return None
        if data.get("status") != "OK" or not data.get("result"):
            raise HTTPException(502, "Place details unavailable")
        return data["result"]

    async def nearby_search(self, lat: float, lng: float, radius: int = 5000, keyword: Optional[str] = None) -> List[Dict]:
        """Search for places near a location (used for rank tracking)."""
        if self.serp:
            return await self.serp.search(keyword or "businesses", f"{lat},{lng}", radius)
        params = {
            "location": f"{lat},{lng}",
            "radius": radius,
            "key": self.api_key,
        }
        if keyword:
            params["keyword"] = keyword
        resp = await self.client.get(PLACES_NEARBY_URL, params=params)
        data = resp.json()
        resp.raise_for_status()
        if data.get("status") == "ZERO_RESULTS":
            return []
        if data.get("status") != "OK" or not isinstance(data.get("results"), list):
            raise RuntimeError("Places lookup failed")
        return data["results"]

    async def search_places(self, query: str, location_bias: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Search for places using the Google Places Text Search API.

        """
        if self.serp:
            return await self.serp.search(query, location_bias)
        params = {
            "query": query,
            "key": self.api_key,
        }
        if location_bias:
            params["location"] = location_bias
            params["radius"] = 5000  # 5 km radius

        data = await self._business_request(PLACES_TEXTSEARCH_URL, params)
        if data["status"] == "ZERO_RESULTS":
            return []
        if data["status"] != "OK" or not isinstance(data.get("results"), list):
            raise HTTPException(502, "Google Places could not complete this search.")
        return data["results"]

    # ---------- NEW: Nearby Search with type filtering ----------
    async def search_nearby(
        self,
        lat: float,
        lng: float,
        radius: int = 5000,          # meters
        keyword: Optional[str] = None,
        types: Optional[List[str]] = None,
        max_results: int = 20,
    ) -> List[Dict]:
        """
        Search for places near a given location using Google Places Nearby Search.
        This method adds support for filtering by place type(s) and limiting results.
        """
        if self.serp:
            return await self.serp.search(keyword or "businesses", f"{lat},{lng}", radius)
        params = {
            "location": f"{lat},{lng}",
            "radius": radius,
            "key": self.api_key,
        }
        if keyword:
            params["keyword"] = keyword
        if types:
            # The Nearby Search API accepts only a single 'type' parameter.
            # We take the first type from the list (most relevant).
            params["type"] = types[0]

        # Use the imported constant instead of a hardcoded URL
        resp = await self.client.get(PLACES_NEARBY_URL, params=params)
        data = resp.json()

        if data.get("status") != "OK":
            print(f"[GooglePlaces] Nearby Search API error: {data.get('status')} - {data.get('error_message')}")
            return []

        results = data.get("results", [])
        # Return up to max_results
        return results[:max_results]

    # ---------- Legacy close method (kept for backward compatibility) ----------
    async def close(self):
        await self.client.aclose()
