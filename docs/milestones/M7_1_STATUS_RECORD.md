# Milestone M7.1 Status Record

**Milestone:** M7.1 — Performance & Offline Pyodide Optimization  
**Status:** `Completed and verified`  
**Branch:** `feature/public-curriculum-catalog` (uncommitted & unstaged per Git restrictions)

| Finding | Scope | Status | Key Measured Result |
|---|---|---|---|
| **Finding 1** | Self-hosted Pyodide `v0.27.3` + lazy Service Worker cache (`public/pyodide/v0.27.3/`, `public/sw.js`, `pyodide-worker.js`, `runtimeCache.ts`, `AppShell.tsx`, `CodeLab.tsx`) | `Completed and verified` | `0` external CDN requests; cold online init `1,502 ms` (down from `2,662 ms`); **executes Python 100% offline** in `1,204 ms` after caching; clear error when offline & uncached |
| **Finding 2** | Priority single-book IndexedDB hydration (`idbStore.ts`, `libraryService.ts`, `LibraryContext.tsx`) | `Completed and verified` | Direct `/lessons/net-02-tcp-vs-udp` load with 5 books installed dropped from `2,445–2,462 ms` to **`283 ms`** total (`~111 ms` post-load hydration, `<500 ms` target met); `get` = 1, `getAll` = 0 in instrumented test |
| **Finding 3** | Idle Pyodide worker release (`runner.ts` `idleReleaseMs: 60_000`) | `Completed and verified` | Retains warm worker (`56 ms` re-run) while active/briefly away; terminates cleanly after 60s with 0 mounted consumers and recreates on demand |
| **Regressions** | M6 security, persistence, atomic install, curriculum & build checks | `Completed and verified` | `49/49` unit tests, `tsc`, `eslint`, `validate:curriculum`, `next build`, `verify_persistence.ts`, `verify_curriculum.ts` (122/122) all pass |
