"""Idempotent work shared by the timer and the API."""

import asyncio
import logging
import time
from . import operations as ops


def alert(c, r, status):
    targets = {r["owner"], r.get("donor")}
    if r["bank"] is not None:
        targets.update(
            x["id"]
            for x in c.execute("SELECT id FROM accounts WHERE bank=%s", (r["bank"],))
        )
    if status in ("Accepted", "Expired", "Cancelled"):
        targets.update(
            x["recipient"]
            for x in c.execute(
                "SELECT recipient FROM notices WHERE request_id=%s AND kind='Match'",
                (r["id"],),
            )
        )
    for uid in sorted(targets - {None}):
        message = f"Request #{r['id']} · {status}"
        if status == "Accepted" and uid not in (r["owner"], r.get("donor")):
            message = f"Request #{r['id']} · No longer open"
        c.execute(
            """INSERT INTO notices(recipient,request_id,kind,message)
                     VALUES(%s,%s,%s,%s) ON CONFLICT DO NOTHING""",
            (uid, r["id"], status, message),
        )


def tick(db):
    with db() as c:
        due = c.execute("""SELECT * FROM requests WHERE status IN ('Pending','Reserved')
                         AND expires<=now() ORDER BY id LIMIT 100 FOR UPDATE SKIP LOCKED""").fetchall()
        for r in due:
            if r["bank"] is not None:
                c.execute(
                    "UPDATE inventory SET held=held-%s,units=units+%s WHERE slot=%s",
                    (r["units"], r["units"], r["bank"] * 8 + r["blood"]),
                )
            c.execute("UPDATE requests SET status='Expired' WHERE id=%s", (r["id"],))
            alert(c, r, "Expired")
        count = c.execute("""INSERT INTO notices(recipient,request_id,kind,message)
              SELECT uid,rid,'Match','Request #'||rid||' · New match within '||ceil(km)::int||' km'
              FROM nearby_matches WHERE km>0
              UNION ALL SELECT uid,rid,'Match','Request #'||rid||' · New match in your area'
              FROM nearby_matches WHERE km=0
              ON CONFLICT DO NOTHING""").rowcount
    return bool(due or count)


async def run(db, cache):
    dirty = False
    failures = 0
    while True:
        try:
            # Keep a missed invalidation pending even after the DB work committed.
            dirty = await asyncio.to_thread(tick, db) or dirty
            if dirty:
                await asyncio.to_thread(cache.publish, "doh:flagship", "refresh")
                dirty = False
            failures = 0
            ops.worker_success.set(time.time())
        except Exception as exc:
            failures = min(failures + 1, 4)
            ops.worker_failures.inc()
            logging.warning("Worker retry scheduled (%s)", type(exc).__name__)
        await asyncio.sleep(min(30, 3 * 2**failures))
