# Book 2.1 — Tri-Perspective & Adversarial Pedagogical Review
## SQL Querying & Relational Foundations (`sql-foundations`)

**Reviewers:** Independent `Book 2.1 Tri-Perspective & Adversarial Reviewer` (`self` subagent) evaluating across Academic Researcher, Curriculum Architect, and Pedagogical/Adversarial lenses.  
**Initial Review Verdict:** **APPROVED WITH MINOR REVISIONS** (`0` P0, `3` P1, `6` P2, `2` P3; `0` unresolved disagreements)  
**Post-Remediation Status:** **ALL 11 FINDINGS RESOLVED**

---

## 1. Review Perspectives Summary

1. **Academic Researcher:** Verified primary-source traceability (`Codd 1970`, `PostgreSQL 16` Chapters 7–9 & SQL Reference, `Silberschatz et al.`, `Elmasri & Navathe`, `C.J. Date`, `CMU 15-445`, `Stanford CS145`, and Stage 1.8 PGlite compatibility matrix). Verified ISO/IEC 9075 vs PostgreSQL 16+ distinctions (`INTEGER` division truncation, `NULLS LAST` default for `ASC`, `DISTINCT ON`, `FILTER (WHERE ...)`, `TIMESTAMPTZ` UTC normalization).
2. **Curriculum Architect:** Verified strict acyclic 10-chapter DAG (`sqlf-01`..`sqlf-10`), `sqlf-03` (3VL) gating DML (`sqlf-04`), aggregation (`sqlf-05`), and joins (`sqlf-07`), clean 5-Book scope ownership, and exact `22.0h` (`1,320m`) arithmetic.
3. **Pedagogical & Adversarial Reviewer:** Verified `commerce-orders-v1` edge cases (`Devon Brooks` 0 orders, `NULL`/`0.00` `discount_pct`, 1:N `order_items`) and `sqlGrader.ts` compatibility (`readOnly: false` + `assertionSql` + static `expectedRows`), surfacing 3 P1 gaps before authoring.

---

## 2. Findings & Applied Resolutions

| ID | Severity | Finding | Resolution Applied |
|---|---|---|---|
| **P1-1** | P1 | Correlated `EXISTS`/`NOT EXISTS` scope contradiction in Ch 8 vs deferred correlated subqueries | Scoped **simple existence-check `EXISTS`/`NOT EXISTS`** (anti-join replacing `NOT IN (..., NULL)`) into Ch 8 across `SCOPE_AND_POSITIONING`, `TOPIC_DEPENDENCY_MAP`, `FIVE_BOOK_SCOPE_MATRIX`, and `CHAPTER_ARCHITECTURE`, while deferring correlated scalar subqueries, nested correlation, and `WITH` CTEs to Book 2.2 |
| **P1-2** | P1 | `commerce-orders-v1` orders span only `2026-03-01`–`2026-03-11`, hiding Ch 9 `BETWEEN` month-boundary bugs | Added Ch 9 inline `seedSql` supplement (`2026-03-31T18:30:00Z` & `2026-04-02T01:15:00Z`) to `PRACTICAL_EXERCISE_ARCHITECTURE.md` |
| **P1-3** | P1 | `sqlGrader.ts` `exec()` discards `RETURNING` rows, and `SqlLab` (`idb://`) persistence vs `memory://` grading needed explicit Ch 4 framing | Documented `sqlGrader.ts` post-DML `assertionSql` grading (`RETURNING` practiced in `SqlLab` + `predict-output`/`mcq`) and `idb://` `Reset DB` in `ASSESSMENT_BLUEPRINT.md` and `CHAPTER_ARCHITECTURE.md` (`sqlf-04`) |
| **P2-1** | P2 | Missing `LIKE`/`ILIKE` wildcard escaping (`%`, `_`, `ESCAPE`) | Added to `sqlf-02` Core Concepts & `ACADEMIC_RESEARCH_REPORT.md` §4 |
| **P2-2** | P2 | Missing `COALESCE`/`CASE` common-type rule & PG `GROUP BY <select_alias>` extension | Added to `ACADEMIC_RESEARCH_REPORT.md` (§3.2, §3.4) and `sqlf-03`/`sqlf-05` |
| **P2-3** | P2 | `CROSS JOIN` vs comma-join/`NATURAL JOIN` hazards & no unsold SKU in base `commerce-orders-v1` | Added comma-join/`NATURAL JOIN` warning in `sqlf-07` and unsold SKU inline `seedSql` for Ch 7 |
| **P2-4** | P2 | Imprecise `RETURNING` standardization phrasing | Corrected in `ACADEMIC_RESEARCH_REPORT.md` §3.5 (PG extension vs ISO SQL:2003 `NEW TABLE`) |
| **P2-5** | P2 | `debugging` exercise `kind` ambiguity vs `sql-challenge` | Clarified in `PRACTICAL_EXERCISE_ARCHITECTURE.md` §3 that SQL debugging uses `kind: 'sql-challenge'` |
| **P2-6** | P2 | Imprecise relative paths for Stage 1.8 docs & `FINAL_BLUEPRINT.md` | Added exact relative paths in `ACADEMIC_RESEARCH_REPORT.md`, `PRACTICAL_EXERCISE_ARCHITECTURE.md`, and `WORKLOAD_ESTIMATE.md` |
| **P3-1** | P3 | Pack 02 `16h` vs `22h` sync note | Added Pack sync note in `SCOPE_AND_POSITIONING.md` §5 |
| **P3-2** | P3 | Strict `expectedColumns` alias requirement in `sql-challenge` prompts | Added explicit prompt rule in `ASSESSMENT_BLUEPRINT.md` §2.2 |

---

## 3. Unresolved Concerns / Deferred Items
- **Learner-time recalibration:** The `22.0h` (`1,320m`) workload estimate is an instructional design estimate and should be recalibrated once actual learner study data exists.
- **Pack 02 manifest sync:** Updating `content/packs/sql-database-engineering/pack.json`, `content/proposed/books.json`, and `PACK_02_ACADEMIC_BLUEPRINT.md` from `16h` -> `22h` (`106h` -> `112h`) is deferred to the Book 2.1 authoring/packaging stage.
