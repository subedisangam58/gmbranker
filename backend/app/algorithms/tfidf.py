# app/algorithms/tfidf.py
from sklearn.feature_extraction.text import TfidfVectorizer
import numpy as np

def compute_tfidf(documents: list) -> np.ndarray:
    vectorizer = TfidfVectorizer(token_pattern=r"(?u)\b\w+\b")
    tfidf_matrix = vectorizer.fit_transform(documents)
    return tfidf_matrix.toarray()
