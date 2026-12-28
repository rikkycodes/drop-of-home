"""Server-side, batch inference. Model files are data, not pickled code."""

import json
from pathlib import Path
import numpy as np
import xgboost as xgb

ROOT = Path(__file__).parent / "models"
REPORT = json.loads((ROOT / "report.json").read_text())
DEMAND = json.loads((ROOT / "demand.json").read_text())


def load(name):
    model = xgb.Booster()
    model.load_model(ROOT / (name + ".ubj"))
    model.set_param({"nthread": 1})
    return model


MODELS = {k: load(k) for k in ("response", "shortage", "expiry")}


def scores(rows):
    if not rows:
        return []
    features = np.asarray(
        [
            [
                r["km"],
                (r["accepted"] + 2) / (r["accepted"] + r["missed"] + 4),
                min(r["days"], 90),
            ]
            for r in rows
        ],
        dtype="float32",
    )
    matrix = xgb.DMatrix(features, nthread=1)
    tree = MODELS["response"]
    probabilities = tree.predict(matrix)
    shap = tree.predict(matrix, pred_contribs=True)
    return [
        dict(
            score=float(score),
            base=float(weights[-1]),
            effects=weights[:-1].tolist(),
            inputs=f.tolist(),
            observations=int(r["accepted"] + r["missed"]),
        )
        for r, f, score, weights in zip(rows, features, probabilities, shap)
    ]


def attach(c, user, requests):
    role = user["role"]
    ids = [r["id"] for r in requests if r["status"] == "Pending"]
    if not ids or role not in ("donor", "admin", "patient"):
        return
    if role == "patient":
        counts = {
            r["rid"]: r["n"]
            for r in c.execute(
                "SELECT rid,count(*) n FROM nearby_matches WHERE rid=ANY(%s) GROUP BY rid",
                (ids,),
            )
        }
        for r in requests:
            if r["id"] in ids:
                r["candidates"] = counts.get(r["id"], 0)
        return
    rows = c.execute(
        """WITH active AS (
 SELECT * FROM nearby_matches WHERE rid=ANY(%s) AND (uid=%s OR %s)
 ), history AS (
 SELECT n.recipient, count(*) FILTER (WHERE n.recipient=q.donor AND q.status IN ('Accepted','Closed')) AS accepted,
 count(*) FILTER (WHERE q.status='Expired') AS missed
 FROM notices n JOIN requests q ON n.request_id=q.id
 WHERE n.kind='Match' AND n.recipient IN (SELECT uid FROM active) GROUP BY n.recipient)
 SELECT a.*, coalesce(h.accepted,0) accepted, coalesce(h.missed,0) missed,
 greatest(0,extract(day from now()-coalesce(p.updated,now())))::int AS days
 FROM active a JOIN profiles p ON p.account_id=a.uid LEFT JOIN history h ON a.uid=h.recipient
 ORDER BY a.rid,a.km,a.uid""",
        (ids, user["id"], role == "admin"),
    ).fetchall()
    lookup = {r["id"]: r for r in requests}
    for row, info in zip(rows, scores(rows)):
        r = lookup[row["rid"]]
        if role == "donor":
            r["estimate"] = info
        else:
            r.setdefault("ranked", []).append(dict(account=row["uid"], **info))
    if role == "donor":
        requests.sort(key=lambda r: -r.get("estimate", {}).get("score", -1))
    else:
        for r in requests:
            if "ranked" in r:
                r["ranked"].sort(key=lambda x: -x["score"])
                r["ranked"] = r["ranked"][:5]


def risks(name, history, amounts):
    h = np.asarray(history, dtype="float32")
    counts = np.asarray(amounts, dtype="float32")
    x = np.column_stack([h, counts, counts - h.mean(axis=1)])
    return MODELS[name].inplace_predict(x).tolist()


def inventory(stock):
    histories = DEMAND["history"]
    probabilities = risks("shortage", histories, stock)
    bias, *coeffs = DEMAND["weights"]
    out = []
    for i, (weeks, count, risk) in enumerate(zip(histories, stock, probabilities)):
        demand = max(0, round(bias + sum(a * b for a, b in zip(weeks, coeffs))))
        out.append(
            dict(
                i=i,
                bank=i // 8,
                weeks=weeks,
                count=count,
                demand=demand,
                gap=max(0, demand - count),
                risk=risk,
            )
        )
    return out


def scenario(slot, stock, due):
    weeks = DEMAND["history"][slot]
    return dict(
        shortage=risks("shortage", [weeks], [stock])[0],
        expiry=risks("expiry", [weeks], [due])[0] if due else 0,
    )
