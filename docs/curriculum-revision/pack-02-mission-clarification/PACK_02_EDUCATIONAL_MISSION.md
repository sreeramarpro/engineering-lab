# Pack 02 — Formal Educational Mission & Target Graduate Profile

**Pack:** `sql-database-engineering` (**Pack 02 — SQL & Database Engineering**)
**Pathway Position:** Months 3–4 of the 18-month Data Engineer / Data Platform Engineering pathway (building on Pack 01: Python, Linux CLI, Git, Networking, CS Fundamentals)
**Primary Engine:** PostgreSQL 16+ (with ISO/IEC 9075 SQL standard vs. PostgreSQL-specific behavior explicitly distinguished)

---

## 1. Definitive Educational Mission

Pack 02 — **SQL & Database Engineering** is the learner's **primary, comprehensive SQL and relational database engineering education before technical placements**.

It is explicitly **not**:
- An introductory syntax tour or cheat-sheet collection.
- A shallow SQL interview question bank divorced from relational theory.
- A narrow academic database-theory text without real PostgreSQL engineering.
- A beginner PostgreSQL tutorial that skips transactions, execution plans, and schema design.

By completing all five Books (`2.1` through `2.5`) and the integrated **Relational Data Platform** capstone plus placement-readiness assessment, a learner must gain the conceptual rigor, practical PostgreSQL fluency, and independent problem-solving confidence to:

1. Independently solve foundational and advanced SQL problems (from single-table filtering and 3VL to multi-stage CTEs, window frames, cohort retention, and gaps-and-islands).
2. Work confidently with relational databases and reason from first principles about set/bag semantics, join cardinality, and NULL propagation.
3. Design and evolve normalized (`1NF`–`3NF` / `BCNF`) relational schemas with enforceable domain invariants (`PK`, `FK`, `UNIQUE`, `CHECK`, `NOT NULL`) and versioned migrations.
4. Understand PostgreSQL deeply enough to work with it professionally (data types, `JSONB`, MVCC, `VACUUM`, B-tree/composite/partial/GIN indexes, `EXPLAIN (ANALYZE, BUFFERS)`, isolation levels, locking, deadlocks, and pooling).
5. Write, debug, and optimize meaningful SQL queries without trial-and-error guesswork.
6. Understand transactions, ACID guarantees, isolation anomalies, and data consistency under concurrent workloads.
7. Model analytical data and warehouse-oriented schemas (OLTP vs. OLAP, star/snowflake schemas, SCD Types 1 & 2, incremental/idempotent loading).
8. Handle realistic database engineering workflows (Python `psycopg v3`, parameterized SQL, SQL injection prevention, `COPY` bulk loading, `pg_dump`/`pg_restore` backup verification, least-privilege roles).
9. Perform strongly in SQL and database-engineering technical interviews by explaining *why* a query or schema works or fails.
10. Enter entry-level Data Engineer or database-heavy Backend Software Engineer roles with durable engineering competence.

---

## 2. Target Graduate Profile

A Pack 02 graduate is evaluated across six capability pillars:

| Pillar | Expected Graduate Capabilities |
|---|---|
| **1. Querying & SQL Problem-Solving** | Translates ambiguous business questions into SQL; traces logical evaluation order; reasons about join cardinality/fan-out, 3VL `NULL`s, and bag-vs-set duplicates; composes multi-stage CTEs, window functions (`ROW_NUMBER`, `RANK`, `LAG`/`LEAD`, `ROWS` vs. `RANGE` frames), and `GROUPING SETS`; debugs wrong row counts and explains exact query behavior. |
| **2. Relational Database Engineering** | Applies relational model vocabulary (`relation`, `tuple`, `attribute`, `domain`, functional dependency); normalizes schemas through `1NF`–`3NF` and `BCNF`; enforces invariants via `PK`, `FK` (`RESTRICT`/`CASCADE`/`SET NULL`), `UNIQUE`, `CHECK`, and exclusion/partial-unique constraints; manages schema evolution with versioned expand-and-contract migrations. |
| **3. PostgreSQL Proficiency** | Chooses exact types (`NUMERIC` vs. `DOUBLE PRECISION`, `TIMESTAMPTZ`, `UUID`, `JSONB`); interprets `EXPLAIN (ANALYZE, BUFFERS)` bottom-up (estimated vs. actual rows, buffer hits/reads, join algorithms, disk spills); selects B-tree/composite/partial/GIN indexes and `CREATE INDEX CONCURRENTLY`; reasons about MVCC tuple visibility (`xmin`/`xmax`), `AUTOVACUUM`, `READ COMMITTED` vs. `REPEATABLE READ` vs. `SERIALIZABLE`, row locks (`FOR UPDATE`, `SKIP LOCKED`), and deadlocks. |
| **4. Practical Engineering** | Connects from Python (`psycopg v3`) with parameterized queries and prepared statements; prevents SQL injection; manages explicit transaction boundaries and connection pools (`psycopg_pool` / PgBouncer); uses `COPY` for bulk loading; verifies `pg_dump`/`pg_restore` backups; configures least-privilege database roles (`GRANT`/`REVOKE`). |
| **5. Analytical & Data Engineering Foundations** | Distinguishes OLTP vs. OLAP workloads; defines fact-table grain before modeling; designs star and snowflake schemas; implements SCD Type 1 and Type 2 (`valid_from`, `valid_to`, `is_current`); builds idempotent incremental watermark/upsert (`MERGE` / `ON CONFLICT`) pipelines; distinguishes data warehouses, data lakes, and lakehouses. |
| **6. Placement Readiness** | Solves unfamiliar foundational and advanced SQL interview problems under realistic constraints; defends schema, index, and isolation trade-offs verbally and in writing; diagnoses broken SQL and slow query plans systematically rather than relying on memorized templates. |

---

## 3. Learning Philosophy & Completeness Standard

1. **Mental Models Before Syntax:** Learners must understand *why* SQL evaluates `FROM` before `SELECT`, *why* `NOT IN (NULL)` yields zero rows, and *why* a `LEFT JOIN` multiplies sums before memorizing idioms.
2. **PostgreSQL Precision + Portability Awareness:** Teach PostgreSQL 16+ behavior accurately while explicitly flagging ISO SQL standards vs. PostgreSQL extensions (`ILIKE`, `RETURNING`, `DISTINCT ON`, `::` cast, `FILTER`).
3. **Zero "Name-Only" Coverage:** A topic is **not** covered merely because its name appears in a chapter title. Every major competency in Pack 02 requires all seven layers of the **Completeness Standard**:
   - **Conceptual Teaching** (the mental model and problem it solves)
   - **Technical Explanation** (exact rules, edge cases, and failure modes)
   - **Worked Examples** (realistic SQL + actual/expected output + explanation)
   - **Practical Exercises** (hands-on PGlite or local PostgreSQL 16+ tasks)
   - **Independent Problem-Solving** (unassisted synthesis without starter-code scaffolding)
   - **Assessment Evidence** (deterministic output/plan/schema grading)
   - **Realistic Application** (connection to backend/data-engineering production work)
