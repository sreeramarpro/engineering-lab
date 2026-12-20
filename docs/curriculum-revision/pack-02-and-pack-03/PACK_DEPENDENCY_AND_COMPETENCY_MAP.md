# Pack Dependency & Competency Map (Pack 01 → Pack 02 → Pack 03)

This document defines the competency-based dependency architecture connecting **Pack 01**, **Pack 02**, and **Pack 03**. In accordance with Engineering Lab's architecture, **Books declare prerequisites via `comp-*` competency IDs rather than hardcoding another Book's internal chapters or Pack manifests**.

---

## 1. Competency Registry Across Packs 01–03

### Pack 01 Competencies (Existing / Assumed Foundation)
- `comp-py-memory-execution` — Python execution model, data structures, functions, exceptions, context managers
- `comp-py-data-io-testing` — Python file I/O, JSON/CSV, `pytest` testing, structured logging
- `comp-py-http-cli-engineering` — Python HTTP clients, timeouts, CLI engineering
- `comp-linux-userspace-fs` — Linux/WSL2 filesystem navigation, permissions, environment variables, processes
- `comp-linux-services-diagnostics` — Service inspection, logs, port diagnostics

### Pack 02 Competencies (Produced by Pack 02 Books)
- `comp-sql-core-querying` *(Book 2.1: `sql-foundations`)* — Single/multi-table SQL queries, `NULL` three-valued logic, `GROUP BY`/`HAVING`, joins, duplicate detection, date/time operations
- `comp-sql-analytical-composition` *(Book 2.2: `analytical-sql`)* — Subqueries, CTEs, window functions (`ROW_NUMBER`, `RANK`, `LAG`, `LEAD`), rolling frames, multi-stage analytical queries
- `comp-db-relational-design` *(Book 2.3: `relational-database-design`)* — `1NF`–`3NF` normalization, keys & constraints, `JSONB`/PostgreSQL types, versioned migrations, `pg_dump`/`pg_restore`, parameterized `psycopg`
- `comp-pg-performance-concurrency` *(Book 2.4: `postgresql-internals-performance`)* — MVCC mental model, index trade-offs, `EXPLAIN (ANALYZE, BUFFERS)`, ACID isolation levels, locking/deadlocks, connection pooling
- `comp-data-modelling-warehousing` *(Book 2.5: `data-modelling-warehousing`)* — OLTP vs. OLAP, star/snowflake schemas, SCD Types 1 & 2, data lakes vs. warehouses, batch vs. incremental loading

### Pack 03 Competencies (Produced by Pack 03 Books)
- `comp-backend-fastapi-rest` *(Book 3.1: `fastapi-backend-engineering`)* — Client-server ASGI lifecycle, REST/HTTP semantics, Pydantic v2 validation, pagination/filtering, OpenAPI, `pytest` integration tests
- `comp-api-auth-reliability` *(Book 3.2: `reliable-api-engineering`)* — API keys, tokens, OAuth 2.0 concepts, rate limiting, error taxonomy, retries with backoff+jitter, idempotency, fault-injection testing
- `comp-data-ingestion-pipelines` *(Book 3.3: `data-ingestion-engineering`)* — ETL vs. ELT, REST/CSV/JSON/RDBMS/object-storage extraction, introductory streaming concepts, incremental watermarks & checkpointing
- `comp-data-quality-formats` *(Book 3.4: `data-pipeline-quality-formats`)* — Schema contracts, malformed-record quarantine, deterministic deduplication, Apache Parquet internals, data quality gates, data lineage

---

## 2. Competency Dependency Graph (DAG)

```text
Pack 01:
  comp-py-data-io-testing ───────┬──────────────────────────┬─────────────────────┐
  comp-linux-userspace-fs ───────┴──► comp-sql-core-querying │                     │
                                      (Book 2.1)             │                     │
                                          │                  │                     │
                         ┌────────────────┴──────────┐       │                     │
                         ▼                           ▼       │                     │
             comp-sql-analytical-        comp-db-relational-─┘                     │
             composition (Book 2.2)      design (Book 2.3)                         │
                         │                   │                                     │
                         │   comp-linux-     ├──────────────────────────────────┐  │
                         │   services-diag ─►│                                  │  │
                         │                   ▼                                  ▼  ▼
                         │       comp-pg-performance-               comp-backend-fastapi-
                         │       concurrency (Book 2.4)             rest (Book 3.1)
                         │                                           ▲  │
                         │       comp-py-http-cli-engineering ───────┘  ▼
                         │                                      comp-api-auth-
                         ▼                                      reliability (Book 3.2)
             comp-data-modelling-                                       │
             warehousing (Book 2.5)                                     │
                         │                                              │
                         └──────────────────────┬───────────────────────┘
                                                ▼
                                    comp-data-ingestion-
                                    pipelines (Book 3.3)
                                                │
                                                ▼
                                    comp-data-quality-
                                    formats (Book 3.4)
```

*(Note: `Book 3.4` (`comp-data-quality-formats`) also depends on `comp-py-data-io-testing` and `comp-db-relational-design`, allowing standalone installation without `Book 3.1` or `Book 3.2`.)*

---

## 3. Standalone Book Reusability Matrix

Because prerequisites are competency-based (`comp-*`) and Books carry no Pack-specific runtime or format coupling:

| Book | Installable Standalone? | Reusable In Other Future Packs? | Bypassing Prior Books via Existing Competency |
|---|---|---|---|
| `sql-foundations` | Yes | Backend Pack, Data Analytics Pack | Any learner with basic Python/CLI & CSV literacy can start immediately |
| `analytical-sql` | Yes | Analytics Engineering Pack | Learners who already know SQL joins/`GROUP BY` skip `sql-foundations` |
| `relational-database-design` | Yes | Backend Engineering Pack | Backend devs can pair `sql-foundations` + `relational-database-design` without Pack 02 warehousing |
| `postgresql-internals-performance` | Yes | Site Reliability / Platform Engineering Pack | DBAs/Backend devs with SQL + schema basics can take this directly |
| `data-modelling-warehousing` | Yes | Data Warehouse / dbt Pack | Analysts with SQL + relational basics can install directly |
| `fastapi-backend-engineering` | Yes | Web Backend / AI Serving Pack | Python/PostgreSQL devs can install without taking `analytical-sql` or `data-modelling-warehousing` |
| `reliable-api-engineering` | Yes | Microservices / Platform Pack | FastAPI or HTTP backend devs can install directly |
| `data-ingestion-engineering` | Yes | Data Platform / Orchestration Pack | Engineers with HTTP retry + PostgreSQL + modelling competencies |
| `data-pipeline-quality-formats` | Yes | Lakehouse / Spark / Governance Pack | Engineers with Python I/O + SQL + ingestion basics (does **not** require FastAPI) |

---

## 4. Downstream Pathway Readiness (Pack 04+)

Upon completing Packs 01–03, the learner holds all 14 foundational competencies needed for Month 7+ Data Platform & AI Platform Packs:
- **Orchestration & Workflows (Airflow/Dagster/Prefect):** builds on `comp-data-ingestion-pipelines`, `comp-data-quality-formats`, `comp-linux-services-diagnostics`.
- **Distributed Processing & Lakehouse (Spark/DuckDB/Iceberg):** builds on `comp-sql-analytical-composition`, `comp-data-modelling-warehousing`, `comp-data-quality-formats` (Parquet).
- **Cloud Data Platforms & IaC:** builds on `comp-api-auth-reliability`, `comp-pg-performance-concurrency`, `comp-linux-userspace-fs`.
