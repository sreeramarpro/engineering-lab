# Book 2.1 — Post-Remediation Regression & Verification Report

**Book:** `sql-foundations` (`SQL Querying & Relational Foundations`)  
**Lifecycle Status:** `draft` (`pedagogicalVerification: "pending_human_review"`)  
**Approved Workload:** `22.0 hours` (`1,320 minutes`) across 10 chapters / 4 modules (preserved unchanged)

---

## 1. Preserved Scope & Architecture

- All 10 chapters (`sqlf-01` through `sqlf-10`), 4 modules, chapter order, dataset architecture (`commerce-orders-v1` + inline `seedSql`), and SQL runtime/grader remain intact.
- Book remains `draft` and `pending_human_review` (strict publish gate held; non-installable).
- No unrelated Books (Python, Linux, Git, Networking) or platform runtime code were modified.

---

## 2. Automated Validation, Build & Test Results

| Check | Result |
|---|---|
| `npm run validate:curriculum` | **PASS** — `7/7` books, `0` error(s), `0` warning(s), reproducible ZIP build passed for `sql-foundations`, strict publish gate held |
| `npm run typecheck` | **PASS** — `0` TypeScript errors |
| `npm run lint` | **PASS** — `0` ESLint errors |
| `npm test` | **PASS** — `110/110` tests passed (`0` failures, `0` skipped) |
| `npm run build` | **PASS** — `prebuild` held `sql-foundations` in `draft`; `next build` generated all 93 static/SSG routes |

---

## 3. Targeted PGlite Verification (`verify_remediation_f1_f10.ts`)

| Verification Case | Result |
|---|---|
| **F2 (`sqlf06-p4`)** | **PASS** (`correct=PASS` with Customer 3 returning `NULL`, `wrong=ROW_VALUE_MISMATCH`, `edge=SQL_EXECUTION_ERROR` without `NULLIF`) |
| **F4 (`sqlf10-mastery`)** | **PASS** (`correct=PASS` with `march_*` aliases, `wrong=COLUMN_MISMATCH` with legacy `q1_*` aliases) |
| **F1 (`NULL` contrast)** | **PASS** (`discount_pct > 10` -> `[1005]`, `COALESCE(..., 0) > 10` -> `[1005]`, `IS DISTINCT FROM 10` -> `[1002, 1003, 1004, 1005]`) |
| **F5 (Non-correlated `IN` / `EXISTS`)** | **PASS** (`IN` -> `[1, 2]`, `EXISTS` -> `[1, 2, 3, 4]`) |
| **F6 (`DATE`, `INTERVAL`, `AT TIME ZONE`)** | **PASS** (`DATE + 7` -> `2026-03-22`, `2026-01-31 + 1 month` -> `2026-02-28`, both `AT TIME ZONE` directions verified) |
| **F8 (`=` vs `IS NOT DISTINCT FROM`)** | **PASS** (`=` -> `1` match, `IS NOT DISTINCT FROM` -> `2` matches) |

---

## 4. Remaining Warnings or Deferred Work

- **New warnings introduced:** `0` (`validate:curriculum` reports `0` errors, `0` warnings).
- **Deferred work:** Awaiting the next independent content review of the updated `sql-foundations` package and eventual personal human study (`Book 2.2` not started).
