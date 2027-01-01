# SQL Runtime API Specification

**Module:** `src/lib/sql/sqlRunner.ts`  
**Worker:** `public/sql-runtime/v0.6.4/sql-worker.js`

---

## 1. Lifecycle State Machine

`SqlRunner` exposes 6 explicit states (`SqlRuntimeStatus`):

- `UNINITIALIZED` — No active Web Worker; initial state and state after `dispose()` or `terminate()`.
- `INITIALIZING` — Worker spawned; `INIT` message in flight (creating `PGlite` and executing optional `seedSql`).
- `READY` — Worker initialized and idle; ready to accept `exec`, `query`, `getSchema`, or `reset`.
- `EXECUTING` — A query, exec, schema inspection, or reset is currently running.
- `TERMINATING` — `dispose()` or `terminate()` in progress.
- `ERROR` — Watchdog timeout or worker crash occurred; next `init()` spawns a fresh worker generation.

SQL syntax/runtime errors thrown by PostgreSQL inside `QUERY` or `EXEC` reject the returned Promise while keeping `SqlRunner` in `READY` so the learner can edit and re-run without restarting the worker.

---

## 2. Concurrency & Watchdog Safety

- **Single-flight `init()`:** Concurrent `init()` calls share the active `initPromise`.
- **Stale-response fencing (`workerGeneration`):** Every worker spawn increments `workerGeneration`. Messages arriving with a mismatched generation or after `terminate()` are silently dropped.
- **Watchdog (`DEFAULT_SQL_TIMEOUT_MS = 8_000`):** If the Web Worker does not respond within `timeoutMs`, `SqlRunner` calls `worker.terminate()`, rejects all pending requests with a timeout error, and transitions to `ERROR`.
- **Idle Release (`DEFAULT_SQL_IDLE_RELEASE_MS = 60_000`):** When no UI listeners remain subscribed via `subscribeStatus()`, `sharedSqlRunner` schedules automatic `dispose()` after 60 seconds.

---

## 3. Public Methods (`SqlRunner`)

- `init({ dataDir?, seedSql?, forceReopen?, timeoutMs? }): Promise<void>`
- `exec(sql: string, timeoutMs?: number): Promise<{ durationMs: number }>`
- `query(sql: string, options?: { readOnly?: boolean; maxRows?: number; timeoutMs?: number }): Promise<SqlQueryResult>`
  - Default `maxRows`: `500`. Sets `truncated: true` and `totalRows` when results exceed `maxRows`.
  - When `readOnly: true`, wraps execution in `BEGIN READ ONLY; ... COMMIT;` (with `ROLLBACK;` on failure).
- `getSchema(timeoutMs?: number): Promise<SqlSchemaSnapshot>`
- `reset(seedSql?: string, timeoutMs?: number): Promise<void>`
- `terminate(reason?: string): void`
- `dispose(): Promise<void>`
- `subscribeStatus(listener): () => void`
