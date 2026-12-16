# Blueprint Pedagogical Review — Linux Engineering Fundamentals

**Reviewer:** Independent Pedagogical Reviewer (`self` subagent `035c16f0-12ef-460a-8ec8-c354a9fbb885`)  
**Review Date:** `2026-12-15`  
**Target Artifact:** `docs/curriculum-revision/linux-engineering-fundamentals/CURRICULUM_BLUEPRINT.md`  
**Initial Verdict:** `CONDITIONAL PASS`  
**Post-Resolution Status:** **PASSED** (all P1, P2, and P3 findings resolved in `CURRICULUM_BLUEPRINT.md`)

---

## Findings & Resolution Log

| Severity | Location | Issue Summary | Resolution Applied | Status |
| :--- | :--- | :--- | :--- | :--- |
| **P0** | — | None found. Technical claims, DAG ordering, time math (`1,530` min = `25.5` h + `3.0` h capstone), and `draft` lifecycle verified. | — | **Clear** |
| **P1** | Blueprint §6 (`masteryChallenge`) | Ambiguous `"deterministic CLI-output verification"` wording; `ExerciseKindSchema` has no live Bash runner in-browser. | Replaced with exact schema-supported `masteryChallenge` patterns (`code-challenge` `pythonTestHarness`, `predict-output`, `fill-code`, `debugging`, `practical-challenge` with `checklistCriteria` + `localCommands`). | **Resolved** |
| **P2** | Blueprint §4 (`lin-02`) | Forward reference to process substitution before pipes/subshells in `lin-04`. | Scoped `lin-02` to naming process substitution in Bash 5.2's 5-stage expansion order (`SH-01`), deferring `< <(...)` syntax and exercises to `lin-04`. | **Resolved** |
| **P2** | Blueprint §4 (`lin-04`) | `lastpipe` depends on job control (`set +m`) not taught until `lin-06`. | Scoped `lin-04`'s `lastpipe` demo to non-interactive scripts (job control off by default) with a forward pointer to `set +m`/`set -m` in `lin-06`. | **Resolved** |
| **P2** | Blueprint §4 (`lin-03`, `lin-05`) | Split `9p` vs. `DrvFs` terminology between `lin-03` and `lin-05`. | Standardized on paired terminology (`DrvFs` / `9p`) in both `lin-03` and `lin-05`. | **Resolved** |
| **P3** | Blueprint §4 (`estimatedHours`) | Left `estimatedHours` open (`25.5` vs. `28.5`). | Committed to `book.json` `estimatedHours: 25.5` (sum of 12 chapters = `1,530` min), with `3.0` h capstone tracked separately (`28.5` h total). | **Resolved** |
| **P3** | Blueprint §4 (`lin-08`) | Snap/APT tradeoffs before `systemd` in `lin-09`. | Scoped `lin-08` Snap coverage to conceptual packaging tradeoffs, deferring `snapd` `systemd` activation to `lin-09`. | **Resolved** |
