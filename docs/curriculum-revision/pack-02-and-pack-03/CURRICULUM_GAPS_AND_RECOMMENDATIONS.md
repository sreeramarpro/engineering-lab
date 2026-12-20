# Curriculum Gaps, Pacing Feasibility & Recommendations

This document provides an honest academic evaluation of schedule feasibility, platform/tooling gaps, and architectural recommendations for **Pack 02** and **Pack 03**.

---

## 1. Honest Evaluation of the 2-Month Schedule per Pack

| Pack | Books | Book Hours | Project Integration | Total Hours | Required Pace for 8.5 Weeks | Verdict |
|---|---:|---:|---:|---:|---:|---|
| **Pack 02** | 5 Books | 86h | 20h | **106h** | **~12.5 hrs/week** | **Feasible for dedicated learners (12–15 hrs/wk); tight for <10 hrs/wk** |
| **Pack 03** | 4 Books | 78h | 22h | **100h** | **~11.8 hrs/week** | **Feasible for dedicated learners (12–15 hrs/wk); tight for <10 hrs/wk** |

### Assessment & Trade-Offs
- **Why we did NOT cut mandatory topics:** Silently dropping `EXPLAIN ANALYZE`, SCD Type 2, OAuth 2.0, Parquet internals, or data lineage to force a 50-hour "2-month" schedule would leave learners unprepared for actual Data Engineering interviews and production work.
- **Pacing Risk:** A learner studying **6–8 hours/week** (typical alongside a heavy university semester or full-time job) will need **13–15 weeks** per Pack, not 8.5 weeks.
- **Recommendation:** Publish the **2-month (8.5–9 week)** schedule explicitly alongside a **12–15 hours/week** commitment expectation, and offer an official **10–12 week Extended Pacing Track** in each Pack's `learningPath` metadata.

---

## 2. Identified Curriculum & Platform Gaps

### Gap 1: Browser Runtime vs. Local PostgreSQL / FastAPI / Parquet Execution
- **Issue:** Engineering Lab's browser runtime uses **Pyodide** (Python in WebAssembly) and browser-local storage. Pyodide cannot run a real PostgreSQL server (`EXPLAIN ANALYZE`, MVCC locking across two sessions, `pg_dump`), `uvicorn` TCP sockets, or native C++ `pyarrow` Parquet benchmarks identically to Linux.
- **Recommendation:**
  - Use **browser Pyodide + SQLite/DuckDB-WASM** only for Book 2.1 (`sql-foundations`) syntax drills and conceptual Python contract tests.
  - Designate **`wsl-local` (Ubuntu 24.04 on WSL2 with PostgreSQL 16+ and Python 3.12+ venv)** as the primary execution environment for Books 2.3, 2.4, 2.5, and all of Pack 03, mirroring the proven `wsl-local` lab pattern from *Linux Engineering Fundamentals*.
  - Provide a reproducible `docker-compose.yml` or native `apt` PostgreSQL + local MinIO/filesystem-adapter setup guide in Pack 02/03 onboarding without making Docker a hard prerequisite before Docker is taught.

### Gap 2: `git-and-github` and `networking-fundamentals` Status in Pack 01
- **Observation:** In `content/packs/programming-foundations/pack.json`, `python` and `linux` are active/authored, whereas `git`, `networking`, and `cs` are marked `"lifecycleHint": "proposed"`.
- **Impact on Pack 02/03:** Pack 03 (`fastapi-backend-engineering`, `reliable-api-engineering`) relies on basic HTTP/TCP literacy (already partially covered in `linux-engineering-fundamentals` Ch. 10 and `python-fundamentals` Ch. 18–19), and both Pack Projects assume basic Git commits.
- **Recommendation:** Until `networking-fundamentals` and `git-and-github` are authored, Pack 02/03 should explicitly list `comp-py-http-cli-engineering` and `comp-linux-userspace-fs` as hard prerequisites and include a concise 20-minute HTTP/TCP mental-model refresher in `fapi-01` rather than assuming an unbuilt Book.

### Gap 3: Cloud Object Storage Without Mandatory Cloud Billing
- **Issue:** Pack 03 Subject B requires teaching ingestion from **cloud object storage**. Requiring learners to create paid AWS/GCP accounts with credit cards creates friction and accidental billing risk.
- **Recommendation:** Teach S3-compatible object-storage semantics (buckets, keys, immutability, `dt=` partitioning, prefix listing, conditional reads) using a **local S3-compatible server (MinIO in WSL2) or a local filesystem-backed S3-protocol adapter (`fsspec`/boto3-compatible mock)** for deterministic offline/local testing, while explaining how the exact same code targets AWS S3 / GCS in production.

### Gap 4: Streaming Exposure Boundary
- **Issue:** Streaming (`ing-06`) can easily bloat into a 20-hour Kafka/Flink administration detour, blowing up Pack 03's 2-month budget.
- **Recommendation:** Strictly bound `ing-06-streaming-sources-introductory-model` (~2.5h) to conceptual event logs, consumer offsets, at-least-once delivery, and reading a simulated NDJSON/append-only stream into a micro-batch loader. Defer Kafka cluster operations and stream processing engines to a dedicated future Pack.

### Gap 5: Java / Spring Boot Positioning
- **Recommendation:** Keep Python (`FastAPI`, `Pydantic`, `httpx`, `psycopg`, `pyarrow`, `pytest`) 100% primary. Limit Java/Spring Boot to brief, optional *"Transferable Architecture Notes"* (e.g., comparing FastAPI `@app.get` + Pydantic to Spring `@GetMapping` + Bean Validation) so learners with prior Java exposure transfer their mental models without splitting assessment tracks.

---

## 3. Recommended Next Step Before Authoring

Before authoring any Pack 02 or Pack 03 `book.json` or chapter JSONs:
1. Approve the **5-Book Pack 02 + 4-Book Pack 03** structure and competency IDs (`comp-*`).
2. Confirm whether `docker-compose` (for PostgreSQL 16 + MinIO) or native WSL2 `postgresql` + local filesystem S3 adapter is preferred for learner setup simplicity.
3. Author Book 2.1 (`sql-foundations`) and Book 2.3 (`relational-database-design`) first, as they unlock all downstream Pack 02 and Pack 03 Books.
