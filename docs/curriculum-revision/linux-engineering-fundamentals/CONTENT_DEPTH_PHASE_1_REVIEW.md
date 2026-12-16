# Content Depth Phase 1 Independent Review — Linux Engineering Fundamentals

**Chapters Reviewed:** `06-lin-06-processes-signals-job-control.json`, `07-lin-07-environment-bash-scripting.json`, `09-lin-09-systemd-services-logs.json`, plus `book.json` and `curriculum-map.json`.  
**Reviewer:** Phase 1 Depth Reviewer (`self` subagent, `b9b3fa6b-197e-406c-a6aa-bdd98be1338e`)  
**Initial Verdict:** **PASS** (`0` P0, `0` P1, `2` P2, `1` P3)

---

## Automated & Structural Verification
- `npm run validate:curriculum`: **PASSED** (`0` error(s), `0` warning(s)).
- Bidirectional `learningObjectives[i].assessedBy` <-> `objectiveIds` symmetry: **100% symmetric** across `lin-06`, `lin-07`, and `lin-09`.
- `curriculum-map.json` counts: Exact match (`practiceCount: 5`, `assessmentQuestionCount: 5`, `hasMasteryChallenge: true`).
- `book.json` `estimatedHours`: `27.0` matches `1,620` total chapter minutes across all 12 chapters.
- Internal ID leak check (`EXP-XX` and claim IDs): `0` leaks.

---

## What Improved
- **7-Stage Learning Arc:** All three chapters now progress through conceptual introduction, mental models, internal mechanisms, progressive worked examples, `[browser]` vs `[local-wsl2]`/`[local-vm]` experiments, 4–5 troubleshooting scenarios, 5 diverse `practice` items, 5 `assessment.questions`, and a deterministic `masteryChallenge`.
- **Technical Precision & Honest Environment Classification:** Preserves POSIX vs. Linux COW, verified `SIGTTIN` vs. untested `SIGTTOU`, `dash` rejecting `pipefail`, `set -e` suppression in `if`/`&&`, `EnvironmentFile=` as `root` vs. `User=`, `Requires=` vs. `After=`, `enable` vs. `start`, `cgroups v2`, and WSL2 vs. `local-vm` boundaries.

---

## Findings Register (P2–P3)

### P2-1 — Throwaway / Implausible MCQ Distractors
- **Locations:** `lin06-q1`, `lin06-q4`, `lin06-q5`, `lin07-p2`, `lin07-q3`, `lin07-q4`, `lin09-p3`, `lin09-q3`, `lin09-q5`.
- **Issue:** Some distractors were too implausible to test genuine misconceptions (e.g., `"Orphans only occur in WSL1"`, `"Move the script to /mnt/c"`, `"By storing PIDs in /etc/hosts"`).
- **Correction:** Replace throwaway distractors with plausible engineering misconceptions.

### P2-2 — Assessment Format Homogeneity & `lin09-obj-3` Bloom Alignment
- **Locations:** `assessment.questions` across `06`, `07`, `09` (all `mcq`), and `lin09-q3` (`bloomLevel: "analyze"`).
- **Correction:** Convert `lin06-q4` (`debugging`), `lin07-q4` (`predict-output`), and `lin09-q5` (`debugging`) for format diversity, and deepen `lin09-q3` to analyze `systemctl stop` reaping forked worker children via `/sys/fs/cgroup/system.slice/<unit>`.

### P3-3 — Minor Edge Case in `lin06-mastery` (`simulate_procs`)
- **Location:** `06-lin-06-processes-signals-job-control.json` (`lin06-mastery`)
- **Issue:** Calling `('ctrl_z',)` while `tpgid == 1` would transition PID 1 (`pgid: 1`) to `'T'`.
- **Correction:** Guard `pid != 1` in `ctrl_z` in prompt, `solutionCode`, and `pythonTestHarness`.
