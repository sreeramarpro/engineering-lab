# SQL Runtime Lifecycle & Worker Design

**Design Basis:** Modeled on Engineering Lab's existing `PyodideRunner` ([runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts)) and [sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js), adapted for PostgreSQL WASM (`@electric-sql/pglite`) and *experimentally verified* in `scratch/pglite-prototype/web/`.

---

## 1. Strict Responsibility Boundaries

1. **Worker Lifecycle Management (`SqlRunner`):** Owns `Worker('/workers/sql-worker.js')`, state transitions, watchdog timeouts, hard termination (`worker.terminate()`), and idle worker release (`60_000 ms`, mirroring `DEFAULT_PYODIDE_IDLE_RELEASE_MS`).
2. **SQL Database Lifecycle (Inside Worker):** Owns `new PGlite(dataDir)`, `waitReady`, `close()`, and `RESET` (`indexedDB.deleteDatabase` + reseed).
3. **Query Execution & Error Handling:** Separates `EXEC` (multi-statement DDL/seed scripts via `db.exec`) from `QUERY` (single-statement `db.query` returning `fields`, `rows`, `affectedRows`, `durationMs`). SQL errors reject the request promise *without* crashing or terminating the worker.
4. **Persistence Isolation:**
   - **Exercise DB (`memory://`):** Ephemeral, instant reset, zero IDB overhead.
   - **Learner Sandbox (`idb://englab-sql-<workspaceId>`):** Persistent across browser reloads (*experimentally verified*). Uses `idb://` (not `opfs-ahp://`, due to Safari's 252 sync-handle limit — *Known limitation*).
   - **Assessment DB (`memory://`):** Created fresh per submission, destroyed immediately after grading (*experimentally verified*).

---

## 2. State Machine & Message Protocol

```text
Uninitialized ──init()──▶ Initializing ──INIT_OK──▶ Ready
     ▲                         │                      │ ▲
     │                      INIT_ERR            run() │ │ QUERY_OK / ERROR
     │                         ▼                      ▼ │
     └────terminate()─────── Error ◀──watchdog──── Executing
```

### Worker Message Contract (`main ↔ sql-worker.js`)
- **Main → Worker:** `{ id: number, type: 'INIT' | 'EXEC' | 'QUERY' | 'RESET', payload: { dataDir?, sql?, seedSql? } }`
- **Worker → Main:**
  - Success: `{ id, ok: true, type: 'INIT_OK' | 'EXEC_OK' | 'QUERY_OK' | 'RESET_OK', data: { fields?, rows?, affectedRows?, durationMs?, mode? } }`
  - Failure: `{ id, ok: false, type: 'ERROR', error: { message: string, code?: string } }`

### Mandatory Watchdog Termination
Because `SET statement_timeout` does **not** interrupt infinite CPU loops in single-user Emscripten WASM (*experimentally verified*), `SqlRunner` **must** enforce a JS watchdog timer (default `8_000 ms`) that calls `worker.terminate()`, rejects pending promises, sets status to `Terminated` / `Error`, and spawns a clean worker on the next request.

---

## 3. Production Offline Caching Strategy

- *Architectural recommendation* (reusing [public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js) pattern):
  - Self-host `pglite.wasm`, `pglite.data`, and `index.js` under `/public/sql-runtime/v<version>/` (never CDN-hosted).
  - Add a dedicated `SQL_CACHE = 'engineering-lab-sql-v<version>'` bucket in `public/sw.js` with `cacheFirst` for `/sql-runtime/` requests.
  - Inside `sql-worker.js`, mirror `pyodide-worker.js`'s `hasCompleteLocalCache()` check when `navigator.onLine === false`, returning an explicit offline-cache error rather than a generic network failure on uncached first-time offline launch.
