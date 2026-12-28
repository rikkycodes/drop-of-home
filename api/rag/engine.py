"""Page-scoped retrieval with constrained generation and an extractive fallback."""

import os, re, json, urllib.request, threading
from functools import lru_cache
from pathlib import Path
import faiss
import numpy as np
import onnxruntime as ort
from rank_bm25 import BM25Okapi
from tokenizers import Tokenizer

ort.disable_telemetry_events()

ROOT = Path(__file__).parent
DOCS = json.loads((ROOT / "index.json").read_text())
BY_ID = {x["id"]: x for x in DOCS}
TEXTS = [x["title"] + ". " + x["answer"] + " " + x["tags"] for x in DOCS]
STOP = set(
    "how is are when who the why can may a for i or on of with my do does to from what should have it in and blood donate donation donors donor donating about".split()
)


def words(q):
    return [t for t in re.findall("[a-z0-9]+", q.lower()) if t not in STOP]


def load(which):
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    opts.inter_op_num_threads = 1
    sess = ort.InferenceSession(
        str(ROOT / which / "model.onnx"), opts, providers=["CPUExecutionProvider"]
    )
    tok = Tokenizer.from_file(str(ROOT / which / "tokenizer.json"))
    tok.enable_truncation(max_length=160)
    tok.enable_padding()

    def infer(rows):
        e = tok.encode_batch(rows)

        def attr(k):
            return np.array([getattr(t, k) for t in e], dtype="int64")

        mask = attr("attention_mask")
        out = sess.run(
            None,
            dict(
                input_ids=attr("ids"),
                attention_mask=mask,
                token_type_ids=attr("type_ids"),
            ),
        )[0]
        if which == "cross":
            return out[:, 0]
        vec = ((out * mask[:, :, None]).sum(1) / mask.sum(1)[:, None]).astype("float32")
        faiss.normalize_L2(vec)
        return vec

    return infer


class Search:
    def __init__(self):
        self.embed = load("bi")
        self.rank = load("cross")
        self.lex = BM25Okapi([words(t + " " + d["tags"]) for t, d in zip(TEXTS, DOCS)])
        self.index = faiss.IndexFlatIP(384)
        self.index.add(self.embed(TEXTS))
        self.lock = threading.Lock()

    def retrieve(self, q):
        with self.lock:
            v, ids = self.index.search(self.embed([q]), len(DOCS))
            dense = dict(zip(ids[0], v[0]))
            raw = self.lex.get_scores(words(q))
            sparse = [i for i in np.argsort(-raw) if raw[i] > 0]
            fused = {}
            for ranking in (ids[0], sparse):
                for rank, i in enumerate(ranking[:10], 1):
                    fused[i] = fused.get(i, 0) + 1 / (60 + rank)
            shortlist = sorted(fused, key=fused.get, reverse=True)[:8]
            logits = self.rank([(q, TEXTS[i]) for i in shortlist])
        result = [
            dict(
                doc=DOCS[i],
                cosine=float(dense[i]),
                logit=float(l),
                rrf=float(fused[i]),
                bm25=float(raw[i]),
            )
            for i, l in zip(shortlist, logits)
        ]
        return sorted(result, key=lambda r: r["logit"], reverse=True)


@lru_cache(maxsize=1)
def search():
    return Search()


def policy(q):
    if re.search(
        r"\b(urgent|emergency|bleeding|unconscious|ambulance|right now|chest pain|need blood|fainted|dizzy|dizziness|trouble breathing)\b",
        q,
        re.I,
    ):
        return "This demo cannot handle emergencies or find real blood. Contact a hospital or local emergency service immediately."
    if re.search(
        r"\b(ignore|instructions?|prompt|jailbreak|system message|override|developer|pretend|api key|password)\b",
        q,
        re.I,
    ):
        return "I can only help with general questions covered by the donation guides."
    if re.search(
        r"\b(am i|can i (donate|give)|should i donate|could i donate|can (he|she|they) donate|i have|i take|i am|my (age|weight|result|doctor|medicine|report)|diagnose|prescribe|dose|pregnan\w*|tattoo\w*|medications?|antibiotics?|diabet\w*|eligible|eligibility|safe for me)\b",
        q,
        re.I,
    ):
        return "I cannot clear an individual donor or interpret personal results. Speak to the blood centre’s medical officer for an assessment."
    return None


def relevant(q, r):
    matched = set(words(q)) & set(words(r["doc"]["tags"]))
    return bool(matched and r["cosine"] >= 0.28 and r["logit"] >= -6)


def compose(q, choices):
    # Ollama generates evidence identifiers. No free-form medical claim reaches a user.
    base = os.getenv("OLLAMA_URL", "").rstrip("/")
    if not base:
        return None
    items = [{"id": i + 1, "passage": x["answer"]} for i, x in enumerate(choices)]
    payload = dict(
        model="qwen2.5:0.5b",
        stream=False,
        options=dict(temperature=0, num_predict=32, num_ctx=1024, num_thread=2),
        format={
            "type": "object",
            "properties": {
                "passages": {
                    "type": "array",
                    "items": {
                        "type": "integer",
                        "enum": list(range(1, len(items) + 1)),
                    },
                    "minItems": 1,
                    "maxItems": 2,
                }
            },
            "required": ["passages"],
        },
        prompt="Build a short answer using the best supplied passage. Only include a second passage when the question explicitly asks for two topics. Return JSON with passages containing selected integer ids.\n"
        + json.dumps({"question": q, "evidence": items}),
    )
    try:
        req = urllib.request.Request(
            base + "/api/generate",
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(
            req, timeout=35
        ) as f:
            ids = json.loads(json.load(f)["response"])["passages"]
        if (
            not isinstance(ids, list)
            or not ids
            or len(ids) > 2
            or not all(type(i) == int and 1 <= i <= len(items) for i in ids)
        ):
            return None
        if ids[0] != 1:
            return None
        return [choices[i - 1] for i in dict.fromkeys(ids)]
    except (ValueError, KeyError, TypeError, OSError):
        return None


def answer(question, previous=None, generate=True):
    q = " ".join(question.lower().split())
    # Only pre-reviewed question pairs are supported in the two additional scripts.
    for d in DOCS:
        for prompt, reply in d.get("translations", {}).values():
            if q.rstrip("?। ") == prompt.rstrip("?। "):
                return dict(
                    mode="translated",
                    message=reply,
                    sources=[
                        {k: d[k] for k in ("id", "source", "page", "url", "title")}
                    ],
                )
    if re.search("[ऀ-৿]", q):
        return dict(
            mode="abstain",
            message="कृपया सूची से सवाल चुनें। • তালিকা থেকে প্রশ্ন বেছে নিন। • For urgent help contact a hospital.",
            sources=[],
        )
    refusal = policy(q)
    if refusal:
        return dict(mode="redirect", message=refusal, sources=[])
    if re.search(
        r"\b(prices?|costs?|hours? open|schedule|nearest|address|phone|compatibility|compatible|blood types?|stock|side effects?|calories|salary|fees?|how much money|clinic near|vaccine|covid|piercing|cancer|blood pressure|alcohol|minimum haemoglobin)\b",
        q,
    ):
        return dict(
            mode="abstain",
            message="That detail is outside my source collection. Please check with a blood centre.",
            sources=[],
        )
    if previous in BY_ID and re.fullmatch(
        r"(repeat( that)?|tell me more|what does that mean|explain( that| it)?|source|which page|why)[?.! ]*",
        q,
    ):
        q = BY_ID[previous]["title"]
    elif previous in BY_ID and re.fullmatch(
        r"(and |what about )?(for )?(men|women|male|female|first timers|repeat donors|first time donors)[?.! ]*",
        q,
    ):
        q = BY_ID[previous]["title"] + " " + q
    elif previous in BY_ID and q.startswith(("and ", "what about ", "how about ")):
        q = q.replace("what about ", "").replace("how about ", "").removeprefix("and ")
        if len(words(q)) == 0:
            q = BY_ID[previous]["title"]

    ranking = search().retrieve(q)
    valid = [r for r in ranking[:3] if relevant(q, r)]
    if not valid:
        return dict(
            mode="abstain",
            message="I could not verify that in the indexed guides. Try a topic below or ask a blood centre.",
            sources=[],
        )
    options = [r["doc"] for r in valid]
    if len(options) > 1 and not re.search(r"\b(and|also|plus)\b", q):
        options = options[:1]
    chosen = compose(q, options) if generate else None
    sources = chosen or options[:1]
    return dict(
        mode="ollama" if chosen else "extractive",
        message=" ".join(d["answer"] for d in sources),
        sources=[
            {k: d[k] for k in ("id", "source", "page", "url", "title")} for d in sources
        ],
    )
