# Stage 3: Backend and Data Ingestion

**Goal**: Build reliable backend APIs and resilient data-ingestion pipelines that handle pagination, rate limits, schema validation, failures, and idempotency.

---

## Core Topics to Master

### 1. Backend API Engineering (FastAPI + Python)
- HTTP semantics: methods, status codes (`200`, `201`, `400`, `401`, `403`, `404`, `422`, `429`, `5xx`), headers, idempotency keys
- FastAPI: routing, dependency injection, Pydantic v2 schemas, request/response validation
- Sync vs `async`/`await` (`httpx.AsyncClient`, `asyncio`, connection pools, avoiding blocking calls in event loops)
- Authentication basics: API keys, JWTs, OAuth2 bearer tokens, password hashing
- Database integration (`psycopg` v3 or `SQLAlchemy 2.0`), migrations with `Alembic`

### 2. Data Ingestion Patterns
- Pull (REST/GraphQL API polling, pagination: cursor vs offset) vs Push (webhooks + HMAC signature verification)
- Resilience: timeouts, exponential backoff + jitter (`tenacity`), circuit-breaking concepts
- **Incremental Ingestion**: high-watermark tracking (`updated_at` / cursor state persisted in DB)
- **Idempotency**: `UPSERT` (`INSERT ... ON CONFLICT DO UPDATE`), deduplication keys so re-running never creates duplicate rows
- **Dead-Letter Queues (DLQ)**: isolating malformed records instead of crashing the whole batch

---

## Hands-On Labs

1. **Mock Source API**: Build a FastAPI service simulating a flaky external vendor API (cursor pagination, occasional `429 Retry-After` and `500` errors, webhook events).
2. **Resilient Ingester**: Write an async Python ingester using `httpx` + `pydantic` + `psycopg` that:
   - Fetches pages incrementally using stored watermarks
   - Retries transient errors with exponential backoff
   - Routes invalid records to a `dead_letter_events` table
   - Upserts valid records idempotently into PostgreSQL
3. **Testing**: Write integration tests (e.g., with `pytest` + `TestClient` / mocked HTTP transport) verifying idempotency on re-runs.

---

## Exit Project: End-to-End API + Incremental Ingestion Service

Deliver a Docker-composed stack (`api`, `ingester`, `postgres`) where:
- Re-running the ingester twice produces identical row counts in Postgres.
- Rate-limited (`429`) and malformed payloads are handled gracefully without data loss.
- Health checks (`/healthz`, `/readyz`), structured JSON logs, and `pytest` suite all pass.

**Milestones**: `3.1`, `3.2`, `3.3`, `3.4`.

---

## Curated Resources
- *FastAPI Official Docs* (`fastapi.tiangolo.com`)
- *Pydantic v2 Docs* (`docs.pydantic.dev`)
- *HTTPX & Tenacity Docs* — Async clients and retry strategies
- *Twelve-Factor App* (`12factor.net`) — Config, logs, statelessness
