# Book 2.1 — Placement and Industry Alignment
## SQL Querying & Relational Foundations (`sql-foundations`)

---

## 1. Foundational Competency Mapping (Data Engineering & Backend Interviews)

Book 2.1 builds durable problem-solving competence—not memorized LeetCode tricks—across all foundational SQL interview and production engineering areas:

| Competency Area | Where Mastered in Book 2.1 | Real-World & Interview Task |
|---|---|---|
| **Filtering & Deterministic Sorting** | Ch 2 (`sqlf-02`) | Paginated API queries, tie-breaking `ORDER BY`, `FETCH FIRST ... WITH TIES`, avoiding `SELECT` alias / integer-division bugs |
| **NULL & Three-Valued Logic** | Ch 3 (`sqlf-03`) | Explaining `NOT IN (..., NULL)` zero-row failures, `IS DISTINCT FROM` change detection, `COALESCE` / `NULLIF` guards |
| **Safe DML & Data Fixes** | Ch 4 (`sqlf-04`) | Backfilling/correcting bad rows safely with `WHERE` preview and `RETURNING` verification |
| **Aggregation & `GROUP BY`/`HAVING`** | Ch 5–6 (`sqlf-05`, `sqlf-06`) | Computing `COUNT(*)` vs `COUNT(col)` vs `COUNT(DISTINCT)`, conditional pivots (`CASE` / `FILTER`), filtering post-aggregation |
| **Joins & Cardinality Reasoning** | Ch 7 (`sqlf-07`) | Finding unmatched entities (`LEFT JOIN ... WHERE right_pk IS NULL`), diagnosing 1:N fan-out revenue doubling, fixing `ON` vs `WHERE` |
| **Duplicate Detection & Set Ops** | Ch 8 (`sqlf-08`) | Isolating duplicate keys (`HAVING COUNT(*) > 1`), comparing tables (`EXCEPT` / `NOT EXISTS`), derived-table pre-aggregation |
| **Temporal & Timezone Querying** | Ch 9 (`sqlf-09`) | Monthly/daily cohort bucketing with `DATE_TRUNC` and half-open `[start, end)` UTC ranges |
| **Query Debugging & Verification** | Ch 10 (`sqlf-10`) | Auditing broken SQL under time pressure and defending query correctness from schema constraints |

---

## 2. Explicit Split: Book 2.1 vs. Later Books for Interview Readiness

- **Mastered in Book 2.1 (Foundational):** Filtering, 3VL `NULL`s, `GROUP BY`/`HAVING`, `CASE`/`FILTER`, `INNER`/`LEFT`/`FULL`/self-joins, fan-out debugging, duplicate detection, `EXISTS` vs `IN`, set ops, `DATE_TRUNC` & half-open ranges.
- **Deferred to Book 2.2 (`analytical-sql`):** Top-N per group with `ROW_NUMBER()`, `RANK()` vs `DENSE_RANK()`, `LAG`/`LEAD` retention/sessionization, rolling 7-day `ROWS`/`RANGE` frames, recursive CTEs.
- **Deferred to Book 2.3–2.5:** `1NF`–`3NF` schema design, `EXPLAIN (ANALYZE, BUFFERS)` query tuning, MVCC/deadlocks, star schemas & SCD Type 2.
