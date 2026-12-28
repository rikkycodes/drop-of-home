import asyncio
import unittest
from unittest.mock import patch, Mock
from fastapi.testclient import TestClient
from api import jobs
from api.main import app
from api.rag.evaluate import evaluate


class Controls(unittest.TestCase):
    def test_guide_regression(self):
        result = evaluate("unseen.tsv")
        self.assertGreaterEqual(result["recall_at_3"], .8)
        self.assertGreaterEqual(result["answer_match"], .7)
        self.assertEqual(result["citation_text_consistency"], 1)

    def test_headers(self):
        with TestClient(app) as browser:
            response = browser.get("/api/health")
            self.assertEqual(response.headers["cache-control"],"no-store")
            self.assertEqual(response.headers["x-frame-options"],"DENY")
            self.assertEqual(browser.post("/api/logout").status_code,403)

    def test_worker_retries_without_new_mutation(self):
        cache = Mock()
        cache.publish.side_effect = [ConnectionError, 1]
        with patch.object(jobs, "tick", side_effect=[True,False]), patch(
            "api.jobs.asyncio.sleep", side_effect=[None,asyncio.CancelledError]
        ), self.assertRaises(asyncio.CancelledError):
            asyncio.run(jobs.run(None,cache))
        self.assertEqual(cache.publish.call_count,2)
