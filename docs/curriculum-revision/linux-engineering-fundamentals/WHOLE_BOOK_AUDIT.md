# Whole-Book Independent Audit — Linux Engineering Fundamentals

**Scope Inspected:** All 12 chapter JSONs (`01-lin-01` through `12-lin-12`), all 12 SVG diagrams, `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, and `quality-report.json`.  
**Reviewer:** Whole-Book Independent Auditor (`self` subagent, `767a955a-0682-4b20-bd22-923c158d97f3`)  
**Initial Stage 1 Verdict:** `CHANGES REQUIRED` (1 P0, 1 P1, 3 P2, 1 P3)

---

## Automated Baseline Checks
- `npm run validate:curriculum`: **0 errors, 0 warnings** across all 12 chapters and reproducible ZIP build.
- Python 3.12.3 (`wsl --exec python3`): All 12 `experiment.starterCode` snippets and all 12 `assessment.masteryChallenge.solutionCode` + `pythonTestHarness` suites **PASS**.
- SVG & Leak Scan: Zero `<script>`, `<foreignObject>`, external URLs, or leaked `EXP-XX` / internal claim IDs across all 12 chapters and 12 SVGs.
- `curriculum-map.json`: All 12 `assessmentCoverage`, 12 `chapterOutcomes`, 24 `conceptDependencies`, 22 `glossary.json` terms, and 17 `references.json` entries resolve cleanly; `estimatedHours: 25.5` matches `1,530` total chapter minutes.

---

## Findings Register

### P0 — Critical / Blocker
1. **Stale & Contradictory Benchmark Figures in `lin12-q2`**
   - **Location:** `content/samples/linux-engineering-fundamentals/chapters/12-lin-12-wsl2-troubleshooting-workflows.json` -> `assessment.questions[1]` (`lin12-q2`)
   - **Issue:** Option 1 (`correctAnswer: 1`) states `(measured 1.07s vs 11.40s for 1,000 files in our Ubuntu 24.04 WSL2 benchmark)`, which contradicts `13.30–20.33 ms` (`ext4`) vs. `8,877.29–11,192.42 ms` (`9p`) in Ch 3, Ch 12 `explanation.overview`, and `EVIDENCE_REGISTER.md` (`WSL-04`).
   - **Why it harms learning:** Conflicting empirical numbers (~50x–80x discrepancy on `ext4`) in the final chapter's assessment undermine learner trust in the book's experimental data.
   - **Concrete correction:** Replace with `(measured 13.30–20.33 ms vs 8,877.29–11,192.42 ms for 1,000 create/stat/unlink ops in our Ubuntu 24.04.5 WSL2 benchmark)`.

### P1 — High
2. **Bidirectional `assessedBy` <-> `objectiveIds` Asymmetry in Chapter 2**
   - **Location:** `content/samples/linux-engineering-fundamentals/chapters/02-lin-02-shell-execution-quoting.json` (`lin02-obj-1`, `lin02-obj-2`, `lin02-p1`, `lin02-p3`)
   - **Issue:** `lin02-obj-1.assessedBy` lists `["lin02-p1", "lin02-q1"]`, but `lin02-p1` maps to `["lin02-obj-2"]`; `lin02-p3` maps to `["lin02-obj-1", "lin02-obj-3"]`, but `lin02-obj-1.assessedBy` omits `"lin02-p3"`; `lin02-obj-2.assessedBy` omits `"lin02-p1"`.
   - **Why it harms learning:** Breaks objective-level mastery tracking and mismaps a quoting exercise (`lin02-p1`) to terminal/PTY/shell distinction (`lin02-obj-1`).
   - **Concrete correction:** Set `lin02-obj-1.assessedBy` to `["lin02-p3", "lin02-q1"]` and `lin02-obj-2.assessedBy` to `["lin02-p1", "lin02-p2", "lin02-q2", "lin02-mastery"]`.

### P2 — Medium
3. **Shallow Browser Experiment in Chapter 2 (`illustrate_split`)**
   - **Location:** `content/samples/linux-engineering-fundamentals/chapters/02-lin-02-shell-execution-quoting.json` (`experiment.starterCode`)
   - **Issue:** Minimal 9-line `value.split()` stub rather than a quoting/expansion tracer (`'...'` vs `"..."` vs unquoted `$IFS` splitting + quote removal).
   - **Why it harms learning:** Learners do not get an interactive browser trace of single quotes vs. double quotes vs. `$IFS` splitting vs. quote removal.
   - **Concrete correction:** Expand `starterCode` to simulate quote-mode tracking, `$IFS` word splitting, and quote removal while retaining the simulation disclaimer.

4. **`book.json` Omits `pedagogicalVerification`**
   - **Location:** `content/samples/linux-engineering-fundamentals/book.json`
   - **Issue:** `quality-report.json` and `CURRICULUM_BLUEPRINT.md` record `"pedagogicalVerification": "pending_human_review"`, whereas `book.json` omits the explicit field.
   - **Why it harms learning / governance:** Keeps the manifest's human-review status implicit in `book.json`.
   - **Concrete correction:** Add `"pedagogicalVerification": "pending_human_review"` to `book.json`.

5. **Minor Unexplained Flags/Utilities in Troubleshooting & Practice**
   - **Location:** `03-lin-03` (`troubleshooting[0]`: `df -h`, `du -sh`, `lsof +L1`), `04-lin-04` (`explanation.definitions`: `/dev/null`), `10-lin-10` (`lin10-p1`: `curl -I`; `troubleshooting[1]`: `dig`).
   - **Why it harms learning:** Learners new to Linux may not know `+L1` (unlinked open files), `/dev/null` (null sink), or `curl -I` (HEAD request).
   - **Concrete correction:** Add concise parenthetical glosses / definitions where first used.

### P3 — Polish
6. **Minor Objective Wording Drift in Chapter 11**
   - **Location:** `content/samples/linux-engineering-fundamentals/chapters/11-lin-11-ssh-remote-workflows.json` -> `objectives[2]` vs `lin11-obj-3`
   - **Issue:** `objectives[2]` says `scp/sftp`, whereas `lin11-obj-3` says `scp/sftp/rsync`.
   - **Concrete correction:** Update `objectives[2]` to `scp/sftp/rsync`.

---

## Capstone Readiness Assessment
All technical foundations for `lin-capstone-service-diag` (`ext4` vs `/mnt/c`, `750`/`640` permissions, `systemd`/`journald`, defensive Bash `set -euo pipefail` + `trap`, `ss`/`ip`/`df` triage, deleted-open FDs) are thoroughly taught across Chapters 1–12. Once P0 and P1 are resolved and verified, the book is ready for Stage 2 (Capstone Design).
