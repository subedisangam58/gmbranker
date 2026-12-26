# app/algorithms/moving_average.py
import numpy as np

def moving_average(data: list, window: int) -> list:
    if len(data) < window:
        return data
    return list(np.convolve(data, np.ones(window)/window, mode='valid'))