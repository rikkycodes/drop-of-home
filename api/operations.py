"""Aggregate active candidate distances against the synthetic training distribution."""

from prometheus_client import Counter, Histogram, Gauge
from math import log

hits = Counter("doh_responses", "Responses by status class", ["status"])
latency = Histogram("doh_duration_seconds", "API time to response headers")
replies = Counter("doh_guide", "Guide responses", ["mode"])
drift = Gauge(
    "doh_distance_psi", "Pending match distance PSI, negative when insufficient data"
)
drift.set(-1)


def shift(counts):
    # Training distances are uniform [0,18). Last bin includes the upper tail.
    if sum(counts) < 30:
        return None
    return round(
        sum(
            (p - 0.25) * log(p / 0.25)
            for p in [(x + 0.5) / (sum(counts) + 2) for x in counts]
        ),
        4,
    )


def overview(c):
    counts = [0] * 4
    for row in c.execute(
        "SELECT least(3,floor(km/4.5)::int) AS bucket,count(*) AS n FROM nearby_matches GROUP BY 1"
    ):
        counts[row["bucket"]] = row["n"]
    psi = shift(counts)
    drift.set(psi if psi is not None else -1)
    return dict(
        bins=counts,
        psi=psi,
        volume=c.execute("""SELECT to_char(d,'DD Mon') AS day,count(r.id) AS total
         FROM generate_series(current_date-6,current_date,'1 day') d
         LEFT JOIN requests r ON r.created>=d AND r.created<d+interval '1 day'
         GROUP BY d ORDER BY d""").fetchall(),
        centres=c.execute(
            "SELECT slot/8 AS bank,sum(units) AS free,sum(held) AS held FROM inventory GROUP BY 1 ORDER BY 1"
        ).fetchall(),
        statuses=c.execute(
            "SELECT status,count(*) AS total FROM requests GROUP BY status ORDER BY status"
        ).fetchall(),
    )

worker_success = Gauge("doh_worker_last_success_seconds", "Timestamp of last completed worker cycle")
worker_failures = Counter("doh_worker_failures", "Failed worker cycles")
