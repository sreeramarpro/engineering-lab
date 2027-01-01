# Book 2.1 — Five-Book Scope Ownership Matrix
## Pack 02: SQL & Database Engineering

This matrix guarantees zero unintended duplication across Books 2.1–2.5 while ensuring learners have every prerequisite before encountering advanced topics.

| Topic | Primary Owning Book | Introduced in Book 2.1? | Depth in Book 2.1 | Comprehensive Treatment | Allocation Rationale |
|---|---|---|---|---|---|
| Relational model (relations, tuples, attributes, domains) | **2.1** & **2.3** | **Yes** (Ch 1) | Conceptual reading & schema inspection | **2.1** (querying) + **2.3** (design) | Querying requires knowing tables are unordered multisets of tuples |
| Relational algebra intuition ($\sigma, \pi, \bowtie, \cup, -$) | **2.1** | **Yes** (Ch 1, 7, 8) | Visual & intuitive operator mapping | **2.1** | Connects SQL clauses to set/bag operations without dry formalism |
| `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT`, logical order | **2.1** | **Yes** (Ch 1–2) | **Full mastery** | **2.1** | Core foundation for all subsequent SQL |
| Scalar types (`INT`, `NUMERIC`, `TEXT`, `BOOL`), casting | **2.1** & **2.3** | **Yes** (Ch 2) | Division truncation, `::numeric`, literals | **2.3** (storage, `UUID`, `JSONB`) | Prevents `5/2 = 2` bugs early without storage-layout overload |
| Three-valued logic (`NULL`, `IS NULL`, `COALESCE`, `NULLIF`) | **2.1** | **Yes** (Ch 3) | **Full mastery** (including `NOT IN` trap) | **2.1** | `NULL` errors infect DML, grouping, and joins if delayed |
| Basic DML (`INSERT`, `UPDATE`, `DELETE`, `RETURNING`) | **2.1** | **Yes** (Ch 4) | Single/multi-row mutations + `WHERE` safety | **2.1** (and `MERGE` in **2.5**) | Learners must safely populate/fix data before DDL/migrations |
| `GROUP BY`, `HAVING`, `COUNT(*)` vs `COUNT(col)` | **2.1** | **Yes** (Ch 5) | **Full mastery** (empty sets, PK func dep) | **2.1** (`GROUPING SETS` in **2.2**) | Core summarization foundation |
| `CASE` expressions & `FILTER (WHERE ...)` | **2.1** | **Yes** (Ch 6) | **Full mastery** | **2.1** | Essential for conditional bucketing and pivoting |
| Joins (`INNER`, `LEFT`, `RIGHT`, `FULL`, `CROSS`, self) | **2.1** | **Yes** (Ch 7) | **Full mastery** (`ON` vs `WHERE`, fan-out) | **2.1** (join algorithms in **2.4**) | Join cardinality is the #1 source of production SQL bugs |
| Set ops (`UNION [ALL]`, `INTERSECT`, `EXCEPT`) & duplicate detection | **2.1** | **Yes** (Ch 8) | **Full mastery** | **2.1** | Natural bridge between bag/set theory and deduplication |
| Simple `EXISTS`/`NOT EXISTS` & derived tables (`FROM (...)`) | **2.1** | **Yes** (Ch 8) | Existence-check anti-join (`NOT EXISTS`) & pre-agg `FROM` | **2.2** (correlated scalar subqueries, `WITH` CTEs) | `NOT EXISTS` is essential to replace `NOT IN (..., NULL)` and derived tables solve 1:N pre-agg |
| `DATE`, `TIMESTAMPTZ`, `INTERVAL`, `DATE_TRUNC` | **2.1** | **Yes** (Ch 9) | **Full mastery** (UTC & half-open ranges) | **2.1** (date spines in **2.2**) | Production data is almost always time-indexed |
| `PK`/`FK`/`UNIQUE`/`CHECK` constraints | **2.3** | **Yes** (Ch 1, 4, 10) | **Reading & querying** existing constraints | **2.3** (designing & normalizing) | Learners observe how constraints protect query assumptions |
| Correlated scalar subqueries, nested correlation, `WITH` CTEs, `WITH RECURSIVE` | **2.2** | No | Mentioned only as next-Book bridge | **2.2** (`asql-01`, `asql-02`) | Keeps Book 2.1 focused on single-query relational reasoning |
| Window functions (`ROW_NUMBER`, `RANK`, `LAG`, `ROWS`/`RANGE`) | **2.2** | No | Mentioned only as contrast to `GROUP BY` | **2.2** (`asql-03`–`asql-06`) | Row-preserving frames are a distinct mental model |
| Normalization (`1NF`–`3NF`), `JSONB`, Alembic, `pg_dump` | **2.3** | No | Deferred | **2.3** | Schema design belongs after querying fluency |
| Indexes, `EXPLAIN (ANALYZE, BUFFERS)`, MVCC, locks, pooling | **2.4** | No | Deferred (no premature optimization) | **2.4** | Logical correctness precedes physical execution plans |
| OLTP vs OLAP, Star/Snowflake, SCD Types 1 & 2 | **2.5** | No | Deferred | **2.5** | Dimensional modeling requires SQL + schema mastery |
