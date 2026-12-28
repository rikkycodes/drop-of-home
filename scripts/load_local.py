"""Bounded, read-only exercise of the local demo. Never points to a public host."""
import asyncio, time, json
from statistics import median
import httpx


async def exercise():
    limit = 20
    samples = []
    async with httpx.AsyncClient(base_url="http://127.0.0.1:8007",trust_env=False,timeout=20) as c:
        assert (await c.get("/api/health")).json()["ok"]
        # Warm the public geography cache before timing.
        for area in range(6):
            assert len((await c.get("/api/state",params={"area":area})).json()["stock"])==48

        async def reader(seed):
            for i in range(25):
                start = time.perf_counter()
                ok = False
                try:
                    r = await c.get("/api/state",params={"area":(i+seed)%6})
                    ok = r.status_code==200 and len(r.json()["stock"])==48
                except (httpx.HTTPError, KeyError, ValueError):
                    pass
                samples.append((time.perf_counter()-start,ok))

        start = time.perf_counter()
        await asyncio.gather(*(reader(i) for i in range(limit)))
        elapsed = time.perf_counter()-start
    times = sorted(t*1000 for t,ok in samples if ok)
    print(json.dumps(dict(requests=len(samples),concurrency=limit,errors=len(samples)-len(times),
                          seconds=round(elapsed,2),median_ms=round(median(times),2) if times else None,
                          p95_ms=round(times[(95*len(times)-1)//100],2) if times else None),indent=2))
    assert len(times)==len(samples)


if __name__=="__main__":
    asyncio.run(exercise())
