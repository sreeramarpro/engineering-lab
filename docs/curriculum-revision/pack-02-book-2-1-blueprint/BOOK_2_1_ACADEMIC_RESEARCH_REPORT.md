# Book 2.1 — Academic Research Report
## SQL Querying & Relational Foundations (`sql-foundations`)

**Target Runtime:** PostgreSQL 16+ (via browser PGlite WASM runtime in Stage 1.8)  
**Target Standard Baseline:** ISO/IEC 9075 (SQL Standard) contrasted explicitly with PostgreSQL 16+ behavior  
**Status:** Verified Primary-Source Evidence Register (Design-Only)

---

## 1. Research Methodology & Evidence Classification

Following Engineering Lab's `academic-research` protocol, every technical claim in Book 2.1 is classified into one of three categories:
1. **Verified Fact:** Confirmed directly in PostgreSQL 16 official documentation, Codd's 1970 relational model paper, ISO/IEC 9075 standard semantics, or verified via Stage 1.8 PGlite compatibility tests.
2. **Implementation-Specific Behavior:** Specific to PostgreSQL 16+ / PGlite WASM (e.g., `DISTINCT ON`, `FILTER (WHERE ...)`, `RETURNING`, `NULLS LAST` default for `ASC`, `INTEGER / INTEGER` truncation, `TIMESTAMPTZ` UTC normalization) rather than universal across MySQL/SQLite/SQL Server.
3. **Interpretation / Pedagogical Framing:** Mental models and analogies (e.g., the "pipeline of virtual tables" for `FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT`, or fan-out multiplication diagrams).

---

## 2. Authoritative Primary & Academic Sources

| Source ID | Author / Organization | Title & Section | Canonical URL / Citation | Role in Book 2.1 |
|---|---|---|---|---|
| **SRC-CODD70** | E. F. Codd (IBM, 1970) | *A Relational Model of Data for Large Shared Data Banks*, Communications of the ACM 13(6) | CACM Vol. 13, No. 6 (1970) | Defines mathematical relations ($R \subseteq S_1 \times \dots \times S_n$), tuples, domains, unordered rows, and set semantics |
| **SRC-PG16-QRY** | PostgreSQL Global Dev Group | *PostgreSQL 16 Documentation — Chapter 7: Queries* (7.1–7.8: Table Expressions, Select Lists, Combining Queries, Sorting, `LIMIT`) | `https://www.postgresql.org/docs/16/queries.html` | Authoritative semantics for `FROM`, `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `UNION`/`INTERSECT`/`EXCEPT`, `ORDER BY ... NULLS FIRST/LAST`, `LIMIT`/`OFFSET` |
| **SRC-PG16-SEL** | PostgreSQL Global Dev Group | *PostgreSQL 16 Documentation — SQL Commands: `SELECT`, `INSERT`, `UPDATE`, `DELETE`* | `https://www.postgresql.org/docs/16/sql-select.html` | Authoritative syntax for `DISTINCT ON`, `FETCH FIRST ... WITH TIES`, `RETURNING`, and `GROUP BY` PK functional dependency |
| **SRC-PG16-FUNC** | PostgreSQL Global Dev Group | *PostgreSQL 16 Documentation — Chapter 9: Functions & Operators* (9.1–9.2, 9.9, 9.18, 9.21) | `https://www.postgresql.org/docs/16/functions.html` | Comparison operators, `IS [NOT] DISTINCT FROM`, `COALESCE`, `NULLIF`, `CASE`, `DATE_TRUNC`, `EXTRACT`, `FILTER (WHERE ...)` |
| **SRC-PG16-TYPE** | PostgreSQL Global Dev Group | *PostgreSQL 16 Documentation — Chapter 8: Data Types* (8.1 Numeric, 8.3 Character, 8.5 Date/Time) | `https://www.postgresql.org/docs/16/datatype.html` | `INT`/`BIGINT` division truncation vs `NUMERIC(p,s)` exactness, `TIMESTAMP` vs `TIMESTAMPTZ` UTC normalization |
| **SRC-TEXT-SKS** | Silberschatz, Korth, Sudarshan | *Database System Concepts* (7th Ed., McGraw-Hill) | Ch. 2–3 (Relational Model, Intro to SQL, Intermediate SQL) | Relational algebra ($\sigma, \pi, \bowtie, \cup, -$), null-value three-valued logic, outer-join semantics |
| **SRC-TEXT-EN** | Elmasri & Navathe | *Fundamentals of Database Systems* (7th Ed., Pearson) | Ch. 5–8 (Relational Model, Basic & Complex SQL, Relational Algebra) | Formal domain/tuple constraints, multi-set bag semantics, aggregate grouping invariants |
| **SRC-TEXT-DATE** | C. J. Date | *An Introduction to Database Systems* (8th Ed., Addison-Wesley) | Part II (The Relational Model) | Strict distinction between pure relational sets and SQL bags/NULLs; critical critique of 3VL traps |
| **SRC-UNI-CMU** | Andy Pavlo (CMU) | *CMU 15-445/645: Database Systems* (Modern SQL & Relational Model) | `https://15445.courses.cs.cmu.edu/` | Declarative vs imperative execution, set-vs-bag engineering rationale, practical SQL pitfalls |
| **SRC-UNI-STAN** | Jennifer Widom (Stanford) | *CS145: Introduction to Databases* | Stanford CS145 Relational Algebra & SQL modules | Pedagogical progression from relational algebra to SQL joins, subqueries, and NULLs |
| **SRC-REPO-MAT** | Engineering Lab Stage 1.8 | `POSTGRESQL_COMPATIBILITY_MATRIX.md` & `SQL_STAGE_1_8_FINAL_READINESS_DECISION.md` | Local repo: `docs/curriculum-revision/pack-02-sql-prototype-validation/POSTGRESQL_COMPATIBILITY_MATRIX.md` & `docs/curriculum-revision/pack-02-sql-remediation/SQL_STAGE_1_8_FINAL_READINESS_DECISION.md` | Empirically verified PGlite WASM behavior (`NUMERIC` OIDs, `readOnly` vs `assertionSql`, `commerce-orders-v1`) |

---

## 3. Topic-Level Technical Findings, Scope Decisions & Misconceptions

### 3.1 Relational Model, Algebra & Set vs. Bag Semantics
- **Verified Fact (SRC-CODD70, SRC-TEXT-SKS):** A mathematical relation is a **set** of tuples over named attributes/domains: rows are **unordered** and **no duplicates** exist. Classical relational algebra defines selection ($\sigma_p$), projection ($\pi_a$), Cartesian product ($\times$), join ($\bowtie$), union ($\cup$), and set difference ($-$).
- **SQL Divergence (ISO/IEC 9075, SRC-UNI-CMU):** SQL tables and query outputs are **bags (multisets)** by default. Enforcing duplicate elimination on every projection or join would require expensive global sort/hash passes and would corrupt naive `SUM`/`AVG`/`COUNT` calculations over identical real-world values (e.g., two orders with the same `unit_price`). Learners opt into set semantics explicitly via `DISTINCT` or `UNION`/`INTERSECT`/`EXCEPT`.
- **Common Misconception:** *"Rows in a table come out in insertion order."* Reality: Without `ORDER BY`, SQL gives **no ordering guarantee** (even if a freshly seeded table appears ordered in memory).
- **Book 2.1 Placement:** **Chapter 1** (conceptual foundation) and **Chapter 8** (duplicate detection & set ops). Formal relational-calculus proofs are deferred.

### 3.2 Logical vs. Lexical Query Execution Order
- **Verified Fact (SRC-PG16-QRY §7.2):** SQL is written lexically as `SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT`, but evaluated logically as:
  `FROM / JOIN` $\rightarrow$ `WHERE` $\rightarrow$ `GROUP BY` $\rightarrow$ `HAVING` $\rightarrow$ `SELECT` (window functions in Book 2.2) $\rightarrow$ `DISTINCT` $\rightarrow$ `ORDER BY` $\rightarrow$ `LIMIT / OFFSET`.
- **Pedagogical Impact:** Explaining logical order from Chapter 2 eliminates three classic beginner bugs immediately:
  1. Referencing a `SELECT` column alias inside `WHERE` (fails because `WHERE` runs before `SELECT`).
  2. Filtering an aggregate inside `WHERE` instead of `HAVING`.
  3. Assuming `ORDER BY` runs before `LIMIT` is optional (in fact `LIMIT` without `ORDER BY` returns an arbitrary subset).
- **PostgreSQL-Specific Nuance:** Unlike strict ISO SQL and unlike `WHERE`/`HAVING`, PostgreSQL allows referencing a simple `SELECT` output column alias inside `GROUP BY` (and `ORDER BY`). Book 2.1 notes this as a PostgreSQL extension while teaching learners not to rely on it inside `WHERE`/`HAVING` or across engines.

### 3.3 Data Types, Integer Division & Numeric Exactness
- **Implementation-Specific (SRC-PG16-TYPE §8.1):** In PostgreSQL, `integer / integer` performs **integer division** truncating toward zero (`5 / 2 = 2`, `1 / 2 = 0`), unlike Python 3's `/` (`2.5`). Exact decimal arithmetic (currency, percentages) requires `NUMERIC(p, s)` or explicit casting (`::numeric`), never binary floating-point (`REAL`/`DOUBLE PRECISION`).
- **Book 2.1 Placement:** **Chapter 2** (expressions & casting) and **Chapter 6** (`NULLIF` safe division + `NUMERIC` precision). Deep storage layout (`TOAST`, alignment padding) is deferred to **Book 2.3 / 2.4**.

### 3.4 Three-Valued Logic (3VL) & `NULL` Semantics
- **Verified Fact (ISO/IEC 9075, SRC-PG16-FUNC §9.1–9.2, §9.18):** `NULL` is **not** a value—it marks a missing or unknown value. Standard comparisons (`=`, `<>`, `<`, `>`) with `NULL` return `UNKNOWN` (rendered as `NULL`), never `TRUE` or `FALSE`.
  - `WHERE` keeps **only** rows where the predicate evaluates to `TRUE` (both `FALSE` and `UNKNOWN` are filtered out!).
  - `NOT (UNKNOWN)` is still `UNKNOWN`.
  - **PostgreSQL / SQL-standard NULL-safe equality:** `IS NULL`, `IS NOT NULL`, and `a IS DISTINCT FROM b` / `IS NOT DISTINCT FROM` always return boolean `TRUE` or `FALSE`.
  - **Common-Type Rule (`COALESCE` / `CASE`):** All branches of `COALESCE(...)` and `CASE` must resolve to a compatible common type (e.g., `COALESCE(discount_pct, 'none')` fails in PostgreSQL because `NUMERIC` and `TEXT` cannot be unified without explicit `::text` casting).
  - **Classic `NOT IN` Trap:** `x NOT IN (1, 2, NULL)` expands to `x <> 1 AND x <> 2 AND x <> NULL`, which evaluates to `UNKNOWN` (or `FALSE`) for **every** row, returning **0 rows**! (`NOT EXISTS` is immune to this.)
  - **Sorting Default (Implementation-Specific, SRC-PG16-QRY §7.5):** PostgreSQL treats `NULL` as larger than non-null values (`ASC` defaults to `NULLS LAST`; `DESC` defaults to `NULLS FIRST`).
- **Book 2.1 Placement:** **Chapter 3** (dedicated early chapter before DML, `GROUP BY`, and `JOIN`s).

### 3.5 Safe DML (`INSERT`, `UPDATE`, `DELETE`, `RETURNING`)
- **Verified Fact (SRC-PG16-SEL, SRC-REPO-MAT):** `INSERT`, `UPDATE`, and `DELETE` mutate table state; `RETURNING` is a PostgreSQL extension (also adopted by SQLite, MariaDB, and DuckDB) that returns modified rows in one round-trip, contrasting with ISO/IEC 9075 (SQL:2003) data-change-delta-tables (`SELECT * FROM NEW TABLE (...)`). Stage 1.8 PGlite supports `readOnly: false` + `assertionSql` for deterministic post-DML state verification.
- **Misconception:** *"Running `UPDATE orders SET discount_pct = 0 WHERE discount_pct <> 10` updates rows where `discount_pct` is `NULL`."* Because `NULL <> 10` is `UNKNOWN`, `NULL` rows are skipped! Placing DML in **Chapter 4** (after 3VL in Chapter 3) directly prevents this bug.

### 3.6 Aggregation, `GROUP BY` & `HAVING`
- **Verified Fact (SRC-PG16-QRY §7.2.3, SRC-PG16-FUNC §9.21):**
  - `COUNT(*)` counts **all rows** (including rows with `NULL`s); `COUNT(col)` counts **non-null** values in `col`; `SUM`/`AVG`/`MIN`/`MAX` ignore `NULL`s.
  - Scalar aggregate on an empty input table (`SELECT COUNT(*), SUM(x) FROM empty`) returns **1 row** (`0`, `NULL`), whereas `GROUP BY` on an empty input returns **0 rows**.
  - **Functional Dependency Rule (SQL:1999 / PostgreSQL):** If a table's `PRIMARY KEY` is in `GROUP BY`, PostgreSQL permits selecting other columns from that table without listing them in `GROUP BY`.
  - **PostgreSQL `FILTER (WHERE ...)`:** Cleaner, standard-aligned SQL:2003 syntax for conditional aggregates alongside portable `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`.
- **Book 2.1 Placement:** **Chapters 5–6**. Advanced `GROUPING SETS` / `ROLLUP` / `CUBE` are deferred to **Book 2.2**.

### 3.7 Multi-Table Joins & Cardinality Traps
- **Verified Fact (SRC-PG16-QRY §7.2.1, SRC-TEXT-SKS):**
  - Joins combine relations by matching predicates (`INNER`, `LEFT OUTER`, `RIGHT OUTER`, `FULL OUTER`, `CROSS`, self-join).
  - `NULL` join keys **never** match each other on `=`.
  - **The Outer-Join `WHERE` Trap:** Filtering the nullable (right) table in `WHERE` (e.g., `LEFT JOIN orders o ... WHERE o.status = 'paid'`) silently converts the `LEFT JOIN` into an `INNER JOIN` because unmatched rows have `o.status IS NULL`. Filters on the optional side must go in the `ON` clause!
  - **The Fan-Out Aggregation Trap:** Joining `orders` (1) to `order_items` (N) multiplies each `orders` row by N, inflating `SUM(orders.discount_pct)` or `COUNT(orders.order_id)` unless aggregated at the right grain first or using `COUNT(DISTINCT ...)`.
- **Book 2.1 Placement:** **Chapter 7** (heaviest single chapter, 2.5–3.0h).

### 3.8 Set Operations, Duplicates & Foundational Subqueries
- **Verified Fact (SRC-PG16-QRY §7.4):** `UNION`, `INTERSECT`, `EXCEPT` require union-compatible column counts and compatible types. Without `ALL`, they deduplicate (treating two `NULL`s as equal!).
- **Scope Boundary:** Book 2.1 Chapter 8 covers duplicate detection (`GROUP BY ... HAVING COUNT(*) > 1`), set ops (`UNION [ALL]`, `INTERSECT`, `EXCEPT`), non-correlated `IN`/`EXISTS` subqueries, and simple derived tables (`FROM (...) AS sub`) needed to pre-aggregate before joining. **Correlated subqueries, `WITH` CTEs, `WITH RECURSIVE`, and Window Functions belong in Book 2.2.**

### 3.9 Date, Time & Timezone Discipline
- **Implementation-Specific (SRC-PG16-TYPE §8.5, SRC-PG16-FUNC §9.9):** `TIMESTAMPTZ` normalizes inputs to UTC on write and converts to session `TimeZone` on read; `TIMESTAMP` (without time zone) ignores offsets completely. `DATE_TRUNC('month', ordered_at)` preserves instant boundaries; half-open intervals (`>= '2026-03-01' AND < '2026-04-01'`) avoid `23:59:59` precision bugs (`BETWEEN` trap).
- **Book 2.1 Placement:** **Chapter 9**.

---

## 4. SQL Standard vs. PostgreSQL 16+ Summary Table (Taught Explicitly)

| Feature | SQL Standard (ISO/IEC 9075) | PostgreSQL 16+ Behavior | Book 2.1 Teaching Rule |
|---|---|---|---|
| Duplicate rows in tables/queries | Bag semantics by default | Bag semantics by default | Core concept in Ch 1 & Ch 8 |
| `ORDER BY` `NULL` placement | Implementation-defined | `ASC` -> `NULLS LAST`; `DESC` -> `NULLS FIRST` | Always teach explicit `NULLS FIRST/LAST` |
| `INTEGER / INTEGER` | Implementation-defined | Truncates toward zero (`5/2 = 2`) | Teach explicit `::numeric` cast |
| `DISTINCT ON (expr)` | PostgreSQL extension | Supported; must match leftmost `ORDER BY` | Introduce briefly as PG idiom; note portability |
| `FILTER (WHERE ...)` | SQL:2003 optional feature | Supported natively on all aggregates | Teach portable `CASE` first, then `FILTER` |
| `ILIKE` | PostgreSQL extension | Case-insensitive `LIKE` (`ESCAPE` supported for literal `%`/`_`) | Note `LOWER(col) LIKE ...` as portable equivalent and teach `ESCAPE` |
| `DML ... RETURNING` | `NEW TABLE (...)` (SQL:2003) | `RETURNING` supported on `INSERT`/`UPDATE`/`DELETE` | Teach in Ch 4 with portability note |
