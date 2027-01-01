# Book 2.1 — Practical Exercise Architecture
## SQL Querying & Relational Foundations (`sql-foundations`)

---

## 1. Dataset Strategy (`commerce-orders-v1` + Lightweight Inline `seedSql`)

### Evaluation of `commerce-orders-v1`
Inspected `src/lib/sql/datasets.ts` (`COMMERCE_ORDERS_DATASET`):
- **Tables (4):** `customers` (4 rows), `products` (4 rows), `orders` (5 rows), `order_items` (6 rows).
- **Built-in Pedagogical Edge Cases:**
  - `Devon Brooks` (`customer_id = 4`) has **0 orders** (ideal for `LEFT JOIN` vs `INNER JOIN` and `NOT EXISTS`).
  - `orders.discount_pct` includes **`NULL`** (`1002`, `1004`), **`0.00`** (`1003`), and positive percentages (`10.00`, `15.00`).
  - `orders.status` covers `'paid'`, `'pending'`, and `'cancelled'`.
  - `order_items` creates a real **1:N** relationship from `orders` (e.g., `order_id = 1001` has 2 line items) and **M:N** between `orders` and `products` — naturally exposing fan-out bugs!
  - `TIMESTAMPTZ` columns (`created_at`, `ordered_at`) and `NUMERIC(10, 2)` currency columns match PostgreSQL 16+ production types.

### Where Lightweight Inline `seedSql` Supplements `commerce-orders-v1`
Per `docs/curriculum-revision/pack-02-sql-remediation/SQL_DATASET_ARCHITECTURE_DECISION.md` (F-05), Book 2.1 does **not** need a new generalized `book_assets` loader. Instead, exercises that need specialized edge cases append lightweight inline `seedSql` on top of `commerce-orders-v1` (which `datasets.ts` and `sqlGrader.ts` already combine deterministically!):
- **Ch 3 (`NULL` `NOT IN` trap):** Inline `seedSql` adds a small `promo_exclusions` or nullable `referral_code` table containing `NULL`s.
- **Ch 7 (1:N fan-out, unsold products & self-join):** Inline `seedSql` adds `order_notes` (1:N notes per order), an unsold catalog SKU (for `products LEFT JOIN order_items` `NULL` drills), and `employees(emp_id, manager_id)` for self-join hierarchy traversal.
- **Ch 8 (Duplicate detection & Set ops):** Inline `seedSql` adds an unkeyed `raw_webhook_events` staging table with intentional duplicate event rows and `legacy_customers` for `UNION`/`INTERSECT`/`EXCEPT`.
- **Ch 9 (`DATE_TRUNC` & timestamp boundary traps):** Inline `seedSql` inserts late-day month-boundary (`2026-03-31T18:30:00Z`) and next-month (`2026-04-02T01:15:00Z`) `orders` rows so `BETWEEN '2026-03-01' AND '2026-03-31'` visibly drops March 31 afternoon orders compared to half-open `[start, end)` ranges.

---

## 2. Five-Level Progressive Exercise Strategy

| Level | Cognitive Goal | Representative Book 2.1 Tasks | Chapters |
|---|---|---|---|
| **Level 1 — Guided Discovery** | Observe tables, types, and query outputs | Inspect `SqlSchemaBrowser`, run `SELECT` / `DISTINCT`, observe unordered rows and `NULL` rendering | Ch 1–2 |
| **Level 2 — Structured Practice** | Apply single clauses accurately | `WHERE` with 3VL `IS NULL`/`IS DISTINCT FROM`, targeted `UPDATE ... RETURNING`, `GROUP BY`/`HAVING`, `CASE`, basic `INNER`/`LEFT JOIN` | Ch 2–7 |
| **Level 3 — Applied Problem-Solving** | Debug and interpret multi-table queries | Fix `NOT IN (..., NULL)` zero-row bug; fix `LEFT JOIN` `WHERE` collapse; fix 1:N fan-out revenue doubling; fix `BETWEEN` timestamp cutoff | Ch 3, 5, 7, 8, 9 |
| **Level 4 — Independent Challenges** | Solve unfamiliar specs without scaffolds | Author unassisted multi-table queries with ties, `NULL`s, `DATE_TRUNC`, and derived tables; explain *why* alternative SQL fails | Ch 5–9 (`masteryChallenge`) |
| **Level 5 — Integrated Application** | Combine all skills in one realistic audit | **Ch 10 Integrated Assignment:** Debug a broken multi-table fulfillment report and author a clean, verified executive revenue/fulfillment query suite on `commerce-orders-v1` + messy staging `seedSql` | Ch 10 |

---

## 3. Standard Practice Progression per Major Topic
Every chapter (`sqlf-01`..`sqlf-10`) includes:
1. **Demonstration** (in `contentBlocks[]` worked examples with trace tables).
2. **Interactive Experiment** (`SqlLab` sandbox on `commerce-orders-v1` with `suggestedTweaks`).
3. **Guided Practice** (3–5 mixed exercises: `predict-output`, `mcq`, `sql-challenge` — including SQL debugging tasks authored as `kind: 'sql-challenge'` with buggy `starterCode` / `starterSql`).
4. **Independent Challenge** (`masteryChallenge` using `sql-challenge` with zero starter solution leakage).
