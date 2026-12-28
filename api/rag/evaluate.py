"""Small fixed development set, not an independent medical validation."""

from .engine import ROOT, search, answer, BY_ID
import json


def evaluate(dataset="benchmark.tsv"):
    hits = []
    correct = []
    checked = []
    for line in (ROOT / dataset).read_text().splitlines():
        target, q = line.split("|")
        found = search().retrieve(q)
        ids = [x["doc"]["id"] for x in found]
        rank = ids.index(target) + 1 if target in ids else 0
        hits.append(rank)
        res = answer(q, generate=False)
        refs = res["sources"]
        correct.append(bool(refs and refs[0]["id"] == target))
        if refs:
            checked.append(
                " ".join(BY_ID[r["id"]]["answer"] for r in refs) == res["message"]
            )
        if not correct[-1]:
            print(target, ids[:3], res["mode"])
    n = len(hits)
    return dict(
        questions=n,
        recall_at_3=sum(0 < r <= 3 for r in hits) / n,
        mrr_at_8=sum(1 / r for r in hits if r) / n,
        answer_match=sum(correct) / n,
        citation_text_consistency=sum(checked) / max(1, len(checked)),
        answered=len(checked),
    )


if __name__ == "__main__":
    unseen = evaluate("unseen.tsv")
    (ROOT / "unseen.json").write_text(json.dumps(unseen, indent=2) + "\n")
    print("Unseen", unseen)
    result = evaluate()
    print(result)
    (ROOT / "evaluation.json").write_text(json.dumps(result, indent=2) + "\n")
