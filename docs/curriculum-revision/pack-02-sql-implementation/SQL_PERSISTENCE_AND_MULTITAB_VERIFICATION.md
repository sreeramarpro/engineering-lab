# SQL Persistence & Multi-Tab Verification

**Modules:** `src/lib/sql/sandboxCoordinator.ts`, `src/components/lab/SqlLab.tsx`, `public/sql-runtime/v0.6.4/sql-worker.js`

---

## 1. Persistence Across Page Reload (`idb://`)

Verified live in Chromium on `http://localhost:3005/sql-lab`:

1. Switched to **Persistent Sandbox (`idb://`)** (`idb://englab-sql-dev-sql-sandbox`).
2. Executed `CREATE TABLE persist_test (id INT PRIMARY KEY, note TEXT); INSERT INTO persist_test VALUES (1, 'survived_reload'); SELECT * FROM persist_test;` (`1 row(s)` in `63.6 ms`, `Schema Explorer (5)`).
3. Performed a full browser reload and switched back to **Persistent Sandbox (`idb://`)** without clicking `Reset DB`.
4. Executed `SELECT * FROM persist_test;` — returned `survived_reload` (`1 row(s)` in `23 ms`).
5. Clicked **Reset DB** — deleted the IndexedDB PGlite store and re-seeded `commerce-orders-v1` (`Schema Explorer (4)`, `persist_test` removed, `customers = 4`).

---

## 2. Multi-Tab Consistency Guarantees

- **Write Serialization:** `createSqlSandboxCoordinator.withLock()` wraps `idb://` queries and resets in `navigator.locks.request('englab-sql-lock-' + sandboxId, ...)` when Web Locks are supported, serializing concurrent writes/resets across tabs in the same origin.
- **Cross-Tab Notification:** `notifyMutated()` and `notifyReset()` broadcast over `BroadcastChannel('engineering-lab-sql-sync')`, surfacing a non-destructive `role="alert"` banner in sibling tabs so learners know to refresh schema or reset before continuing.
- **Failure Handling:** `openDatabase()` in `sql-worker.js` catches storage/quota errors and surfaces a clear message recommending freeing storage or switching to `memory://` exercise mode.
- **Limitation:** Browser `idb://` PGlite instances still hold an in-memory WASM filesystem view per tab until reopened; Web Locks prevent interleaved IndexedDB corruption during writes, while `BroadcastChannel` warns the sibling tab to refresh/reset.
