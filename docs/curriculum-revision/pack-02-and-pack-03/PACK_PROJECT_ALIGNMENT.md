# Pack Project Alignment (Pack 02 & Pack 03)

Both Pack Projects are designed as **progressive, milestone-driven engineering builds** rather than last-week surprises. Each Book contributes concrete building blocks to its Pack Project.

---

## 1. Pack 02 Project: *Relational Data Platform* (`relational-data-platform`)

**Goal:** Build a complete Python + PostgreSQL data application that ingests external public API / open dataset records, stores raw payloads, cleans and transforms data into a normalized + dimensional PostgreSQL database, exposes verified analytical queries, and demonstrates query-plan optimization.

### Progressive Book-to-Milestone Mapping

| Milestone | Target Timing | Contributing Book(s) | Concrete Engineering Deliverable |
|---|---|---|---|
| **M1: Database Bootstrap & Raw Landing** | End of Book 2.3 (Week 5) | `sql-foundations`, `relational-database-design` | Initialize PostgreSQL schema with versioned Alembic/SQL migrations; create `raw_events` (`JSONB` + ingestion timestamp) and Python `psycopg` loader for an open dataset/API. |
| **M2: Normalized 3NF Core Schema & Cleaning** | End of Book 2.3 + Book 2.1 (Week 5–6) | `sql-foundations`, `relational-database-design` | Transform raw `JSONB` payloads into normalized `3NF` tables with `PK`/`FK`/`CHECK`/`UNIQUE` constraints, `TIMESTAMPTZ`, `NUMERIC`, and duplicate-detection checks. |
| **M3: Analytical Query Suite** | End of Book 2.2 (Week 6) | `analytical-sql` | Implement 6–8 verified SQL analytical reports (CTEs, `ROW_NUMBER`/`RANK`, `LAG`/`LEAD` period deltas, rolling 7-day / 30-day metrics with date spines). |
| **M4: Performance Tuning & Concurrency Hardening** | End of Book 2.4 (Week 7) | `postgresql-internals-performance` | Capture before/after `EXPLAIN (ANALYZE, BUFFERS)` plans on >=250k seeded rows; add targeted composite/partial/GIN indexes; configure `psycopg_pool` and transactional isolation. |
| **M5: Dimensional Mart & SCD Type 2** | End of Book 2.5 (Week 8) | `data-modelling-warehousing` | Build a star-schema analytical layer (`fact_*`, `dim_*` with at least one SCD Type 2 dimension) populated via an idempotent incremental watermark loader. |
| **M6: Backup Verification & Architecture Runbook** | Week 9 (Integration) | All Pack 02 Books | Run `pg_dump` + disposable `pg_restore` verification test, automated `pytest` suite over analytical/SCD outputs, and a clear data-flow explanation document. |

---

## 2. Pack 03 Project: *API-to-Warehouse Pipeline* (`api-to-warehouse-pipeline`)

**Goal:** Build a production-style, tested Python ingestion pipeline that extracts data from multiple sources (including a FastAPI/REST API with auth & rate limits, files, and RDBMS/object storage), validates schemas, handles failures/retries, archives raw data & Parquet, and loads clean, deduplicated records into PostgreSQL with quality gates and lineage.

### Progressive Book-to-Milestone Mapping

| Milestone | Target Timing | Contributing Book(s) | Concrete Engineering Deliverable |
|---|---|---|---|
| **M1: Source & Status FastAPI Service** | End of Book 3.1 (Week 2) | `fastapi-backend-engineering` | Build a local FastAPI service (simulating a paginated, filterable partner API + exposing pipeline run-status `/runs` endpoints) with Pydantic v2, OpenAPI docs, and `pytest` `TestClient` tests. |
| **M2: Auth, Rate-Limit & Retry Client** | End of Book 3.2 (Week 4) | `reliable-api-engineering` | Add API-key/token auth, `429 Retry-After` throttling, and `Idempotency-Key` support; implement a resilient `httpx` client with bounded exponential backoff + jitter and fault-injection tests. |
| **M3: Multi-Source Incremental Extractors** | End of Book 3.3 (Week 6) | `data-ingestion-engineering` | Implement extractors for (1) the paginated REST API, (2) CSV/NDJSON files or local S3/MinIO object storage, and (3) a source PostgreSQL table using composite `(updated_at, id)` watermarks and crash-safe checkpoints. |
| **M4: Validation, Quarantine & Parquet Raw/Staged Layer** | End of Book 3.4 (Week 7–8) | `data-pipeline-quality-formats` | Enforce strict Pydantic/PyArrow schema contracts; route malformed records to a dead-letter quarantine table/file with error reasons; archive validated batches to partitioned Apache Parquet files. |
| **M5: Idempotent Warehouse Load, Quality Gates & Lineage** | End of Book 3.4 (Week 8) | `data-pipeline-quality-formats`, Pack 02 Books | Deduplicate records deterministically; load into PostgreSQL analytical/staging tables with `ingestion_run_id` lineage; execute post-load data quality assertions (completeness, uniqueness, freshness). |
| **M6: End-to-End Automated Test Suite & Failure Drill** | Week 9 (Integration) | All Pack 03 Books | Run automated `pytest` integration tests covering simulated `429`/`503` outages, malformed rows, mid-run crash recovery, and re-run idempotency with zero duplicate warehouse rows. |
