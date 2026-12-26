# app/core/constants.py
# Google Places API endpoints
PLACES_SEARCH_URL = "https://maps.googleapis.com/maps/api/place/findplacefromtext/json"
PLACES_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"
PLACES_NEARBY_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
PLACES_TEXTSEARCH_URL = "https://maps.googleapis.com/maps/api/place/textsearch/json"

# Default grid radius (meters) for geo-grid scanning
DEFAULT_GRID_RADIUS = 5000  # 5 km
DEFAULT_GRID_STEP = 1000    # 1 km steps

# Ranking thresholds
MAX_RANKING_POSITION = 50

# Visibility score weights
VISIBILITY_WEIGHT_POSITION = 0.6
VISIBILITY_WEIGHT_REVIEWS = 0.2
VISIBILITY_WEIGHT_RATING = 0.2