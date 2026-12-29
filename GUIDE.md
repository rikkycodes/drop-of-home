# Portfolio walkthrough

[Try the live simulator](https://drop-of-hope-india.netlify.app/) · [Read the model card](MODEL_CARD.md)

## A two-minute demo

1. Start on Find blood. Change the radius from 5 km to 25 km. Reserve two B+ units and show how a cancellation restores availability. Shared account requests persist. Practice mode resets on reload.
2. In Inventory pick a centre and change the expiring units while keeping stock fixed. The forecast and shortage inputs stay constant. Explain why a shortage and a loss from expiry are different risks.
3. Open Model lab. Change distance only. The score is the logistic transform of the baseline plus three feature contributions. A score has no role in clinical eligibility.
4. In Ask AI, try “What is apheresis?” and open the page citation. Choose the Bengali FAQ for the same topic. The deployed version matches keywords and presets. Run the Docker version to demonstrate neural retrieval, session history and Ollama.
5. On localhost, open a private window as a donor, set availability and accept a pending request from the patient window. Show the patient dashboard updating without reload. Use the admin account to compare request volume and free versus held stock.

## Architecture

```mermaid
flowchart LR
  B[Browser] --> N[Nginx]
  N --> A[FastAPI]
  A --> P[(PostgreSQL and PostGIS)]
  A --> R[(Redis)]
  A --> M[ONNX and FAISS]
  M --> Q[Ollama]
  A --> X[XGBoost and Ridge]
  A --> W[WebSocket notifications]
  W --> B
  T[Prometheus] --> A
  G[Grafana] --> T
  H[Offline training] --> X
  H --> L[MLflow artifacts]
```

The public simulator is separately built from the same UI and model artifacts. Supabase provides cloud identity, inventory and request state. Practice mode keeps changes in one tab. It runs the exported decision trees in JavaScript, computes exact contributions over subsets of the three donor features and uses precomputed demand forecasts. Practice mode uses approximate distances. The cloud and Docker stacks use PostGIS.

## Interview questions

**What happens when two users reserve the last available units?** The mutation checks inventory inside a database transaction. A failed operation rolls back. The API tests include a concurrent reservation case. A Redis refresh tells clients to fetch authorised state after the mutation.

**How are expired holds released?** The worker locks due requests with SKIP LOCKED. It restores reserved stock and records the transition in the same transaction. In a multi-instance design I would use a durable outbox for downstream notifications.

**Why use both BM25 and embeddings?** BM25 captures exact terms. Dense retrieval helps with paraphrases. Reciprocal rank fusion combines ranks before a cross-encoder scores pairs. A separate threshold can still decline a relevant result.

**Did XGBoost beat the baseline?** On 4,000 synthetic response examples it achieved 0.7391 ROC-AUC versus 0.7388 for logistic regression. That difference is too small to claim meaningful superiority. Logistic regression also scored better on the separate public repeat-donation benchmark. Compare calibration and operational cost before picking a model.

**What is monitored?** Population stability index compares current candidate distances to four equal-probability bins in the synthetic uniform training distribution. At least 30 active pairs are required. A high value can reflect geography and selection rules. It cannot prove that model accuracy has fallen.

**How would you extend evaluation?** Collect independently labelled questions including unseen phrases, irrelevant topics and mixed languages. Measure coverage and incorrect acceptance separately. Have qualified reviewers check every medical summary against current official guidance. The present project has no clinical validation.

## Resume bullets

- Built and deployed a browser-based blood supply simulator with a full local FastAPI stack, PostgreSQL/PostGIS spatial matching, transactional reservations and Redis-backed WebSocket updates.
- Trained and compared response and inventory models on simulated data, explained XGBoost predictions with feature contributions and evaluated seven-day demand forecasts on 576 held-out examples.
- Combined BM25, FAISS, reciprocal rank fusion and a cross-encoder in a local retrieval assistant. On 16 held-out English questions the answer filter returned 14 expected topics and abstained twice.

Use these only after you can explain the implementation, reproduce the results and describe your own contribution. Simulated operational outcomes are not real patient impact.
