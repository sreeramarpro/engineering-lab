# Pack 02 — Five-Book Architecture Decision

**Question:** Does the existing five-Book architecture (`2.1` through `2.5`) remain sufficient to fulfill the clarified Pack 02 educational mission, or is a sixth Book required?

---

## 1. Architectural Decision: **KEEP THE FIVE-BOOK ARCHITECTURE**

**Verdict:** The five-Book structure is **sufficient and pedagogically optimal**. Creating a sixth Book is **unnecessary** and would fragment cohesive topics (such as separating PostgreSQL views/COPY/roles from Book 2.3's database engineering foundation, or separating `pg_stat_statements`/partitioning from Book 2.4's performance & internals).

| Book | ID | Scope & Role in Mission | Blueprint Status | Required Scope Updates |
|---|---|---|---|---|
| **2.1** | `sql-foundations` | Relational model, bag/set semantics, filtering, 3VL `NULL`, safe DML, grouping, `CASE`/`FILTER`, joins, set ops, `TIMESTAMPTZ`. | Stage 2 Approved (`22.0h`); Batch 1 authored | **No scope change.** Fix Batch 1 learner-experience issues before Batch 2. |
| **2.2** | `analytical-sql` | Subqueries, CTEs, `WITH RECURSIVE`, window functions, frames, cohort/funnel/gaps-and-islands synthesis. | Proposed (`18h` est.; Stage 2 pending) | Explicitly include **`GROUPING SETS`/`ROLLUP`/`CUBE`** and **`CROSS JOIN LATERAL`** in Stage 2 blueprint. |
| **2.3** | `relational-database-design` | Relational design, `1NF`–`3NF` + `BCNF`, constraints, PG types & `JSONB`, views/matviews, triggers, migrations, `pg_dump`/PITR, `COPY`, `psycopg v3`, RBAC roles. | Proposed (`18h` est.; Stage 2 pending) | Expand Stage 2 blueprint to include **BCNF**, **views/matviews/triggers**, **`COPY` bulk loading**, **RBAC (`ROLE`/`GRANT`)**, **prepared statements**, and **PITR/WAL concepts** (~20–22h realistic). |
| **2.4** | `postgresql-internals-performance` | Heap pages, MVCC, `VACUUM`/bloat, B-tree/composite/partial/GIN indexes, `CREATE INDEX CONCURRENTLY`, `EXPLAIN (ANALYZE, BUFFERS)`, ACID/isolation, `FOR UPDATE`/`SKIP LOCKED`, deadlocks, pooling, `pg_stat_statements`, partitioning. | Proposed (`18h` est.; Stage 2 pending) | Expand Stage 2 blueprint to include **`CREATE INDEX CONCURRENTLY`**, **`SKIP LOCKED`**, **optimistic vs. pessimistic locking**, **`pg_stat_statements`**, and **declarative partitioning awareness** (~20–22h realistic). |
| **2.5** | `data-modelling-warehousing` | OLTP vs. OLAP, grain, star/snowflake schemas, SCD Types 1 & 2, warehouses vs. lakes, batch vs. incremental (`MERGE`/`ON CONFLICT`), analytical testing. | Proposed (`16h` est.; Stage 2 pending) | Ensure **`MERGE`** + **`COPY`/incremental watermark** synergy and **Pack-level Placement Readiness Assessment** integration. |

---

## 2. Impact on Future Authoring

1. **No changes to Book 2.1's 10-chapter architecture (`sqlf-01`–`sqlf-10`, `22.0h`).** Book 2.1 stays laser-focused on relational querying foundations.
2. **Books 2.2, 2.3, 2.4, and 2.5** must incorporate the targeted gap-closure items (`G-1` through `G-8` in `PACK_02_GAP_ANALYSIS.md`) when their respective Stage 2 academic blueprints are authored.
3. **Pack 02 Capstone (`relational-data-platform`)** remains the build-oriented integration project, complemented by a **Pack 02 Placement-Readiness Assessment** gate.
