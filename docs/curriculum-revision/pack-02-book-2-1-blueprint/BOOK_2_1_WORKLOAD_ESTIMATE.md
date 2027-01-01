# Book 2.1 — Workload Estimate
## SQL Querying & Relational Foundations (`sql-foundations`)

**Total Book Estimate:** **22.0 hours** (`1,320 minutes`) across **10 chapters** (average **2.2 hours / 132 min** per chapter).  
*(Note: The preliminary `PACK_02_BOOK_CATALOG.md` estimated 16.0h for an 8-chapter sketch. Expanding to 10 chapters—adding dedicated depth for 3VL `NULL`s before DML, `CASE`/conditional aggregation, join fan-out labs, and Chapter 10's integrated verification assignment—increases total realistic effort from 16.0h to **22.0h** without padding.)*

---

## 1. Per-Chapter Workload Breakdown

| Ch | ID | Reading & Concepts | Worked Examples & Visuals | Guided Lab & Practice | Independent Mastery & Assessment | Revision & Reflection | Total |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | `sqlf-01-relational-model-and-bag-semantics` | 30m | 20m | 30m | 15m | 10m | **105m** (`1.75h`) |
| 2 | `sqlf-02-select-where-order-limit` | 30m | 25m | 35m | 20m | 10m | **120m** (`2.00h`) |
| 3 | `sqlf-03-null-three-valued-logic` | 35m | 25m | 40m | 25m | 10m | **135m** (`2.25h`) |
| 4 | `sqlf-04-safe-dml-and-returning` | 25m | 20m | 35m | 15m | 10m | **105m** (`1.75h`) |
| 5 | `sqlf-05-aggregation-groupby-having` | 35m | 25m | 40m | 25m | 10m | **135m** (`2.25h`) |
| 6 | `sqlf-06-case-and-conditional-aggregation` | 25m | 20m | 35m | 15m | 10m | **105m** (`1.75h`) |
| 7 | `sqlf-07-joins-and-cardinality` | 45m | 35m | 55m | 35m | 10m | **180m** (`3.00h`) |
| 8 | `sqlf-08-set-ops-duplicates-and-subqueries` | 35m | 30m | 45m | 30m | 10m | **150m** (`2.50h`) |
| 9 | `sqlf-09-date-time-and-timezones` | 35m | 25m | 40m | 25m | 10m | **135m** (`2.25h`) |
| 10 | `sqlf-10-query-correctness-and-integration` | 25m | 25m | 50m | 40m | 10m | **150m** (`2.50h`) |
| **Total** | **10 Chapters** | **320m** (`5.33h`) | **250m** (`4.17h`) | **405m** (`6.75h`) | **245m** (`4.08h`) | **100m** (`1.67h`) | **1,320m (`22.0h`)** |

---

## 2. Estimation Assumptions & Pack 02 Pacing Impact
- **Hands-on ratio:** ~**49%** (`650m` of `1,320m`) is active SQL writing, prediction, debugging, and mastery assessment in `SqlLab` / `sql-challenge`, rather than passive reading.
- **Hardest chapters weighted appropriately:** `sqlf-07` (Joins & Cardinality, `180m`) and `sqlf-08` (Set Ops & Derived Tables, `150m`) + `sqlf-10` (Integrated Assignment, `150m`) receive the largest time budgets.
- **Provisional estimate caveat:** These are instructional design estimates prior to learner-study telemetry and should be recalibrated when actual learner completion times are collected.
- **Pack 02 total impact:** Updating Book 2.1 from `16h` -> `22h` increases Pack 02's total planned estimate from `106h` to `112h` (documented in `BOOK_2_1_FINAL_BLUEPRINT.md` inside this directory; `pack.json` and `content/proposed/books.json` are not modified in this blueprint-only stage).
