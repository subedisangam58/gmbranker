# app/algorithms/geo_grid.py
import math
from typing import List, Dict

def generate_grid_points(
    center_lat: float, center_lng: float, radius_km: float = 5.0, step_km: float = 1.0
) -> List[Dict[str, float]]:
    points = []
    km_per_degree_lat = 111.32
    km_per_degree_lng = 111.32 * math.cos(math.radians(center_lat))
    lat_step = step_km / km_per_degree_lat
    lng_step = step_km / km_per_degree_lng
    max_steps = int(radius_km / step_km)
    for i in range(-max_steps, max_steps + 1):
        for j in range(-max_steps, max_steps + 1):
            lat = center_lat + i * lat_step
            lng = center_lng + j * lng_step
            distance = math.hypot(i * step_km, j * step_km)
            if distance <= radius_km:
                points.append({"lat": lat, "lng": lng})
    return points