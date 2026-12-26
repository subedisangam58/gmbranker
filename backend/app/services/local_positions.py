from math import radians, sin, cos, asin, sqrt


def local_positions(business, places):
    """Keep original search positions, including gaps after distance filtering."""
    results = []
    seen = set()
    for index, place in enumerate(places, 1):
        rank = place.get("position", index)
        key = place.get("place_id")
        if not key or key in seen or not place.get("name") or not 1 <= rank <= 20:
            continue
        point = place.get("geometry", {}).get("location") or {}
        lat, lng = point.get("lat"), point.get("lng")
        if lat is None or lng is None:
            continue
        a = sin(radians(lat-business.lat)/2)**2 + (
            cos(radians(lat))*cos(radians(business.lat))*sin(radians(lng-business.lng)/2)**2
        )
        distance = 12742 * asin(sqrt(min(1, a)))
        if distance > 5:
            continue
        seen.add(key)
        results.append({
            "rank": rank, "name": place["name"], "place_id": key,
            "own": key == business.place_id, "distance": round(distance, 2),
            "lat": lat, "lng": lng, "rating": place.get("rating"),
            "reviews": place.get("user_ratings_total") or 0,
            "address": place.get("formatted_address") or place.get("vicinity"),
        })
    return sorted(results, key=lambda result: result["rank"])
