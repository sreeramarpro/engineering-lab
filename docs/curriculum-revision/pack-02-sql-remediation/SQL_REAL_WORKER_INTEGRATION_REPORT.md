# SQL Real Worker Integration Report (F-10)

**Target:** `public/sql-runtime/v0.6.4/sql-worker.js` running `@electric-sql/pglite@0.6.4` in Chromium  
**Route:** `http://localhost:3006/sql-lab`

---

## 1. Real-Browser Worker Coverage

| Scenario | Observed Result |
|---|---|
| 1. Worker initialization | Module Worker loaded `/sql-runtime/v0.6.4/sql-worker.js` (`0` console errors, `0` failed requests) |
| 2. Runtime readiness & dataset | `"Commerce Orders dataset ready..."`, `Schema Explorer (4)` (`customers`, `order_items`, `orders`, `products`) |
| 3. Basic SQL execution | `"1. Foundations"` returned `3 row(s)` |
| 4. Multi-statement execution | `"4. DDL / DML"` (`CREATE TABLE ...; INSERT ...; SELECT ...;`) returned `1 row(s)` (`3.4 ms`) and updated `Schema Explorer (5)` |
| 5. SQL error propagation | `SELEC * FROM customers;` displayed `syntax error at or near "SELEC"` cleanly |
| 6. Worker termination (`Stop`) | During heavy recursive CTE (`n < 25000000`), clicking **Stop** terminated the Worker immediately, reset status to `SQL idle`, and displayed `"SQL execution stopped by user."` |
| 7. Worker recreation & recovery | Immediately executing `SELECT 42 AS recovered;` recreated the Worker (`PostgreSQL ready`) and returned `recovered = 42` (`0.6 ms`) without page reload |
| 8. Watchdog timeout (`8_000 ms`) | Tested in `tests/sql-platform.test.tsx` against `SqlRunner` watchdog (`worker.terminate()` + recreation) |

---

## 2. Known Gaps

- Live `setOffline(true)` reload execution remains unverified in Chromium due to `webview_browser` lacking `setOffline(true)`.
- Node unit tests in `tests/sql-platform.test.tsx` remain complementary via an in-process `SqlWorkerLike` bridge wrapping real `@electric-sql/pglite`.
