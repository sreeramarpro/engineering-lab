# Book 2.1 — Batch 1 Independent Pedagogical Review (`sqlf-01` to `sqlf-04`)

**Reviewer:** `Batch 1 Tri-Perspective Pedagogical Reviewer` (`self` subagent, read-only)  
**Verdict:** **APPROVED WITH MINOR REVISIONS** (`0` P0, `0` P1, `1` P2, `2` P3; `0` unresolved disagreements)  
**Post-Fix Status:** **All 3 findings resolved**

---

## 1. Three-Perspective Assessment
- **Academic Reviewer:** Confirmed technical accuracy of Codd (1970) set semantics vs ISO/IEC 9075 bag semantics, logical execution order, PostgreSQL 16+ `INT / INT` truncation, `LIKE`/`ILIKE ESCAPE`, 3VL (`UNKNOWN` dropped by `WHERE`), `IS DISTINCT FROM`, `COALESCE` common-type coercion, `NULLS FIRST/LAST` defaults, single-statement DML atomicity, `commerce-orders-v1` FK `RESTRICT`/`CASCADE` rules, and `RETURNING` vs SQL:2003 `NEW TABLE`.
- **Curriculum Reviewer:** Confirmed exact blueprint alignment (`sqlf-01`..`sqlf-04` titles, durations `105m`/`120m`/`135m`/`105m`, `sqlf-outcome-1..3`, prerequisite DAG) and strict 5-Book scope protection (zero Book 2.2 CTE/window/correlated leakage, zero Book 2.3 DDL/normalization leakage).
- **Pedagogical Reviewer:** Confirmed progressive scaffolding, `commerce-orders-v1` + inline `seedSql` (`promo_exclusions`), explicit output column names in `sql-challenge` prompts, Stage 1.8 F-02 DML grading (`assertionSql` + static `expectedRows`), and zero answer leakage in `starterCode`.

---

## 2. Findings & Resolutions

| ID | Severity | Finding | Resolution Applied |
|---|---|---|---|
| **P2-1** | P2 | Duplicate `scenario` text across `practicalApplication.useCases` roles in `sqlf-01`..`sqlf-04` | Tailored each role's `scenario` specifically to `Data Engineer`, `Backend Engineer`, and `Analytics Engineer` responsibilities |
| **P3-1** | P3 | `sqlf04-mastery` title `"Upgrade Free-Tier Customers with No Discount Risk"` mentioned discount though `customers` has no discount column | Renamed to `"Promote a Specific Customer Tier Safely"` |
| **P3-2** | P3 | `sqlf-02` `experiment.suggestedTweaks` lacked a `FETCH FIRST ... WITH TIES` comparison | Added `LIMIT 2` vs `FETCH FIRST 2 ROWS WITH TIES` tweak on `orders ORDER BY status` |
