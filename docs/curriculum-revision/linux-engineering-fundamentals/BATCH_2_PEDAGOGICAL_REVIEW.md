# Batch 2 Pedagogical Review — Linux Engineering Fundamentals (`lin-04`, `lin-05`, `lin-06`)

**Reviewer:** Independent Pedagogical Reviewer (`self` subagent `f4c8ae7e-2a9b-4c31-ae06-87b9e165dd10`)  
**Review Date:** `2026-12-16`  
**Target Files:** `content/samples/linux-engineering-fundamentals/` (`chapters/04`–`06`, `assets/diagrams/fd-redirection-pipe.svg`, `dac-capabilities-lsm.svg`, `process-lifecycle-pgid.svg`, `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`)  
**Initial Reviewer Verdict:** `CONDITIONAL PASS` (`1` P0, `1` P1, `3` P2, `1` P3)  
**Post-Resolution Status:** **All P0, P1, P2, and P3 findings resolved**. Lifecycle remains `draft` / `pending_human_review`.

---

## Findings & Resolution Log

| ID | Severity | Location | Issue | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **P0-1** | **P0** | `04-lin-04-...json` (`lin04-q1`) | Option 3 (`"cmd 2>&1 >/dev/null"`) also keeps stderr on TTY and discards stdout, creating two correct answers. | **Resolved** — replaced Option 3 with `"cmd >/dev/null 2>/dev/null"` (discards both streams). |
| **P1-1** | **P1** | `05-lin-05-...json` (`lin05-obj-2.assessedBy`) | `lin05-mastery` listed `lin05-obj-2` in `objectiveIds`, but `lin05-obj-2.assessedBy` omitted `lin05-mastery`. | **Resolved** — added `"lin05-mastery"` to `lin05-obj-2.assessedBy`. |
| **P2-1** | **P2** | `04-lin-04-...json` (`sed`, `wc`) | `lin04-obj-3` / `commands` listed `sed` and `wc` without a worked example, and `lin04-q3` was titled `"sed vs. awk Field Extraction"`. | **Resolved** — added `commandExamples` entry for `sed -n 's/^ERROR: //p' app.log \| wc -l` and renamed `lin04-q3` to `"awk Field Extraction"`. |
| **P2-2** | **P2** | `curriculum-map.json` (`conceptDependencies`) | 5 Batch 2 prerequisite edges were duplicated verbatim. | **Resolved** — removed the 5 duplicate edges. |
| **P2-3** | **P2** | `05-lin-05-...json` (`lin05-obj-1` `umask`) | `umask` was in `lin05-obj-1` and `codeExamples`, but untested in `practice` or `assessment`. | **Resolved** — added `lin05-q4` testing `umask 027` (`0640` file, `0750` dir) and updated `curriculum-map.json` `assessmentQuestionCount: 4`. |
| **P3-1** | **P3** | `04-lin-04-...json` (`relatedChapters`) | `lin-04` omitted `lin-06` in `relatedChapters`. | **Resolved** — added `"lin-06-processes-signals-job-control"`. |
