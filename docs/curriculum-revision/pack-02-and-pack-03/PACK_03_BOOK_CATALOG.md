# Pack 03 — Book Catalog & Specifications

**Pack:** `backend-data-ingestion` (*Pack 03 — Backend Engineering & Data Ingestion*)  
**Scope:** Detailed 15-point academic specification for all 4 Books in Pack 03.

---

## Book 3.1 — HTTP, REST & FastAPI Backend Engineering

1. **Book Title:** HTTP, REST & FastAPI Backend Engineering *(shortTitle: `FastAPI Backend`)*
2. **Book Slug:** `fastapi-backend-engineering` (Book ID: `fastapi-backend-engineering`)
3. **Book Description:** Build, validate, document, and test RESTful Python backends with FastAPI—covering client-server request lifecycles, HTTP semantics, Pydantic validation, pagination, filtering, OpenAPI contracts, and `pytest` integration testing.
4. **Purpose:** Establishes rigorous backend engineering fundamentals using FastAPI as the primary Python framework. Learners understand *what happens inside a client-server application* (sockets, ASGI server, routing, serialization, validation, database sessions) rather than blindly copying FastAPI decorators. Includes brief transferable comparisons to Java/Spring Boot (`@RestController`, DTOs) where helpful.
5. **Target Learner:** Learners with Pack 01 Python/HTTP client skills and Pack 02 SQL/PostgreSQL skills, with no prior backend framework mastery required.
6. **Prerequisites:**
   - `comp-py-http-cli-engineering` (HTTP client basics, JSON, CLI)
   - `comp-py-data-io-testing` (`pytest`, structured logging)
   - `comp-db-relational-design` (parameterized `psycopg` queries, constraints)
7. **Learning Outcomes:**
   - **Understand** the end-to-end client-server request/response lifecycle across TCP, HTTP, ASGI (`uvicorn`), routing, dependency injection, and PostgreSQL persistence.
   - **Apply** REST resource modeling, HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), headers, and semantically accurate status codes (`200`, `201`, `204`, `400`, `404`, `409`, `422`, `500`).
   - **Create** strict request/response validation schemas using Pydantic v2, separating external API DTOs from internal database models.
   - **Apply** offset/limit and cursor-based pagination, query filtering, and sorting safely against PostgreSQL.
   - **Create** machine-readable OpenAPI specifications and automated unit + integration tests (`pytest` + `FastAPI TestClient` / `httpx`).
8. **Topic Coverage:**
   - Client-server application internals (request parsing, ASGI event loop vs. sync worker threads, middleware, serialization).
   - REST API architecture (resources, URIs, statelessness, safe vs. unsafe methods).
   - HTTP methods, headers (`Content-Type`, `Accept`, `Authorization`, `Cache-Control`, `X-Request-ID`), status codes.
   - Request and response validation with Pydantic v2 (path/query/body models, field validators, `422 Unprocessable Entity` vs. `400 Bad Request`).
   - Pagination (offset vs. keyset/cursor trade-offs) and filtering/sorting (SQL-injection-safe allowlists).
   - API documentation using OpenAPI (schema generation, examples, response models, versioning `/v1`).
   - Unit and integration testing (testing pure business logic vs. FastAPI routes with `TestClient` and isolated PostgreSQL test transactions).
   - *Transferable Sidebar:* Mapping FastAPI + Pydantic + `Depends` concepts to Spring Boot `@RestController` + Bean Validation + DI.
9. **Proposed Chapter Structure (8 Chapters):**
   - `fapi-01-client-server-and-asgi-lifecycle`: What happens inside a client-server app from TCP accept to ASGI `uvicorn` dispatch and JSON response. (~2.0h)
   - `fapi-02-rest-architecture-and-http-semantics`: Resources, HTTP methods, headers, status code contracts, and REST vs. RPC trade-offs. (~2.5h)
   - `fapi-03-fastapi-routing-and-pydantic-validation`: Path/query/body parsing, Pydantic v2 models, strict validation, and separating API schemas from DB rows. (~3.0h)
   - `fapi-04-pagination-filtering-and-sorting`: Implementing offset vs. cursor pagination, safe filter allowlists, and `400`/`404`/`409` domain error responses. (~3.0h)
   - `fapi-05-postgres-persistence-and-dependencies`: FastAPI `Depends()` lifecycle, connection-pool injection, and clean service/repository boundaries. (~2.5h)
   - `fapi-06-openapi-contracts-and-documentation`: Customizing OpenAPI schemas, response examples, error schemas, and contract-first thinking. (~2.0h)
   - `fapi-07-unit-and-integration-testing`: Structuring `pytest` unit tests (fakes/stubs) and integration tests (`TestClient` + rollback-isolated PostgreSQL). (~3.0h)
   - `fapi-08-service-observability-and-packaging`: Structured JSON request logging, `/health` vs. `/ready` probes, and clean app configuration via environment variables. (~2.0h)
10. **Practical Learning:**
    - Build a paginated, filterable, PostgreSQL-backed FastAPI dataset-catalog & ingestion-status API from scratch.
    - Pagination bug lab: demonstrate offset-pagination drift under concurrent inserts and replace it with keyset/cursor pagination.
    - Integration test lab: write a `pytest` suite covering `201 Created`, `409 Conflict`, `422` validation failure, and cursor pagination boundaries.
11. **Assessment Approach:**
    - HTTP status-code and request-lifecycle trace questions.
    - FastAPI + Pydantic + `pytest` coding challenges verified against live `TestClient` assertions.
12. **Competencies Supported:**
    - `comp-backend-fastapi-rest`: Design, implement, document (OpenAPI), and test RESTful FastAPI services backed by PostgreSQL.
13. **Project Relationship:**
    - Enables learners to build both a local mock/partner API service for testing and an ingestion/status API surface for the *API-to-Warehouse Pipeline*.
14. **Estimated Learning Hours:** **20 hours** (8 chapters).
15. **Difficulty Progression:** Client-server mental model → HTTP/REST contracts → Pydantic validation → stateful pagination & PostgreSQL DI → OpenAPI & `pytest` integration testing.

---

## Book 3.2 — Reliable & Secure API Engineering

1. **Book Title:** Reliable & Secure API Engineering *(shortTitle: `Reliable APIs`)*
2. **Book Slug:** `reliable-api-engineering` (Book ID: `reliable-api-engineering`)
3. **Book Description:** Harden backend APIs and API clients against real-world failures and unauthorized access—mastering API keys, tokens, OAuth 2.0 flows, rate limiting, structured error handling, retries with backoff, idempotency, and fault-injection testing.
4. **Purpose:** Localhost APIs rarely fail; production APIs return `429 Too Many Requests`, `503 Service Unavailable`, expired tokens, and duplicate webhook/POST retries. This Book teaches both the *server-side* and *client-side* reliability and security contracts required before building data ingestion pipelines.
5. **Target Learner:** Learners who can build and test basic FastAPI endpoints and write Python HTTP clients (`httpx`).
6. **Prerequisites:**
   - `comp-backend-fastapi-rest` (or equivalent HTTP/REST/FastAPI competency)
   - `comp-py-http-cli-engineering`
7. **Learning Outcomes:**
   - **Apply** API key and bearer-token (opaque / JWT) authentication in FastAPI while understanding credential storage, rotation, and transport security boundaries.
   - **Understand** OAuth 2.0 roles, scopes, Client Credentials flow (machine-to-machine pipelines), and Authorization Code flow concepts.
   - **Analyze** and handle API rate limits (`429`, `Retry-After`, token-bucket/sliding-window concepts) on both server and client sides.
   - **Apply** structured error handling and transient-vs-permanent failure classification with bounded exponential backoff and jitter.
   - **Create** idempotent write endpoints and client workflows using idempotency keys, verified via fault-injection and retry-storm tests.
8. **Topic Coverage:**
   - Authentication with API keys (headers, hashing stored keys, rotation) and bearer tokens (JWT structure, signature verification, expiry, claims—without rolling custom crypto).
   - Basic OAuth 2.0 concepts (Resource Owner, Client, Authorization Server, Resource Server, scopes, Client Credentials vs. Authorization Code + PKCE).
   - API rate limits (fixed window, sliding window, token bucket mental models; honoring `Retry-After` and `X-RateLimit-*` headers).
   - Error handling and retries (classifying `4xx` non-retryable vs. `408`/`429`/`5xx` retryable; exponential backoff + full jitter; retry budgets & timeouts).
   - Idempotency (safe vs. idempotent HTTP methods, `Idempotency-Key` header, server-side deduplication store, client retry safety).
   - Unit and integration testing for reliability (mocking `httpx` with `respx` / `MockTransport` to simulate `429`, timeouts, and partial failures).
9. **Proposed Chapter Structure (7 Chapters):**
   - `rapi-01-api-keys-and-token-auth`: Securing endpoints with API keys and bearer/JWT tokens, constant-time/hashed storage, and least-privilege scopes. (~3.0h)
   - `rapi-02-oauth2-concepts-for-engineers`: OAuth 2.0 architecture, Client Credentials for service-to-service ingestion, token refresh lifecycle, and common misconfigurations. (~2.5h)
   - `rapi-03-rate-limiting-server-and-client`: Server-side rate-limit algorithms (token bucket/sliding window) and client-side pacing & `Retry-After` compliance. (~2.5h)
   - `rapi-04-error-contracts-and-failure-taxonomy`: RFC 9457 / Problem Details style error responses, distinguishing transient network/5xx faults from permanent 4xx bugs. (~2.5h)
   - `rapi-05-retries-backoff-and-jitter`: Implementing bounded retries, exponential backoff, jitter (preventing thundering herds), and strict connect/read timeouts. (~2.5h)
   - `rapi-06-idempotency-keys-and-safe-writes`: Why `POST` retries duplicate records; designing idempotency-key tables in PostgreSQL and handling in-flight conflicts. (~3.0h)
   - `rapi-07-fault-injection-and-resilience-testing`: Testing retry loops, token refresh, and idempotency under simulated `429`/`503`/timeout faults with `pytest` + `httpx.MockTransport`. (~2.0h)
10. **Practical Learning:**
    - Build a fault-injecting mock API + resilient `httpx` client that survives `429 Retry-After`, `503`, and expired bearer tokens without duplicating writes.
    - Implement an `Idempotency-Key` middleware/table in FastAPI + PostgreSQL and verify two identical `POST` requests execute the side effect only once.
11. **Assessment Approach:**
    - Failure-taxonomy and OAuth 2.0 flow-selection scenarios.
    - Automated `pytest` resilience challenges where the test harness injects `429`/`502`/timeout sequences and asserts bounded retries, zero duplicates, and clean failure reporting.
12. **Competencies Supported:**
    - `comp-api-auth-reliability`: Implement and consume authenticated, rate-limited, retry-safe, and idempotent HTTP APIs.
13. **Project Relationship:**
    - Directly equips learners to handle API auth, rate limits, failed requests, and idempotent retries in the *API-to-Warehouse Pipeline* project.
14. **Estimated Learning Hours:** **18 hours** (7 chapters).
15. **Difficulty Progression:** API keys & tokens → OAuth 2.0 flows → rate limits → failure classification & backoff+jitter → PostgreSQL-backed idempotency → fault-injection testing.

---

## Book 3.3 — Multi-Source Data Ingestion Engineering

1. **Book Title:** Multi-Source Data Ingestion Engineering *(shortTitle: `Data Ingestion`)*
2. **Book Slug:** `data-ingestion-engineering` (Book ID: `data-ingestion-engineering`)
3. **Book Description:** Engineer reliable extraction and loading pipelines across REST APIs, CSV/JSON files, relational databases, cloud object storage, and introductory event streams—mastering ETL vs. ELT, incremental watermarks, checkpointing, and retry-safe orchestration.
4. **Purpose:** Moves learners from one-off scripts to production-grade ingestion connectors. Teaches how real data engineering teams extract data incrementally from diverse sources, preserve raw immutable payloads, and recover cleanly from mid-run failures.
5. **Target Learner:** Learners with resilient HTTP/API skills, Python I/O & testing, and PostgreSQL/data-modelling foundations.
6. **Prerequisites:**
   - `comp-api-auth-reliability` (auth, rate limits, retries, idempotency)
   - `comp-db-relational-design` (PostgreSQL schemas, `JSONB`, `psycopg`)
   - `comp-data-modelling-warehousing` (batch vs. incremental loading, raw vs. curated layers)
7. **Learning Outcomes:**
   - **Evaluate** ETL versus ELT architectures and choose appropriate raw-landing vs. pre-load transformation boundaries.
   - **Create** resilient extractors for paginated REST APIs, messy CSV/JSON files (encoding, streaming/chunking), relational databases (cursor/watermark extraction), and cloud object storage (S3-compatible prefix listing & partitioning).
   - **Understand** streaming ingestion fundamentals (append-only event logs, partitions, consumer offsets, at-least-once delivery, micro-batch vs. continuous processing) at an introductory architectural level.
   - **Apply** full vs. incremental extraction strategies using persisted high-watermarks, lookback windows, and failure-recoverable checkpoints.
   - **Create** automated ingestion tests covering partial failures, pagination termination, and restartability.
8. **Topic Coverage:**
   - ETL vs. ELT (historical shift, compute pushdown to warehouse/PostgreSQL, raw immutable landing zones).
   - Ingesting from **REST APIs** (cursor/page iteration, rate-limit pacing, incremental `updated_since` parameters).
   - Ingesting from **CSV and JSON/NDJSON files** (streaming large files without OOM, encoding/delimiter hazards, nested JSON flattening).
   - Ingesting from **Relational Databases** (PostgreSQL-to-PostgreSQL incremental extraction via `(updated_at, id)` tie-breaker watermarks, avoiding `OFFSET` scans and missed same-timestamp rows).
   - Ingesting from **Cloud Object Storage** (S3/blob prefix conventions `dt=YYYY-MM-DD/`, manifest/processed-object tracking, local MinIO or filesystem-backed S3 adapter).
   - **Streaming sources (introductory exposure only)**: event-log mental model, consumer offsets, at-least-once vs. exactly-once semantics, and bridging events into micro-batch warehouse loads.
   - Full vs. incremental loads, watermark persistence, checkpointing, and retry mechanisms at the pipeline-run level.
9. **Proposed Chapter Structure (8 Chapters):**
   - `ing-01-etl-vs-elt-and-ingestion-architecture`: Comparing ETL vs. ELT, raw immutable landing zones, and separating extraction from transformation. (~2.0h)
   - `ing-02-rest-api-extractors`: Paginated API extraction, rate-limit-aware pacing, raw payload archiving, and handling mid-pagination failures. (~3.0h)
   - `ing-03-csv-json-ndjson-file-ingestion`: Chunked/streaming file reads, UTF-8/BOM/delimiter traps, NDJSON vs. giant JSON arrays, and atomic file staging. (~2.5h)
   - `ing-04-relational-database-extraction`: Incremental SQL extraction with composite `(updated_at, id)` watermarks, read consistency, and batching. (~3.0h)
   - `ing-05-cloud-object-storage-ingestion`: Object-store mental model (buckets, keys, immutability, Hive-style `dt=` prefixes), listing/downloading new objects safely. (~3.0h)
   - `ing-06-streaming-sources-introductory-model`: *(Introductory Exposure)* Event logs, offsets, consumer groups, at-least-once delivery, and micro-batch sinks—contrasted with batch polling. (~2.5h)
   - `ing-07-full-vs-incremental-loads-and-checkpoints`: Watermark tables in PostgreSQL, lookback windows for late data, and idempotent restart after crash. (~3.0h)
   - `ing-08-pipeline-retries-and-integration-testing`: End-to-end connector testing with simulated source outages, checkpoint verification, and structured run summaries. (~3.0h)
10. **Practical Learning:**
    - Multi-source extractor lab: extract from a paginated REST API, a daily NDJSON/CSV drop in object storage (MinIO/local S3), and a source PostgreSQL table into raw landing storage.
    - Watermark edge-case lab: reproduce missed rows from a naive `>` timestamp filter and fix it with a `>=` + composite `(updated_at, id)` tie-breaker + idempotent upsert.
    - Crash-recovery lab: kill an ingestion run at page 3 of 5, restart it, and verify checkpoint resume without data loss.
11. **Assessment Approach:**
    - Architecture selection scenarios (ETL vs. ELT, full vs. incremental, watermark bug diagnosis).
    - Executable multi-source connector challenges verified with `pytest` against simulated crashes and boundary timestamps.
12. **Competencies Supported:**
    - `comp-data-ingestion-pipelines`: Design and implement incremental, checkpointed data extraction pipelines across APIs, files, databases, and object storage.
13. **Project Relationship:**
    - Supplies all source connectors, raw payload storage, and incremental/retry mechanics for the *API-to-Warehouse Pipeline* project.
14. **Estimated Learning Hours:** **22 hours** (8 chapters).
15. **Difficulty Progression:** ETL/ELT architecture → single-source REST & file extractors → RDBMS & object-storage incremental extraction → streaming mental model → checkpointed multi-source resilience.

---

## Book 3.4 — Data Quality, Schema Contracts & Storage Formats

1. **Book Title:** Data Quality, Schema Contracts & Storage Formats *(shortTitle: `Quality & Formats`)*
2. **Book Slug:** `data-pipeline-quality-formats` (Book ID: `data-pipeline-quality-formats`)
3. **Book Description:** Protect analytical warehouses from silent corruption—enforcing schema contracts, quarantining malformed records, deduplicating idempotently, engineering columnar Apache Parquet storage, and tracking data quality and lineage.
4. **Purpose:** Moving data fast without validation simply propagates corrupt data faster. This Book teaches the defensive data-engineering layer: schema contracts, dead-letter quarantine, deterministic deduplication, columnar Parquet storage internals, automated quality gates, and end-to-end lineage.
5. **Target Learner:** Learners who can extract data from APIs/files/databases and write to PostgreSQL, ready to harden pipelines against schema drift, corrupt records, duplicates, and storage inefficiencies.
6. **Prerequisites:**
   - `comp-py-data-io-testing`
   - `comp-db-relational-design`
   - `comp-data-ingestion-pipelines` (or equivalent extraction familiarity)
7. **Learning Outcomes:**
   - **Apply** strict schema validation (Pydantic / Arrow schemas) and handle schema evolution (additive vs. breaking changes).
   - **Create** malformed-record quarantine (dead-letter) workflows that isolate bad rows with diagnostic context instead of crashing an entire batch or silently dropping data.
   - **Apply** deterministic deduplication strategies across raw landing, staging, and PostgreSQL target tables.
   - **Analyze** Apache Parquet's columnar internals (row groups, column chunks, dictionary/RLE encoding, Snappy/Zstd compression, min/max statistics, predicate pushdown) and benchmark Parquet vs. CSV/JSON.
   - **Create** automated data quality checks (completeness, uniqueness, freshness, referential/range invariants) and run-level data lineage tracking.
8. **Topic Coverage:**
   - Schema validation & data contracts (field types, nullability, constraints, backward-compatible vs. breaking schema drift).
   - Handling malformed records (fail-fast vs. quarantine/dead-letter tables/files with raw payload + error reason + `run_id`).
   - Deduplication (event-ID vs. content-hash deduplication, window-based `ROW_NUMBER()` vs. `INSERT ... ON CONFLICT`, handling out-of-order duplicates).
   - Apache Parquet file format (row-oriented CSV/JSON vs. columnar Parquet; row groups, pages, compression, schema embedded in footer, predicate & projection pushdown via `pyarrow`/`duckdb`).
   - Data quality checks (row-count thresholds, null-rate assertions, uniqueness, domain-range checks, freshness SLA checks, blocking vs. warning gates).
   - Data lineage (run IDs, source-to-target metadata, ingestion timestamps, `source_file`/`source_endpoint` provenance columns, debugging downstream metrics back to raw inputs).
9. **Proposed Chapter Structure (7 Chapters):**
   - `dpqf-01-schema-validation-and-contracts`: Enforcing typed contracts at ingestion boundaries, Pydantic/PyArrow validation, and classifying breaking vs. non-breaking schema drift. (~2.5h)
   - `dpqf-02-malformed-records-and-quarantine`: Dead-letter/quarantine design, preserving raw unparsed payloads with structured error reasons, and replay workflows. (~2.5h)
   - `dpqf-03-deterministic-deduplication`: Natural keys vs. deterministic content hashes, deduplicating within a batch and across historical PostgreSQL tables. (~2.5h)
   - `dpqf-04-parquet-format-and-columnar-storage`: Row vs. columnar layouts, Parquet anatomy (row groups, column chunks, footer metadata, compression), and projection/predicate pushdown. (~3.5h)
   - `dpqf-05-data-quality-checks-and-gates`: Writing automated pre-load and post-load quality assertions (nulls, uniqueness, volume anomalies, freshness) in Python + SQL. (~2.5h)
   - `dpqf-06-data-lineage-and-pipeline-observability`: Tracking `ingestion_run_id`, source provenance, transformation versions, and tracing a bad warehouse number back to raw source bytes. (~2.5h)
   - `dpqf-07-end-to-end-quality-harness`: Integrating schema validation, quarantine, Parquet archival, PostgreSQL loading, quality gates, and `pytest` verification. (~2.0h)
10. **Practical Learning:**
    - Quarantine & replay lab: feed a batch with 5% corrupt JSON/CSV rows into a validator, route bad rows to a quarantine table/Parquet file with error codes, fix the parser, and replay.
    - Parquet benchmark lab: convert a 500k-row CSV dataset into Parquet (`pyarrow`), inspect footer metadata, and compare file size and selective-column query speed against CSV/JSON.
    - Quality gate & lineage lab: implement `pipeline_runs` and `dq_check_results` tables in PostgreSQL so every loaded record carries `run_id` provenance and fails closed on duplicate primary keys.
11. **Assessment Approach:**
    - Parquet internal-mechanics and schema-evolution reasoning questions.
    - `pytest` + `pyarrow` + PostgreSQL challenges verifying quarantine routing, idempotent deduplication, Parquet schema/compression, and data-quality gate failures.
12. **Competencies Supported:**
    - `comp-data-quality-formats`: Enforce schema contracts, quarantine malformed records, deduplicate datasets, engineer Parquet storage, and implement data quality checks and lineage.
13. **Project Relationship:**
    - Supplies the validation, quarantine, Parquet raw/staged archival, deduplication, quality-gate, and lineage backbone of the *API-to-Warehouse Pipeline* project.
14. **Estimated Learning Hours:** **18 hours** (7 chapters).
15. **Difficulty Progression:** Schema contracts → quarantine routing → cross-batch deduplication → Parquet columnar internals → automated quality gates & lineage synthesis.
