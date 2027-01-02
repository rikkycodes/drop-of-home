# Drop of Hope

[Live pilot](https://drop-of-hope-india.netlify.app/) · [Practice without an account](https://drop-of-hope-india.netlify.app/sandbox.html) · [Architecture and benchmarks](docs/ENGINEERING.md) · [Database diagram](docs/SCHEMA.md) · [Security](SECURITY.md)

A family looking for blood can divide calls to centres, share a time-limited request and track offers. Donors choose their area, travel radius and availability. A centre reviewer can record confirmed supply separately from offers.

**Pilot only.** Use fictional details. For real needs, contact a hospital or blood centre directly. The website cannot guarantee availability.

![Drop of Hope homepage with request and donor registration options](docs/desktop.webp)

<details>
<summary>Mobile preview</summary>

<img src="docs/mobile.webp" width="320" alt="Phone layout of the request and registration entry points">

</details>

## Engineering highlights

- **Public site** — Supabase and PostgreSQL match opt-in requests in five cities. Staff review requires a second factor and a centre assignment.
- **Local simulator** — FastAPI, PostGIS and Redis coordinate simulated inventory and notifications. XGBoost and a retrieval assistant run locally.
- **Measured results** — 23 local tests passed with 87% API statement coverage using a distance substitute for PostGIS. The guide retrieved the intended topic in the top three for 86 of 88 authored questions. The first source matched on 65 of 88. See [evaluation limits](docs/ENGINEERING.md).

[Model card](MODEL_CARD.md) · [Pilot protocol](docs/PILOT.md) · [Contributing](CONTRIBUTING.md)

## Preview the current web edition on macOS

The download includes a built connected directory. For a Git clone, build it first using [the cloud instructions](cloud/README.md). From the extracted folder run `python3 -m http.server 8088 --bind 127.0.0.1 --directory connected` and visit http://127.0.0.1:8088/sandbox.html for practice. Account creation is restricted to the public site. Keep the old project and its private data separate. To rebuild the web edition see cloud/README.md. Edit cloud/ui for the public interface.

## Two ways to explore the project

| Capability | Live Netlify demo | Full local stack |
| --- | --- | --- |
| Locations | 30 simulated centres in five cities | Six Kolkata centres |
| Requests | Supabase Auth, patient and donor roles, shared requests | Four roles, persistent records and live updates |
| Search | PostGIS and shared simulated stock | PostGIS geography, transactions and expiry worker |
| Model lab | Browser execution of exported trees | Python, XGBoost, SHAP and Ridge |
| Guide | Keyword search and translated FAQs | Hybrid retrieval, reranking and optional Ollama |
| Operations | Private notifications and shared stock updates | Admin charts, logs, session controls and monitoring |

The online app uses a separate Supabase project. [Cloud setup and limits](cloud/README.md) · [Practice without an account](https://drop-of-hope-india.netlify.app/sandbox.html)

## Run on your Mac

Use Docker Desktop with Compose v2+ and Python 3. Extract the ZIP, open the new drop-of-hope-flagship folder in VS Code and run the following from that folder.

```bash
bash start.sh
```

For a one-time copy, keep the previous dropofhomev6-db-1 and dropofhomev6-api-1 containers running on the first start. This is the default for a standard V6 installation. If they are stopped, run docker compose up -d from the old folder first. No need to activate a virtual environment. If you do not want to copy an existing installation, choose bash start.sh --fresh on the very first run instead. The mode is recorded in .env and subsequent launches reuse it.

Open http://localhost:3007 and sign in again. Your previous project remains available at http://localhost:3006. The two databases are independent after the snapshot. Later changes in one will not appear in the other. The old app can be stopped after import. Continue developing from this folder.

- API documentation at http://localhost:8007/docs and health at http://localhost:8007/api/health
- PostgreSQL 17 with PostGIS, localhost port 5437. Redis, port 6387.
- Check services with docker compose ps and inspect errors with docker compose logs --tail=70 api db
- Stop Flagship with docker compose --profile ai --profile ops down. Keep the named volume. Restart with bash start.sh.
- Staff usernames are admin and hospital. Use the respective ADMIN_PASS and HOSPITAL_PASS entries from your local .env file. Do not share .env or the private snapshot .v6-snapshot.dump. They are excluded from Git.
- Import reads a consistent logical snapshot of the standard V6 schema, using pg_dump and pg_restore into a new Flagship volume. Sign-in sessions are separate. The source project is never updated. Custom database changes may need manual migration. An import failure stops startup. Do not remove your old data.

## Account controls and operations

Sign in as a demo donor or patient. Open Account → Security. Generate a recovery code with the current password and store it privately. Generating a replacement invalidates the previous code. Sign in → Forgot password accepts a single-use code and signs out every device. There is no email service. Users who never generated a code cannot reset a forgotten password this way. Staff accounts use the private credentials from the initial setup.

Admin → Dashboard shows seven days of request volume, stock by centre and candidate distance drift. The chart counts all statuses. The activity log records mutations and security changes. The drift gauge updates when the admin loads state. It is a snapshot, with −1 indicating too few pairs. Only scheduled or automatic refreshes while signed in as admin refresh that gauge.

The default startup includes the following local services. Docker image downloads can take several minutes and several GB on first launch. The main app can start while the optional services download.

| Service | URL | Purpose |
| --- | --- | --- |
| Grafana | http://localhost:3017/d/home | Use admin and GRAFANA_PASS from .env |
| Prometheus | http://localhost:9097 | API counters, latency, guide modes, distance drift |
| MLflow | http://localhost:5017 | Versioned snapshot of models, reports and retrieval metrics |

MLflow logs one completed run per distinct bundle hash. Retrain using MODEL_CARD.md, run the evaluation below, then rebuild with bash start.sh to record the changed snapshot. This tracks exported bundles rather than auto-promoting a model. To skip monitoring on first launch run `DOH_OPS=0 bash start.sh`. Use `DOH_LITE=1 bash start.sh` to start just the core services. Environment flags skip startup and do not stop existing containers. None of the optional services should be exposed to the internet.

## Ask AI

Visit http://localhost:3007/#guide. Try “What is apheresis?” followed by “Which page?” Then try “What are the minimum age and weight rules for whole blood donors?” Check the page numbers against the PDFs. Some browsers download the PDF, in which case jump to the displayed PDF page manually.

The first launch downloads Docker images and Qwen2.5 0.5B into a named Ollama volume. Questions stay on the local stack. Opening a source contacts its publisher. No paid inference API or access token is needed. To skip the Ollama startup and download, use `DOH_LITE=1 bash start.sh`. If Ollama was already running, stop it with `docker compose --profile ai stop ollama` to demonstrate the extractive fallback.

### How the guide works

1. PyMuPDF checks each manually selected section against its page anchor. Search covers 22 short PDF summaries and eight simulator handbook entries. The question library also includes six paired Hindi and Bengali FAQs. Other free-text questions in those scripts are declined. The 2007 guide supplies background and event planning material. Check current guidance directly with a blood centre.
2. A quantized MiniLM sentence encoder runs through ONNX Runtime with mean pooling and normalized vectors. FAISS cosine search and BM25 contribute up to ten results each. Reciprocal rank fusion uses k = 60. A MiniLM cross-encoder reranks the top eight.
3. Only the top three candidates can pass keyword, cosine and relevance thresholds. Qwen generates a constrained list of passage IDs. The server checks those IDs and displays the chosen summaries unchanged. A missing model, timeout or invalid selection falls back to the first accepted summary. A compound question may receive a partial answer.
4. Rule-based redirects cover emergency and personal questions. They can miss unusual wording. Use fictional examples only. This is an educational simulator. Never use it to decide eligibility or locate emergency blood.
5. GET /api/guide returns history and metrics. POST /api/guide accepts a question field. POST /api/guide/clear removes this session's history. Use X-Demo set to 1 for both POST requests. Redis stores up to six sourced pairs per browser and login for 30 minutes after the last sourced response. Short follow-ups reuse the last topic. Redirects and refusals are omitted. Clear chat before leaving a shared browser.

### Reproduce the retrieval checks

Use a Python 3.12 virtual environment with requirements.txt installed. Run `python -m api.rag.evaluate`. This writes api/rag/evaluation.json. Rebuild the API with `docker compose up -d --build api` to serve revised scores. Recall@3 checks whether the expected topic appears in the first three reranked results. MRR@8 averages its reciprocal rank, counting misses as zero. Answer match and text consistency check the extractive fallback against indexed IDs and text. The 22 development questions informed tuning. A separate set of 16 English paraphrases was held out. On that set retrieval put the expected topic first in 16/16, but the answer filter accepted only 14/16. Two were declined. Inspect api/rag/unseen.json and api/rag/unseen.tsv. These questions are author-written, not externally validated. These checks provide no independent estimate of factual faithfulness, clinical accuracy or performance on unseen queries.

To rebuild the index, install PyMuPDF 1.26.6 separately. Download the two PDFs linked in api/rag/ingest.py as donors.pdf and voluntary.pdf in a separate directory. Run `python api/rag/ingest.py /path/to/pdfs`. Review changed pages and summaries manually if an anchor fails. Model provenance and licence details are in api/rag/SOURCES.md.

## Demonstrate the workflow

1. Search Salt Lake with A+ and 5 km, then 25 km. Sort by stock or distance. Selecting a marker highlights its card. Use diagram switches to the offline schematic. Distances are straight-line distances between simulated sites and approximate neighbourhood centres.
2. Use my location asks the browser for permission. Coordinates are compared locally against six Kolkata areas. If none is within 25 km select an area manually. Choose Search blood after editing. Only the selected area ID goes to the API. The browser contacts OpenStreetMap for the visible map tiles and shares the usual web request information, including the viewed tile area. Street tiles require internet and are subject to the [tile policy](https://operations.osmfoundation.org/policies/tiles/). No prefetch or offline tile cache is included.
3. Register a patient and choose Create donor request for B+ near Salt Lake. Use a separate private window for a donor. Set the donor profile to Salt Lake, B+ and available. Check Activity. Accept the request and watch the patient dashboard update. No telephone, email, push or real-world dispatch occurs.
4. For bank reservations, cancellation releases stock and closing consumes stock. New pending and reserved requests expire after 30 minutes. Accepted requests and imported records have no automatic expiry. When the server restarts, the worker catches up on overdue holds.
5. The hospital account can add stock at Lakeview. Admin can manage all six locations. Watch the patient search results change from a second window. Hidden tabs resync when focused. Editing dialogs defer automatic UI refresh.

## Flagship interview walkthrough

1. Open Model lab. Compare logistic regression and XGBoost on Repeat donation, then switch to Donor response. Explain why these are different prediction targets and why comparing AUC across them would be misleading.
2. Try Explain score. Change only distance or days since profile edit. Red contributions lower log-odds and green contributions raise them. All probabilities are illustrative.
3. Open Inventory and try Test stock & expiry. Keep the stock fixed and vary only the expiring quantity. The expiry score changes independently of shortage risk. No stock is written by the simulator.
4. While a donor request is pending, open the donor dashboard in a separate browser profile. Expand Why this match. Under admin, expand Ranked donor accounts. Patients see only counts. Every matching account can reply regardless of model score.
5. In the API docs inspect GET /api/benchmarks, POST /api/explain and POST /api/scenario. Use the X-Demo header for POST, as in the web client.

## Technical walkthrough

- Nginx proxies HTTP and WebSockets. FastAPI validates roles from PostgreSQL. Sessions use signed HttpOnly cookies and a one-hour Redis session. All POST operations require X-Demo set to 1. Rate limits are shared behind the local proxy.
- api/schema.sql sets up V2 tables. api/spatial.sql adds a GiST index, geography points, lifecycle fields, a matching view and per-account notices. ST_DWithin enforces radius at discovery and mutation. The database filters on availability, blood group and radius before any ranking. This rule is a simulation, not a clinical compatibility decision.
- A background task runs about every 3 seconds. It locks due requests with FOR UPDATE SKIP LOCKED and releases held units in the same transaction. Uniqueness on recipient, request and kind suppresses duplicate notifications. The UI shows the latest 50 notices. A donor accepting a request indicates a response only.
- Redis Pub/Sub relays invalidations to /api/live. No user data is sent over the socket. Clients re-fetch role-filtered state, reconnect on disconnect and reconcile every 30 seconds. This is a small local deployment with one subscription per connection. A production deployment would need scoped subscriptions, load testing, an outbox for guaranteed event delivery, trusted HTTPS, staff onboarding, privacy review and authorised data.
- XGBoost and Ridge inference run inside FastAPI. Model weights are included. No training or API keys are needed to launch. See [the model card](MODEL_CARD.md) for validation and limitations.
- Leaflet 1.9.4 and Manrope are bundled with their licences. Street data © OpenStreetMap contributors. The map is for interactive, low-volume use.

## Verification

The CI workflow creates a clean Flagship environment. Follow .github/workflows/check.yml only in a disposable test database because tests create users, change inventory and force expiry. The API suite runs with python -m unittest -v tests.test_api tests.test_guide tests.test_flagship. The browser suite uses Playwright and deliberately blocks external tiles while testing marker selection and the fallback diagram. Role-based demos require separate browser profiles or private windows to avoid sharing a session.

## Publish from a clean release

The included browser demo is already deployed. For a first GitHub push from an extracted ZIP, run `bash scripts/github.sh` for a private repo or `bash scripts/github.sh --public` for a public repo. This uses GitHub CLI and the release file allowlist. It refuses to replace an existing origin. Never upload the entire working folder after running Docker. Keep credentials, databases and snapshots private.

To build the standalone practice demo from source on Linux use Python 3.12 with requirements.txt and run `python scripts/public.py`. It regenerates dist. On macOS with Docker running, use `bash scripts/build-demo.sh`. Serve with `python3 -m http.server 17700 --directory dist`. Open http://localhost:17700. Use cloud/build.py after this step for the connected deployment. Deploy only connected/ to the primary site. For a browser test install Playwright and Chromium and run `python tests/public.py` while that server runs.

GitHub Actions starts a clean stack, runs the tests, evaluates retrieval and builds the connected artifact. Deployment is disabled by default. To enable publishing after tests pass on main, set repository variable PUBLISH_DEMO to yes and configure production environment secrets NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN. Use a dedicated token and review hosting and CI quotas before enabling. No credentials ship with this release.


## Follow a request

```mermaid
flowchart TD
  A[Family creates a temporary request] --> B[Supabase and PostgreSQL]
  B --> C[Eligible opt-in matches]
  C --> D[Donor offers]
  B --> E[Centre review]
  E --> F[Confirmed supply]
```

A donor offer and a centre confirmation answer different questions. In the [practice demo](https://drop-of-hope-india.netlify.app/sandbox.html), follow a fictional request and look for those two states. For the matching rules, start with the [schema](docs/SCHEMA.md). For the separate local simulator and its test results, see [engineering notes](docs/ENGINEERING.md).
