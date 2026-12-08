# Stage 2: SQL and Database Engineering

**Goal**: Move beyond `SELECT *` to relational modeling, analytical SQL, indexing internals, query-plan tuning, and ACID transactions using PostgreSQL.

---

## Core Topics to Master

### 1. Relational Modeling & Normalization
- Primary/foreign keys, surrogate vs natural keys, constraints (`NOT NULL`, `UNIQUE`, `CHECK`)
- 1NF -> 2NF -> 3NF normalization vs deliberate denormalization for analytics
- Handling many-to-many relationships, soft deletes, timestamps (`TIMESTAMPTZ`), and `UUID` vs `BIGINT`

### 2. Analytical SQL Mastery
- `JOIN` internals (`INNER`, `LEFT`, `CROSS`, anti-joins with `NOT EXISTS`)
- Aggregations (`GROUP BY`, `HAVING`, `FILTER (WHERE ...)`, `ROLLUP`/`CUBE`)
- CTEs (`WITH`, recursive CTEs) and subqueries
- Window functions: `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`, `LAG()`/`LEAD()`, running totals, moving averages (`ROWS BETWEEN ...`)

### 3. Database Internals & Performance
- Storage pages, heap vs index scans, `EXPLAIN (ANALYZE, BUFFERS)`
- Index types: B-Tree, composite index column order, covering indexes (`INCLUDE`), partial indexes, GIN (for `JSONB`/arrays)
- ACID properties, isolation levels (`READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`), MVCC, locks & deadlocks
- Connection pooling concepts (`PgBouncer`), partitioning (range/list)

---

## Hands-On Lab Setup

Spin up local PostgreSQL with Docker (create a `docker-compose.yml` here when you reach Stage 2):
- PostgreSQL 16+ container + `psql` CLI inside WSL or Docker exec
- Load a realistic dataset (~500k–1M rows so index choices visibly change query speed!)

### Lab Exercises
1. **Schema Design**: Model an e-commerce system (`users`, `products`, `orders`, `order_items`, `payments`, `events`) with proper foreign keys, check constraints, and `TIMESTAMPTZ`.
2. **Analytical Queries**: Write queries for 7-day rolling revenue, user cohort retention, top-3 products per category, and funnel conversion rates using CTEs + window functions.
3. **Indexing Lab**: Benchmark a slow query with `EXPLAIN (ANALYZE, BUFFERS)` before and after adding composite and partial indexes. Document execution time & buffer reads.
4. **Concurrency Lab**: Open two `psql` sessions and demonstrate a race condition on inventory decrement, then fix it with `SELECT ... FOR UPDATE` or atomic conditional `UPDATE`.

---

## Exit Project: E-Commerce DB & Query Tuning Report

Deliver inside this folder:
1. `schema.sql` + `seed.py` (generates 500k+ synthetic rows reproducibly).
2. `analytics.sql` (10 non-trivial analytical queries using CTEs & window functions).
3. `tuning_report.md` showing at least 3 slow queries, their `EXPLAIN ANALYZE` plans before/after indexing, and why each index helped.

**Milestones**: `2.1`, `2.2`, `2.3`, `2.4` via `python ../progress.py complete <id>`.

---

## Curated Resources
- *PostgreSQL Official Documentation* (especially Chapters 7, 11, 13, 14)
- *Use The Index, Luke* (`use-the-index-luke.com`) — Best free guide on SQL indexing
- *Designing Data-Intensive Applications* (Ch. 3 & Ch. 7) — Storage engines & transactions
- *PGExercises* (`pgexercises.com`) — Interactive SQL drills
