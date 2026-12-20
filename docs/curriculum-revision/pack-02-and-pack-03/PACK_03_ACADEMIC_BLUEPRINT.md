# Pack 03 — Academic Blueprint: Backend Engineering & Data Ingestion

**Document Status:** Academic Architecture Specification (Design-Only)  
**Target Pack ID:** `backend-data-ingestion`  
**Target Pathway Position:** Pack 03 of 18-Month Data Engineer Pathway (Months 5–6)  
**Pack Project:** `api-to-warehouse-pipeline` (*API-to-Warehouse Pipeline*)  
**Primary Stack:** Python 3.12+, FastAPI, Pydantic v2, `httpx`, `pytest`, PostgreSQL (`psycopg` v3), Apache Parquet (`pyarrow` / `duckdb`), S3-compatible local storage (MinIO / local object-store abstraction)

---

## 1. Pack Identity, Career Alignment & Entry Assumptions

### 1.1 Purpose
Pack 03 prepares learners to build **production-style HTTP backends and reliable multi-source data ingestion pipelines**. While Pack 02 focused on querying, modelling, and tuning data *already inside* PostgreSQL, Pack 03 solves the upstream engineering problem: how data is exposed over APIs, extracted reliably from heterogeneous external sources under rate limits and failures, validated against contracts, stored in raw/Parquet layers, and loaded idempotently into PostgreSQL.

**Language Policy:** Python is the primary implementation language throughout Pack 03, using **FastAPI** for backend APIs. Because target learners may have prior exposure to Java, Spring Boot, and PostgreSQL, Pack 03 includes concise *"Transferable Mental Model (Spring Boot ↔ FastAPI)"* callouts where concepts align (e.g., Spring `@RestController`/Bean Validation vs. FastAPI routers/Pydantic, `RestClient` vs. `httpx`), without making Java/Spring Boot a parallel implementation track.

### 1.2 Entry Prerequisites (From Pack 01 & Pack 02)
Pack 03 builds on—and does **not** re-teach from scratch—the following competencies:
- **From Pack 01:** `comp-py-memory-execution`, `comp-py-data-io-testing` (JSON/CSV, `pytest`), `comp-py-http-cli-engineering` (HTTP client basics, timeouts), `comp-linux-userspace-fs`.
- **From Pack 02:** `comp-sql-core-querying`, `comp-db-relational-design` (PostgreSQL schemas, `JSONB`, `psycopg`, constraints), `comp-data-modelling-warehousing` (incremental watermarks, `raw` → `curated` layers, OLTP vs. OLAP).
- *Note on Streaming:* Streaming sources are covered at **introductory exposure level only** (event-log mental models, offsets, micro-batch vs. continuous ingestion), reserving Kafka/Flink cluster operations for later Data Platform Packs.

### 1.3 Pack-Level Learning Outcomes
Upon completing Pack 03 and the *API-to-Warehouse Pipeline* project, the learner can:
1. Build, document (OpenAPI), validate (Pydantic), and test (`pytest` + `TestClient`) RESTful FastAPI services with proper HTTP semantics, pagination, and filtering.
2. Implement and consume authenticated, resilient APIs handling API keys, bearer tokens, OAuth 2.0 flows, rate limits, exponential-backoff retries, and idempotency keys.
3. Engineer multi-source ingestion pipelines extracting from REST APIs, CSV/JSON files, relational databases, and cloud object storage (plus introductory event-stream concepts) using incremental watermarks and ETL/ELT patterns.
4. Enforce schema contracts, quarantine malformed records, perform deterministic deduplication, write columnar Apache Parquet files, and emit data-quality checks and lineage metadata.
5. Deliver a tested *API-to-Warehouse Pipeline* that ingests multiple sources, handles transient failures, archives raw payloads, and loads validated records into PostgreSQL.

---

## 2. Evaluation of the Preliminary 5-Book Proposal

The brief proposed 5 Books for Pack 03:
1. *Backend & HTTP Fundamentals*
2. *Python Backend Development with FastAPI*
3. *Reliable API Engineering*
4. *Data Ingestion Engineering*
5. *Data Pipeline Quality & Formats*

**Academic Decision: Consolidate from 5 Books to 4 Books.**

| Preliminary Book | Decision | Final Book Title & Slug | Academic Justification |
|---|---|---|---|
| 1. Backend & HTTP Fundamentals + 2. Python Backend Development with FastAPI | **Merged into 1 Book** | **HTTP, REST & FastAPI Backend Engineering** (`fastapi-backend-engineering`) | Pack 01 already covers Networking (TCP/DNS/HTTP basics) and Python HTTP clients (`comp-py-http-cli-engineering`). Splitting client-server/HTTP/REST theory into a standalone Book 1 would produce a thin ~8h review book with no FastAPI code, delaying hands-on backend building. Merging them creates a ~20h Book that teaches client-server/REST semantics *directly through building and testing FastAPI endpoints*. |
| 3. Reliable API Engineering | **Retained & Sharpened** | **Reliable & Secure API Engineering** (`reliable-api-engineering`) | Authentication (API keys, tokens, OAuth 2.0), rate limits, structured error handling, retries with backoff+jitter, idempotency, and fault-injection testing form a deep, cohesive ~18h systems-reliability Book used by both backend builders and ingestion engineers. |
| 4. Data Ingestion Engineering | **Retained & Sharpened** | **Multi-Source Data Ingestion Engineering** (`data-ingestion-engineering`) | Covers ETL vs. ELT, REST/CSV/JSON/RDBMS/object-storage extraction, introductory streaming mental models, incremental extraction, full vs. incremental loads, and retry/checkpointing mechanics (~22h). |
| 5. Data Pipeline Quality & Formats | **Retained & Sharpened** | **Data Quality, Schema Contracts & Storage Formats** (`data-pipeline-quality-formats`) | Covers schema validation, malformed-record quarantine, deduplication, Apache Parquet internals, data quality checks, and data lineage (~18h). Distinct identity reusable across batch, ELT, and future Spark/Lakehouse Packs. |

**Why 4 Books is superior to 5 here:** It eliminates an artificial, thin HTTP-only book while preserving clean separation between *building APIs* (Book 1), *making APIs reliable & secure* (Book 2), *extracting from diverse sources* (Book 3), and *guaranteeing data quality, contracts, and formats* (Book 4).

---

## 3. Pack 03 Architecture & Weekly Pacing (Months 5–6)

### 3.1 Competency Progression Flow

```text
[Pack 01 + Pack 02 Core Competencies]
        │
        ▼
[Book 1: fastapi-backend-engineering] (20h)
        │
        ▼
[Book 2: reliable-api-engineering] (18h)
        │
        ▼
[Book 3: data-ingestion-engineering] (22h)
        │
        ▼
[Book 4: data-pipeline-quality-formats] (18h)
        │
        ▼
[Pack 03 Project: API-to-Warehouse Pipeline] (22h integration)
```

*Note on Reusability:* Book 4 (`data-pipeline-quality-formats`) depends on ingestion/schema competencies (`comp-py-data-io-testing`, `comp-db-relational-design`, and `comp-data-ingestion-pipelines`), not on FastAPI internals—so a data engineer who already builds extraction scripts can install Book 4 standalone.

### 3.2 Realistic 2-Month Schedule Assessment

| Component | Estimated Hours | Recommended Week Window (8.5–9 Weeks) |
|---|---:|---|
| Book 1: HTTP, REST & FastAPI Backend Engineering | 20h | Weeks 1–2 |
| Book 2: Reliable & Secure API Engineering | 18h | Weeks 2–4 |
| Book 3: Multi-Source Data Ingestion Engineering | 22h | Weeks 4–6 |
| Book 4: Data Quality, Schema Contracts & Storage Formats | 18h | Weeks 6–8 |
| Pack Project: *API-to-Warehouse Pipeline* (progressive + final integration) | 22h | Progressive across Weeks 3–9 (peak in Week 9) |
| **Total Pack 03** | **100h** | **~11.5–12.5 hours/week over 8.5–9 weeks** |

> [!IMPORTANT]
> **Schedule Realism Note:** 100 hours across 8.5 weeks requires **~12 hours/week**. Because learners are also integrating multiple external/mocked sources, writing `pytest` suites, and debugging PostgreSQL + Parquet + FastAPI together, a **10-week** window is realistic for learners studying ~10 hours/week.
