# Pack 02 — Academic Blueprint: SQL & Database Engineering

**Document Status:** Academic Architecture Specification (Design-Only)  
**Target Pack ID:** `sql-database-engineering`  
**Target Pathway Position:** Pack 02 of 18-Month Data Engineer Pathway (Months 3–4)  
**Pack Project:** `relational-data-platform` (*Relational Data Platform*)  
**Primary Stack:** PostgreSQL 16+, Python 3.12+ (`psycopg` v3), SQL, Alembic / SQL Migrations

---

## 1. Pack Identity, Career Alignment & Entry Assumptions

### 1.1 Purpose
Pack 02 transforms a learner who already knows Python programming, Linux CLI workflows, Git, basic networking, and foundational CS concepts (Pack 01) into an engineer capable of **designing relational schemas, writing complex analytical SQL, diagnosing PostgreSQL query performance and concurrency issues, and modelling analytical warehouses**.

Rather than treating SQL as isolated query syntax or databases as opaque ORMs, Pack 02 teaches databases from first principles: set-based relational logic, storage/index trade-offs, MVCC transaction isolation, and dimensional modelling for analytics.

### 1.2 Entry Prerequisites (From Pack 01)
Pack 02 assumes—and does **not** re-teach from scratch—the following Pack 01 competencies:
- **`comp-py-memory-execution`**: Variables, data structures (`dict`, `list`, `set`), functions, exceptions, context managers.
- **`comp-py-data-io-testing`**: File I/O, JSON/CSV parsing, `pytest` unit testing, structured logging.
- **`comp-py-http-cli-engineering`**: Consuming HTTP APIs cleanly, timeouts, CLI tooling.
- **`comp-linux-userspace-fs`**: Navigating WSL2/Ubuntu filesystems, permissions, environment variables, process basics.
- **`comp-linux-services-diagnostics`**: Inspecting running services (`systemd`/ports), reading logs, troubleshooting local daemons.

### 1.3 Pack-Level Learning Outcomes
Upon completing Pack 02 and the *Relational Data Platform* project, the learner can:
1. Write, debug, and optimize multi-table analytical SQL queries using joins, CTEs, subqueries, and window functions on real, messy datasets.
2. Design normalized (`1NF`–`3NF`) PostgreSQL schemas with explicit constraints, appropriate data types (`JSONB`, timestamps, numerics), and repeatable versioned migrations.
3. Diagnose slow queries and concurrency anomalies using `EXPLAIN (ANALYZE, BUFFERS)`, index design trade-offs, MVCC isolation levels, and connection pooling.
4. Contrast OLTP and OLAP workloads and design star/snowflake dimensional models with Slowly Changing Dimensions (SCD Type 1 & Type 2) and incremental loading patterns.
5. Build an end-to-end Python + PostgreSQL *Relational Data Platform* that ingests external data, persists raw records, transforms them into relational and analytical tables, and exposes verified analytical queries.

---

## 2. Evaluation of the Preliminary 5-Book Proposal

The academic development brief proposed 5 Books for Pack 02:
1. *SQL Fundamentals*
2. *Advanced SQL & Analytical Queries*
3. *Relational Database Engineering*
4. *PostgreSQL Internals & Performance*
5. *Data Modelling & Warehousing*

**Academic Decision: Retain 5 Books (with sharpened boundaries).**

| Preliminary Book | Retained? | Refined Book Title & Slug | Academic Justification |
|---|---|---|---|
| 1. SQL Fundamentals | **Yes** | **SQL Querying & Relational Foundations** (`sql-foundations`) | Core set-based querying, CRUD, aggregation, joins, NULL logic, and date/time operations form a cohesive ~16h unit. Separating this from window functions prevents cognitive overload and makes Book 1 reusable for non-data-engineering tracks (e.g., Backend). |
| 2. Advanced SQL & Analytical Queries | **Yes** | **Analytical SQL & Query Composition** (`analytical-sql`) | Subqueries, correlated subqueries, CTEs, window functions (`ROW_NUMBER`, `RANK`, `LAG`, `LEAD`), running totals, and multi-stage analytical queries require a distinct mental model (row-order frames vs. `GROUP BY` collapse) and ~18h of real-dataset practice. |
| 3. Relational Database Engineering | **Yes** | **Relational Database Design & PostgreSQL Foundations** (`relational-database-design`) | Covers relational modeling, keys, constraints, 1NF–3NF normalization, PostgreSQL data types + `JSONB`, schema migrations, and backup/restore (`pg_dump`/`pg_restore`). Distinct from runtime query tuning so learners master *structural correctness* before *performance internals*. |
| 4. PostgreSQL Internals & Performance | **Yes** | **PostgreSQL Internals, Transactions & Performance** (`postgresql-internals-performance`) | Indexes & write trade-offs, `EXPLAIN ANALYZE` execution plans, ACID, MVCC, isolation levels & locking, and connection pooling share a unified runtime/systems mental model (~18h). |
| 5. Data Modelling & Warehousing | **Yes** | **Data Modelling & Analytical Warehousing** (`data-modelling-warehousing`) | Bridges OLTP databases to OLAP warehouses, dimensional schemas (star/snowflake), SCD Types 1 & 2, data lakes vs. warehouses, and batch vs. incremental loading (~16h). |

**Why not merge Books 3 and 4?** Merging structural schema design/migrations/backups with MVCC locking, query planner trees, and connection pooling would create an overloaded ~36h mega-book mixing two different cognitive modes (logical data modeling vs. database engine runtime behavior). Keeping them separate also preserves standalone reusability: backend learners can take Books 1 + 3, while data/platform engineers continue through Books 2, 4, and 5.

---

## 3. Pack 02 Architecture & Weekly Pacing (Months 3–4)

### 3.1 Competency Progression Flow

```text
[Pack 01 Competencies]
        │
        ▼
[Book 1: sql-foundations] (16h)
        │
        ├──────────────────────────────┐
        ▼                              ▼
[Book 2: analytical-sql] (18h)   [Book 3: relational-database-design] (18h)
        │                              │
        │                              ▼
        │                        [Book 4: postgresql-internals-performance] (18h)
        │                              │
        └──────────────┬───────────────┘
                       ▼
        [Book 5: data-modelling-warehousing] (16h)
                       │
                       ▼
        [Pack 02 Project: Relational Data Platform] (20h integration)
```

*Note:* Books 2 and 3 both depend on Book 1 (`sql-foundations`) and can be studied sequentially (recommended: Book 1 → Book 3 → Book 2 → Book 4 → Book 5, or Book 1 → Book 2 → Book 3 → Book 4 → Book 5). Sequencing Book 3 before Book 4 is mandatory because understanding indexes, `EXPLAIN ANALYZE`, and locking requires fluency with tables, keys, constraints, and normalized schemas.

### 3.2 Realistic 2-Month Schedule Assessment

| Component | Estimated Hours | Recommended Week Window (8.5–9 Weeks) |
|---|---:|---|
| Book 1: SQL Querying & Relational Foundations | 16h | Weeks 1–2 |
| Book 3: Relational Database Design & PostgreSQL Foundations | 18h | Weeks 2–4 |
| Book 2: Analytical SQL & Query Composition | 18h | Weeks 4–6 |
| Book 4: PostgreSQL Internals, Transactions & Performance | 18h | Weeks 6–7 |
| Book 5: Data Modelling & Analytical Warehousing | 16h | Weeks 7–8 |
| Pack Project: *Relational Data Platform* (progressive + final integration) | 20h | Progressive across Weeks 3–9 (peak in Week 9) |
| **Total Pack 02** | **106h** | **~12–13 hours/week over 8.5–9 weeks** |

> [!IMPORTANT]
> **Schedule Realism Note:** 106 hours across 8.5 weeks requires **12–13 focused hours per week**. If a learner can only dedicate 8–10 hours/week, Pack 02 realistically requires **10–11 weeks** (2.5 months). No topics are cut to artificially fit a lower-hour budget; instead, the pacing risk is explicitly flagged in `CURRICULUM_GAPS_AND_RECOMMENDATIONS.md`.

---

## 4. Architectural Compliance with Engineering Lab

- **Standalone Books:** Each of the 5 Books is packaged as its own `content/books/<slug>/` unit with its own `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, and `quality-report.json`.
- **Competency-Based Prerequisites:** Books reference `comp-*` IDs rather than hardcoding another Book's internal chapter numbers or JSON structure.
- **Runtime Environments:**
  - Book 1 & Book 2 labs use **in-browser SQLite/DuckDB-WASM or Pyodide SQLite** for zero-friction query drills *plus* **local WSL2 PostgreSQL 16+** exercises for PostgreSQL-specific semantics (`ILIKE`, `DATE_TRUNC`, `FILTER`, `DISTINCT ON`).
  - Books 3, 4, and 5 use **local WSL2 PostgreSQL 16+** (with explicit setup verification) as primary runtime for `EXPLAIN ANALYZE`, concurrent transaction locking, `pg_dump`, and Alembic migrations, paired with browser-based conceptual trace exercises.
- **No Premature Lesson Writing:** Chapter definitions in `PACK_02_BOOK_CATALOG.md` specify titles, scope, practical labs, and assessment strategies only.
