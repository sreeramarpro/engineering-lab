# SQL Persistence & Recovery

**Modules:** `src/lib/sql/sandboxCoordinator.ts`, `src/components/lab/SqlLab.tsx`, `src/lib/workspace/workspaceStore.ts`

---

## 1. Storage Separation (`memory://` vs `idb://`)

`buildSqlDataDir(mode, scopeKey)` strictly separates execution environments:

- **Exercise / Assessment mode (`mode === 'exercise'`):** Uses `'memory://'`. Every assessment attempt or reset starts cleanly with zero leakage into persistent learner databases.
- **Persistent Sandbox mode (`mode === 'sandbox'`):** Uses `` `idb://englab-sql-${safeKey}` ``. PGlite persists tables, rows, and schema changes inside IndexedDB across page reloads and browser restarts.

Editor SQL text drafts and execution history remain stored in Engineering Lab's `workspaceStore` (`buildSqlDraftId(scopeKey)` and `buildSqlExecutionTargetKey(scopeKey)`), independent of the PGlite database state.

---

## 2. Multi-Tab Conflict Coordination

`createSqlSandboxCoordinator(sandboxId, onConflict)` opens `BroadcastChannel('engineering-lab-sql-sync')`:

- Whenever a tab executes a non-read-only mutation in `sandbox` mode, it broadcasts `{ type: 'SQL_SANDBOX_MUTATED', sandboxId, senderId, at }`.
- Other open tabs targeting the same `sandboxId` display a non-destructive conflict alert banner prompting the learner to **Refresh Schema** so they do not overwrite or misread stale schema state.
