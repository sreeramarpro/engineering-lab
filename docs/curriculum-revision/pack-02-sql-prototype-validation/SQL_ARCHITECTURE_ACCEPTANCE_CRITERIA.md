# SQL Architecture — Acceptance Criteria

This checklist separates **prototype-proven criteria** (already demonstrated) from **production-implementation criteria** required before shipping Pack 02 Books.

---

## 1. Prototype-Proven Criteria (Completed)

- [x] **PGlite Worker Execution:** PGlite initializes in a dedicated browser Web Worker, runs sequential queries, and returns structured fields/rows without blocking the UI (*Experimentally verified*).
- [x] **Error & Timeout Recovery:** SQL errors return structured messages without crashing the worker; infinite queries are terminated via `worker.terminate()` and reinitialized cleanly (*Experimentally verified*).
- [x] **Persistence & Reset:** `idb://` survives full browser reload and resets cleanly via `indexedDB.deleteDatabase` (*Experimentally verified*).
- [x] **PostgreSQL Core & Analytics Parity:** Joins, `WITH RECURSIVE`, window functions/frames, `JSONB` + `GIN`, `TIMESTAMPTZ`/`DATE_TRUNC`, `DISTINCT ON`, `FILTER`, `CHECK`/`FK`/`UNIQUE NULLS NOT DISTINCT`, `MATERIALIZED VIEW`, `PL/pgSQL`, and `EXPLAIN (ANALYZE, BUFFERS)` execute accurately (*Experimentally verified*).
- [x] **Deterministic Grading:** 8/8 grading scenarios pass/fail accurately (`orderMatters`, duplicates, `NULL` vs `0`, syntax error, data-tampering prevention) (*Experimentally verified*).

---

## 2. Production Implementation Criteria (Required Before Architecture Sign-Off / Shipping)

- [ ] **Self-Hosted Offline PWA Caching:** PGlite WASM/data assets (~15.1 MB raw / ~3 MB gz) served from `/public/sql-runtime/`, pre-cached in `public/sw.js` (`cacheFirst`), and verified offline in a disposable Chromium profile with network disabled.
- [ ] **Cross-Browser Verification:** `memory://` exercises and `idb://` sandboxes verified on Chromium, Firefox, and Safari/WebKit (confirming `opfs-ahp://` is never used).
- [ ] **Schema Backward Compatibility:** `npm run validate:curriculum` and all existing Pack 01 tests (`npm test`) pass with zero regressions after adding optional `pglite`/`local-psql` fields.
- [ ] **Shared `SqlLab` Reuse:** One `SqlLab` + `SqlRunner` + `sqlGrader` implementation powers all 5 Pack 02 Books with zero per-book engine forks.
- [ ] **Watchdog & Memory Guardrails:** Every `SqlRunner` query enforces an `8_000 ms` JS worker termination watchdog, `SqlResultsGrid` truncates display at 500 rows, and browser datasets stay <=100k rows.
- [ ] **WSL2 Local PostgreSQL Validation:** At least one Book 2.4 multi-session locking lab and one `Relational Data Platform` Project ZIP submission verified end-to-end against PostgreSQL 16+ on WSL2 Ubuntu 24.04.
