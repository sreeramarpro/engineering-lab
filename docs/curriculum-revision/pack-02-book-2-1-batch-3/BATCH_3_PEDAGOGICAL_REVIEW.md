# Book 2.1 — Batch 3 & Whole-Book Independent Pedagogical Review

**Reviewer:** `Batch 3 & Whole-Book Tri-Perspective Reviewer` (`self` subagent, read-only)  
**Initial Verdict:** `CHANGES REQUIRED` (`1` P0, `3` P1, `3` P2, `2` P3)  
**Post-Remediation Status:** **ALL FINDINGS RESOLVED & RE-VERIFIED** (`0` unresolved P0/P1)

---

## 1. Three-Perspective Evaluation

1. **SQL / Database Educator:** Verified PostgreSQL 16+ vs. ISO SQL accuracy across all 10 chapters (`NULL = NULL` in set ops vs. `UNKNOWN` in joins, `DISTINCT ON` determinism, `TIMESTAMPTZ` UTC normalization, `AT TIME ZONE`, half-open `[start, end)` bounds, schema constraint invariants), with strict 5-Book scope boundaries preserved (zero Book 2.2 CTEs or window functions).
2. **Beginner Learner:** Verified clean, high-contrast SVGs (`sqlf-sets-vs-joins.svg`, `sqlf-temporal-ranges.svg`, `sqlf-verification-checklist.svg`) and caught worked-example gaps in `sqlf-08` and `sqlf-09` (**resolved**).
3. **Database Engineer / Technical Interviewer:** Confirmed Chapter 10 genuinely integrates Chapters 1–9 (`sqlf10-p1`/`q1` schema invariants, `sqlf10-p2` 4-bug audit, `sqlf10-p3` targeted temporal + `IS NULL` DML update, `sqlf10-mastery` unassisted executive report).

---

## 2. Findings & Resolutions

| ID | Severity | Location | Finding | Resolution Applied |
|---|---|---|---|---|
| **P0-1** | **P0** | `10-sqlf-10` (`sqlf10-p4`) | Used `"rubric"` instead of `"rubricCriteria"` (array of `{ id, label, required }`) and `"sampleAnswer"` instead of `"sampleResponse"`. | Converted to `rubricCriteria` objects + `sampleResponse`. `npm run validate:curriculum` passed with `0` errors. |
| **P1-1** | **P1** | `08-sqlf-08` (Section C) | Tested `NOT EXISTS` in `sqlf08-p5`/`mastery` without a complete worked `NOT EXISTS` vs. `NOT IN` example in Section C. | Added worked example in Section C contrasting `NOT EXISTS` with `NOT IN (..., NULL)`. |
| **P1-2** | **P1** | `08-sqlf-08` (`sqlf08-p4`) | Jumped from 1 derived table in Section C to 2 derived tables (`ot` + `nc`) in `sqlf08-p4`. | Clarified `nc.order_id = ot.order_id` grain-joining guidance in `sqlf08-p4` hints. |
| **P1-3** | **P1** | `09-sqlf-09` (Section C, `sqlf09-p4`) | Lacked Section C worked examples for `AT TIME ZONE` and `INTERVAL`/`EXTRACT(EPOCH)`, while `sqlf09-p4` gave away the formula verbatim. | Added Section C worked example for `AT TIME ZONE` and `days_since_signup`, and rewrote `sqlf09-p4` prompt without giving away the SQL expression. |
| **P2-1..3** | **P2** | `08`, `09`, `10` | Missing Section C `HAVING COUNT(*) > 1` + `DISTINCT ON` examples (`08`), `GROUP BY <alias>` portability note (`09`), and `order_notes` hint clarification (`10`). | All three P2 improvements applied. |
| **P3-1** | **P3** | `references.json` | Omitted `sqlf-08` on `ref-pg16-select-dml` and `sqlf-09` on `ref-pg16-functions`. | Added both chapter IDs to `references.json`. |
