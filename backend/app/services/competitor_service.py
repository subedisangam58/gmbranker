from math import dist, log1p
from geopy.distance import geodesic
from app.algorithms.knn import KNNCompetitorAnalyzer
from app.algorithms.visibility_score import compute_visibility_score
from statistics import mean


def grid_visibility(keyword, observations, target_id):
    positions = {}
    for places in observations:
        for i, place in enumerate(places,1):
            key = place.get("place_id")
            if key:
                item = positions.setdefault(key, {"name":place.get("name",key), "ranks":[]})
                item["ranks"].append(place.get("position",i))
    scores = [dict(id=key,name=item["name"],rank=round(mean(item["ranks"]),2),
                   coverage=round(len(item["ranks"])/len(observations),4),
                   visibility=round(sum(map(compute_visibility_score,item["ranks"]))/len(observations),4))
              for key,item in positions.items()]
    scores.sort(key=lambda item:-item["visibility"])
    target = next((item for item in scores if item["id"]==target_id),
                  dict(id=target_id,rank=None,coverage=0,visibility=0))
    return dict(keyword=keyword,target=target,competitors=[item for item in scores if item["id"]!=target_id][:10])


def compare(target, places, radius, k):
    def features(rating, reviews, distance, category_gap):
        return [(rating or 0)/5, log1p(reviews or 0)/12, distance/radius, category_gap]

    origin = features(target.rating, target.total_reviews, 0, 0)
    candidates, vectors = [], []
    categories = set(target.categories or []) - {"point_of_interest","establishment"}
    for rank, place in enumerate(places, 1):
        location = place.get("geometry", {}).get("location", {})
        if not place.get("place_id") or place["place_id"] == target.place_id or not location:
            continue
        meters = geodesic((target.lat, target.lng), (location["lat"],location["lng"])).meters
        if meters > radius:
            continue
        rating, reviews = place.get("rating",0), place.get("user_ratings_total",0)
        vector = features(rating, reviews, meters, int(bool(categories) and categories.isdisjoint(place.get("types",[]))))
        vectors.append(vector)
        candidates.append(dict(id=place["place_id"], name=place.get("name"), rating=rating,
            total_reviews=reviews, address=place.get("vicinity"), rank=place.get("position",rank), distance_km=round(meters/1000,2),
            similarity=round(100/(1+dist(origin,vector)),1), **location))
    return [candidates[i] for i in KNNCompetitorAnalyzer().find_nearest(origin, vectors, k)]
