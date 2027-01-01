# SQL Runtime Deployment & Caching

**Modules:** `src/lib/sql/runtimeCache.ts`, `public/sw.js`  
**Staged Directory:** `public/sql-runtime/v0.6.4/`

---

## 1. Versioned Static Asset Layout

All 14 self-hosted runtime files in `/sql-runtime/v0.6.4/` (`sql-worker.js`, `index.js`, `pglite.wasm`, `initdb.wasm`, `pglite.data`, and 9 `chunk-*.js` files) are registered in `SQL_REQUIRED_ASSETS`, `public/sw.js` (`engineering-lab-sql-v0.6.4`), and `REQUIRED_CACHE_URLS`.

- `sql-worker.js`
- `index.js`
- `pglite.wasm`
- `pglite.data`
- 9 split ES module chunks: `chunk-3LNCYGQA.js`, `chunk-7UUTIDJI.js`, `chunk-BVTJVUF5.js`, `chunk-CN4FP43F.js`, `chunk-I3XONW5N.js`, `chunk-M6BQQ6KB.js`, `chunk-QYLHZBC4.js`, `chunk-TOAXALXS.js`, `chunk-YUK7XDDU.js`

---

## 2. Service Worker Integration (`public/sw.js`)

- Dedicated cache name: `engineering-lab-sql-v0.6.4` (`SQL_CACHE`), isolated from `engineering-lab-app-v3` (`APP_CACHE`) and `engineering-lab-pyodide-v0.27.4` (`PYODIDE_CACHE`).
- Requests under `/sql-runtime/v0.6.4/` use cache-first lookup with network fallback and cache population.
- `PREWARM_SQL` message handler caches all 13 `SQL_ASSETS` on demand via `prewarmSqlRuntimeCache()` in `src/lib/sql/runtimeCache.ts`.
- `getSqlCacheStatus()` inspects `caches.open('engineering-lab-sql-v0.6.4')` to report `cachedCount`, `totalCount`, and `ready` (all 13 files present).
- `sql-worker.js` verifies cache completeness (`hasCompleteLocalCache()`) when `navigator.onLine === false` and throws a clear offline-unavailable error if any required chunk is missing.
