# Book 2.1 — Batch 2 Independent Pedagogical Review (`sqlf-05` to `sqlf-07`)

**Reviewer:** `Batch 2 Tri-Perspective Pedagogical Reviewer` (`self` subagent, read-only)  
**Initial Verdict:** `NEEDS REVISION` (`2` P0, `4` P1, `4` P2, `1` P3)  
**Post-Remediation Status:** **ALL 11 FINDINGS RESOLVED & RE-VERIFIED** (`0` unresolved P0/P1/P2/P3)

---

## 1. Three-Perspective Assessment

1. **SQL / Database Educator:** Confirmed exact blueprint alignment (`sqlf-05` `135m`, `sqlf-06` `105m`, `sqlf-07` `180m`), clean 5-Book scope boundaries (no Book 2.2 CTEs/windows/`GROUPING SETS`), and accurate PostgreSQL 16+ vs. ISO SQL distinctions.
2. **Beginner Learner:** Verified clean, high-contrast SVG diagrams (`sqlf-groupby-pipeline.svg`, `sqlf-join-fanout.svg`) and caught compressed Section B/C explanations and dataset-column assumptions.
3. **Technical Interviewer / Database Engineer:** Confirmed coverage of empty-set scalar vs. `GROUP BY` behavior, `COUNT(ELSE 0)` bug, `ON` vs. `WHERE` outer-join collapse, `1:N` fan-out (`COUNT(DISTINCT pk)` + `SUM(DISTINCT)` warning), `LEFT JOIN ... IS NULL` anti-join, `FULL OUTER JOIN`, and self-joins.

---

## 2. Findings & Resolutions

| ID | Severity | Chapter | Finding | Resolution Applied |
|---|---|---|---|---|
| **P0-1** | **P0** | `sqlf-07` | Section C worked example and `sqlf07-p3` referenced non-existent `oi.unit_price` (price lives on `products.unit_price`) and stated wrong revenue (`278.40` / `148.00`). | Added `LEFT JOIN products p ON p.sku = oi.sku`, replaced `oi.unit_price` with `p.unit_price`, and corrected expected outputs to `Asha Nair (418.95)` and `Ben Carter (89.00)`. Verified in PGlite. |
| **P0-2** | **P0** | `sqlf-07` | `sqlf07-p1` `prompt` omitted `DISTINCT` while `codeSnippet` included `DISTINCT` (3 rows vs. 2 rows). | Added `DISTINCT` to `sqlf07-p1.prompt` so prompt, `codeSnippet`, and `correctAnswer: 2` agree. |
| **P1-1** | **P1** | `sqlf-05`, `sqlf-07` | `sqlf05-mastery.explanation` (`MS-02 (4), KB-01 (2)`) and `sqlf07-mastery.explanation` (`MS-02 (4), ...`) did not match actual `commerce-orders-v1` outputs. | Updated `sqlf05-mastery.explanation` to `KB-01 (3 units, 2 lines) and MS-02 (3 units, 2 lines)` and `sqlf07-mastery.explanation` to `BK-03 (3), KB-01 (2), HUB-04 (1), MS-02 (1), CASE-05 (0)`. |
| **P1-2** | **P1** | `sqlf-06` | `experiment.suggestedTweaks[0]` said `"instead of 2"` instead of `"instead of 1"` (order `1003` has `0.00` discount, failing `> 0`). | Corrected to `"instead of 1"` and explained both `1002` (`NULL`) and `1003` (`0.00`) in `whyItHappens`. |
| **P1-3** | **P1** | `sqlf-06` | `sqlf06-mastery` claimed `sqlf06-obj-3` (`::numeric` + `NULLIF`) without computing a ratio. | Added `discounted_paid_pct` using `::numeric` and `NULLIF(..., 0)` (which actually triggers on Customer 3 with `0` paid orders). Verified in PGlite. |
| **P1-4** | **P1** | `sqlf-05`–`07` | `MIN`/`MAX` (`sqlf-05`), simple `CASE ... WHEN NULL` (`sqlf-06`), and `FULL OUTER JOIN` (`sqlf-07`) lacked hands-on/worked coverage. | Added `MAX(discount_pct)` to `sqlf05-p3` + `MIN`/`MAX` example in `sqlf-05`; added simple `CASE WHEN NULL` worked example in `sqlf-06`; added `sqlf07-p6` (`FULL OUTER JOIN` reconciliation) in `sqlf-07`. |
| **P2-1..4** | **P2** | `sqlf-05`–`07` | Missing `COUNT(DISTINCT col)` `NULL` note & trace table (`sqlf-05`), `CASE` type-mismatch troubleshooting (`sqlf-06`), `NULLIF` triggering on 0 (`sqlf-06`), `SUM(DISTINCT)` warning + `LEFT JOIN ... IS NULL` anti-join + intermediate trace table (`sqlf-07`). | All four P2 additions implemented across Chapters 5–7. |
| **P3-1** | **P3** | `sqlf-05`, `sqlf-07` | Raw `"commerce-orders-v1"` in prompts and tight monospace margin in `sqlf-join-fanout.svg`. | Replaced with `"the Commerce Orders dataset"` in prompts and reduced SVG `font-size` from `11` to `10.5`. |
