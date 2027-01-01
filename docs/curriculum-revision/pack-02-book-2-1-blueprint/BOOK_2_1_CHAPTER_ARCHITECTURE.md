# Book 2.1 — Chapter Architecture (10 Chapters, 22.0 Hours)
## SQL Querying & Relational Foundations (`sql-foundations`)

The chapter count (**10 chapters**, **22.0 hours**) emerged directly from conceptual dependencies: separating the relational model/bag semantics (`sqlf-01`) from `WHERE`/sorting/logical execution (`sqlf-02`), placing 3-valued `NULL` logic (`sqlf-03`) *before* DML (`sqlf-04`) and `GROUP BY` (`sqlf-05`), dedicating a full chapter to `CASE` + conditional aggregation (`sqlf-06`), giving joins & fan-out (`sqlf-07`) 3.0 hours, pairing set ops with duplicate detection & non-correlated subqueries (`sqlf-08`), covering `TIMESTAMPTZ` & half-open ranges (`sqlf-09`), and closing with constraint-aware debugging & an integrated SQL engineering capstone chapter (`sqlf-10`).

---

## Module 1: Relational Foundations & Single-Table Querying (`sqlf-m1-foundations`)

### Chapter 1 — `sqlf-01-relational-model-and-bag-semantics` (1.75h / 105m)
- **Title:** The Relational Model, Set vs. Bag Semantics & Declarative Querying
- **Purpose:** Replace spreadsheet/loop mental models with relational thinking before writing complex SQL.
- **Core Concepts:** Relations, tuples, attributes, domains, `PK`/`FK` concepts, declarative vs imperative, Codd's set model vs SQL bags (multisets), relational algebra ($\sigma, \pi$), unordered rows.
- **Detailed Topics:** Reading `commerce-orders-v1` schema; why `SELECT` allows duplicates; `DISTINCT` cost/intent; why table row order is never guaranteed.
- **Prerequisites:** Pack 01 (`comp-py-data-io-testing`, `comp-linux-userspace-fs`).
- **Learning Outcomes:** `sqlf-outcome-1`.
- **Conceptual Depth:** Contrasts Codd (1970) set theory with ISO/IEC 9075 bag semantics.
- **Practical Skills:** Inspect `SqlSchemaBrowser`, run projection/selection queries, distinguish `SELECT` vs `SELECT DISTINCT`.
- **Misconceptions:** *"Tables store rows in insertion order"*; *"SQL automatically deduplicates outputs."*
- **Exercises & Assessment:** Predict-output on duplicate projection; `sql-challenge` unique customer regions/tiers; MCQ on set vs bag; `sqlf01-mastery`.
- **References:** SRC-CODD70, SRC-TEXT-SKS Ch. 2, SRC-PG16-QRY §7.1.
- **Connections:** Sets up `sqlf-02` logical execution order.

### Chapter 2 — `sqlf-02-select-where-order-limit` (2.0h / 120m)
- **Title:** Projection, Filtering, Sorting & Logical Execution Order
- **Purpose:** Master single-table querying and PostgreSQL scalar/type behavior while internalizing logical vs lexical clause order.
- **Core Concepts:** Logical order (`FROM` → `WHERE` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`/`OFFSET`), boolean precedence (`AND`/`OR`/`NOT`), `BETWEEN`, `IN`, `LIKE`/`ILIKE` with `ESCAPE` for literal `%`/`_`, `INTEGER` division truncation vs `::numeric`, `FETCH FIRST ... WITH TIES`.
- **Detailed Topics:** Why `WHERE` cannot see `SELECT` aliases; `ORDER BY` multi-key tie-breaking; `LIMIT` instability without deterministic tie-breaker.
- **Prerequisites:** `sqlf-01`.
- **Learning Outcomes:** `sqlf-outcome-1`.
- **Practical Skills:** Write deterministic paginated/sorted queries, cast numeric ratios safely.
- **Misconceptions:** *"WHERE can reference a SELECT alias"*; *"`5 / 2` returns `2.5` in PostgreSQL"*; *"`LIMIT` without `ORDER BY` is deterministic."*
- **Exercises & Assessment:** Alias-in-`WHERE` debugging; integer-division fix; `ORDER BY` tie-breaking `sql-challenge`; `sqlf02-mastery`.
- **References:** SRC-PG16-QRY §7.2, §7.5–7.6; SRC-PG16-TYPE §8.1.
- **Connections:** Feeds 3VL predicate evaluation in `sqlf-03`.

### Chapter 3 — `sqlf-03-null-three-valued-logic` (2.25h / 135m)
- **Title:** Three-Valued Logic, NULL Semantics & Defensive Expressions
- **Purpose:** Eliminate `NULL`-induced silent data loss across predicates, sorting, and expressions.
- **Core Concepts:** `TRUE`/`FALSE`/`UNKNOWN`, 3VL truth tables, `WHERE` rejecting `UNKNOWN`, `IS [NOT] NULL`, `IS [NOT] DISTINCT FROM`, `COALESCE`, `NULLIF`, `NULLS FIRST`/`LAST` defaults, `NOT IN (..., NULL)` zero-row trap.
- **Detailed Topics:** Why `col = NULL` and `col <> NULL` both fail; PostgreSQL sorting `NULL` largest by default (`ASC` -> `NULLS LAST`); `COALESCE` short-circuiting & strict common-type resolution (`::text` cast required when mixing `NUMERIC` and `TEXT`).
- **Prerequisites:** `sqlf-02`.
- **Learning Outcomes:** `sqlf-outcome-2`.
- **Practical Skills:** Audit `orders.discount_pct` (`NULL` vs `0.00`), replace unsafe `<>` with `IS DISTINCT FROM`, guard division with `NULLIF`.
- **Misconceptions:** *"`NULL = NULL` is TRUE"*; *"`col <> 'x'` includes NULL rows"*; *"`NOT IN (subquery)` works when subquery contains a NULL."*
- **Exercises & Assessment:** 3VL truth-table predict-output; fix `NOT IN` bug; `COALESCE` + `NULLS FIRST` `sql-challenge`; `sqlf03-mastery`.
- **References:** SRC-PG16-FUNC §9.1–9.2, §9.18; SRC-PG16-QRY §7.5; SRC-TEXT-DATE.
- **Connections:** Mandatory safety gate before `sqlf-04` (DML) and `sqlf-05` (aggregates).

### Chapter 4 — `sqlf-04-safe-dml-and-returning` (1.75h / 105m)
- **Title:** Safe Data Manipulation: `INSERT`, `UPDATE`, `DELETE` & `RETURNING`
- **Purpose:** Perform single- and multi-row mutations safely with explicit `WHERE` verification and constraint awareness.
- **Core Concepts:** `INSERT INTO ... VALUES` (single/multi-row), `UPDATE ... SET ... WHERE`, `DELETE FROM ... WHERE`, `RETURNING`, single-statement atomicity, `RESTRICT` vs `CASCADE` FK behavior on `commerce-orders-v1`.
- **Detailed Topics:** Preview-with-`SELECT` before `UPDATE`/`DELETE`; `NULL`-aware `WHERE` predicates in DML; `SqlLab` (`idb://`) persistent sandbox vs `Reset DB` vs `sql-challenge` (`memory://`) isolated grading. Note that `sqlGrader.ts` grades post-DML table state via `assertionSql` (discarding `RETURNING` result sets from `exec()`), so `RETURNING` is practiced interactively in `SqlLab` and checked via `predict-output`/`mcq`.
- **Prerequisites:** `sqlf-02`, `sqlf-03`.
- **Learning Outcomes:** `sqlf-outcome-3`.
- **Practical Skills:** Insert products/orders cleanly, apply targeted `UPDATE` with `RETURNING`, handle `ON DELETE RESTRICT` errors.
- **Misconceptions:** *"Omitting `WHERE` in `UPDATE`/`DELETE` only affects the current row"*; *"Partial `INSERT` rows succeed if one row fails."*
- **Exercises & Assessment:** `readOnly: false` DML drills graded via `assertionSql` + static `expectedRows`; `sqlf04-mastery`.
- **References:** SRC-PG16-SEL (`INSERT`, `UPDATE`, `DELETE`), SRC-REPO-MAT.
- **Connections:** Prepares learners for data-cleaning mutations and Book 2.3 DDL/DML.

---

## Module 2: Aggregation & Conditional Logic (`sqlf-m2-aggregation`)

### Chapter 5 — `sqlf-05-aggregation-groupby-having` (2.25h / 135m)
- **Title:** Aggregation, `GROUP BY` & `HAVING`
- **Purpose:** Master row-collapsing summarization, NULL behavior in aggregates, and row-vs-group filtering.
- **Core Concepts:** `COUNT(*)` vs `COUNT(col)` vs `COUNT(DISTINCT col)`, `SUM`/`AVG`/`MIN`/`MAX`, empty-table scalar aggregate (1 row) vs `GROUP BY` (0 rows), `GROUP BY` grouping keys & SQL:1999 PK functional dependency rule, `WHERE` (pre-group) vs `HAVING` (post-group).
- **Detailed Topics:** Why `AVG(discount_pct)` differs from `AVG(COALESCE(discount_pct, 0))`; grouping on expressions; why `SELECT` cannot project ungrouped non-dependent columns (plus PG's `GROUP BY <select_alias>` extension vs ISO SQL).
- **Prerequisites:** `sqlf-02`, `sqlf-03`.
- **Learning Outcomes:** `sqlf-outcome-4`.
- **Practical Skills:** Summarize order counts, revenue metrics, and customer tier breakdowns; debug `WHERE` vs `HAVING` errors.
- **Misconceptions:** *"`COUNT(col)` counts NULLs"*; *"`AVG(col)` treats NULL as 0"*; *"`HAVING` can be used instead of `WHERE` with identical cost/semantics."*
- **Exercises & Assessment:** Predict-output on `COUNT(*)` vs `COUNT(discount_pct)`; empty-table `GROUP BY` check; multi-metric summary `sql-challenge`; `sqlf05-mastery`.
- **References:** SRC-PG16-QRY §7.2.3, SRC-PG16-FUNC §9.21.
- **Connections:** Sets up conditional aggregation (`sqlf-06`) and grouped joins (`sqlf-07`).

### Chapter 6 — `sqlf-06-case-and-conditional-aggregation` (1.75h / 105m)
- **Title:** Conditional Logic, Safe Arithmetic & Conditional Aggregation
- **Purpose:** Express branching business rules, safe ratios, and cross-tabbed metrics cleanly in SQL.
- **Core Concepts:** Simple vs searched `CASE`, `CASE` sequential evaluation order & `ELSE NULL` default, `NULLIF` division-by-zero protection, `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` vs PostgreSQL `COUNT(*) FILTER (WHERE ...)`.
- **Detailed Topics:** Bucketing tiers/order sizes; pivoting status counts (`paid`, `pending`, `cancelled`) into columns; `NUMERIC` precision in percentages.
- **Prerequisites:** `sqlf-03`, `sqlf-05`.
- **Learning Outcomes:** `sqlf-outcome-4`.
- **Practical Skills:** Build status-breakdown pivot queries, compute safe conversion/discount rates without `ZeroDivisionError`.
- **Misconceptions:** *"Omitting `ELSE` in `CASE` defaults to `0` or `''`"* (defaults to `NULL`); *"Order of `WHEN` branches doesn't matter."*
- **Exercises & Assessment:** Debug overlapping `CASE` branches; pivot `orders` by status with `FILTER (WHERE ...)` and `CASE`; `sqlf06-mastery`.
- **References:** SRC-PG16-FUNC §9.18, §9.21 (`FILTER`).
- **Connections:** Essential for post-join conditional metrics in `sqlf-07`.

---

## Module 3: Multi-Table Reasoning, Sets & Time (`sqlf-m3-joins-sets-time`)

### Chapter 7 — `sqlf-07-joins-and-cardinality` (3.0h / 180m)
- **Title:** Multi-Table Joins, Cardinality & Fan-Out Reasoning
- **Purpose:** Combine normalized tables accurately while preventing the two deadliest SQL bugs: outer-join collapse and 1:N fan-out inflation.
- **Core Concepts:** `INNER JOIN`, `LEFT`/`RIGHT`/`FULL OUTER JOIN`, `CROSS JOIN` (contrasted with legacy comma-join and silent `NATURAL JOIN` hazards), self-joins, `ON` vs `WHERE` predicate placement on outer joins, `NULL` join keys never matching, 1:1 / 1:N / M:N cardinality, fan-out inflation before `GROUP BY`.
- **Detailed Topics:** Tracing `customers (4) -> orders (5) -> order_items (6)` row multiplication; why Devon (`customer_id = 4`, 0 orders) disappears if `WHERE o.status = 'paid'` is placed outside `LEFT JOIN ... ON`; multi-join revenue calculation (`quantity * unit_price * (1 - COALESCE(discount_pct, 0) / 100)`).
- **Prerequisites:** `sqlf-01`, `sqlf-03`, `sqlf-05`.
- **Learning Outcomes:** `sqlf-outcome-5`.
- **Practical Skills:** Write multi-table `LEFT JOIN` + `COALESCE` customer revenue reports; diagnose and fix doubled/inflated totals.
- **Misconceptions:** *"`LEFT JOIN` always keeps left rows even with a `WHERE` filter on the right table"*; *"Joining two tables can't change `SUM` on the parent table."*
- **Exercises & Assessment:** Predict row counts on `LEFT`/`FULL` joins with `NULL`s; fan-out bug hunt (`order_notes` 1:N join); `sqlf07-mastery`.
- **References:** SRC-PG16-QRY §7.2.1, SRC-TEXT-SKS Ch. 3, SRC-UNI-STAN.
- **Connections:** Motivates derived-table pre-aggregation in `sqlf-08`.

### Chapter 8 — `sqlf-08-set-ops-duplicates-and-subqueries` (2.5h / 150m)
- **Title:** Set Operations, Duplicate Detection & Foundational Subqueries
- **Purpose:** Control duplicates explicitly, combine result sets, and isolate query grain using non-correlated subqueries and simple derived tables.
- **Core Concepts:** Duplicate detection (`GROUP BY ... HAVING COUNT(*) > 1`), `DISTINCT` vs `DISTINCT ON`, `UNION` vs `UNION ALL`, `INTERSECT`, `EXCEPT`, union compatibility, `NULL` equality in set ops, non-correlated `IN` vs simple existence-check correlated `EXISTS`/`NOT EXISTS` anti-joins, and simple `FROM (...) AS sub` derived tables (pre-aggregating before joining).
- **Detailed Topics:** Why `NOT EXISTS` beats `NOT IN` when `NULL`s may exist; using a derived table in `FROM` to avoid 1:N fan-out without needing Book 2.2 CTEs yet. *(Explicitly defers correlated scalar subqueries, nested correlation, `WITH` CTEs, and window functions to Book 2.2).*
- **Prerequisites:** `sqlf-05`, `sqlf-07`.
- **Learning Outcomes:** `sqlf-outcome-6`.
- **Practical Skills:** Find customers with zero paid orders (`EXCEPT` and `NOT EXISTS`); detect duplicate emails/events; pre-aggregate order totals in a derived table before joining.
- **Misconceptions:** *"`UNION` and `UNION ALL` return the same rows"*; *"`NULL`s don't match in `INTERSECT`/`EXCEPT`."*
- **Exercises & Assessment:** Duplicate-event detection lab; `NOT IN` vs `NOT EXISTS` diagnosis; derived-table grain fix; `sqlf08-mastery`.
- **References:** SRC-PG16-QRY §7.4, SRC-PG16-SEL (`DISTINCT ON`).
- **Connections:** Direct bridge to Book 2.2 (`analytical-sql`) CTEs and window functions.

### Chapter 9 — `sqlf-09-date-time-and-timezones` (2.25h / 135m)
- **Title:** Date, Time, Timezones & Temporal Aggregations
- **Purpose:** Eliminate timezone drift and boundary-truncation errors on real event timestamps.
- **Core Concepts:** `DATE`, `TIME`, `TIMESTAMP` (naive) vs `TIMESTAMPTZ` (UTC-normalized instant), `INTERVAL`, `DATE_TRUNC`, `EXTRACT`, `AT TIME ZONE`, half-open interval filtering (`>= start AND < next_start`) vs `BETWEEN` boundary bugs.
- **Detailed Topics:** Querying `commerce-orders-v1.ordered_at` across months/days; why `BETWEEN '2026-03-01' AND '2026-03-31'` drops March 31 afternoon timestamps; UTC storage + reporting timezone conversion.
- **Prerequisites:** `sqlf-02`, `sqlf-05`, `sqlf-07`.
- **Learning Outcomes:** `sqlf-outcome-7`.
- **Practical Skills:** Monthly/daily revenue rollups with `DATE_TRUNC`, timezone-safe filtering, calculating order-to-signup intervals.
- **Misconceptions:** *"`TIMESTAMPTZ` stores the original timezone string"*; *"`BETWEEN '2026-03-01' AND '2026-03-31'` includes all of March 31."*
- **Exercises & Assessment:** Fix `BETWEEN` timestamp bug; monthly fulfillment report `sql-challenge`; `sqlf09-mastery`.
- **References:** SRC-PG16-TYPE §8.5, SRC-PG16-FUNC §9.9.
- **Connections:** Feeds temporal reporting in `sqlf-10` and date spines in Book 2.2.

---

## Module 4: Verification & Integrated SQL Engineering (`sqlf-m4-integration`)

### Chapter 10 — `sqlf-10-query-correctness-and-integration` (2.5h / 150m)
- **Title:** Query Correctness, Integrity Constraints & Integrated Problem-Solving
- **Purpose:** Synthesize all Book 2.1 skills to debug broken production queries, reason from `PK`/`FK`/`UNIQUE`/`CHECK` constraints, and solve unfamiliar end-to-end business problems.
- **Core Concepts:** Reading `PK`/`FK`/`UNIQUE`/`CHECK` constraints as query invariants (e.g., `UNIQUE` prevents 1:1 fan-out; `NOT NULL` removes 3VL hazard), the 5-step SQL Verification Checklist (Grain → Join Cardinality → NULL Propagation → Type/Division → Temporal Boundaries), decomposing unfamiliar business specs.
- **Detailed Topics:** Integrated multi-bug triage on `commerce-orders-v1` + messy fulfillment `seedSql` (fixing fan-out + `NULL` `discount_pct` + `LEFT JOIN` `WHERE` trap + integer division + half-open date range); Level 5 integrated assignment.
- **Prerequisites:** `sqlf-04`, `sqlf-06`, `sqlf-08`, `sqlf-09`.
- **Learning Outcomes:** `sqlf-outcome-8` (integrating `1`–`7`).
- **Practical Skills:** Debug multi-defect analytical queries; write and self-verify an executive fulfillment & revenue report from scratch.
- **Misconceptions:** *"If a SQL query runs without syntax errors and returns plausible numbers, it is correct."*
- **Exercises & Assessment:** Multi-bug query audit; unfamiliar business spec synthesis; comprehensive `sqlf10-mastery` integrated assessment.
- **References:** SRC-PG16-QRY, SRC-TEXT-SKS, SRC-UNI-CMU.
- **Connections:** Grants `comp-sql-core-querying`, unlocking Books 2.2 (`analytical-sql`) and 2.3 (`relational-database-design`).
