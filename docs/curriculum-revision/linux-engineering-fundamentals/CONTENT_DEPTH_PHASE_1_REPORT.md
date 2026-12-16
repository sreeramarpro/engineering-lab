# Content Depth Revision — Phase 1 Report (Chapters 6, 7, and 9)

**Date:** `2026-12-16`  
**Package:** `content/samples/linux-engineering-fundamentals/` (`bookId: "linux"`, `lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`)  
**Scope:** Chapters 6 (`lin-06`), 7 (`lin-07`), and 9 (`lin-09`). Remaining 9 chapters were **not** modified.

---

## 1. Instructional Standard Established
Created [CONTENT_DEPTH_STANDARD.md](./CONTENT_DEPTH_STANDARD.md) defining a 7-stage learning arc (Conceptual Introduction -> Mental Model -> Internal Mechanism -> Progressive Worked Examples -> Predict/Execute/Explain Experiment -> Realistic Troubleshooting -> Independent Application), strict `[browser]` vs. `[local-wsl2]` vs. `[local-vm]` vs. `[windows]` classification, evidence-backed technical precision, and recalculated time estimates.

---

## 2. Chapter-by-Chapter Changes & Revised Time Estimates

| Chapter | Before | After | Key Additions |
|---|---|---|---|
| **Ch 6 (`lin-06-processes-signals-job-control`)** | `130` min | **`160` min** (`+30`) | 5-paragraph `overview` (`fork`/`execve`/`wait`, Linux COW vs POSIX, `R`/`S`/`D`/`T`/`Z`, `signal-safety(7)`, `PGID`/`SID`/`TPGID`, `SIGTTIN`); 3 progressive `codeExamples` (disposable zombie, `SIGTERM` vs `SIGKILL`, `SIGSTOP`/`SIGCONT`); 2 `commandExamples`; 4 `troubleshooting` cases; 5 `practice` + 5 `assessment.questions` (`debugging` + `mcq`) + `lin06-mastery` PID 1 `ctrl_z` guard |
| **Ch 7 (`lin-07-environment-bash-scripting`)** | `135` min | **`165` min** (`+30`) | 6-paragraph `overview` (downward `environ` & `source`, login vs non-login vs non-interactive startup, quoting/arrays/parameter expansion, incremental script construction, `set -e` suppression traps, `dash` `pipefail` rejection); 4 `codeExamples`; 2 `commandExamples`; 5 `troubleshooting` cases; 5 `practice` + 5 `assessment.questions` (`predict-output` + `mcq`) |
| **Ch 9 (`lin-09-systemd-services-logs`)** | `130` min | **`160` min** (`+30`) | 6-paragraph `overview` (PID 1 non-universality, precedence & `systemctl edit`, `[Unit]`/`[Service]`/`[Install]` directives + `EnvironmentFile=` `root` vs `User=`, `Wants`/`Requires` vs `After`/`Before`, `enable` vs `start`, `journalctl`, `cgroups v2` & WSL2/`local-vm` scope); 3 `codeExamples`; 3 `commandExamples`; 5 `troubleshooting` cases; 5 `practice` + 5 `assessment.questions` (`debugging` + `mcq`) |

- **`book.json`:** `estimatedHours` updated from `25.5` to `27.0` (`1,620` total chapter minutes; `30.0` hours including the `180`-minute capstone).
- **`curriculum-map.json`:** `assessmentCoverage` updated to `practiceCount: 5`, `assessmentQuestionCount: 5` for `lin-06`, `lin-07`, and `lin-09`.

---

## 3. Browser vs. Real Linux Classification
- **`[browser]`:** All `starterCode` Python snippets in `lin-06`, `lin-07`, and `lin-09` are explicitly labeled as conceptual/state-machine models (`NOT real kernel/shell/systemd`).
- **`[local-wsl2]`:** `localGuide` labs provide step-by-step Ubuntu 24.04 WSL2 commands using disposable `/tmp` resources and explicit cleanup (genuine interactive PTY for `Ctrl+Z`/`SIGTTIN`, `dash` `pipefail` test, `systemd-analyze verify` on `/tmp/englab-demo.service`).
- **`[local-vm]`:** Explicitly noted in `lin-09` for bare-metal boot-target exercises unavailable in WSL2.

---

## 4. Independent Review, Corrections & Verification
- **Initial Review ([CONTENT_DEPTH_PHASE_1_REVIEW.md](./CONTENT_DEPTH_PHASE_1_REVIEW.md)):** Verdict **PASS** (`0` P0, `0` P1, `2` P2, `1` P3).
- **Corrections Applied:** Replaced throwaway distractors across `lin06-q1/q4/q5`, `lin07-p2/q3/q4`, `lin09-p3/q3/q5` with plausible engineering misconceptions; diversified `assessment.questions` (`lin06-q4` `debugging`, `lin07-q4` `predict-output`, `lin09-q5` `debugging`) and deepened `lin09-q3` (`analyze`-level `cgroups v2` descendant cleanup); added `pid != 1` guard in `lin06-mastery` `ctrl_z`.
- **Independent Re-Verification (`521098d5-2305-43b9-a168-2515b5335598`):** All 3 findings (`P2-1`, `P2-2`, `P3-3`) **VERIFIED**; final verdict **PASS**.

---

## 5. Validation & Test Results (Post-Final-Edit)
- `npm run validate:curriculum`: **Passed** (`0` error(s), `0` warning(s); 4/4 books passing; reproducible ZIP build **Passed**).
- `wsl -d Ubuntu-24.04 -- python3` (Ch 6, 7, 9 `experiment.starterCode` + `masteryChallenge`): **Passed** (`3/3` `starterCode` failed `pythonTestHarness` as expected; `3/3` `solutionCode` passed).
- `npm test`: **Passed** (`72/72` tests passed, `0` failed, `0` skipped).

---

## 6. Remaining Limitations & Readiness for Phase 2
- Real PTY job control, `dash` execution, and `systemd` runtime commands require the learner's Ubuntu 24.04 WSL2 (or `[local-vm]`) terminal rather than browser Pyodide.
- **Readiness for Phase 2:** **Ready** — [CONTENT_DEPTH_STANDARD.md](./CONTENT_DEPTH_STANDARD.md) and the revised Chapters 6, 7, and 9 establish the verified template for revising the remaining nine chapters upon your approval.
