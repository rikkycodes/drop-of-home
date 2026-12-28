"""Reproducible synthetic comparisons, never used to decide donor eligibility."""
from pathlib import Path
import json
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import ndcg_score
from xgboost import XGBRegressor
from api.scoring import MODELS
from ml.train import error

rng = np.random.default_rng(8107)


def ranking():
    # Independent new population. Generator follows the response study assumptions.
    shape = (500, 24)
    propensity = rng.beta(2.5, 2, shape)
    n = rng.integers(0, 18, shape)
    ratio = (rng.binomial(n, propensity)+2)/(n+4)
    km = rng.uniform(0, 18, shape)
    days = rng.integers(0, 91, shape)
    score = .6-.12*km+3*(propensity-.5)-.012*days+.65*((km<5)&(days<=14))-.75*(days>45)
    labels = rng.binomial(1, 1/(1+np.exp(-score)))
    predicted = MODELS["response"].inplace_predict(np.stack([km, ratio, days],axis=-1).reshape(-1,3)).reshape(shape)
    results = {}
    for name, values in (("nearest",-km),("tree",predicted)):
        order = np.argsort(-values,axis=1)
        found = np.take_along_axis(labels, order, axis=1)[:,:5].sum(axis=1)
        results[name] = dict(precision5=found.mean()/5,recall5=(found/labels.sum(axis=1).clip(1)).mean(),
                             ndcg5=ndcg_score(labels,values,k=5))
    return results


def forecast():
    week = np.arange(104)
    # Forty-eight simulated series with drift, annual seasonality and count noise.
    level = rng.uniform(4,40,(48,1))
    data = rng.poisson(level*(1+.17*np.sin(2*np.pi*week/52)+week*.002))
    rows = [(t, [*y[t-4:t], y[t-52]],y[t]) for y in data for t in range(52,104)]
    X = np.array([r[1] for r in rows])
    y = np.array([r[2] for r in rows])
    test = np.array([r[0]>=91 for r in rows])
    predictions = {"seasonal":X[test,-1],"last_week":X[test,-2],"four_week":X[test,:4].mean(axis=1)}
    for name,m in [("ridge",Ridge()),("forest",RandomForestRegressor(n_estimators=80,min_samples_leaf=6,random_state=42)),
                   ("boost",XGBRegressor(n_estimators=60,max_depth=3,learning_rate=.08,n_jobs=1,random_state=42))]:
        predictions[name]=m.fit(X[~test],y[~test]).predict(X[test]).clip(0)
    return {name:error(y[test],p) for name,p in predictions.items()}


if __name__=="__main__":
    result = dict(seed=8107,ranking=ranking(),forecast=forecast())
    print(result)
    Path("api/rag/comparison.json").write_text(json.dumps(result,indent=2)+"\n")
