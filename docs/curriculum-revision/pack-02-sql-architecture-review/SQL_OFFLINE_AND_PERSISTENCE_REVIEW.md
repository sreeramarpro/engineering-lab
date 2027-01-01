# Offline Execution & Persistence Review

## 1. Evidence Classification of Claims

| Claim | Classification | Evidence |
|---|---|---|
| `idb://` persists learner tables across full reload & resets via `indexedDB.deleteDatabase` | **Verified by isolated prototype** | `scratch/pglite-prototype/web/index.html` (`[IDB_READ]`, `[IDB_RESET]`). |
| `memory://` resets cleanly & isolates attempts | **Verified by isolated prototype** | `test-sql-assessment.mjs` & browser Step 1–4. |
| Caching `pglite.wasm`, `pglite.data`, `index.js` is enough for offline | **Refuted by source inspection** | `dist/index.js` (520B) imports **8 additional `chunk-*.js` files** (`chunk-M6BQQ6KB.js`, etc.). |
| `public/sw.js` caches `/workers/` via `cacheFirst` under `engineering-lab-app-v1` | **Verified by source inspection** | [public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js#L1-L72). |
| `public/sw.js` + PGlite works offline after online warm-up | **Proposed but untested** | Not tested in production `sw.js` (restricted by audit scope). |
| `opfs-ahp://` fails on Safari | **Known browser limitation** | Official PGlite docs: Safari caps sync access handles at 252 vs >300 PG files. |

---

## 2. Critical Offline & Persistence Risks Found

1. **Missing `chunk-*.js` Graph in SW Cache List:** If `sql-worker.js` imports unbundled `/sql-runtime/index.js`, all 8 `chunk-*.js` files (and any `fs/*.js` modules) must be listed in `SQL_REQUIRED_ASSETS` or bundled into `/workers/sql-worker-v<ver>.js` via esbuild/Next.
2. **Stale Worker Caching (`APP_CACHE = 'engineering-lab-app-v1'`):** [public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js#L1) never bumps `APP_CACHE` automatically. Serving `/workers/sql-worker.js` with `cacheFirst` risks pairing an old cached worker with updated main-thread `SqlRunner` code. **Fix:** Version the worker filename (`/workers/sql-worker-v1.js`) or serve it from `/sql-runtime/v0.6.4/sql-worker.js`.
3. **Multi-Tab `idb://` Contention:** Two tabs opening the same `idb://englab-sql-<ws>` database simultaneously can overwrite flushed IDB blocks. **Fix:** Use `memory://` for all exercises/assessments and apply `BroadcastChannel` / Web Locks coordination for any `idb://` sandbox.
4. **First-Time Offline Initialization:** Impossible without prior online caching—must detect `navigator.onLine === false` + missing cache (`hasCompleteLocalCache()`) and show an explicit recovery message (matching [runtimeCache.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runtimeCache.ts)).

---

## 3. Realistic MVP Offline Support Contract

- **Supported:** Previously initialized learners (after online pre-warm or first SQL run) can execute all `memory://` exercises and `idb://` sandboxes offline on Chromium/Firefox/Safari, provided the **entire** bundled worker + `pglite.wasm` + `pglite.data` asset manifest is verified in Cache Storage.
- **Not Supported:** First-time uncached offline launch; cross-tab concurrent writes to the same `idb://` sandbox; `opfs-ahp://` persistence.
