# Book 2.1 — Final Regression & Package Verification Report

**Book:** `sql-foundations` (`SQL Querying & Relational Foundations`)  
**Confirmed Duration:** `22.0 hours` (`1,320 minutes`) across 10 chapters / 4 modules  
**Confirmed Lifecycle State:** `draft` (`pedagogicalVerification: "pending_human_review"`)

---

## 1. Execution Scope (Independently Executed vs. Prior Batch Evidence)

- **Independently executed after R1–R6 edits:**
  - `verify_r1_r6_pglite.ts`: Verified R1 (`IN`/`EXISTS`), R2 (`sqlf10-q3` genuine zero-denominator `NULL` with `NULLIF` and `division by zero` without `NULLIF` on Customer 3), and R3 (all 3 Ch 9 Section C queries and every returned column including `later_time` and `SET TIME ZONE 'UTC'`).
  - `npm run validate:curriculum`: Audited all 7 books and 3 packs, schemas, references, exercises, and reproducible ZIP build (`sql-foundations-1.0.0.zip`).
  - `npm run typecheck`, `npm run lint`, `npm test` (`110/110`), and `npm run build` (`93` static/SSG routes).
- **Prior Batch Evidence (preserved unchanged):**
  - All 39 `sql-challenge` harnesses (`14` Batch 1 + `13` Batch 2 + `12` Batch 3) and F1–F10 PGlite checks (`sqlf06-p4`, `sqlf10-mastery`, F1/F5/F6/F8) passed prior to R1–R6; none of the `sql-challenge` harnesses were modified in R1–R6.

---

## 2. Automated Suite & Package Results

- **`npm run validate:curriculum`:** **PASS** (`7/7` books, `0` errors, `0` warnings; `sql-foundations` `10` chapters, `DRAFT`, `pending_human_review`, reproducible ZIP passed, strict publish gate held).
- **`npm run typecheck`:** **PASS** (`0` errors).
- **`npm run lint`:** **PASS** (`0` errors).
- **`npm test`:** **PASS** (`110/110` tests passed, `0` failures, `0` skipped).
- **`npm run build`:** **PASS** (`[PUBLISH GATE HELD]` for `sql-foundations`; `next build` generated all 93 static/SSG routes).
- **Updated Reproducible ZIP:** `dist/packages/sql-foundations-1.0.0.zip`.

---

## 3. Regression & Warning Summary

- **New curriculum or test warnings:** `0`.
- **Unrelated Books / Runtime:** Unchanged and passing.
- **Readiness:** Ready for final independent content approval (`Book 2.2` not started).
