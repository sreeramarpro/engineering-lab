# Engineering Lab — Milestone M7.1 Completion Report

**Milestone:** M7.1 — Targeted Performance & Offline Pyodide Optimization  
**Branch:** `feature/public-curriculum-catalog` (all changes uncommitted & unstaged per Git restrictions)  
**Baseline Reference:** [RESOURCE_PERFORMANCE_AUDIT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/RESOURCE_PERFORMANCE_AUDIT.md)

---

## 1. Executive Summary

Milestone M7.1 addressed the three specific findings identified in the Resource & Performance Audit without redesigning the application architecture or regressing M6 guarantees:

1. **Finding 1 — Pyodide Offline Availability:** Eliminated runtime dependency on `cdn.jsdelivr.net` by self-hosting Pyodide `v0.27.3` runtime assets under `public/pyodide/v0.27.3/` and lazily caching them (plus visited pages and static chunks) via a versioned Service Worker (`public/sw.js`).
2. **Finding 2 — Deep-Linked Lesson Loading:** Added priority single-book IndexedDB hydration (`readPrioritySnapshot` + two-phase `LibraryContext` mount) so deep-linked `/lessons/*` and `/courses/*` routes load the target book immediately instead of scanning all installed `book_packages` before rendering.
3. **Finding 3 — Pyodide Worker Lifecycle:** Added a safe 60-second idle-release grace period (`idleReleaseMs`) in `PyodideRunner` when zero `CodeLab` consumers are mounted and no executions are pending, recreating the worker transparently on demand.

---

## 2. Implemented Changes & Files Changed

### Finding 1 — Self-Hosted Pyodide & Lazy Service Worker Cache
- **`public/pyodide/v0.27.3/*`** *(new)*: Self-hosted official Pyodide `v0.27.3` runtime files (`pyodide.js` 14.8 KB, `pyodide.asm.js` 1.25 MB, `pyodide.asm.wasm` 10.10 MB, `pyodide-lock.json` 108.7 KB, `python_stdlib.zip` 2.36 MB).
- **[sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js)** *(new)*: Versioned caches (`engineering-lab-app-v1`, `engineering-lab-pyodide-v0.27.3`). Lazily caches `/pyodide/v0.27.3/*` on first Pyodide load/run (avoiding bloating initial homepage downloads), caches `/_next/static/*` & `/workers/*` cache-first, uses network-first with offline cache fallback for page navigations, purges stale caches on `activate`, and supports `PREWARM_PYODIDE`.
- **[runtimeCache.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runtimeCache.ts)** *(new)*: `registerEngineeringLabSW()`, `getPyodideCacheStatus()`, and `prewarmPyodideRuntimeCache()`.
- **[pyodide-worker.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers/pyodide-worker.js)**: Switched `PYODIDE_BASE_URL` to `/pyodide/v0.27.3/` (zero `cdn.jsdelivr.net` requests) and added `hasCompleteLocalCache()` so offline uncached visits report a clear diagnostic instead of hanging or falsely claiming offline readiness.
- **[AppShell.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/shell/AppShell.tsx)**: Registers `/sw.js` cleanly on mount.
- **[CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx)**: Displays accurate local runtime cache status (`Offline Ready`, `Partial Cache`, or `Local Runtime`) verified against `CacheStorage`.
- **[eslint.config.mjs](file:///c:/Users/ayith/OneDrive/Desktop/learning/eslint.config.mjs)**: Ignored third-party `public/pyodide/**` vendor bundles alongside `public/workers/**`.

### Finding 2 — Priority Single-Book Deep-Link Hydration
- **[idbStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/idbStore.ts)**: Added `readPrioritySnapshot(priorityBookId)` reading `installed_books` + `installed_packs` metadata and only `book_packages.get(priorityBookId)`, falling back to `readSnapshot()` if any interrupted/corrupt state is detected.
- **[libraryService.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/libraryService.ts)**: Exposed `loadPriorityState(priorityBookId)` and `findCatalogBookIdForChapter(chapterId)`.
- **[LibraryContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LibraryContext.tsx)**: Resolves `priorityBookId` from `/lessons/[lessonId]` or `/courses/[bookId]` on initial mount, hydrates the target book immediately (`setLibraryHydrated(true)`), preserves full `installedRecords` metadata, defers remaining `book_packages` hydration to a background `setTimeout(..., 0)` task, and awaits `bgHydratePromiseRef` inside `enqueueOp()` before any mutation.

### Finding 3 — Idle Pyodide Worker Release
- **[runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts)**: Added configurable `idleReleaseMs` (`DEFAULT_PYODIDE_IDLE_RELEASE_MS = 60_000`). When `statusListeners.size === 0` (all `CodeLab` instances unmounted), `pending.size === 0`, `warmupPromise === null`, and `status === 'ready'`, terminates the worker after the grace period and resets to `'idle'`, cancelling the timer immediately if a consumer mounts or `run()`/`warmup()` starts.

### Tests
- **[m7-1-performance.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/m7-1-performance.test.ts)** *(new)* + **[package.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/package.json)**: Added automated tests for self-hosted Pyodide + SW cache, instrumented single-book IDB priority hydration (`get` = 1, `getAll` = 0), and idle worker release + on-demand recreation.

---

## 3. Architectural Decisions

- **Lazy SW Caching Instead of Eager Precache:** `public/sw.js` does not precache the 13.8 MB uncompressed `/pyodide/v0.27.3/*` runtime during `install` so learners who are only reading Linux/Git/Networking chapters or browsing `/catalog` pay zero extra startup bandwidth. First Python run caches all 5 files for offline reuse.
- **60-Second Grace Period for Worker Release:** Aggressive immediate termination on unmount would force unnecessary `~1.2–1.5 s` WASM re-initialization when moving between Python exercises or checking `/notes` briefly. A 60s unmounted grace period preserves warm `~56 ms` transitions while reclaiming worker memory during extended non-Python study.
- **Catalog-Derived Priority Lookup + Safe Fallback:** Deep-linking to custom imported books whose IDs are outside the built-in catalog falls back cleanly to `loadInstalledState()`, avoiding any competing second curriculum store.

---

## 4. Before-and-After Measurements (`Chrome/158`, Production `next start`)

| Measurement | Original Audit Baseline | M7.1 Measured Result | Change |
|---|---:|---:|---|
| **Pyodide external CDN transfer** | `5,471.1 KB` (`5.34 MB`, 5 reqs) | **`0 KB`** (`0` CDN requests) | **100% eliminated** |
| **Pyodide cold init + first run (online)** | `2,662 ms` | **`1,502 ms`** (5 local requests) | **-43.6%** |
| **Pyodide warm execution** | `57–74 ms` | **`56 ms`** | No regression |
| **Pyodide offline init + run (after cache)** | Failed (network error) | **`1,204 ms`** (`offlineReloadMs: 5 ms`) | **Works 100% offline** |
| **Deep-link lesson nav (`/lessons/net-02-tcp-vs-udp`, 5 books)** | `2,445–2,462 ms` | **`283 ms`** total (`loadMs: 172 ms`, `~111 ms` post-load hydration) | **-88.4% (`<500 ms` target met)** |
| **Navigate away (`/library`) & back -> Run Python** | `—` | **`56 ms`** (`success: true`) | Warm & reliable |

### Additional Offline & Recovery Scenarios Verified in Live Chromium
- **First-ever offline visit without cached Pyodide (`offline: true`):** Displayed clear diagnostic (`offlineUncachedErrorShown: true`) and did not falsely report offline readiness.
- **Reconnect & Retry after offline failure:** `recoveredOnlineRun: true` executed cleanly without refreshing the page.
- **Worker memory note:** Active Pyodide session increased Chrome OS process-tree Working Set from `836.59 MB` to `994.54 MB` (`+157.95 MB`). Automated unit test (`tests/m7-1-performance.test.ts`) verified `worker.terminate()` fires cleanly after `idleReleaseMs` when consumers unmount; isolated OS worker RAM post-60s browser idle was not re-sampled separately in Chrome.

---

## 5. Verification & Regression Results

| Check | Result | Details |
|---|---|---|
| `npm test` | **PASS** (exit `0`) | **49 passed, 0 failed, 0 skipped, 0 todo** across 9 test suites (includes all M6 & M7.1 tests) |
| `npm run typecheck` | **PASS** (exit `0`) | `tsc --noEmit` 0 errors |
| `npm run lint` | **PASS** (exit `0`) | `eslint .` 0 errors, 0 warnings |
| `npm run validate:curriculum` | **PASS** (exit `0`) | 7/7 technical validation passed, 0 errors/warnings |
| `npm run build` | **PASS** (exit `0`) | Next.js 16.5.1 production build (49 routes) |
| `verify_persistence.ts` | **PASS** (exit `0`) | `Persistence & safety suite: ALL CHECKS PASSED` |
| `verify_curriculum.ts` | **PASS** (exit `0`) | `Curriculum Python verification: 122/122 passed (0 failed).` |

---

## 6. Remaining Limitations

1. **Custom Imported Book Deep-Links:** `resolvePriorityBookId` resolves chapter-to-book mappings for built-in catalog books (`findCatalogBookIdForChapter`); deep-linking directly to a chapter inside an external ZIP-only book falls back to `loadInstalledState()`.
2. **Pre-Cache Offline First Run:** A learner who has never visited online or run Python once cannot execute Python offline until the 5 `/pyodide/v0.27.3/*` files have been cached once.
3. **Browser-Isolated Worker Memory:** Chrome's `Performance.getMetrics` does not expose isolated dedicated-worker heap separately from the OS process tree.
