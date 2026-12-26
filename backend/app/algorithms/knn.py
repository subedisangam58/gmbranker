# app/algorithms/knn.py
import numpy as np
from sklearn.neighbors import NearestNeighbors

class KNNCompetitorAnalyzer:
    def __init__(self, metric="euclidean"):
        self.metric = metric

    def find_nearest(self, target_features, all_features, k=5):
        if not all_features:
            return []
        X = np.array(all_features)
        y = np.array(target_features).reshape(1, -1)
        nn = NearestNeighbors(n_neighbors=min(k, len(X)), metric=self.metric)
        nn.fit(X)
        distances, indices = nn.kneighbors(y)
        return indices[0].tolist()