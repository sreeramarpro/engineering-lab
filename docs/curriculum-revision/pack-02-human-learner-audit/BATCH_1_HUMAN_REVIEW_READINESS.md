# Batch 1 — Human Review Readiness & Epistemic Boundaries

## 1. Epistemic Separation (What Is Verified vs. Not Yet Observed)

1. **Automated Technical Verification (Verified):**
   - `14/14` PGlite `sql-challenge` harnesses (`correctSql=PASS`, `wrongSql=FAIL`, `edgeSql=FAIL`).
   - `npm run validate:curriculum` (`7/7` books, `0` errors, `0` warnings, reproducible ZIP build passed).
   - `npm run typecheck` (`0` errors) and `npm run build` (`93` static/SSG routes).
   - `npm test` (`110/110` tests passing).
2. **Independent Expert / Pedagogical Review (Verified):**
   - Tri-perspective review (`Batch 1 Tri-Perspective Pedagogical Reviewer`) returned `APPROVED WITH MINOR REVISIONS` (`0` P0, `0` P1, `1` P2, `2` P3; all 3 resolved).
3. **Simulated Learner Walkthrough & UI/Route Inspection (Verified):**
   - Browser QA confirmed HTTP `200 OK` on `/catalog`, `/catalog/books`, `/catalog/packs/sql-database-engineering`, `/catalog/books/sql-foundations`, and `/sql-lab`, with `sql-foundations` strictly gated as `draft` / non-installable.
   - Code/content walkthrough caught and fixed 4 learner-experience issues (`HLE-1`–`HLE-4`).
4. **Actual Human Learner Feedback (NOT YET CONDUCTED):**
   - **The user has not yet personally studied or approved `sqlf-01` through `sqlf-04`.**
   - `lifecycleStatus` remains `"draft"` and `pedagogicalVerification` remains `"pending_human_review"`.

---

## 2. Readiness for Personal Study

**Verdict:** **READY FOR PERSONAL STUDY (Draft Preview / Human Review)**

No P0 or P1 blockers remain in `sqlf-01`–`sqlf-04`.

---

## 3. What to Observe During Actual Human Study

When the user studies `sqlf-01`–`sqlf-04`, pay particular attention to:
1. **Chapter 3 (`sqlf-03`) pacing:** Does `135m` feel comfortable for absorbing 3VL truth tables, `IS DISTINCT FROM`, `COALESCE`/`NULLIF`, `NULLS FIRST/LAST`, and `NOT IN (NULL)` in one sitting?
2. **Section `B` vs. `SqlLab` balance:** Are the 3–4 short conceptual paragraphs per chapter sufficient before jumping into `SqlLab`, or would extra inline worked examples help?
3. **`VisualizationHost` experience:** Does the `declarative-model` fallback card feel distracting alongside the Section `D` SVG diagrams/tables, warranting a dedicated `SqlVisuals` component later?
4. **Exercise difficulty:** Do the `sql-challenge` prompts and hints provide the right level of challenge without feeling ambiguous?
