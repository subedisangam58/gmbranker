# app/services/geocoding.py
from geopy.geocoders import Nominatim
from geopy.exc import GeocoderTimedOut, GeocoderUnavailable
from typing import Optional, Tuple

class GeocodingService:
    def __init__(self):
        self.geolocator = Nominatim(user_agent="gbr_tracker")

    async def geocode(self, address: str) -> Optional[Tuple[float, float]]:
        try:
            location = self.geolocator.geocode(address)
            if location:
                return (location.latitude, location.longitude)
        except (GeocoderTimedOut, GeocoderUnavailable):
            # fallback: use Google Maps Geocoding API if available
            pass
        return None