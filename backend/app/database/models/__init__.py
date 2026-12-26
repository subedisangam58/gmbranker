# app/database/models/__init__.py
from .user import User
from .business import Business
from .keyword import Keyword
from .ranking import Ranking
from .report import Report

# This makes Base available for migrations
from app.database.database import Base
from .scan import Scan
