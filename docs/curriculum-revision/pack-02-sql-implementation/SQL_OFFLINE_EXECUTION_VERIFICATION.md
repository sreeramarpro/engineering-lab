# SQL Offline Execution Verification

**Modules:** `public/sw.js`, `src/lib/sql/runtimeCache.ts`, `public/sql-runtime/v0.6.4/sql-worker.js`

---

## 1. Asset Graph & Service Worker Caching

All 14 self-hosted runtime files in `/sql-runtime/v0.6.4/` (`sql-worker.js`, `index.js`, `pglite.wasm`, `initdb.wasm`, `pglite.data`, and 9 `chunk-*.js` files) are registered in:

- `SQL_REQUIRED_ASSETS` (`src/lib/sql/runtimeCache.ts`)
- `SQL_ASSETS` (`public/sw.js`, cache `engineering-lab-sql-v0.6.4`)
- `REQUIRED_CACHE_URLS` (`public/sql-runtime/v0.6.4/sql-worker.js`)

---

## 2. Observed Verification & Honest Classification

| Capability | Classification | Evidence |
|---|---|---|
| Online PGlite initialization & 5 SQL workloads | **Verified online** | Live Chromium on `http://localhost:3005/sql-lab` (`0` console errors, `0` failed requests) |
| Service Worker SQL cache pre-population (`14/14`) | **Verified online** | `Offline Cache Ready (14/14)` observed in live Chromium UI on `/sql-lab` |
| Initial uncached first-time offline startup | **Requires initial network access** | `sql-worker.js` intentionally blocks offline startup if `hasCompleteLocalCache()` is false and instructs the learner to connect once |
| Offline reload & query execution (`setOffline(true)`) | **Not yet verified in live browser** | `webview_browser` Playwright facade does not expose `setOffline(true)`; offline cache completeness check (`hasCompleteLocalCache()`) and `14/14` SW cache population are verified, while true offline-mode reload awaits manual DevTools Offline toggle |
| Pyodide cache & Python CodeLab | **Verified online (unaffected)** | `/lessons/pyf-01-programs-and-interpreter` loaded `200 OK` with `0` console errors |
