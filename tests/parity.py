"""Check browser model export against Python on deterministic synthetic fixtures."""

from math import isclose
from api import scoring
from playwright.sync_api import sync_playwright
import os


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        tab = b.new_page()
        tab.goto(os.getenv("PUBLIC_URL", "http://localhost:17700"))
        tab.wait_for_selector(".bankcard", timeout=60000)
        fixtures = [
            dict(km=i * 0.9, accepted=i % 5, missed=i % 4, days=i * 4)
            for i in range(21)
        ]
        rows = tab.evaluate(
            """async rows=>{
            const {simulate}=await import('/demo.js');
            return rows.map((r,i)=>[simulate('explain',r),simulate('scenario',{slot:i,stock:i,due:i%3})])
        }""",
            fixtures,
        )
        for i, (entry, (score, risk)) in enumerate(
            zip(scoring.scores(fixtures), rows, strict=True)
        ):
            for key in ("score", "base"):
                assert isclose(entry[key], score[key], abs_tol=1e-5), (i, key)
            for a, c in zip(entry["effects"], score["effects"], strict=True):
                assert isclose(a, c, abs_tol=1e-5), (i, a, c)
            for key, v in scoring.scenario(i, i, i % 3).items():
                assert isclose(risk[key], v, abs_tol=1e-5), (i, key)
        print(len(rows), "model export comparisons passed")
        b.close()


if __name__ == "__main__":
    run()
