# Batch 3 Authoring Report — Linux Engineering Fundamentals (`lin-07`, `lin-08`, `lin-09`)

**Date:** `2026-12-16`  
**Working Package Path:** `content/samples/linux-engineering-fundamentals/`  
**Lifecycle:** `draft` / `pending_human_review` (Linux remains offline; Python remains the sole active learner-facing book)

---

## 1. Chapters Authored (Batch 3 — Module 3: `lin-m3-automation-admin`)
1. `lin-07-environment-bash-scripting` (Order 7, Week 4, `135` min) — Shell vs. exported `environ` variables, `PATH` lookup, login vs. non-login startup files, `[[ ... ]]` vs. `[ ... ]`, `set -euo pipefail` caveats (`set -e` suppression and `dash 0.5.12` rejecting `pipefail`), and `trap ... EXIT` cleanup.
2. `lin-08-packages-apt-dpkg` (Order 8, Week 4, `115` min) — `dpkg(1)` vs. `apt-get(8)` vs. `apt(8)` (`SCRIPT USAGE`), `update` vs. `upgrade`, `remove` vs. `purge`, DEB822 `ubuntu.sources` alongside `.list` support, `Signed-By` vs. `apt-key`, system vs. `venv`/`npm` dependencies, and conceptual Snap vs. `.deb`.
3. `lin-09-systemd-services-logs` (Order 9, Week 5, `130` min) — PID 1 init (`systemd` common on Ubuntu, not universal), unit precedence (`/etc/systemd/system` > `/run/systemd/system` > `/usr/lib/systemd/system`), `enable` vs. `start`, `Requires=` vs. `After=`, `journald`/`journalctl`, cgroups v2, and WSL2 `[boot] systemd=true`.

- **Batch 3 Duration:** `380` min (`6.3` h). **Cumulative Chapters 1–9:** `1,150` min (`19.2` h in `book.json`).

## 2. Labs, Assessments & Research Sources
- All 3 chapters use `runtime: "wsl-local"` with explicitly labeled browser Python simulations and non-privileged, read-only/disposable WSL2 `localGuide` commands (explicitly noting where `sudo` is required for system package/service mutations).
- Assessments: 3 `practice` items + 3 `assessment.questions` + `masteryChallenge` (`audit_script`, `audit_sources`, `resolve_unit`) per chapter; all harnesses executed and passed in Python3.
- Research grounding: `EVIDENCE_REGISTER.md` (`SH-05`, `SH-06`, `PKG-01`–`PKG-04`, `SYS-01`–`SYS-03`, `KRN-05`), GNU Bash Manual, POSIX.1-2024, Ubuntu 24.04 `apt(8)`/`apt-get(8)`/`dpkg(1)`/`sources.list(5)`, systemd manuals, and Microsoft Learn WSL Docs.

## 3. Independent Review & Verification
- Independent `self` subagent (`a0461c53-c3bc-445c-a277-760a932d369c`) issued `CONDITIONAL PASS` (`0` P0, `0` P1, `3` P2, `1` P3). All 4 findings (`P2-1`–`P2-3`, `P3-1`) were resolved (see `BATCH_3_PEDAGOGICAL_REVIEW.md`).
- `npm run validate:curriculum` (post-fix): **Passed (`0` errors, `0` warnings, `4/4` books, `9` Linux chapters, reproducible ZIP passed)**.
- `npm test` (post-fix): **Passed (`72/72` tests passing, `0` failed, `0` skipped)**.
