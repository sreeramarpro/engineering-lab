# SQL Dataset Architecture

**Module:** `src/lib/sql/datasets.ts`

---

## 1. Declarative Dataset Contract (`SqlDatasetDefinition`)

Every reusable SQL dataset is declared with:

- `id`: Stable identifier (e.g. `'commerce-orders-v1'`)
- `version`: SemVer string (`'1.0.0'`)
- `title`, `description`, `bookId`, `learningObjectives`
- `schemaSql`: Deterministic DDL (`CREATE TABLE`, `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `CHECK`, `INDEX`)
- `seedSql`: Deterministic `INSERT` statements
- `expectedTableCounts`: Exact expected row counts per table for post-load verification
- `sizeMetadata`: `{ approxRows, targetRuntime: 'pglite' | 'local-psql' }`

---

## 2. Representative Dataset: `COMMERCE_ORDERS_DATASET` (`commerce-orders-v1`)

Normalized 4-table e-commerce schema designed to exercise PostgreSQL types, constraints, and edge cases:

| Table | Expected Rows | Key Features |
|---|---|---|
| `customers` | 4 | `INT PRIMARY KEY`, `UNIQUE` email, `tier` CHECK, `created_at TIMESTAMPTZ` |
| `products` | 4 | `TEXT PRIMARY KEY` (`sku`), `NUMERIC(10, 2)`, `CHECK (unit_price > 0)` |
| `orders` | 5 | `FOREIGN KEY (customer_id) REFERENCES customers(customer_id)`, `CHECK (status IN ...)`, nullable `discount_pct` |
| `order_items` | 6 | Composite PK `(order_id, sku)` with FKs to `orders` and `products` |

Intentional pedagogical edge cases included in seed data:
- Customer `4` (`Devon Brooks`) with **zero orders** (for `LEFT JOIN` / `IS NULL` exercises)
- Orders with **`NULL` `discount_pct`** vs **`0.00` `discount_pct`** (for `COALESCE` / `IS NULL` vs `= 0` exercises)
- Orders in `'cancelled'` and `'pending'` states alongside `'paid'`

---

## 3. Verification & Reset

- `initializeAndVerifyDataset(runner, dataset, dataDir)` initializes the target DB (`memory://` or `idb://`), runs `schemaSql + seedSql`, and calls `validateLoadedDataset(runner, dataset)`.
- `validateLoadedDataset` queries `COUNT(*)::int` on every table in `expectedTableCounts` and returns `{ ok, tableCounts, error? }`.
- Resetting via `runner.reset(buildCombinedSeedSql(dataset))` executes `DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;` followed by clean re-seeding.
