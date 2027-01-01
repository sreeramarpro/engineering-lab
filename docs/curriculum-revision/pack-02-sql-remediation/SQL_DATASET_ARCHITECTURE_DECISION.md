# SQL Dataset Architecture Decision (F-05)

**Module:** `src/lib/sql/datasets.ts`

---

## 1. Current Architecture & Book 2.1 Sufficiency

`datasets.ts` currently registers `COMMERCE_ORDERS_DATASET` (`commerce-orders-v1`, 4 normalized tables, 19 rows) in an in-memory registry and supports combining `datasetId` + per-exercise `seedSql` deterministically (`dataset` schema/seed first, then exercise `seedSql`).

- **Book 2.1 Readiness:** Sufficient. Book 2.1 (SQL Querying & Relational Foundations) can use `commerce-orders-v1` plus lightweight per-exercise `seedSql` overrides without introducing a generalized dataset-packaging loader prematurely.

---

## 2. Recommended Boundary for Books 2.2–2.5

Before authoring Books 2.2–2.5 (larger analytical datasets, multi-dataset schemas):
- Bundle dataset `.sql` / `.csv` files as `type: 'data'` assets inside Book ZIP packages (`book_assets` in IndexedDB).
- Extend `datasets.ts` with a resolver that reads `datasetId` from `book_assets` when not found in the built-in registry, preserving `validateLoadedDataset()` row-count checks and deterministic `reset()`.
- Keep dataset sizes within safe 32-bit `wasm32` browser memory bounds (benchmarking any >10k-row dataset in Chromium prior to release).
