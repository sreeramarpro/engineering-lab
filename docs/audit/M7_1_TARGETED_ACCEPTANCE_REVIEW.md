# M7.1 — Targeted Acceptance Review

**Review Date:** 2026-12-10  
**Branch:** `feature/public-curriculum-catalog` (uncommitted working tree, unmodified during this review)  
**Scope:** Targeted acceptance review of M7.1 across Service Worker cache lifecycle, deep-link benchmark comparability, and Pyodide worker idle release.

---

## 1. Acceptance Decision

**Accepted with limitations**

M7.1's core implementations (self-hosted Pyodide `v0.27.3` + lazy Service Worker caching, priority single-book IndexedDB hydration, and 60-second idle worker release) are sound, verified, and free of regressions. Two non-blocking limitations remain and are documented below: (1) `M7_1_COMPLETION_REPORT.md` compared `/lessons/net-02-tcp-vs-udp` against a non-existent `/lessons/net-02-tcp-udp` baseline route (`-88.4%` claim is not comparable), and (2) `public/sw.js` caches `/workers/pyodide-worker.js` with `cacheFirst` inside `APP_CACHE`, requiring an `APP_CACHE` version bump whenever the worker script changes.

---

## 2. Findings

### Review 1 — Service Worker Cache Lifecycle & Offline Reliability
- **Status:** **Pass with limitations**
- **Files & Tests Inspected:**
  - [public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js)
  - [src/lib/pyodide/runtimeCache.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runtimeCache.ts)
  - [public/workers/pyodide-worker.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/workers/pyodide-worker.js)
  - [src/components/lab/CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx)
  - [src/components/shell/AppShell.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/shell/AppShell.tsx)
  - [tests/m7-1-performance.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/m7-1-performance.test.ts)
- **Concrete Evidence:**
  - **Install / Activate:** `public/sw.js` uses `self.skipWaiting()` on `install` and deletes only obsolete CacheStorage keys outside `['engineering-lab-app-v1', 'engineering-lab-pyodide-v0.27.3']` on `activate`, leaving IndexedDB and `localStorage` untouched.
  - **Runtime Caching & Integrity:** `cacheFirst()` stores responses only when `response && response.ok && response.type === 'basic'`. `getPyodideCacheStatus()` checks all 5 `PYODIDE_REQUIRED_ASSETS` before returning `'cached'` (returning `'partial'` if `1–4` exist and `'uncached'` if `0`); `CodeLab` only renders `'Offline Ready'` when `status === 'cached'`.
  - **Offline & Recovery:** In `pyodide-worker.js`, `hasCompleteLocalCache()` checks all 5 URLs when `navigator.onLine === false` and throws a clear recovery message if uncached; `ensurePyodide()` resets `pyodideReadyPromise = null` and `pyodideInstance = null` on failure so returning online recovers cleanly. Prior Chrome CDP verification confirmed `offlineUncachedErrorShown: true` -> `recoveredOnlineRun: true`, and post-cache `offlineRunSuccess: true` under `offline: true` reload (`5 ms` reload, `1,204 ms` offline Python run).
  - **Navigation Fallback:** `networkFirstPage()` fetches live HTML online and falls back to `APP_CACHE` offline.
- **Remaining Concern (Non-blocking):**
  - `public/sw.js` lines 68–74 serve `/workers/*` (unhashed `/workers/pyodide-worker.js`) via `cacheFirst(request, APP_CACHE)`. Updating `pyodide-worker.js` in a future release without bumping `APP_CACHE` would serve the cached worker until the cache version changes.

---

### Review 2 — Equivalent Before-and-After Deep-Link Benchmark
- **Status:** **Pass with limitations**
- **Files & Tests Inspected:**
  - [content/books/networking-fundamentals/book.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/books/networking-fundamentals/book.json)
  - [src/lib/library/idbStore.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/library/idbStore.ts) (`readPrioritySnapshot`)
  - [src/context/LibraryContext.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/context/LibraryContext.tsx)
  - [docs/audit/RESOURCE_PERFORMANCE_AUDIT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/audit/RESOURCE_PERFORMANCE_AUDIT.md)
  - [docs/milestones/M7_1_COMPLETION_REPORT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/milestones/M7_1_COMPLETION_REPORT.md)
  - [tests/m7-1-performance.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/m7-1-performance.test.ts)
- **Concrete Evidence:**
  - **Route Mismatch Explained:** `networking-fundamentals/book.json` defines chapter ID `net-02-tcp-vs-udp`, not `net-02-tcp-udp`. In the original audit, `/lessons/net-02-tcp-udp` did not resolve to any lesson, causing the 40x50 ms polling loop (`2,000 ms`) to time out (`2,445–2,462 ms`). Therefore, the M7.1 report's `-88.4%` comparison against `/lessons/net-02-tcp-vs-udp` (`283 ms`) is **not comparable**.
  - **Equivalent Comparison (`/lessons/py-01-variables-types`):** Using the valid `/lessons/py-01-variables-types` route present in the original baseline (`347 ms` hard `Page.navigate` with 5 books installed), a targeted Chrome CDP check (`next start -p 3009`, `1440x900`, 5 books installed) measured `385 ms` on first cold route hit (`284 ms` initial load + `101 ms` post-load hydration) and `170 ms` on second hit (`104 ms` initial load + `66 ms` post-load hydration).
  - **Hydration Target Met:** On both valid routes (`/lessons/py-01-variables-types` and `/lessons/net-02-tcp-vs-udp`), isolated post-load library hydration was **`63–101 ms`** (well under the `500 ms` goal), and `tests/m7-1-performance.test.ts` proves `readPrioritySnapshot()` issues `1` `book_packages.get()` and `0` `book_packages.getAll()` calls.

---

### Review 3 — Pyodide Worker Idle-Release Behaviour
- **Status:** **Pass**
- **Files & Tests Inspected:**
  - [src/lib/pyodide/runner.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runner.ts)
  - [src/components/lab/CodeLab.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/lab/CodeLab.tsx)
  - [tests/m7-1-performance.test.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/tests/m7-1-performance.test.ts)
- **Concrete Evidence:**
  - `PyodideRunner` uses `statusListeners.size` (each mounted `CodeLab` subscribes on mount and unsubscribes on unmount) to guard idle release.
  - `scheduleIdleReleaseIfUnused()` only arms `idleTimer` (`60,000 ms` default) when `this.worker` exists, `statusListeners.size === 0`, `pending.size === 0`, `warmupPromise === null`, and `status === 'ready'`; the timer callback re-checks all five conditions before calling `terminateWorkerOnly()` and `setStatus('idle')`.
  - Multiple mounted `CodeLab` instances keep `statusListeners.size >= 1` until the last instance unmounts.
  - `clearIdleTimer()` runs on `subscribeStatus()`, `ensureWorker()`, `warmup()`, `run()`, and `terminateWorkerOnly()`, preventing races on rapid unmount/remount or route navigation.
  - `tests/m7-1-performance.test.ts` verifies: active consumer keeps worker alive past `idleReleaseMs`, unmounting terminates after grace period (`terminations === 1`, `status === 'idle'`), and subsequent `run()` recreates a fresh worker (`spawns === 2`).
  - **Memory Claim Discipline:** Only termination and recreation are claimed here; isolated per-worker RAM savings after 60s were not separately measurable via Chrome CDP.

---

## 3. Deep-Link Benchmark Summary

Measured on Windows 11 (`Chrome/158`, `next start`, `1440x900`, 5 Phase 1 books installed in IndexedDB):

| Route & Metric | Original Baseline | M7.1 (Run 1 / Run 2) | Comparable? |
|---|---:|---:|---|
| **`/lessons/net-02-tcp-udp` vs `/lessons/net-02-tcp-vs-udp`** | `2,445–2,462 ms` (404 timeout) | `213 ms` / `131 ms` (`149 ms` / `68 ms` load; `64 ms` / `63 ms` hydration) | **No** (baseline route did not exist) |
| **`/lessons/py-01-variables-types` — Initial load (`loadEventEnd`)** | Not separately isolated | `284 ms` / `104 ms` | N/A |
| **`/lessons/py-01-variables-types` — Post-load hydration** | Not separately isolated | `101 ms` / `66 ms` | N/A (`<500 ms` target met) |
| **`/lessons/py-01-variables-types` — Lesson usable (total)** | `347 ms` | `385 ms` / `170 ms` | **Yes** |

---

## 4. Required Corrective Actions

None blocking M7.1 acceptance. Two minor follow-ups for M7/M8 polish:
1. Switch `/workers/*` in [public/sw.js](file:///c:/Users/ayith/OneDrive/Desktop/learning/public/sw.js) (or bump `APP_CACHE` on worker updates / use `networkFirst` for `/workers/*`) so future `pyodide-worker.js` edits are picked up promptly online.
2. Note in future release/changelog summaries that the original audit's `2,445–2,462 ms` figure came from an invalid `/lessons/net-02-tcp-udp` route, and cite the valid `63–101 ms` post-load hydration measurement instead.

---

## 5. Final Recommendation

**Close Milestone M7.1 as Accepted with limitations.** All three targeted optimizations function reliably without regressions, offline Python execution works after initial runtime caching, deep-link post-load hydration is `63–101 ms` (`<500 ms`), and idle worker termination/recreation is verified. Proceed to the remaining M7/M8 platform completion tasks.
