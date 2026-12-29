"""Local multi-user blood supply simulator."""

import json, re
from .rag.engine import answer as guide_answer, DOCS
import os, secrets, time, asyncio, logging
from contextlib import suppress, nullcontext
from psycopg_pool import ConnectionPool, PoolTimeout
from functools import lru_cache
from redis.asyncio import Redis
from fastapi import WebSocket, WebSocketDisconnect
from . import jobs, scoring, operations as ops
from prometheus_client import start_http_server
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal
import jwt, psycopg, redis
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parent
SECRET = os.environ["JWT_KEY"]
if len(SECRET) < 32:
    raise RuntimeError("Generate a fresh JWT_KEY")
cache = redis.Redis.from_url(os.environ["REDIS_URL"], socket_timeout=3)
hasher = PasswordHasher()
dummy = hasher.hash(secrets.token_urlsafe())


pool = None


@lru_cache(maxsize=64)
def public_plan(stock):
    # Content-addressed by all 48 public unit counts. Always read live stock first.
    return scoring.inventory(stock)


def db():
    if pool is not None:
        return pool.connection(timeout=5)
    return psycopg.connect(
        os.environ["DATABASE_URL"], row_factory=dict_row, connect_timeout=5
    )


@asynccontextmanager
async def lifespan(app):
    global pool
    cache.ping()
    with db() as c:
        c.execute((ROOT / "schema.sql").read_text())
        c.execute((ROOT / "spatial.sql").read_text())
        for role, bank in [("admin", None), ("hospital", 0)]:
            c.execute(
                "INSERT INTO accounts(username,password_hash,role,bank) VALUES(%s,%s,%s,%s) ON CONFLICT DO NOTHING",
                (role, hasher.hash(os.environ[role.upper() + "_PASS"]), role, bank),
            )
    metrics = start_http_server(9091) if os.getenv("METRICS") == "1" else None
    pool = ConnectionPool(os.environ["DATABASE_URL"], min_size=2, max_size=12,
                          kwargs={"row_factory":dict_row,"connect_timeout":5}, open=True)
    worker = asyncio.create_task(jobs.run(db, cache))
    try:
        yield
    finally:
        if metrics:
            metrics[0].shutdown()
            metrics[0].server_close()
        worker.cancel()
        with suppress(asyncio.CancelledError):
            await worker
        pool.close()
        pool = None


app = FastAPI(title="Drop of Hope", version="7.0", lifespan=lifespan)


@app.middleware("http")
async def protect(req: Request, call_next):
    if req.method == "POST" and req.headers.get("x-demo") != "1":
        return JSONResponse({"detail": "Send X-Demo: 1"}, 403)
    t = time.perf_counter()
    try:
        res = await call_next(req)
    except Exception:
        ops.hits.labels("5xx").inc()
        raise
    elapsed = time.perf_counter() - t
    ops.hits.labels(str(res.status_code // 100) + "xx").inc()
    ops.latency.observe(elapsed)
    if req.method == "POST":
        logging.getLogger("uvicorn.error").info(
            "action=%s status=%d ms=%d",
            getattr(req.scope.get("route"), "path", "unknown"),
            res.status_code,
            elapsed * 1000,
        )
    res.headers.update(
        {
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
            "X-Frame-Options": "DENY",
        }
    )
    if (
        req.method == "POST"
        and res.status_code < 300
        and req.url.path.startswith(("/api/requests", "/api/stock", "/api/profile"))
    ):
        try:
            await asyncio.to_thread(cache.publish, "doh:flagship", "refresh")
        except redis.RedisError:
            logging.warning("Missed live refresh. Clients will resync.")
    res.headers["Cache-Control"] = "no-store"
    return res


@app.exception_handler(PoolTimeout)
async def busy(request, exc):
    return JSONResponse({"detail":"Service busy. Try again shortly."},503,headers={"Retry-After":"5"})


@app.exception_handler(psycopg.errors.UniqueViolation)
async def duplicate(req, exc):
    return JSONResponse(
        {"detail": "Username taken or request already active for this group and area."},
        409,
    )


class Payload(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Login(Payload):
    username: str = Field(pattern=r"^[a-z0-9_]{3,32}$")
    password: str = Field(min_length=10, max_length=128)


class Register(Login):
    role: Literal["patient", "donor"]


class Match(Payload):
    area: int = Field(ge=0, le=5)
    group: int = Field(ge=0, le=7)


class Profile(Match):
    available: bool


class Order(Match):
    radius: Literal[5, 10, 25, 50] = 25
    units: int = Field(ge=1, le=20)
    bank: int | None = Field(default=None, ge=0, le=5)


class Supply(Payload):
    index: int = Field(ge=0, le=47)
    quantity: int = Field(ge=1, le=100)


def throttle(request):
    key = "auth:" + request.client.host + ":" + str(int(time.time() / 60))
    n, _ = cache.pipeline().incr(key).expire(key, 65).execute()
    if n > 40:
        raise HTTPException(429, "Try again in one minute.")


def issue(response, uid, c):
    token_id = secrets.token_hex(16)
    token = jwt.encode(
        dict(sub=str(uid), exp=int(time.time()) + 3600, jti=token_id),
        SECRET,
        algorithm="HS256",
    )
    c.execute("DELETE FROM devices WHERE until_time<=now()")
    c.execute("INSERT INTO devices(token,uid) VALUES(%s,%s)", (token_id, uid))
    cache.setex("session:" + token_id, 3600, str(uid))
    response.set_cookie(
        "dohF_session",
        token,
        max_age=3600,
        httponly=True,
        samesite="strict",
        secure=os.getenv("HTTPS") == "1",
    )
    return {"ok": True}


def session(req, connection=None):
    try:
        claims = jwt.decode(
            req.cookies.get("dohF_session", ""),
            SECRET,
            algorithms=["HS256"],
            options={"require": ["sub", "exp", "jti"]},
        )
        if cache.get("session:" + claims["jti"]) == claims["sub"].encode():
            with (nullcontext(connection) if connection is not None else db()) as c:
                if c.execute(
                    "SELECT 1 FROM devices WHERE token=%s AND uid=%s AND until_time>now()",
                    (claims["jti"], int(claims["sub"])),
                ).fetchone():
                    return claims
    except jwt.InvalidTokenError:
        pass
    return None


def account(c, req, *roles):
    token = session(req, c)
    if not token:
        raise HTTPException(401, "Sign in again.")
    u = c.execute(
        "SELECT id,username,role,bank FROM accounts WHERE id=%s", (int(token["sub"]),)
    ).fetchone()
    if not u or (roles and u["role"] not in roles):
        raise HTTPException(403, "Role not permitted.")
    return u


def log(c, u, msg):
    c.execute("INSERT INTO events(actor,message) VALUES(%s,%s)", (u["id"], msg))


@app.get("/api/health")
def health():
    with db() as c:
        c.execute("SELECT 1")
    return {"ok": cache.ping()}


@app.post("/api/register", status_code=201)
def register(body: Register, request: Request, response: Response):
    throttle(request)
    with db() as c:
        u = c.execute(
            "INSERT INTO accounts(username,password_hash,role) VALUES(%s,%s,%s) RETURNING id",
            (body.username, hasher.hash(body.password), body.role),
        ).fetchone()
        return issue(response, u["id"], c)


@app.post("/api/login")
def login(body: Login, request: Request, response: Response):
    throttle(request)
    with db() as c:
        u = c.execute(
            "SELECT id,password_hash FROM accounts WHERE username=%s FOR SHARE",
            (body.username,),
        ).fetchone()
        try:
            hasher.verify(u["password_hash"] if u else dummy, body.password)
        except VerifyMismatchError:
            raise HTTPException(401, "Incorrect username or password.")
        if not u:
            raise HTTPException(401, "Incorrect username or password.")
        return issue(response, u["id"], c)


@app.post("/api/logout")
def logout(request: Request, response: Response):
    token = session(request)
    if token:
        with db() as c:
            c.execute("DELETE FROM devices WHERE token=%s", (token["jti"],))
        cache.delete("session:" + token["jti"])
    response.delete_cookie("dohF_session")
    return {"ok": True}


class Password(Payload):
    password: str = Field(min_length=10, max_length=128)


class Reset(Login):
    code: str = Field(pattern=r"^[0-9a-f]{40}$")


def verify(stored, supplied):
    try:
        hasher.verify(stored or dummy, supplied)
    except VerifyMismatchError:
        raise HTTPException(403, "Invalid credentials or recovery code.")
    if not stored:
        raise HTTPException(403, "Invalid credentials or recovery code.")


@app.post("/api/recovery")
def recovery(body: Password, request: Request):
    throttle(request)
    with db() as c:
        u = account(c, request, "patient", "donor")
        row = c.execute(
            "SELECT password_hash FROM accounts WHERE id=%s FOR UPDATE", (u["id"],)
        ).fetchone()
        verify(row["password_hash"], body.password)
        code = secrets.token_hex(20)
        c.execute(
            "UPDATE accounts SET recovery_hash=%s WHERE id=%s",
            (hasher.hash(code), u["id"]),
        )
        log(c, u, "Replaced single-use recovery code")
    return {"code": code}


@app.post("/api/reset")
def reset(body: Reset, request: Request):
    throttle(request)
    with db() as c:
        u = c.execute(
            "SELECT id,recovery_hash FROM accounts WHERE username=%s AND role IN ('patient','donor') FOR UPDATE",
            (body.username,),
        ).fetchone()
        verify(u and u["recovery_hash"], body.code)
        c.execute(
            "UPDATE accounts SET recovery_hash=NULL,password_hash=%s WHERE id=%s",
            (hasher.hash(body.password), u["id"]),
        )
        c.execute("DELETE FROM devices WHERE uid=%s", (u["id"],))
        log(c, u, "Reset password and revoked all sessions")
    return {"ok": True}


@app.get("/api/devices")
def devices(request: Request):
    with db() as c:
        u = account(c, request)
        return c.execute(
            "SELECT started,until_time,token=%s AS current FROM devices WHERE uid=%s AND until_time>now() ORDER BY started DESC",
            (session(request, c)["jti"], u["id"]),
        ).fetchall()


@app.post("/api/disconnect")
def disconnect(request: Request):
    with db() as c:
        u = account(c, request)
        c.execute(
            "DELETE FROM devices WHERE uid=%s AND token<>%s",
            (u["id"], session(request, c)["jti"]),
        )
        log(c, u, "Revoked other sessions")
    return {"ok": True}


@app.get("/api/benchmarks")
def benchmarks():
    return scoring.REPORT


class Scenario(Payload):
    slot: int = Field(ge=0, le=47)
    stock: int = Field(ge=0, le=999)
    due: int = Field(ge=0, le=999)


@app.post("/api/scenario")
def scenario(payload: Scenario):
    if payload.due > payload.stock:
        raise HTTPException(422, "Expiring units cannot exceed stock.")
    return scoring.scenario(payload.slot, payload.stock, payload.due)


class Trial(Payload):
    km: float = Field(ge=0, le=18)
    accepted: int = Field(ge=0, le=100)
    missed: int = Field(ge=0, le=100)
    days: int = Field(ge=0, le=90)


@app.post("/api/explain")
def explain(payload: Trial):
    return scoring.scores([payload.model_dump()])[0]


@app.get("/api/state")
def state(request: Request, area: int = 0, radius: int = 25):
    if area not in range(6) or radius not in (5, 10, 25, 50):
        raise HTTPException(422, "Invalid search area or radius.")
    with db() as c:
        out = dict(
            stock=[
                x["units"]
                for x in c.execute("SELECT units FROM inventory ORDER BY slot")
            ],
            user=None,
            profile=None,
            requests=[],
            events=[],
        )
        # Only public, static centre coordinates are cached, never stock or profiles.
        key = f"doh:areas:v1:{area}:{radius}"
        try:
            nearby = cache.get(key)
        except redis.RedisError:
            nearby = None
        if nearby:
            out["nearby"] = json.loads(nearby)
        else:
            out["nearby"] = c.execute(
                """SELECT b.id AS bank,ST_Y(b.bank_point::geometry) AS lat,ST_X(b.bank_point::geometry) AS lon,
                ST_Distance(a.centre,b.bank_point)/1000 AS km FROM areas a CROSS JOIN areas b
                WHERE a.id=%s AND ST_DWithin(a.centre,b.bank_point,%s) ORDER BY km""",
                (area, radius * 1000),
            ).fetchall()
            try:
                cache.setex(key, 300, json.dumps(out["nearby"]))
            except redis.RedisError:
                pass
        out["plans"] = public_plan(tuple(out["stock"]))
        if not session(request, c):
            return out
        u = out["user"] = account(c, request)
        uid = u["id"]
        out["notices"] = c.execute(
            "SELECT id,message,created,seen FROM notices WHERE recipient=%s ORDER BY id DESC LIMIT 50",
            (uid,),
        ).fetchall()
        out["profile"] = c.execute(
            'SELECT area,blood AS "group",available FROM profiles WHERE account_id=%s',
            (uid,),
        ).fetchone()
        clause, params = {
            "patient": ("owner=%s", (uid,)),
            "hospital": ("bank=%s", (u["bank"],)),
            "admin": ("TRUE", ()),
            "donor": (
                "donor=%s OR id IN (SELECT rid FROM nearby_matches WHERE uid=%s)",
                (uid, uid),
            ),
        }[u["role"]]
        out["requests"] = c.execute(
            'SELECT id,area,blood AS "group",bank,units,status,created,expires,radius FROM requests WHERE '
            + clause
            + " ORDER BY id DESC LIMIT 200",
            params,
        ).fetchall()
        if u["role"] == "donor":
            distances = {
                x["rid"]: x["km"]
                for x in c.execute(
                    "SELECT rid,km FROM nearby_matches WHERE uid=%s ORDER BY km", (uid,)
                )
            }
            for r in out["requests"]:
                r["km"] = distances.get(r["id"])
            out["requests"].sort(key=lambda r: distances.get(r["id"], float("inf")))
        scoring.attach(c, u, out["requests"])
        out["events"] = c.execute(
            "SELECT actor,message,time FROM events WHERE actor=%s OR %s ORDER BY id DESC LIMIT 25",
            (uid, u["role"] == "admin"),
        ).fetchall()
        if u["role"] == "admin":
            out["overview"] = ops.overview(c)
            out["counts"] = c.execute(
                "SELECT role,count(*) AS total FROM accounts GROUP BY role ORDER BY role"
            ).fetchall()
        return out


@app.post("/api/profile")
def profile(body: Profile, request: Request):
    with db() as c:
        u = account(c, request, "donor")
        c.execute(
            "INSERT INTO profiles(account_id,area,blood,available) VALUES(%s,%s,%s,%s) ON CONFLICT(account_id) DO UPDATE SET area=excluded.area,blood=excluded.blood,available=excluded.available,updated=now()",
            (u["id"], body.area, body.group, body.available),
        )
        log(c, u, "Updated donor availability")
    return {"ok": True}


@app.post("/api/stock")
def restock(body: Supply, request: Request):
    with db() as c:
        u = account(c, request, "hospital", "admin")
        if u["role"] == "hospital" and u["bank"] != body.index // 8:
            raise HTTPException(403, "Different centre.")
        if not c.execute(
            "UPDATE inventory SET units=units+%s WHERE slot=%s AND units+held+%s<=999",
            (body.quantity, body.index, body.quantity),
        ).rowcount:
            raise HTTPException(409, "Stock limit exceeded.")
        log(c, u, f"Added {body.quantity} units to slot {body.index}")
    return {"ok": True}


@app.post("/api/requests", status_code=201)
def create(body: Order, request: Request):
    with db() as c:
        u = account(c, request, "patient")
        status = "Pending"
        if body.bank is not None:
            status = "Reserved"
            if not c.execute(
                "SELECT 1 FROM areas a,areas b WHERE a.id=%s AND b.id=%s AND ST_DWithin(a.centre,b.bank_point,%s)",
                (body.area, body.bank, body.radius * 1000),
            ).fetchone():
                raise HTTPException(409, "Bank outside search radius.")
            if not c.execute(
                "UPDATE inventory SET units=units-%s,held=held+%s WHERE slot=%s AND units>=%s",
                (body.units, body.units, body.bank * 8 + body.group, body.units),
            ).rowcount:
                raise HTTPException(409, "Insufficient stock.")
        row = c.execute(
            "INSERT INTO requests(owner,area,blood,bank,units,status,radius,expires) VALUES(%s,%s,%s,%s,%s,%s,%s,now()+interval '30 minutes') RETURNING *",
            (
                u["id"],
                body.area,
                body.group,
                body.bank,
                body.units,
                status,
                body.radius,
            ),
        ).fetchone()
        log(c, u, f"Opened request #{row['id']}")
        jobs.alert(c, row, status)
    return {"id": row["id"]}


@app.post("/api/requests/{rid}/{action}")
def transition(rid: int, action: Literal["reply", "cancel", "close"], request: Request):
    with db() as c:
        u = account(c, request)
        r = c.execute(
            "SELECT * FROM requests WHERE id=%s FOR UPDATE", (rid,)
        ).fetchone()
        if not r:
            raise HTTPException(404, "Unknown request.")
        if r["status"] == "Expired" or (
            r["expires"]
            and c.execute(
                "SELECT clock_timestamp()>=%s AS due", (r["expires"],)
            ).fetchone()["due"]
            and r["status"] in ("Pending", "Reserved")
        ):
            raise HTTPException(409, "Request expired.")
        donor = r["donor"]
        if action == "reply":
            if (
                u["role"] != "donor"
                or not c.execute(
                    "SELECT 1 FROM profiles WHERE account_id=%s AND available AND blood=%s FOR UPDATE",
                    (u["id"], r["blood"]),
                ).fetchone()
            ):
                raise HTTPException(403, "Matching available donor required.")
            if r["status"] != "Pending":
                raise HTTPException(409, "No longer pending.")
            if not c.execute(
                "SELECT 1 FROM nearby_matches WHERE uid=%s AND rid=%s", (u["id"], rid)
            ).fetchone():
                raise HTTPException(403, "Outside request radius.")
            donor = u["id"]
            status = "Accepted"
        else:
            if not (
                u["id"] == r["owner"]
                or u["role"] == "admin"
                or (u["role"] == "hospital" and u["bank"] == r["bank"])
            ):
                raise HTTPException(403, "Access denied.")
            if r["status"] in ("Cancelled", "Closed") or (
                r["status"] == "Pending" and action == "close"
            ):
                raise HTTPException(409, "Invalid transition.")
            status = "Cancelled" if action == "cancel" else "Closed"
            if r["bank"] is not None:
                c.execute(
                    "UPDATE inventory SET held=held-%s,units=units+%s WHERE slot=%s",
                    (
                        r["units"],
                        r["units"] if action == "cancel" else 0,
                        r["bank"] * 8 + r["blood"],
                    ),
                )
        c.execute(
            "UPDATE requests SET status=%s,donor=%s WHERE id=%s", (status, donor, rid)
        )
        jobs.alert(c, {**r, "donor": donor}, status)
        log(c, u, f"{status} request #{rid}")
    return {"status": status}


@app.post("/api/read/{through}")
def mark_read(through: int, request: Request):
    with db() as c:
        u = account(c, request)
        c.execute(
            "UPDATE notices SET seen=true WHERE recipient=%s AND id<=%s",
            (u["id"], through),
        )
    return {"ok": True}


@app.websocket("/api/live")
async def live(ws: WebSocket):
    # Publish invalidations only. Cookies and role checks apply on the subsequent state fetch.
    if ws.headers.get("origin") not in (
        "http://" + ws.headers["host"],
        "https://" + ws.headers["host"],
    ):
        await ws.close(code=1008)
        return
    await ws.accept()
    async with Redis.from_url(os.environ["REDIS_URL"]) as client:
        async with client.pubsub() as sub:
            await sub.subscribe("doh:flagship")
            try:
                while True:
                    message = await sub.get_message(timeout=15)
                    await ws.send_text("refresh" if message else "pulse")
            except (WebSocketDisconnect, RuntimeError, OSError):
                return


class Question(Payload):
    question: str = Field(min_length=2, max_length=350)


def chat_key(req, response):
    # Chat history is restricted to one browser plus one login session.
    sid = req.cookies.get("guideF", "")
    if not re.fullmatch("[a-f0-9]{48}", sid):
        sid = secrets.token_hex(24)
    response.set_cookie(
        "guideF",
        sid,
        max_age=1800,
        httponly=True,
        samesite="strict",
        secure=os.getenv("HTTPS") == "1",
    )
    user = session(req)
    return "guide:" + sid + ":" + (user["jti"] if user else "guest")


@app.get("/api/guide")
def history(request: Request, response: Response):
    key = chat_key(request, response)
    records = [json.loads(row) for row in cache.lrange(key, 0, -1)]
    return {
        "history": records,
        "translations": [d["translations"] for d in DOCS if "translations" in d],
        "unseen": json.loads((ROOT / "rag/unseen.json").read_text()),
        "metrics": json.loads((ROOT / "rag/evaluation.json").read_text()),
    }


@app.post("/api/guide/clear")
def erase(request: Request, response: Response):
    cache.delete(chat_key(request, response))
    return {"ok": True}


@app.post("/api/guide")
def guide(body: Question, request: Request, response: Response):
    key = chat_key(request, response)
    minute = "limit:" + key + ":" + str(int(time.time() / 60))
    count, _ = cache.pipeline().incr(minute).expire(minute, 65).execute()
    if count > 15:
        raise HTTPException(429, "Pause for a minute before asking more questions.")
    text = " ".join(body.question.split())
    if len(text) < 2:
        raise HTTPException(422, "Type a donation question.")
    if re.search(r"@|(?:\d[\s().+-]*){7}", text):
        raise HTTPException(422, "Remove phone numbers and contact details first.")
    last = cache.lindex(key, -1)
    refs = json.loads(last)["sources"] if last else []
    result = guide_answer(text, refs[0]["id"] if refs else None)
    ops.replies.labels(result["mode"]).inc()
    row = dict(question=text, **result)
    # Do not retain messages redirected for safety or personal advice.
    if row["sources"]:
        cache.pipeline().rpush(key, json.dumps(row)).ltrim(key, -6, -1).expire(
            key, 1800
        ).execute()
    return row


if os.getenv("SERVE_WEB") == "1":
    app.mount("/", StaticFiles(directory=ROOT.parent / "web", html=True))
