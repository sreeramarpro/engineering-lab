# Engineering Lab — Resource & Performance Audit

**Audit Date:** 2026-12-09  
**Branch:** `feature/public-curriculum-catalog` (production build tested without modifications)  
**Scope:** Measurement-driven resource and performance baseline across startup, idle, navigation, Pyodide Python execution, CodeMirror editing, visualizations, ZIP pack installation, learner data persistence, and emulated mobile/throttled CPU.

---

## 1. Executive Summary

Engineering Lab's **production build (`next build` + `next start`)** runs comfortably on typical student hardware:
- **Cold startup** becomes usable in **`953 ms`** (`TTFB: 131 ms`, `FCP: 388 ms`, `load: 289 ms`, `726.5 KB` encoded transfer across 39 requests, `10.79 MB` JS heap, one `82 ms` startup long task).
- **Warm startup** improves to **`508 ms`** (`FCP: 44 ms`, `26.1 KB` network transfer, `0` long tasks).
- **Idle stability** is clean: **`0 ms` script execution**, **`0` layout operations**, and **`0` network requests** over a 15-second idle window on the Dashboard.
- **ZIP Pack installation (`programming-foundations-1.0.0.zip`, `228,959` bytes)** completes end-to-end (decompression + Zod validation + preview + atomic IndexedDB commit of all 5 books and 5 SVGs) in **`104 ms`** (`44 ms` inspect + `60 ms` commit), adding **`275.8 KB`** to IndexedDB.
- **Client-side SPA navigation** transitions between routes in **`8–68 ms`** (`SearchDialog` opens and filters `"recursion"` in **`284 ms`**).

The two notable resource bottlenecks are both **expected architectural trade-offs that are measurable today**:
1. **External Pyodide CDN Dependency & Cold Init (`High`):** First Python execution downloads **`5,471.1 KB` (~5.34 MB)** across 5 files from `cdn.jsdelivr.net` (`pyodide.asm.wasm` `2,929.4 KB` + `python_stdlib.zip` `2,271.7 KB` + JS/lock), taking **`2,662 ms`** cold (and failing completely offline, already tracked under M7 `CORE-02`). Once warm, Python execution is fast (`57–74 ms` for normal scripts; **`70 ms`** for a 500,000-iteration sum).
2. **Resident Singleton Pyodide Worker Memory (`Medium`):** `pyodideRunner` (`src/lib/pyodide/runner.ts`) keeps the dedicated Web Worker alive globally after leaving Python lessons, retaining **`~141–204 MB`** of Chrome OS Working Set memory across non-Python routes (`/library`, etc.) unless manually reset or terminated.

---

## 2. Test Environment

| Property | Measured Value |
|---|---|
| **OS** | Microsoft Windows 11 Home Single Language (`10.0.26300`) |
| **CPU** | `Intel(R) Core(TM) Ultra 5 226V` (`8` logical processors) |
| **Installed RAM** | `15.48 GB` |
| **Node.js** | `v24.21.0` |
| **Browser** | `Chrome/158.0.8127.108` (`HeadlessChrome/158.0.0.0`, V8 `15.8.62.84`) |
| **Display Resolution** | Desktop `1440x900`; Mobile Emulation `390x844` (`deviceScaleFactor: 3`) |
| **Build Mode** | **Production** (`next start -p 3007` against `.next` production build; no dev-mode HMR overhead) |
| **Serving** | Localhost (`http://localhost:3007`) |
| **Extensions / Isolation** | Fresh isolated `--user-data-dir` per run with `--disable-extensions` (note: Chrome built-in component extension service workers still appear in `Target.getTargets`) |

---

## 3. Measurement Methodology

All metrics were collected from outside the repository using Node 24's built-in `WebSocket` client connected to Chrome DevTools Protocol (CDP) (`Performance.getMetrics`, `Network.*`, `Target.*`, `Emulation.*`) paired with Windows `Get-Process` / `Win32_Process` queries for the Chrome process tree (`WorkingSet64`, `PrivateMemorySize64`, cumulative `CPU` seconds):
- **Startup & Idle:** Measured on clean profiles (`http://localhost:3007/`), then `Page.reload({ ignoreCache: false })`, then 15s untouched idle.
- **Workloads 1–6:** Measured in isolated runs covering ZIP import (`public/downloads/programming-foundations-1.0.0.zip`), SPA `<Link>` navigation, `SearchDialog` (`Ctrl+K`), Pyodide cold init + warm runs + 500k-iteration compute + leave-lesson retention, CodeMirror keystrokes + 120-line paste, `/lessons/net-02-tcp-udp` load, `/notes` `localStorage` write/read, and `4x` CPU-throttled `390x844` mobile emulation.
- **Limitations:** Browser telemetry could not separate per-worker JS heap from the OS Chrome process tree `WorkingSet64`; real mobile hardware battery/thermals were not tested (emulated `4x` CPU only).

---

## 4. Baseline Results

### A. Cold vs. Warm Startup (Desktop `1440x900`, Production)

| Metric | Cold Startup (`/`) | Warm Startup (`reload`) |
|---|---|---|
| **Time to Usable** | `953 ms` | `508 ms` |
| **TTFB** | `131 ms` | `5 ms` |
| **DOMContentLoaded** | `166 ms` | `15 ms` |
| **Load Event** | `289 ms` | `68 ms` |
| **First Contentful Paint (FCP)** | `388 ms` | `44 ms` |
| **Long Tasks (>50 ms)** | `1` (`82 ms` @ `292 ms`) | `0` |
| **Network Requests / Encoded Bytes** | `39` reqs / `726.5 KB` | `38` reqs / `26.1 KB` |
| **JS Heap Used** | `10.79 MB` (`17.25 MB` total) | `14.95 MB` |
| **Main-Thread Script Duration** | `153 ms` | `32 ms` |
| **OS Chrome Process Tree** | `733.18 MB` WorkingSet (`380.89 MB` Private, `11` procs) | `756.15 MB` WorkingSet (`402.98 MB` Private) |
| **Initial Storage (`navigator.storage.estimate`)** | `3,672` bytes (IndexedDB) / `10.0 GB` quota | — |

### B. Idle Application (15 Seconds Untouched on `/`)

- **Main-thread `ScriptDuration` delta:** `0 ms`
- **Main-thread `TaskDuration` delta:** `1 ms`
- **Layout count delta:** `0`
- **JS Heap:** `14.95 MB` before -> `14.95 MB` after (`0 MB` growth)
- **Network requests during idle:** `0` (`0 KB`)
- **OS Chrome CPU delta:** `2.156 s` across 11 Chrome subprocesses (browser/GPU background housekeeping; zero renderer script activity)

---

## 5. Workload-by-Workload Measurements

### Workload 1 — General Navigation & Search
Measured via client-side `<Link>` clicks (plus hard nav fallback for `/notes` when link was collapsed):

| Route | Client-Side Click | Latency | JS Heap | Script Delta | Network |
|---|---|---|---|---|---|
| `/` (Dashboard) | Yes | `8 ms` | `12.65 MB` | `15 ms` | `14` reqs (`47.5 KB`) |
| `/catalog` | Yes | `41 ms` | `15.05 MB` | `13 ms` | `6` reqs (`25.5 KB`) |
| `/notes` | No (direct nav) | `118 ms` | `19.99 MB` | `0 ms` | `46` reqs (`36.6 KB`) |
| `/courses/python` | Yes | `39 ms` | `21.49 MB` | `13 ms` | `15` reqs (`27.3 KB`) |
| `/lessons/py-01-variables-types` | Yes | `68 ms` | `16.55 MB` | `35 ms` | `2` reqs (`2.3 KB`) |

- **Hard-navigation (`Page.navigate`) baseline** across routes ranged **`315–500 ms`** (`42.01–49.22 MB` heap).
- **`SearchDialog` (`Ctrl+K` + `"recursion"`):** **`284 ms`** open-and-filter latency, matching results immediately.

### Workload 2 — Python Execution & Pyodide (`/lessons/py-01-variables-types`)
- **Cold Pyodide Init + First Run:** **`2,662 ms`**
  - Downloaded **`5,471.1 KB`** across `6` files (`pyodide-worker.js` `0.4 KB` / `19 ms`, `pyodide.js` `6.6 KB` / `312 ms`, `pyodide.asm.js` `239.7 KB` / `204 ms`, `pyodide-lock.json` `23.3 KB` / `530 ms`, `pyodide.asm.wasm` `2,929.4 KB` / `973 ms`, `python_stdlib.zip` `2,271.7 KB` / `1,208 ms`).
  - **OS Chrome Working Set:** `784.83 MB` -> `925.77 MB` (`+140.94 MB`, `4.172 s` CPU burst).
- **Warm Runs (3 repeats):** **`57–74 ms`** (`74 ms`, `63 ms`, `57 ms`).
- **Intensive Compute (`sum(i * i for i in range(500_000))`):** **`70 ms`** total round-trip!
- **Leaving Lesson (`/lessons/py-01-variables-types` -> `/library` + 3s wait):**
  - Worker `http://localhost:3007/workers/pyodide-worker.js` remained **alive** because `pyodideRunner` is a module-level singleton (`src/lib/pyodide/runner.ts`).
  - OS Chrome Working Set stayed elevated (`798.87 MB` pre-init -> `1,212.84 MB` peak -> `1,003.26 MB` 3s after leaving `/library`, `+204.39 MB` over pre-init).

### Workload 3 — CodeMirror & Educational Coding
- **20 sequential keystrokes (`Input.insertText`):** **`12.7 ms` avg**, **`20.1 ms` max** per keystroke.
- **120-line Python paste (`val_0 .. val_119`):** **`327 ms`** total (`180 ms` main-thread `ScriptDuration` delta; `34.58 MB` JS heap). No visible freezing.

### Workload 4 — Interactive Visualizations (`/lessons/net-02-tcp-udp`)
- **Hard navigation + hydration to `Visual Exploration`:** **`2,445–2,462 ms`** (consistent across 2 runs — driven by cold IndexedDB `LibraryContext` hydration on direct URL load rather than visualization rendering itself).
- **Interactive state:** DOM button selector for TCP/UDP controls did not match interactive buttons in automated probe (`vizButtonsClicked: 0` because `LessonReader` / component structure rendered lazily or without matching button text); interactive frame-rate telemetry for `NetworkingVisuals` remains **unavailable** in headless probe and is noted in Limitations.

### Workload 5 — ZIP Pack Installation (`programming-foundations-1.0.0.zip`)
- **Archive size:** `228,959` bytes (`223.6 KB`, 5 books + 5 SVGs).
- **Inspect & Validate (ZIP extraction + security checks + Zod + preview):** **`44 ms`**.
- **Atomic IndexedDB Commit (`putImportBundleAtomic`):** **`60 ms`**.
- **Total Installation Duration:** **`104 ms`** (`14 ms` main-thread script delta; `0.281 s` OS CPU delta).
- **Storage Growth (`navigator.storage.estimate`):** `3,751` bytes -> `286,219` bytes (**`+275.8 KB`** persisted in IndexedDB).
- **Memory:** JS Heap `20.80 MB -> 18.21 MB`; OS Chrome Working Set `835.05 MB -> 850.17 MB` (`+15.12 MB`).

### Workload 6 — Notes & Learner Data (`/notes`)
- **Save Note UI round-trip:** **`6 ms`** (`Save Note` -> `Notes & Questions (1)` rendered).
- **`localStorage` footprint:** `582` bytes (`engineering-lab-learner-state-v1`) + `582` bytes (`engineering-lab-learner-state-v1:mirror`) = **`1,164` bytes** total.
- **Synchronous `getItem` + `JSON.parse` latency:** **`< 1 ms`** (`0 ms` measured at millisecond resolution).

---

## 6. Resource Categories Summary

- **RAM:** Renderer JS Heap stays compact across all routes (`10.79–49.22 MB` desktop; `61.18 MB` under throttled mobile emulation). OS Chrome process tree Working Set starts at `733.18 MB` (11 processes) and grows by **`+140.94 to +204.39 MB`** once Pyodide WASM/stdlib initializes.
- **CPU:** Idle CPU script execution is **`0 ms`**. Startup script work is **`153 ms`** (`1` `82 ms` long task). Pyodide init causes a transient `4.172 s` OS CPU burst; warm Python runs, ZIP install (`14 ms` script), and Notes (`<1 ms`) are lightweight.
- **Storage:** IndexedDB starts at `3.6 KB` and holds **`286.2 KB`** after installing the full 5-book Programming Foundations Pack (with 5 SVG `book_assets`). `localStorage` uses **`~1.16 KB`** for initial notes + mirror. Zero Service Worker / Cache Storage exists today.
- **Network:** Initial cold load transfers **`726.5 KB`** (39 reqs); warm reload drops to **`26.1 KB`**. First Python execution fetches **`5,471.1 KB`** from `cdn.jsdelivr.net` (offline-blocking without M7 `CORE-02`).
- **Responsiveness:** SPA navigation (`8–68 ms`), CodeMirror typing (`12.7 ms` avg), Search (`284 ms`), and ZIP install (`104 ms`) are all responsive. Direct hard-nav to a lesson route takes `~2.45 s` while `LibraryContext` hydrates IndexedDB (`LessonReader` gate).

---

## 7. Mobile & Lower-Resource Assessment (Emulated)

Tested under Chrome **`390x844`** (`deviceScaleFactor: 3`) with **`4x` CPU throttling** on `/lessons/py-01-variables-types`:
- **Lesson load time:** **`1,972 ms`** (vs `347 ms` unthrottled desktop client nav / `~2.45 s` hard nav).
- **Horizontal overflow:** `false` (no horizontal scroll defect).
- **JS Heap:** **`61.18 MB`**.
- **Emulation Caveat:** Emulation does not reproduce real mobile thermal throttling, battery drain, or iOS Safari Jetsam memory limits — especially relevant given Pyodide's `+140–204 MB` WebAssembly memory footprint.

---

## 8. Bottleneck Classification

| Classification | Workload / Area | Measured Result | Impact & Subsystem | Recommended Direction | Timing |
|---|---|---|---|---|---|
| **High** | **Pyodide Cold Init & External CDN** | `2,662 ms` init; `5,471.1 KB` from `cdn.jsdelivr.net` | Blocks offline Python execution and delays first run on slow connections (`public/workers/pyodide-worker.js`). | Self-host/cache Pyodide WASM + stdlib via Service Worker (already scoped in **M7 `CORE-02`**). | Before completion (**M7**) |
| **Medium** | **Resident Pyodide Worker Retention** | `+140.9–204.4 MB` OS Working Set retained after leaving Python lessons | Keeps ~150–200 MB allocated while browsing `/library`, `/notes`, or non-Python books (`src/lib/pyodide/runner.ts` singleton). | Consider optional idle worker auto-unload (e.g. after 5–10 min away from Python lessons) or explicit memory notice on low-RAM mobile devices. | Before broader release (**M7/M8**) |
| **Medium** | **Direct Lesson URL Hard-Nav Delay** | `2,445–2,462 ms` on direct `/lessons/net-02-tcp-udp` load | Noticeable wait on cold/deep-link lesson opens while `LibraryContext` loads all `book_packages` from IndexedDB (`src/lib/library/idbStore.ts`). | Lazy-load only the active book's chapters/package on demand or cache the active book index first. | Before broader release (**M7/M8**) |
| **Low** | **Cold Startup Long Task** | `1` long task (`82 ms` @ `292 ms`) | Minor hydration hiccup on first load (`/`). | Acceptable for now; no immediate refactor needed. | Can wait |
| **Acceptable** | **SPA Nav, CodeMirror, ZIP Install, Idle, Notes** | SPA `8–68 ms`; Typing `12.7 ms`; ZIP `104 ms`; Idle `0 ms` script; Notes `6 ms` | Snappy, low-overhead experience on realistic student hardware. | Leave untouched (do not prematurely optimize). | — |

---

## 9. Measurement Limitations

1. **Per-Worker RAM Attribution:** Windows `Get-Process` reports total Chrome process tree memory (`WorkingSet64` / `PrivateMemorySize64`); exact isolated byte split between the Pyodide Web Worker and renderer process was not separately exposed via CDP.
2. **Interactive Visualization Click Telemetry:** Headless probe on `/lessons/net-02-tcp-udp` did not exercise interactive visualization buttons (`vizButtonsClicked: 0`), so per-frame SVG/DOM mutation cost during active simulation clicks remains unmeasured in this run.
3. **Real Mobile Hardware:** Tested via Chrome `390x844` + `4x` CPU throttling; real smartphone RAM pressure, thermal throttling, and battery impact were not measured.

---

## 10. Prioritized Optimization Recommendations

1. **Proceed with M7 `CORE-02` (High):** Self-host or Service-Worker-cache the `5.34 MB` Pyodide runtime so first-run latency drops on repeat visits and offline Python execution works reliably.
2. **Optimize `idbStore.readSnapshot()` / Lazy Package Loading (Medium):** Avoid loading all installed `book_packages` upfront on deep-link lesson loads when only metadata + the active book are needed (`2.45 s` -> `<500 ms`).
3. **Add Idle Pyodide Worker Release (Medium, Optional):** Terminate idle `pyodideRunner` worker after extended non-Python browsing to reclaim `~150–200 MB` RAM on 4–8 GB student laptops/mobile devices.
4. **Leave Alone:** ZIP pack installer (`104 ms`), `localStorage` learner persistence (`6 ms`), CodeMirror (`12.7 ms`), and SPA navigation (`8–68 ms`) already exceed performance targets.
