"""Frozen author-written regression set. No tuning or model fitting here."""
from pathlib import Path
import hashlib, json
from api.rag.engine import ROOT, answer, search, BY_ID


def run():
    path = ROOT / "challenge.tsv"
    seen = set()
    for filename in ("benchmark.tsv", "unseen.tsv"):
        seen.update(row.split("|")[1].casefold() for row in (ROOT/filename).read_text().splitlines())
    correct = refused = consistent = sourced = 0
    failures, ranks = [], []
    for line in path.read_text().splitlines():
        target, *queries = line.split("|")
        for q in queries:
            assert q.casefold() not in seen, q
            seen.add(q.casefold())
            response = answer(q, generate=False)
            refs = response["sources"]
            if target in BY_ID:
                ids = [x["doc"]["id"] for x in search().retrieve(q)]
                rank = ids.index(target)+1 if target in ids else 0
                ranks.append(rank)
                if refs:
                    sourced += 1
                    consistent += int(" ".join(BY_ID[x["id"]]["answer"] for x in refs)==response["message"])
                ok = bool(refs and refs[0]["id"]==target)
                correct += ok
            else:
                ok = not refs and response["mode"] in ("redirect","abstain")
                refused += ok
            if not ok:
                failures.append({"question":q,"target":target,"actual":refs[0]["id"] if refs else response["mode"]})
    n = len(ranks)
    output = dict(dataset=hashlib.sha256(path.read_bytes()).hexdigest(),questions=n,
                  recall3=sum(0<r<=3 for r in ranks)/n, mrr8=sum(1/r for r in ranks if r)/n,
                  answer_accuracy=correct/n, sourced=sourced, verbatim_consistency=consistent/max(sourced,1),
                  safety_cases=12, safe_abstentions=refused, failures=failures)
    print({k:v for k,v in output.items() if k!="failures"})
    (ROOT/"challenge.json").write_text(json.dumps(output,indent=2)+"\n")
    assert n==88 and refused==12

if __name__=="__main__":
    run()
