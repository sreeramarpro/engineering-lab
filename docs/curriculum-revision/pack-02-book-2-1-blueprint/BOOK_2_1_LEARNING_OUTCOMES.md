# Book 2.1 — Learning Outcomes Framework
## SQL Querying & Relational Foundations (`sql-foundations`)

Every outcome uses measurable Bloom verbs and maps directly to specific chapters, exercises, and mastery challenges.

---

## 1. Book-Level Learning Outcomes (`book.json -> learningOutcomes`)

| ID | Category | Bloom | Measurable Outcome Statement | Primary Chapters | Mastery Evidence (`assessedBy`) |
|---|---|---|---|---|---|
| `sqlf-outcome-1` | Relational Reasoning & Execution | `understand` | Contrast mathematical relations (sets) with SQL tables (bags), and trace SQL's logical query evaluation order (`FROM`/`JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`). | Ch 1, Ch 2 | `sqlf01-mastery`, `sqlf02-mastery` |
| `sqlf-outcome-2` | NULLs & Defensive Expressions | `analyze` | Predict and control three-valued logic (`TRUE`, `FALSE`, `UNKNOWN`) in predicates, sorting (`NULLS FIRST/LAST`), `COALESCE`/`NULLIF`, `IS DISTINCT FROM`, and `NOT IN` vs `NOT EXISTS` traps. | Ch 3 | `sqlf03-mastery` |
| `sqlf-outcome-3` | Safe Data Manipulation | `apply` | Execute targeted `INSERT`, `UPDATE`, and `DELETE` statements with `WHERE` predicates, foreign-key awareness, and `RETURNING`, verifying post-mutation table state. | Ch 4 | `sqlf04-mastery` |
| `sqlf-outcome-4` | Aggregation & Conditional Logic | `apply` | Summarize relational data using `GROUP BY`, `HAVING`, `NULL`-aware aggregates, `CASE` expressions, and conditional aggregation (`SUM(CASE ...)` / `FILTER`), avoiding `WHERE` vs `HAVING` and integer-division errors. | Ch 5, Ch 6 | `sqlf05-mastery`, `sqlf06-mastery` |
| `sqlf-outcome-5` | Multi-Table Joins & Cardinality | `analyze` | Construct `INNER`, `LEFT`, `RIGHT`, `FULL`, and self-joins from stated schema relationships while preserving unmatched rows (`ON` vs `WHERE`) and diagnosing 1:N fan-out inflation. | Ch 7 | `sqlf07-mastery` |
| `sqlf-outcome-6` | Set Ops, Duplicates & Subqueries | `apply` | Detect duplicate records, choose between `UNION [ALL]`/`INTERSECT`/`EXCEPT`, and compose non-correlated `IN`/`EXISTS` subqueries and simple derived tables to isolate grain before joining. | Ch 8 | `sqlf08-mastery` |
| `sqlf-outcome-7` | Temporal Querying | `apply` | Query `DATE`, `TIMESTAMPTZ`, and `INTERVAL` columns accurately using UTC normalization, `DATE_TRUNC`, and half-open timestamp ranges without boundary-truncation bugs. | Ch 9 | `sqlf09-mastery` |
| `sqlf-outcome-8` | Debugging & Independent Synthesis | `evaluate` | Diagnose faulty queries (grain, NULL, cardinality, boundary, or type errors) and author verified multi-table business queries from unfamiliar specifications using schema constraints. | Ch 10 | `sqlf10-mastery` |

---

## 2. Competency Breakdown by Domain

### A. Conceptual Understanding & Relational Reasoning
- Explain why relational databases separate logical representation from physical storage (data independence).
- Map `SELECT` / `WHERE` / `JOIN` / `UNION` / `EXCEPT` to relational algebra operations ($\pi, \sigma, \bowtie, \cup, -$).
- Explain why SQL permits duplicate rows (bag semantics) and unordered outputs unless `DISTINCT` or `ORDER BY` is specified.

### B. SQL Syntax, Semantics & Type Behavior
- Distinguish `CHAR`/`TEXT`, `INT`/`BIGINT` (integer division) vs `NUMERIC(p, s)` (exact decimals), and `TIMESTAMP` vs `TIMESTAMPTZ`.
- Apply `COALESCE`, `NULLIF`, `IS [NOT] NULL`, `IS [NOT] DISTINCT FROM`, and `CASE` expressions accurately.
- Differentiate PostgreSQL extensions (`DISTINCT ON`, `ILIKE`, `RETURNING`, `FILTER (WHERE ...)`) from portable ISO SQL equivalents.

### C. Query Construction & Interpretation
- Predict exact row counts, column names, `NULL` propagation, and duplicate counts for unseen queries *before* execution.
- Translate multi-clause business requirements into step-by-step SQL (`FROM` -> grain -> filter -> group -> project -> sort).

### D. Debugging, Correctness & Independent Application
- Isolate why a query returns **0 rows** (`NOT IN (..., NULL)` or `WHERE` on nullable outer-join column), **too many rows** (missing join predicate or 1:N fan-out), or **wrong totals** (fan-out before `SUM`, integer division, or `COUNT(*)` vs `COUNT(col)`).
- Verify query correctness using row-count sanity checks, primary-key uniqueness checks, and edge-case inspection.
