# SQL Offline & Deployment Audit (Audit F)

**Sources Inspected:** `public/sql-runtime/v0.6.4/`, `src/lib/sql/runtimeCache.ts`, `public/sw.js`

---

## 1. Asset Graph & Service Worker Integration (`3 / 5`)

### Verified Online
- All **14** required PGlite `0.6.4` files (`sql-worker.js`, `index.js`, `pglite.wasm`, `initdb.wasm`, `pglite.data`, and 9 `chunk-*.js` files) are self-hosted in `public/sql-runtime/v0.6.4/` with zero CDN calls.
- `public/sw.js` caches `/sql-runtime/v0.6.4/*` in dedicated cache `engineering-lab-sql-v0.6.4` (`SQL_CACHE`), isolated from `engineering-lab-app-v2` and `engineering-lab-pyodide-v0.27.3`.
- `activate` event deletes old caches not in `{APP_CACHE, PYODIDE_CACHE, SQL_CACHE}` and calls `self.clients.claim()`.
- Live Chromium on `http://localhost:3005/sql-lab` verified **`Offline Cache Ready (14/14)`**, and `/lessons/pyf-01-programs-and-interpreter` confirmed Pyodide remains unaffected.

### Gaps & Unverified States
- **F-04b (P2 — Live Offline-Mode Reload Unverified):** Because the `webview_browser` Playwright facade does not expose `setOffline(true)`, live offline reload + SQL query execution after disconnecting the network was **not experimentally verified in Chromium**.
- **F-04a (P2 — Stale Worker Version Detection):** `prewarmSqlRuntimeCache()` in `runtimeCache.ts` uses `fetch(assetUrl)` (browser HTTP cache) rather than `fetch(assetUrl, { cache: 'no-cache' })` (unlike `sw.js`), and `SqlRunner` does not verify worker version in `INIT_OK`.
- **First-Time Offline Startup:** Unsupported by design (`sql-worker.js` `hasCompleteLocalCache()` fails with a clear message if offline before first online cache prewarm).
