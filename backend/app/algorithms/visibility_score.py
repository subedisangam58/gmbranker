# app/algorithms/visibility_score.py
import math
from app.core.constants import MAX_RANKING_POSITION

def compute_visibility_score(rank: int) -> float:
    if rank <= 0:
        return 0.0
    # Exponential decay: rank 1 -> 1.0, rank 50 -> ~0.02
    score = math.exp(-0.08 * (rank - 1))
    return round(max(0.0, min(1.0, score)), 4)