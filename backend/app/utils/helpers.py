# app/utils/helpers.py
import re
from typing import Optional

def normalize_phone(phone: str) -> Optional[str]:
    """Remove non-digit characters."""
    digits = re.sub(r"\D", "", phone)
    return digits if digits else None

def extract_place_id_from_url(url: str) -> Optional[str]:
    # Example: https://www.google.com/maps/place/.../@.../data=...
    match = re.search(r"place/([^/]+)/", url)
    return match.group(1) if match else None