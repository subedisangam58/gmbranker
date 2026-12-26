# app/services/keyword_service.py
from typing import List, Set
from app.algorithms.tfidf import compute_tfidf
from app.algorithms.cosine_similarity import cosine_similarity_matrix

class KeywordService:
    async def cluster_keywords(self, keywords: List[str]) -> List[Set[str]]:
        if len(keywords) < 2:
            return [set(keywords)]
        tfidf_matrix = compute_tfidf(keywords)
        sim_matrix = cosine_similarity_matrix(tfidf_matrix)
        # Simple threshold clustering
        threshold = 0.5
        clusters = []
        used = set()
        for i in range(len(keywords)):
            if i in used:
                continue
            cluster = {i}
            for j in range(i+1, len(keywords)):
                if j in used:
                    continue
                if sim_matrix[i][j] > threshold:
                    cluster.add(j)
                    used.add(j)
            clusters.append({keywords[idx] for idx in cluster})
            used.add(i)
        return clusters