# Book 2.1 — Batch 1 Authoring Report (`sqlf-01` to `sqlf-04`)

**Book:** `sql-foundations` (*SQL Querying & Relational Foundations*)  
**Lifecycle:** `draft` / `pending_human_review` (unpublished, non-installable)  
**Batch Scope:** Module 1 (`sqlf-m1-foundations`) — Chapters 1–4 (`465 minutes` / `7.75 hours` of the `22.0h` 10-chapter Book)

---

## 1. Chapter Completion Status

| Ch | ID | Title | Est. Min | Practice | Assess Qs | Mastery | Status |
|---:|---|---|---:|---:|---:|---:|---|
| 1 | `sqlf-01-relational-model-and-bag-semantics` | The Relational Model, Set vs. Bag Semantics & Declarative Querying | 105m | 4 | 3 | `sqlf01-mastery` | Authored (`draft`) |
| 2 | `sqlf-02-select-where-order-limit` | Projection, Filtering, Sorting & Logical Execution Order | 120m | 4 | 3 | `sqlf02-mastery` | Authored (`draft`) |
| 3 | `sqlf-03-null-three-valued-logic` | Three-Valued Logic, NULL Semantics & Defensive Expressions | 135m | 4 | 3 | `sqlf03-mastery` | Authored (`draft`) |
| 4 | `sqlf-04-safe-dml-and-returning` | Safe Data Manipulation: `INSERT`, `UPDATE`, `DELETE` & `RETURNING` | 105m | 4 | 3 | `sqlf04-mastery` | Authored (`draft`) |
| **Total** | **Batch 1 (4/10 Chapters)** | — | **465m (`7.75h`)** | **16** | **12** | **4** | **Complete (`draft`)** |

---

## 2. Package Scaffold & Technical Decisions
- Created `content/books/sql-foundations/` (`book.json`, `curriculum-map.json`, `glossary.json` with 9 terms, `references.json` with 7 verified primary/academic sources, `quality-report.json`, and `assets/sqlf-logical-execution.svg`).
- Because `validateBookPackage` (`src/lib/packages/validator.ts:411`) requires every entry in `curriculumMap.chapterOutcomes` and `modules[].chapterIds` to resolve to an authored chapter on disk, `book.json` and `curriculum-map.json` register the 4 authored Batch 1 chapters now; Chapters 5–10 will be added incrementally in Batches 2–3.
- Updated `src/lib/packages/authoringAudit.ts` (`validateExerciseQuality`) so `sql-challenge` exercises with `sqlTestHarness` (`expectedSql` / `expectedRows` / `assertionSql`) pass `npm run validate:curriculum` without requiring `pythonTestHarness`.
- Every SQL concept distinguishes **relational theory** (Codd 1970 sets), **ISO/IEC 9075 SQL** (bags, 3VL, `NEW TABLE`), and **PostgreSQL 16+ specifics** (`INT / INT` truncation, `NULLS LAST` default for `ASC`, `ILIKE`, `RETURNING`).
