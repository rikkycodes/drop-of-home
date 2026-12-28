import unittest, secrets
from tests.test_api import client, read
from api import operations
from api.rag.engine import answer


class Flagship(unittest.TestCase):
    def test_sessions(self):
        with client() as a:
            b = client()
            u = dict(username=secrets.token_hex(5), password=secrets.token_hex(8))
            self.assertEqual(
                a.post("/api/register", json={**u, "role": "patient"}).status_code, 201
            )
            self.assertEqual(b.post("/api/login", json=u).status_code, 200)
            self.assertEqual(len(a.get("/api/devices").json()), 2)
            self.assertNotIn("overview", read(a))
            self.assertTrue(a.post("/api/disconnect").is_success)
            self.assertIsNone(read(b)["user"])
            self.assertTrue(b.post("/api/login", json=u).is_success)
            code = a.post("/api/recovery", json={"password": u["password"]}).json()[
                "code"
            ]
            new = dict(username=u["username"], password=secrets.token_hex(8))
            self.assertTrue(
                client().post("/api/reset", json={**new, "code": code}).is_success
            )
            self.assertIsNone(read(a)["user"])
            self.assertIsNone(read(b)["user"])
            self.assertEqual(
                a.post("/api/reset", json={**new, "code": code}).status_code, 403
            )
            self.assertEqual(b.post("/api/login", json=u).status_code, 401)
            self.assertTrue(b.post("/api/login", json=new).is_success)

    def test_shift(self):
        self.assertIsNone(operations.shift([1, 1, 1, 1]))
        self.assertEqual(operations.shift([20] * 4), 0)
        self.assertGreater(operations.shift([40, 0, 0, 0]), 1)

    def test_language(self):
        for text in ["एफेरेसिस क्या है?", "অ্যাফেরেসিস কী?"]:
            self.assertEqual(answer(text)["sources"][0]["id"], "apheresis")
        self.assertFalse(answer("আমার কী হবে?")["sources"])
