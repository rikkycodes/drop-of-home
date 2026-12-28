"""Use a disposable database. Tests deliberately create accounts and mutate stock."""

import os, secrets, unittest
from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
from api.main import app


def client():
    return TestClient(app, headers={"X-Demo": "1"})


def register(role="patient"):
    c = client()
    payload = dict(
        username=secrets.token_hex(6), password=secrets.token_hex(10), role=role
    )
    assert c.post("/api/register", json=payload).status_code == 201
    return c


def read(c):
    return c.get("/api/state").json()


def order(c, bank=None, units=1, group=2):
    return c.post(
        "/api/requests", json=dict(area=0, group=group, bank=bank, units=units)
    )


class TestApp(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = client().__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.root.__exit__(None, None, None)

    def test_public(self):
        c = client()
        self.assertEqual(len(read(c)["stock"]), 48)
        self.assertEqual(order(c).status_code, 401)
        self.assertEqual(TestClient(app).post("/api/logout").status_code, 403)

    def test_auth(self):
        c = client()
        body = dict(username=secrets.token_hex(6), password=secrets.token_hex(10))
        self.assertEqual(
            c.post("/api/register", json={**body, "role": "admin"}).status_code, 422
        )
        self.assertEqual(
            c.post("/api/register", json={**body, "role": "patient"}).status_code, 201
        )
        token = c.cookies["dohF_session"]
        c.post("/api/logout")
        c.cookies.set("dohF_session", token)
        self.assertIsNone(read(c)["user"])
        c.cookies.clear()
        self.assertEqual(c.post("/api/login", json=body).status_code, 200)
        self.assertEqual(read(c)["user"]["role"], "patient")

    def test_rollback(self):
        c = register()
        before = read(c)["stock"][2]
        rid = order(c, 0).json()["id"]
        self.assertEqual(order(c, 0).status_code, 409)
        self.assertEqual(read(c)["stock"][2], before - 1)
        self.assertEqual(c.post(f"/api/requests/{rid}/cancel").status_code, 200)
        self.assertEqual(c.post(f"/api/requests/{rid}/cancel").status_code, 409)
        self.assertEqual(read(c)["stock"][2], before)

    def test_race(self):
        clients = [register(), register()]
        n = read(clients[0])["stock"][0]
        with ThreadPoolExecutor(2) as pool:
            replies = list(pool.map(lambda c: order(c, 0, n, 0), clients))
        self.assertEqual(sorted(x.status_code for x in replies), [201, 409])
        self.assertEqual(read(clients[0])["stock"][0], 0)
        for c, res in zip(clients, replies):
            if res.status_code == 201:
                c.post(f"/api/requests/{res.json()['id']}/cancel")

    def test_visibility(self):
        a, b = register(), register()
        rid = order(a, 1).json()["id"]
        self.assertFalse(read(b)["requests"])
        self.assertEqual(b.post(f"/api/requests/{rid}/cancel").status_code, 403)
        self.assertEqual(a.post(f"/api/requests/{rid}/close").status_code, 200)
        self.assertEqual(a.post(f"/api/requests/{rid}/cancel").status_code, 409)

    def test_donor(self):
        a, d = register(), register("donor")
        rid = order(a).json()["id"]
        for group, available, code in [
            (2, False, 403),
            (1, True, 403),
            (2, True, 200),
            (2, True, 409),
        ]:
            self.assertEqual(
                d.post(
                    "/api/profile", json=dict(area=0, group=group, available=available)
                ).status_code,
                200,
            )
            self.assertEqual(d.post(f"/api/requests/{rid}/reply").status_code, code)
        self.assertEqual(read(a)["requests"][0]["status"], "Accepted")
        self.assertEqual(a.post(f"/api/requests/{rid}/close").status_code, 200)

    def test_scope(self):
        for role, expected in [("hospital", 403), ("admin", 200)]:
            c = client()
            self.assertEqual(
                c.post(
                    "/api/login",
                    json=dict(
                        username=role, password=os.environ[role.upper() + "_PASS"]
                    ),
                ).status_code,
                200,
            )
            self.assertEqual(
                c.post("/api/stock", json=dict(index=9, quantity=1)).status_code,
                expected,
            )
            self.assertEqual(
                c.post("/api/stock", json=dict(index=3, quantity=1)).status_code, 200
            )
            self.assertEqual(order(c).status_code, 403)

    def test_validation(self):
        c = register()
        self.assertEqual(order(c, 0, -1).status_code, 422)
        self.assertEqual(order(c, 9, 1).status_code, 422)
        self.assertEqual(
            c.post("/api/stock", json=dict(index=0, quantity=1)).status_code, 403
        )

    def test_radius_and_notices(self):
        from api.main import db, jobs

        a, d, other = register(), register("donor"), register("donor")
        assert a.get("/api/state?area=0&radius=3").status_code == 422
        banks = a.get("/api/state?area=0&radius=5").json()["nearby"]
        self.assertTrue(0 < len(banks) < 6 and all(b["km"] <= 5 for b in banks))
        params = dict(area=0, group=6, units=1, radius=5)
        self.assertEqual(
            a.post("/api/requests", json=dict(**params, bank=4)).status_code, 409
        )
        for c, area in [(d, 0), (other, 4)]:
            self.assertEqual(
                c.post(
                    "/api/profile", json=dict(area=area, group=6, available=True)
                ).status_code,
                200,
            )
        rid = a.post("/api/requests", json=params).json()["id"]
        jobs.tick(db)
        jobs.tick(db)
        self.assertEqual(
            [r["id"] for r in read(d)["requests"] if r["id"] == rid], [rid]
        )
        self.assertFalse(read(other)["requests"])
        self.assertFalse(read(other)["notices"])
        self.assertEqual(other.post(f"/api/requests/{rid}/reply").status_code, 403)
        notices = [n for n in read(d)["notices"] if f"#{rid} " in n["message"]]
        self.assertEqual(len(notices), 1)
        nid = notices[0]["id"]
        other.post(f"/api/read/{nid}")
        self.assertFalse(read(d)["notices"][0]["seen"])
        d.post(f"/api/read/{nid}")
        self.assertTrue(read(d)["notices"][0]["seen"])
        a.post(f"/api/requests/{rid}/cancel")

    def test_expiry(self):
        from api.main import db, jobs

        a = register()
        before = read(a)["stock"][2]
        rid = order(a, 0).json()["id"]
        self.assertEqual(read(a)["stock"][2], before - 1)
        with db() as c:
            c.execute(
                "UPDATE requests SET expires=now()-interval '1 minute' WHERE id=%s",
                (rid,),
            )
        with ThreadPoolExecutor(2) as pool:
            list(pool.map(jobs.tick, [db, db]))
        jobs.tick(db)
        self.assertEqual(read(a)["stock"][2], before)
        self.assertEqual(read(a)["requests"][0]["status"], "Expired")
        self.assertEqual(a.post(f"/api/requests/{rid}/cancel").status_code, 409)
        self.assertEqual(
            len([n for n in read(a)["notices"] if "Expired" in n["message"]]), 1
        )

    def test_explain_additivity(self):
        import math

        for dist in [0, 5.5, 17]:
            res = self.root.post(
                "/api/explain",
                json={"km": dist, "days": 24, "accepted": 5, "missed": 1},
            ).json()
            self.assertAlmostEqual(
                1 / (1 + math.exp(-res["base"] - sum(res["effects"]))),
                res["score"],
                places=5,
            )
            self.assertEqual(res["observations"], 6)
        self.assertEqual(
            self.root.post(
                "/api/explain", json={"km": -1, "days": 0, "accepted": 0, "missed": 0}
            ).status_code,
            422,
        )

    def test_plan(self):
        row = read(self.root)["plans"][0]
        self.assertEqual(row["count"], read(self.root)["stock"][0])
        self.assertEqual(
            self.root.post(
                "/api/scenario", json=dict(slot=0, stock=1, due=2)
            ).status_code,
            422,
        )
        res = self.root.post(
            "/api/scenario", json=dict(slot=0, stock=row["count"], due=0)
        ).json()
        self.assertEqual(res["expiry"], 0)
        self.assertAlmostEqual(res["shortage"], row["risk"], places=5)

    def test_rank_privacy(self):
        a, d, e = register(), register("donor"), register("donor")
        for donor, area in [(d, 0), (e, 1)]:
            donor.post("/api/profile", json=dict(group=7, area=area, available=True))
        rid = order(a, group=7).json()["id"]
        patient = read(a)["requests"][0]
        self.assertEqual(patient["candidates"], 2)
        self.assertNotIn("ranked", patient)
        self.assertNotIn("estimate", patient)
        own = next(r for r in read(d)["requests"] if r["id"] == rid)
        self.assertEqual(own["estimate"]["observations"], 0)
        self.assertNotIn("ranked", own)
        staff = client()
        staff.post(
            "/api/login", json=dict(username="admin", password=os.environ["ADMIN_PASS"])
        )
        ranked = next(r for r in read(staff)["requests"] if r["id"] == rid)["ranked"]
        self.assertGreaterEqual(ranked[0]["score"], ranked[1]["score"])
        self.assertEqual(len(ranked), 2)
        a.post(f"/api/requests/{rid}/cancel")

    def test_scenario_direction(self):
        import numpy as np
        from api.scoring import risks, DEMAND

        for name, sign in [("shortage", -1), ("expiry", 1)]:
            x = np.repeat(DEMAND["history"], 101, axis=0)
            probs = risks(name, x, np.tile(np.arange(101), 48))
            self.assertTrue(
                np.all(
                    sign * np.diff(np.array(probs).reshape(48, 101), axis=1) >= -1e-7
                )
            )
