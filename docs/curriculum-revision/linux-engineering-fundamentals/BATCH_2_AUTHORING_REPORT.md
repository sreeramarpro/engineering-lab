# Batch 2 Authoring Report — Linux Engineering Fundamentals (`lin-04`, `lin-05`, `lin-06`)

**Date:** `2026-12-16`  
**Working Package Path:** `content/samples/linux-engineering-fundamentals/`  
**Lifecycle:** `draft` / `pending_human_review` (Linux remains offline; Python remains the sole active learner-facing book)

---

## 1. Chapters Authored (Batch 2 — Module 2: `lin-m2-streams-security-processes`)
1. `lin-04-streams-redirection-pipelines` (Order 4, Week 2, `125` min) — FD 0/1/2, left-to-right `dup2` redirection (`>file 2>&1` vs. `2>&1 >file`), pipeline subshells vs. `< <(...)` vs. non-interactive `lastpipe` (`set +m` vs. `set -m`), and `grep`/`cut`/`sort`/`uniq`/`wc`/`sed`/`awk`.
2. `lin-05-permissions-ownership-security` (Order 5, Week 3, `130` min) — `credentials(7)`, DAC first-match owner/group/other checks, directory `r`/`w`/`x` & parent-dir unlink, SUID/SGID/sticky bit (privileged exemption), `umask`, `capabilities(7)`, `sudo`, AppArmor (bare-metal Ubuntu vs. WSL2 `enabled=N`), and `DrvFs`/`9p` `metadata`.
3. `lin-06-processes-signals-job-control` (Order 6, Week 3, `130` min) — `fork(2)` (Linux COW as implementation detail) / `execve(2)` / `wait(2)`, states (`R`, `S`, `D`, `T`, `Z`), zombies vs. orphans, `SIGTERM` vs. `SIGKILL` & `signal-safety(7)`, PGID/SID/TPGID, and genuine interactive PTY job control (`Ctrl+Z`, `jobs -l`, `bg`, `fg`, `SIGTTIN`).

## 2. Labs & Execution Environments
- All three chapters use `runtime: "wsl-local"` with explicitly labeled browser Python simulations (`NOT a real shell` / `NOT kernel execution` / `NOT real kernel processes`) paired with non-privileged, disposable `/tmp` WSL2 Ubuntu 24.04 `localGuide` commands (Ch 6 explicitly requires a genuine interactive PTY for `Ctrl+Z` and `SIGTTIN`).

## 3. Assessments & Mastery Challenges
- **Ch 4:** 3 practice items + 3 assessment questions + `lin04-mastery` (`eval_redirections`).
- **Ch 5:** 3 practice items + 4 assessment questions (including `lin05-q4` `umask 027`) + `lin05-mastery` (`can_unlink`).
- **Ch 6:** 3 practice items + 3 assessment questions + `lin06-mastery` (`simulate_procs`).
- All 3 `starterCode` snippets and all 3 `masteryChallenge` harnesses executed and passed in Python3.

## 4. Independent Review & Verification
- Independent `self` subagent (`f4c8ae7e-2a9b-4c31-ae06-87b9e165dd10`) issued `CONDITIONAL PASS` (`1` P0, `1` P1, `3` P2, `1` P3). All 6 findings were resolved (see `BATCH_2_PEDAGOGICAL_REVIEW.md`).
- `npm run validate:curriculum` passed (`0` errors, `0` warnings, `4/4` books, `6` Linux chapters, reproducible ZIP passed).
- `npm test` passed (`72/72` tests passing, `0` failed, `0` skipped).
