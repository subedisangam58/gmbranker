from scipy.stats import t
from datetime import timedelta
from math import sqrt
from statistics import mean
import numpy as np
from sklearn.linear_model import LinearRegression
from app.core.constants import MAX_RANKING_POSITION


def predict_rank(historical_ranks, future_steps, offsets=None):
    x = np.array(offsets if offsets is not None else range(len(historical_ranks)))
    model = LinearRegression().fit(x[:, None], historical_ranks)
    future = np.arange(1, future_steps + 1) + x[-1]
    return model.predict(future[:, None]).clip(1, MAX_RANKING_POSITION).round(2).tolist()


def forecast(days, steps=7):
    observed = [(day, value) for day, value in sorted(days.items()) if value is not None]
    dates = [day for day, _ in observed]
    values = [value for _, value in observed]
    result = dict(dates=[day.isoformat() for day in dates], historical=values,
                  forecast=[], future_dates=[], evaluation=None)
    if len(values) < 3:
        return dict(result, message="At least three distinct days with ranked locations are required.")
    x = [(day - dates[0]).days for day in dates]
    result["forecast"] = predict_rank(values, steps, x)
    result["future_dates"] = [(dates[-1] + timedelta(days=i+1)).isoformat() for i in range(steps)]
    # Pointwise 95% confidence intervals for the conditional mean under OLS assumptions.
    times = np.array(x, dtype=float)
    future = times[-1] + np.arange(1, steps+1)
    model = LinearRegression().fit(times[:,None],values)
    residuals = values - model.predict(times[:,None])
    variance = np.sum(residuals**2)/(len(x)-2)
    leverage = 1/len(x) + (future-times.mean())**2/np.sum((times-times.mean())**2)
    margin = t.ppf(0.975,len(x)-2)*np.sqrt(variance*leverage)
    center = model.predict(future[:,None])
    result["mean_interval"] = np.column_stack([center-margin,center+margin]).clip(1,MAX_RANKING_POSITION).round(2).tolist()
    errors = []
    for i in range(max(3, len(x)-30), len(x)):
        predicted = predict_rank(values[:i], x[i]-x[i-1], x[:i])[-1]
        errors.append(values[i] - predicted)
    if errors:
        result["evaluation"] = dict(samples=len(errors), mae=round(mean(map(abs, errors)), 2),
                                    rmse=round(sqrt(mean(e*e for e in errors)), 2))
    return result
