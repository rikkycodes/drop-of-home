"""Build all V5 models and benchmarks without network access."""

from pathlib import Path
import json
import numpy as np
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    roc_auc_score,
    f1_score,
    brier_score_loss,
    mean_absolute_error,
    root_mean_squared_error,
    average_precision_score,
)
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "api/models"
rng = np.random.default_rng(42)


def classifier():
    return XGBClassifier(
        n_estimators=70,
        max_depth=3,
        min_child_weight=8,
        learning_rate=0.08,
        random_state=42,
        n_jobs=1,
        tree_method="hist",
    )


def linear():
    return make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))


def metrics(y, p):
    return dict(
        auc=roc_auc_score(y, p),
        ap=average_precision_score(y, p),
        f1=f1_score(y, p >= 0.5, zero_division=0),
        brier=brier_score_loss(y, p),
        n=len(y),
        prevalence=y.mean(),
    )


def error(y, p):
    return dict(
        mae=mean_absolute_error(y, p), rmse=root_mean_squared_error(y, p), n=len(y)
    )


def benchmark():
    raw = np.loadtxt(ROOT / "ml/data/transfusion.data", delimiter=",", skiprows=1)
    assert raw.shape == (748, 5) and np.all(raw[:, 1] * 250 == raw[:, 2])
    x = raw[:, [0, 1, 3]]
    y = raw[:, 4]
    _, group = np.unique(x, axis=0, return_inverse=True)
    predictions = {k: np.zeros(len(y)) for k in ("Logistic", "XGBoost", "Prevalence")}
    for train, test in StratifiedGroupKFold(5, shuffle=True, random_state=42).split(
        x, y, group
    ):
        assert not set(group[train]) & set(group[test])
        for name, m in [("Logistic", linear()), ("XGBoost", classifier())]:
            predictions[name][test] = m.fit(x[train], y[train]).predict_proba(x[test])[
                :, 1
            ]
        predictions["Prevalence"][test] = y[train].mean()
    return {k: metrics(y, p) for k, p in predictions.items()}


def response():
    # Split independent synthetic donors before expanding to repeated opportunities.
    n = 4000
    activity = rng.beta(2.5, 2, n)
    prior = rng.integers(0, 18, n)
    ratio = (rng.binomial(prior, activity) + 2) / (prior + 4)
    dist = rng.uniform(0, 18, n * 4)
    days = rng.integers(0, 91, n * 4)
    X = np.column_stack((dist, ratio.repeat(4), days))
    logit = (
        0.6
        - 0.12 * dist
        + 3.0 * (activity.repeat(4) - 0.5)
        - 0.012 * days
        + 0.65 * ((dist < 5) & (days <= 14))
        - 0.75 * (days > 45)
    )
    y = rng.binomial(1, 1 / (1 + np.exp(-logit)))
    split = 12000
    result = {}
    for name, m in [("Logistic", linear()), ("XGBoost", classifier())]:
        m.fit(X[:split], y[:split])
        result[name] = metrics(y[split:], m.predict_proba(X[split:])[:, 1])
        if name == "XGBoost":
            m.get_booster().save_model(OUT / "response.ubj")
    result["Distance"] = {
        "auc": roc_auc_score(y[split:], -dist[split:]),
        "n": len(y) - split,
    }
    return result


def inventory():
    rows = []
    outcomes = []
    times = []
    histories = []
    for bank in range(6):
        for base in [3, 1, 4, 1, 5, 2, 2, 0.6]:
            t = np.arange(364)
            daily = rng.poisson(
                base
                * (0.55 + 0.11 * bank)
                * (
                    1
                    + rng.uniform(-0.3, 0.45) * t / 364
                    + 0.20 * np.sin(2 * np.pi * t / 7)
                    + 0.18 * np.sin(2 * np.pi * t / 56)
                )
            )
            histories.append(daily[-28:].reshape(4, 7).sum(axis=1).tolist())
            for end in range(28, 358, 7):
                rows.append(daily[end - 28 : end].reshape(4, 7).sum(axis=1))
                outcomes.append(daily[end : end + 7].sum())
                times.append(end)
    X, Y = np.array(rows), np.array(outcomes)
    test = np.array(times) >= 280
    m = Ridge().fit(X[~test], Y[~test])
    pred = m.predict(X[test]).clip(0)
    report = {
        "Ridge": error(Y[test], pred),
        "Previous week": error(Y[test], X[test, -1]),
        "Four-week mean": error(Y[test], X[test].mean(axis=1)),
    }
    # Scenario quantities are derived from past weeks, never from target demand.
    # A shortage is demand > stock. Waste scenario is expiring count > demand.
    stock = rng.poisson((X.mean(axis=1) + 1) * rng.uniform(0.45, 2, len(X)))
    due = rng.binomial(stock, rng.uniform(0.15, 1, len(X)))
    risk = {}
    for name, count, y in [("shortage", stock, Y > stock), ("expiry", due, Y < due)]:
        z = np.column_stack([X, count, count - X.mean(axis=1)])
        direction = -1 if name == "shortage" else 1
        model = (
            classifier()
            .set_params(monotone_constraints=(0, 0, 0, 0, direction, direction))
            .fit(z[~test], y[~test].astype(int))
        )
        risk[name] = {
            "XGBoost": metrics(y[test].astype(int), model.predict_proba(z[test])[:, 1]),
            "Logistic": metrics(
                y[test].astype(int),
                linear().fit(z[~test], y[~test]).predict_proba(z[test])[:, 1],
            ),
        }
        model.get_booster().save_model(OUT / (name + ".ubj"))
    return (
        report,
        risk,
        dict(history=histories, weights=[float(m.intercept_), *m.coef_.tolist()]),
    )


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    donor = response()
    demand, risk, params = inventory()
    report = dict(uci=benchmark(), response=donor, demand=demand, **risk)
    for name, value in [("report", report), ("demand", params)]:
        (OUT / (name + ".json")).write_text(json.dumps(value, indent=2) + "\n")
    print(json.dumps(report, indent=2))
