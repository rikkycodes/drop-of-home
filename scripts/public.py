"""Build an isolated, read-only code bundle for the browser simulation."""

import json, shutil, sys, math
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from api import scoring

out = root / "dist"
if out.exists():
    shutil.rmtree(out)
shutil.copytree(root / "web", out)


def export(b):
    m = json.loads(b.save_raw(raw_format="json"))["learner"]
    v = float(m["learner_model_param"]["base_score"].strip("[]"))
    keys = "left_children right_children split_indices split_conditions sum_hessian".split()
    return [
        math.log(v / (1 - v)),
        [[t[k] for k in keys] for t in m["gradient_booster"]["model"]["trees"]],
    ]


rag = root / "api/rag"
payload = dict(
    models={k: export(m) for k, m in scoring.MODELS.items()},
    report=scoring.REPORT,
    plans=scoring.inventory([0] * 48),
    docs=json.loads((rag / "index.json").read_text()),
    metrics=json.loads((rag / "evaluation.json").read_text()),
    unseen=json.loads((rag / "unseen.json").read_text()),
)
(out / "demo.json").write_text(json.dumps(payload, separators=(",", ":")))
shutil.copy(root / "scripts/demo.js", out / "demo.js")


def edit(file, changes):
    f = out / file
    text = f.read_text()
    for a, b in changes:
        assert a in text, a
        text = text.replace(a, b)
    f.write_text(text)


edit(
    "app.js",
    [
        ("const report =", 'import {simulate} from "./demo.js";\nconst report ='),
        (
            "async function api(path, body) {",
            "async function api(path,body){return simulate(path,body)}\nasync function unused(path, body) {",
        ),
        (
            '    const volunteer = $("#volunteer");',
            """    $("#join").onclick=()=>{if(confirm("Reset this demo session?"))location.reload()};
    $("#volunteer").onclick=()=>location.hash="requests";
    if(false){const volunteer = $("#volunteer");""",
        ),
        ("    data = { inventory:", "    }\n    data = { inventory:"),
        ("setInterval(resync, 30000);\nconnect();", "setInterval(resync, 30000);"),
        (
            "Available ${groups[query.group]} accounts within ${query.radius} km can respond to your request.",
            "Try a matching request with simulated donors.",
        ),
        (
            "Matching accounts receive the request. Donors see their own score, and admins can inspect ranked matches. Scores are experimental and do not assess eligibility.",
            "No messages are sent. Open the dashboard to see the simulated match count.",
        ),
        ("Only your selected area is shared.", "Your position stays in this tab."),
        ("let street = true", "let street = false"),
    ],
)
edit(
    "index.html",
    [
        ('data-act="account" class="text" id="join">Sign in', 'id="join">Reset'),
        ('data-act="volunteer" id="volunteer"', 'id="volunteer"'),
        ("Become a donor", "My requests"),
        ("Connecting…", "Browser demo · resets on reload"),
        (
            '<main class="wrap"',
            '<div class="wrap banner">Portfolio simulation · Fictional stock and donors · Changes stay in this tab</div><main class="wrap"',
        ),
    ],
)
edit(
    "guide.js",
    [
        (
            "Up to six sourced exchanges are kept locally in Redis for 30 minutes after your last sourced answer.",
            "This browser demo forgets its chat on reload.",
        ),
        (
            "Keyword and semantic search find passages. A second model ranks them. When available, local Qwen selects summaries to show with their PDF pages.",
            "This public demo uses keyword search. The full local project adds semantic search, reranking and Qwen.",
        ),
        ("Retrieval checks", "Local stack benchmarks"),
        ("Local search · cited summary", "Browser search · cited summary"),
    ],
)
(out / "_headers").write_text(
    "/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: default-src 'self'; img-src 'self' data: https://*.tile.openstreetmap.org; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'\n"
)
f = out / "app.js"
s = f.read_text()
s = s[: s.index("async function unused(")] + s[s.index("function auth(") :]
s = (
    s[: s.index("    if(false){const volunteer")]
    + s[s.index("    data = { inventory:") :]
)
f.write_text(s)
