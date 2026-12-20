# Book Topic Coverage Matrix (Pack 02 & Pack 03)

This matrix maps **100% of mandatory topics** from the Academic Development Brief to their **Primary Teaching Location** (Book + Chapter) and any **Reinforcing / Applied Locations**. No mandatory topic is omitted or relegated to a passing mention.

---

## 1. Pack 02 — Subject A: SQL

| # | Mandatory Topic | Primary Book & Chapter(s) | Reinforcing / Applied Location(s) | Notes |
|---|---|---|---|---|
| A1 | `SELECT`, `WHERE`, `ORDER BY`, and `LIMIT` | `sql-foundations` (`sqlf-01`) | `analytical-sql` (all), `relational-database-design` (`rdb-08`) | Taught with logical vs. lexical clause order |
| A2 | `INSERT`, `UPDATE`, and `DELETE` | `sql-foundations` (`sqlf-02`) | `relational-database-design` (`rdb-02`, `rdb-08`), `postgresql-internals-performance` (`pgi-01`) | Includes `RETURNING` and `WHERE`-less safety hazards |
| A3 | Aggregate functions and `GROUP BY` | `sql-foundations` (`sqlf-04`) | `analytical-sql` (`asql-03`, `asql-07`) | Contrasts row-collapsing `GROUP BY` with window functions |
| A4 | `HAVING` and `CASE` expressions | `sql-foundations` (`sqlf-04`, `sqlf-05`) | `analytical-sql` (`asql-07`) | Includes conditional aggregation (`SUM(CASE ...)`) |
| A5 | `INNER`, `LEFT`, `RIGHT`, and `FULL JOIN` | `sql-foundations` (`sqlf-06`) | `analytical-sql` (`asql-01`, `asql-06`), `data-modelling-warehousing` (`dmw-03`) | Covers join cardinality and `ON` vs. `WHERE` outer-join traps |
| A6 | Subqueries and correlated subqueries | `analytical-sql` (`asql-01`) | `postgresql-internals-performance` (`pgi-03`, `pgi-04`) | Compares `EXISTS`, `IN`, and join rewrites |
| A7 | Common Table Expressions (CTEs) | `analytical-sql` (`asql-02`, `asql-07`) | `data-modelling-warehousing` (`dmw-04`) | Includes chained CTEs and `WITH RECURSIVE` date spines |
| A8 | Window functions: `ROW_NUMBER`, `RANK`, `LAG`, `LEAD` | `analytical-sql` (`asql-03`, `asql-04`, `asql-05`) | `data-pipeline-quality-formats` (`dpqf-03`) | Deterministic deduplication and state-delta analysis |
| A9 | Running totals and rolling calculations | `analytical-sql` (`asql-06`) | `analytical-sql` (`asql-07`) | `ROWS` vs. `RANGE` frames + sparse-date spine handling |
| A10 | `NULL` handling and duplicate detection | `sql-foundations` (`sqlf-03`, `sqlf-07`) | `analytical-sql` (`asql-04`), `data-pipeline-quality-formats` (`dpqf-03`) | Three-valued logic (`UNKNOWN`), `COALESCE`, `NULLIF`, `HAVING COUNT(*) > 1` |
| A11 | Date and time operations | `sql-foundations` (`sqlf-08`) | `analytical-sql` (`asql-05`, `asql-06`), `data-modelling-warehousing` (`dmw-04`) | `TIMESTAMPTZ`, UTC discipline, `DATE_TRUNC`, `INTERVAL` |
| A12 | Complex analytical queries | `analytical-sql` (`asql-07`) | `data-modelling-warehousing` (`dmw-07`), Pack 02 Project | Cohort retention, funnel metrics, real open datasets |

---

## 2. Pack 02 — Subject B: PostgreSQL and Database Engineering

| # | Mandatory Topic | Primary Book & Chapter(s) | Reinforcing / Applied Location(s) | Notes |
|---|---|---|---|---|
| B1 | Relational database concepts | `relational-database-design` (`rdb-01`) | `sql-foundations` (`sqlf-01`) | Relations, tuples, catalogs, clusters/databases/schemas |
| B2 | Tables, primary keys, and foreign keys | `relational-database-design` (`rdb-02`) | `data-modelling-warehousing` (`dmw-02`) | Natural vs. surrogate keys, `GENERATED ALWAYS AS IDENTITY`, `UUID` |
| B3 | Constraints and referential integrity | `relational-database-design` (`rdb-02`, `rdb-03`) | `data-pipeline-quality-formats` (`dpqf-05`) | `NOT NULL`, `UNIQUE`, `CHECK`, `ON DELETE/UPDATE` actions |
| B4 | Normalization: `1NF`, `2NF`, and `3NF` | `relational-database-design` (`rdb-04`) | `data-modelling-warehousing` (`dmw-01`, `dmw-03`) | Functional dependencies and anomaly prevention |
| B5 | Indexes and their trade-offs | `postgresql-internals-performance` (`pgi-02`) | `postgresql-internals-performance` (`pgi-03`, `pgi-04`) | B-tree, composite, partial, GIN, write amplification |
| B6 | Transactions and ACID properties | `postgresql-internals-performance` (`pgi-05`) | `relational-database-design` (`rdb-08`), `reliable-api-engineering` (`rapi-06`) | Atomicity, durability, `SAVEPOINT`, `COMMIT`/`ROLLBACK` |
| B7 | Isolation levels and locking | `postgresql-internals-performance` (`pgi-05`, `pgi-06`) | `data-ingestion-engineering` (`ing-04`) | `READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`, deadlocks |
| B8 | Query execution plans (`EXPLAIN ANALYZE`) | `postgresql-internals-performance` (`pgi-03`, `pgi-04`) | `analytical-sql` (`asql-01` brief note) | `EXPLAIN (ANALYZE, BUFFERS)`, scan & join operators |
| B9 | Database migrations | `relational-database-design` (`rdb-06`) | Pack 02 & Pack 03 Projects | Versioned SQL / Alembic migrations, safe schema evolution |
| B10 | Backup and restoration | `relational-database-design` (`rdb-07`) | Pack 02 Project | `pg_dump`, `pg_restore`, restore verification |
| B11 | Connection pooling | `postgresql-internals-performance` (`pgi-07`) | `fastapi-backend-engineering` (`fapi-05`) | `psycopg_pool` and `PgBouncer` architecture |
| B12 | `JSONB` and PostgreSQL data types | `relational-database-design` (`rdb-05`) | `postgresql-internals-performance` (`pgi-02` GIN), `data-ingestion-engineering` (`ing-02`) | `NUMERIC` vs. `FLOAT`, `TIMESTAMPTZ`, `UUID`, `JSONB` raw landing |

---

## 3. Pack 02 — Subject C: Data Modelling

| # | Mandatory Topic | Primary Book & Chapter(s) | Reinforcing / Applied Location(s) | Notes |
|---|---|---|---|---|
| C1 | OLTP versus OLAP | `data-modelling-warehousing` (`dmw-01`) | `data-pipeline-quality-formats` (`dpqf-04`) | Row vs. columnar trade-offs, workload separation |
| C2 | Transactional versus analytical databases | `data-modelling-warehousing` (`dmw-01`) | `data-modelling-warehousing` (`dmw-05`) | Why 3NF OLTP schemas differ from analytical marts |
| C3 | Fact and dimension tables | `data-modelling-warehousing` (`dmw-02`) | `data-modelling-warehousing` (`dmw-07`) | Grain definition, fact types, surrogate keys |
| C4 | Star and snowflake schemas | `data-modelling-warehousing` (`dmw-03`) | `data-modelling-warehousing` (`dmw-07`) | Join simplicity vs. dimension normalization |
| C5 | Slowly Changing Dimensions (SCD Types 1 & 2) | `data-modelling-warehousing` (`dmw-04`) | Pack 02 Project | Overwrite vs. effective-dated history (`valid_from`/`valid_to`) |
| C6 | Data warehouses | `data-modelling-warehousing` (`dmw-05`) | `data-ingestion-engineering` (`ing-01`) | Schema-on-write, curated analytical layers |
| C7 | Data lakes | `data-modelling-warehousing` (`dmw-05`) | `data-ingestion-engineering` (`ing-05`), `data-pipeline-quality-formats` (`dpqf-04`) | Object storage, raw retention, schema-on-read |
| C8 | Data lakes versus data warehouses | `data-modelling-warehousing` (`dmw-05`) | `data-pipeline-quality-formats` (`dpqf-04`) | Architectural trade-offs and layered convergence |
| C9 | Batch versus incremental loading | `data-modelling-warehousing` (`dmw-06`) | `data-ingestion-engineering` (`ing-07`) | Watermarks, `MERGE` / upserts, idempotency |

---

## 4. Pack 03 — Subject A: Backend Engineering

| # | Mandatory Topic | Primary Book & Chapter(s) | Reinforcing / Applied Location(s) | Notes |
|---|---|---|---|---|
| BA1 | What happens inside a client-server application | `fastapi-backend-engineering` (`fapi-01`) | `reliable-api-engineering` (`rapi-04`) | TCP → HTTP → ASGI `uvicorn` → handler → DB → JSON |
| BA2 | REST API architecture | `fastapi-backend-engineering` (`fapi-02`) | `fastapi-backend-engineering` (`fapi-06`) | Resource modeling, statelessness, Spring Boot comparison note |
| BA3 | HTTP methods, headers, status codes, and auth | `fastapi-backend-engineering` (`fapi-02`) + `reliable-api-engineering` (`rapi-01`) | `fastapi-backend-engineering` (`fapi-04`) | Methods/headers/status codes in Book 3.1; auth depth in Book 3.2 |
| BA4 | Request and response validation | `fastapi-backend-engineering` (`fapi-03`) | `data-pipeline-quality-formats` (`dpqf-01`) | Pydantic v2 DTOs vs. DB models |
| BA5 | Pagination and filtering | `fastapi-backend-engineering` (`fapi-04`) | `data-ingestion-engineering` (`ing-02`) | Offset vs. cursor pagination, safe filter allowlists |
| BA6 | API rate limits | `reliable-api-engineering` (`rapi-03`) | `data-ingestion-engineering` (`ing-02`) | Token bucket/sliding window + client `Retry-After` |
| BA7 | Authentication using API keys and tokens | `reliable-api-engineering` (`rapi-01`) | `data-ingestion-engineering` (`ing-02`) | API key hashing, bearer/JWT verification |
| BA8 | Basic OAuth 2.0 concepts | `reliable-api-engineering` (`rapi-02`) | `data-ingestion-engineering` (`ing-02`) | Roles, scopes, Client Credentials & Auth Code + PKCE |
| BA9 | Error handling and retries | `reliable-api-engineering` (`rapi-04`, `rapi-05`) | `data-ingestion-engineering` (`ing-08`) | Transient vs. permanent faults, backoff + jitter |
| BA10 | Idempotency | `reliable-api-engineering` (`rapi-06`) | `data-ingestion-engineering` (`ing-07`), `data-pipeline-quality-formats` (`dpqf-03`) | `Idempotency-Key` in PostgreSQL, safe retries |
| BA11 | API documentation using OpenAPI | `fastapi-backend-engineering` (`fapi-06`) | Pack 03 Project | Generated OpenAPI specs, schemas, examples |
| BA12 | Unit and integration testing | `fastapi-backend-engineering` (`fapi-07`) + `reliable-api-engineering` (`rapi-07`) | `data-ingestion-engineering` (`ing-08`), `data-pipeline-quality-formats` (`dpqf-07`) | `pytest`, `TestClient`, `httpx.MockTransport`, DB rollback isolation |

---

## 5. Pack 03 — Subject B: Data Ingestion Engineering

| # | Mandatory Topic | Primary Book & Chapter(s) | Reinforcing / Applied Location(s) | Notes |
|---|---|---|---|---|
| DI1 | Source: REST APIs | `data-ingestion-engineering` (`ing-02`) | `reliable-api-engineering` (`rapi-03`, `rapi-05`), Pack 03 Project | Paginated, rate-limited, authenticated extraction |
| DI2 | Source: CSV and JSON files | `data-ingestion-engineering` (`ing-03`) | `data-pipeline-quality-formats` (`dpqf-02`) | Chunked streaming, encoding/delimiter traps, NDJSON |
| DI3 | Source: Relational databases | `data-ingestion-engineering` (`ing-04`) | `postgresql-internals-performance` (`pgi-05`) | Composite `(updated_at, id)` watermark extraction |
| DI4 | Source: Cloud object storage | `data-ingestion-engineering` (`ing-05`) | `data-pipeline-quality-formats` (`dpqf-04`) | S3/blob buckets, `dt=` prefixes, manifest tracking |
| DI5 | Source: Streaming sources *(introductory exposure)* | `data-ingestion-engineering` (`ing-06`) | — | Event-log offsets, at-least-once, micro-batch vs. streaming |
| DI6 | ETL versus ELT | `data-ingestion-engineering` (`ing-01`) | `data-modelling-warehousing` (`dmw-05`) | Raw immutable landing vs. pre-load transforms |
| DI7 | Schema validation | `data-pipeline-quality-formats` (`dpqf-01`) | `fastapi-backend-engineering` (`fapi-03`) | Pydantic / Arrow contracts, schema drift classification |
| DI8 | Incremental extraction | `data-ingestion-engineering` (`ing-04`, `ing-07`) | `data-modelling-warehousing` (`dmw-06`) | High-watermarks, lookback windows |
| DI9 | Full versus incremental loads | `data-ingestion-engineering` (`ing-07`) | `data-modelling-warehousing` (`dmw-06`) | Checkpointing, idempotent `MERGE` / upserts |
| DI10 | Deduplication | `data-pipeline-quality-formats` (`dpqf-03`) | `sql-foundations` (`sqlf-07`), `analytical-sql` (`asql-04`) | Event-ID vs. content-hash, batch + historical dedup |
| DI11 | Retry mechanisms | `data-ingestion-engineering` (`ing-08`) | `reliable-api-engineering` (`rapi-05`) | Run-level checkpoints + transport-level backoff |
| DI12 | Handling malformed records | `data-pipeline-quality-formats` (`dpqf-02`) | `data-ingestion-engineering` (`ing-03`) | Dead-letter / quarantine tables with error metadata |
| DI13 | Data lineage | `data-pipeline-quality-formats` (`dpqf-06`) | Pack 03 Project | `ingestion_run_id`, source provenance, transformation audit |
| DI14 | Data quality checks | `data-pipeline-quality-formats` (`dpqf-05`, `dpqf-07`) | `relational-database-design` (`rdb-03`) | Completeness, uniqueness, range, freshness gates |
| DI15 | Parquet file format | `data-pipeline-quality-formats` (`dpqf-04`) | `data-modelling-warehousing` (`dmw-01`, `dmw-05`) | Columnar layout, row groups, compression, pushdown |
