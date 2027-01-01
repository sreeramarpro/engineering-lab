# SQL Dataset & Persistence Audit (Audits C & E)

**Sources Inspected:** `src/lib/sql/datasets.ts`, `src/lib/sql/sandboxCoordinator.ts`, `src/components/lab/SqlLab.tsx`, `public/sql-runtime/v0.6.4/sql-worker.js`

---

## 1. Audit C — Dataset Infrastructure (`3 / 5`)

### Strengths
- `COMMERCE_ORDERS_DATASET` (`commerce-orders-v1`) is a realistic 4-table normalized schema (`customers`, `products`, `orders`, `order_items`) with `PRIMARY KEY`, `FOREIGN KEY` (`ON DELETE RESTRICT` / `CASCADE`), `UNIQUE`, `CHECK`, `TIMESTAMPTZ`, `NUMERIC(10, 2)`, zero-order customer edge case, and `NULL` vs `0.00` `discount_pct` cases.
- `validateLoadedDataset()` checks table identifiers against `/^[a-zA-Z_][a-zA-Z0-9_]*$/` and verifies exact row counts per table.

### Gaps
- **F-05 (P2 — Static In-Memory Registry & Scaling):** `DATASET_REGISTRY` in `src/lib/sql/datasets.ts` is a hardcoded in-memory `Map` with 1 dataset (19 rows). Future Books (2.1–2.5) need multiple book-specific datasets and larger datasets (e.g. 5k–50k rows) loaded declaratively from book packages (`book_assets` in IndexedDB) rather than bundled into the main JS client bundle.
- **Memory Bounds:** PGlite runs in 32-bit `wasm32` memory. While 19-row to ~10k-row datasets execute in milliseconds, 100k+ wide-row joins or unindexed sorts can exhaust WASM/tab memory. Each new dataset must declare `sizeMetadata` and be benchmarked in Chromium before release.

---

## 2. Audit E — Persistence, Recovery & Multi-Tab Consistency (`4 / 5`)

### Verified Behavior
- **Environment Separation:** `buildSqlDataDir()` cleanly separates `'memory://'` (disposable exercises & isolated grading) from `` `idb://englab-sql-${safeKey}` `` (persistent learner sandboxes).
- **Reload Persistence:** Verified live in Chromium on `/sql-lab`: learner-created `persist_test` table survived full page reload (`23 ms` query) and was cleanly removed by `Reset DB`.
- **Editor Drafts:** `SqlLab` persists SQL text drafts to `workspaceStore` (`sql-draft:<scopeKey>`) independently of PGlite database state.
- **Storage Error Handling:** `openDatabase()` in `sql-worker.js` catches storage/quota errors and advises switching to `memory://` or freeing browser storage.

### Multi-Tab Gaps
- **F-06 (P2 — In-Memory Emscripten FS Divergence Across Tabs):** `createSqlSandboxCoordinator` uses `navigator.locks` (`withLock`) to serialize concurrent `idb://` writes/resets and `BroadcastChannel` (`notifyMutated`, `notifyReset`) to alert sibling tabs. However, because each tab's PGlite instance caches its Emscripten FS view in WASM memory, a sibling tab warned via `BroadcastChannel` cannot reload the updated `idb://` state without clicking `Reset DB` (destructive) or reloading the page. A non-destructive **"Reload from IndexedDB"** (`forceReopen: true` without `reset`) control is needed for safe multi-tab recovery.
