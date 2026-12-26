# app/algorithms/cosine_similarity.py
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

def cosine_similarity_matrix(matrix: np.ndarray) -> np.ndarray:
    return cosine_similarity(matrix)