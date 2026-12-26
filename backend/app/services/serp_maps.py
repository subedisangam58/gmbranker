"""Translate SerpApi Google Maps results into the application's existing place format."""
import httpx
from app.utils.categories import normalize_categories
from fastapi import HTTPException


def normalize(item):
    if not isinstance(item, dict) or not item.get("title") or not item.get("place_id"):
        return None
    coords = item.get("gps_coordinates") or {}
    location = {"lat": coords.get("latitude"), "lng": coords.get("longitude")}
    types = item.get("type_ids") or item.get("types") or item.get("type")
    website = item.get("website") or ""
    place = {
        "name": item["title"], "place_id": item["place_id"],
        "formatted_address": item.get("address"), "vicinity": item.get("address"),
        "geometry": {"location": location} if all(isinstance(v,(int,float)) for v in location.values()) else {},
        "types": normalize_categories(types),
        "formatted_phone_number": item.get("phone"),
        "website": website if website.startswith(("https://", "http://")) else None,
        "rating": item.get("rating") or 0,
        "user_ratings_total": item.get("reviews") if isinstance(item.get("reviews"),int) else 0,
    }
    if isinstance(item.get("position"),int) and item["position"] > 0:
        place["position"] = item["position"]
    return place


class SerpMaps:
    def __init__(self, client, key):
        self.client = client
        self.key = key

    async def request(self, **params):
        try:
            response = await self.client.get("https://serpapi.com/search.json", params={
                "engine":"google_maps", "api_key":self.key, "hl":"en", **params
            }, timeout=30)
        except httpx.TimeoutException:
            raise HTTPException(504,"SerpApi timed out. Try again.") from None
        except httpx.HTTPError:
            raise HTTPException(502,"Could not reach SerpApi.") from None
        if response.status_code in (401,403):
            raise HTTPException(503,"SerpApi rejected the backend key. Check SerpApiKey and restart FastAPI.")
        if response.status_code == 429:
            raise HTTPException(429,"SerpApi rate limit or search credits exhausted. Check your SerpApi account.")
        try:
            data = response.json()
        except ValueError:
            raise HTTPException(502,"SerpApi returned an unreadable response.") from None
        if not isinstance(data,dict):
            raise HTTPException(502,"Unexpected SerpApi response.")
        error = str(data.get("error") or "").lower()
        if response.is_success and ("hasn't returned any results" in error or "no results" in error):
            return {}
        if error or not response.is_success or data.get("search_metadata",{}).get("status") == "Error":
            raise HTTPException(502,"SerpApi could not complete the Maps lookup. Check your query and account.")
        return data

    async def search(self, query, location=None, radius=5000):
        params = {"q":query.strip(), "type":"search"}
        if location:
            params["ll"] = f"@{location},{radius*2}m"
        data = await self.request(**params)
        if "place_results" in data:
            items = [data["place_results"]]
        elif isinstance(data.get("local_results"),list):
            items = data["local_results"]
        elif not data or data.get("search_information",{}).get("local_results_state") == "Fully empty":
            return []
        else:
            raise HTTPException(502,"SerpApi did not return a list of map results.")
        results = []
        for index, item in enumerate(items, 1):
            place = normalize(item)
            if place:
                place.setdefault("position", index)
                results.append(place)
        if items and not results:
            raise HTTPException(502,"No usable Google place IDs were returned. Include the city in your search.")
        return results

    async def details(self, place_id):
        data = await self.request(place_id=place_id)
        place = normalize(data.get("place_results"))
        if not place or place["place_id"] != place_id:
            raise HTTPException(502,"SerpApi could not confirm this place. Search again with its address.")
        return place
