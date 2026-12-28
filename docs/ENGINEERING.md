# Engineering handoff · 28 December 2026

## What runs where

The public site is a coordination pilot. It cannot verify a real blood supply. The local Docker application uses simulated data. No FastAPI or machine-learning service runs on the public Netlify site.

```mermaid
flowchart LR
  Browser --> Netlify
  Netlify -->|same origin device route| Gateway[Supabase Edge gateway]
  Gateway -->|scoped RPC| DB[(PostgreSQL)]
  Gateway --> Push[Notification function]
  Push --> DB
  Staff -->|password and TOTP| Auth[Supabase Auth]
  Auth -->|short session and centre access| Review[Review RPC]
  Review --> DB
  subgraph Local simulator
    Nginx --> FastAPI
    FastAPI --> PostGIS
    FastAPI --> Redis
    FastAPI --> Models[XGBoost and retrieval]
    Worker --> PostGIS
    Worker --> Redis
    Prometheus --> FastAPI
    Grafana --> Prometheus
  end
```

## Verified results and limits

| Check | Observation |
|---|---|
| Live public service | Deployed bundle checked. A paused fictional donor was created, read, other-device revocation requested, then deleted through the same-origin proxy. Cookie cleared. No donor outreach. |
| SQL rollback fixtures | Assigned staff with a synthetic second-factor session could record a visit. Unverified access and a revoked donor credential were refused. |
| API regression | 23 passing tests, 87% statement coverage across api. First run before controls had 20 tests and 83%. |
| Accessibility | axe-core reported no violations for the selected WCAG A/AA tags on the home, request, registration and staff entry states at 375 and 1280 px. This is a limited automated sample. |
| Browser checks | Home, mock donor inbox, staff factor challenge, templates, manual sharing, private drafts, worker installation and Hindi/Bengali entry flows passed locally. |
| Local restore | pg_dump and pg_restore into a separate database passed stock, notice and view checks. Cloud disaster recovery is untested. |
| Dependency checks | PyJWT upgraded to 2.15.1. Direct requirements audit passed. npm audit reported zero known vulnerabilities. This excludes a full transitive Python, image and infrastructure audit. |

Docker was unavailable in the build workspace. API tests and benchmarks used isolated PostgreSQL 16 and Redis 6. A temporary test copy used PostgreSQL point columns and a spherical SQL distance formula in place of PostGIS. The source and CI retain PostGIS. Do not infer PostGIS parity from those local runs. The committed GitHub workflow has not run on a remote runner.

### Performance

One local measurement per variant, 500 reads of /api/state from 20 simultaneous clients, 25 reads each, rotating across six areas after warming the cache. No external load test was performed.

| Variant | Errors | Median ms | p95 ms |
|---|---:|---:|---:|
| Before pooling | 0 | 246.43 | 782.51 |
| Bounded pool and cached plan calculations | 0 | 223.73 | 560.94 |

The second result misses the 500 ms target. Do not describe this as 500 concurrent users. Each request still reads live inventory. Cached plans use all unit counts as a key. Redis caches public location results for five minutes. The worker retries a failed refresh with capped backoff. The flag for a missed refresh is process-local. Durable notices live in PostgreSQL. Browser push is still best effort.

An additional local run was blocked by automatic review after an unexpected connection to a Microsoft telemetry endpoint. Its payload was not verified. The experimental response change was reverted. ONNX Runtime telemetry is now explicitly disabled before model session creation and MLflow telemetry is disabled in the tracking image. These final configuration changes were statically checked only. Validate egress in a controlled network before processing any private records.

### AI evaluation

- 500 synthetic lists of 24 candidates each. Precision@5 rose from 0.4192 for nearest first to 0.5336 for the trained response tree. NDCG@5 rose from 0.451 to 0.582. The simulator assumes the same general response patterns as training. This does not predict real donor behaviour.
- 48 simulated weekly series with a rolling last 13 weeks held out. Ridge MAE was 3.885 units across 624 forecasts, four-week mean 3.926, gradient boosting 3.942, random forest 3.977 and prior-year seasonal baseline 5.200. These experimental models were not promoted.
- The author-written challenge uses 88 English topic prompts and 12 refusal prompts. Recall@3 was 86/88 and MRR@8 was 0.949. The first cited topic was correct on 65/88, with 20 abstentions or redirects and three other topics cited. All 12 refusal prompts returned no sources. Verbatim consistency measures correspondence to stored summaries only. No independent clinical or external validation. See api/rag/challenge.json for misses. No tuning on this set.
- MLflow tracking reads the extra JSON reports on a new tracking image build. That image was not run in this workspace.

## Reproduce on a Mac

Use an isolated clone and a fresh Compose project with synthetic records only. The database tests deliberately mutate their database. Do not point them at an existing pilot or personal local installation. The CI workflow provisions its own services. Use a controlled network with outbound telemetry blocked before model runs.

```bash
DOH_LITE=1 bash start.sh --fresh
docker compose exec -T db bash < scripts/restore-check.sh
python3.12 -m venv .venv
source .venv/bin/activate
pip install httpx playwright
python scripts/load_local.py
npm ci --prefix cloud
playwright install chromium
bash scripts/browser-check.sh
```

On the Linux API image run python -m ml.challenge from the repository root with the repository mounted, or use CI. For python -m ml.compare install ml/requirements.txt as well. The package includes the reports for offline inspection. Use docker compose --profile ops up -d for local metrics. Prometheus rules detect worker stalls and elevated server errors. There is no external paging integration. CI publication is disabled unless PUBLISH_DEMO is explicitly enabled.

## Release decision

The free pilot can be demonstrated with fictional data. Remaining gates include a real PostGIS CI run, tested device delivery and TOTP onboarding, independent privacy and security review, documented moderation coverage, user trials and written institutional participation. See PILOT.md.
