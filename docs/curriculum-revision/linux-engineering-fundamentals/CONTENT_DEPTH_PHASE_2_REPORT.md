# Content Depth Revision — Phase 2 Report (Chapters 1–5, 8, 10–12)

**Date:** `2026-12-16`  
**Package:** `content/samples/linux-engineering-fundamentals/` (`bookId: "linux"`, `lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`)  
**Scope:** Priority 2 (Chapters `02`, `04`, `05`, `08`, `10`, `11`) and Priority 3 (Chapters `01`, `03`, `12`). Phase 1 Chapters `06`, `07`, `09` and the capstone (`projects/lin-capstone-service-diag.json`) were preserved intact.

---

## 1. Chapter-by-Chapter Changes & Revised Time Estimates

| Chapter | Before | After | Key Additions & Improvements |
|---|---|---|---|
| **Ch 1 (`lin-01`)** *(P3)* | `120` min | **`130` min** (`+10`) | `/proc/modules`, `/sys/block`, static (`=y`) WSL2 drivers vs. modular bare-metal kernels; 4 `troubleshooting` scenarios; `lin01-p4`, `lin01-q4` (shared-kernel namespace vs. VM isolation) |
| **Ch 2 (`lin-02`)** *(P2)* | `130` min | **`155` min** (`+25`) | Tokenization, 5-stage expansion, Bash arrays (`"${args[@]}"`), command substitution/arithmetic, `type -a`; 3 `codeExamples`, 2 `commandExamples`, 4 `troubleshooting`, 5 `practice`, 5 `assessment.questions` |
| **Ch 3 (`lin-03`)** *(P3)* | `135` min | **`145` min** (`+10`) | Live `/proc/$$/fd` deleted-open-FD lab, `findmnt -T "$HOME"`; 4 `troubleshooting` scenarios (dangling symlink); `lin03-p4` (`df -h` vs. `du -sh`), `lin03-q4` (`EXDEV` cross-mount hard link) |
| **Ch 4 (`lin-04`)** *(P2)* | `125` min | **`150` min** (`+25`) | `PIPESTATUS`/`set -o pipefail`, `tee`, subshells vs. `< <(...)` vs. `lastpipe`; 3 `codeExamples`, 2 `commandExamples`, 4 `troubleshooting`, 5 `practice`, 5 `assessment.questions` |
| **Ch 5 (`lin-05`)** *(P2)* | `130` min | **`155` min** (`+25`) | Real/effective/supplementary credentials, `0644` dir traversal vs. `0444` file unlink, `umask`, `getcap`, AppArmor (`[local-vm]` vs. WSL2 `enabled=N`); 3 `codeExamples`, 4 `troubleshooting`, 5 `practice`, 5 `assessment.questions` |
| **Ch 8 (`lin-08`)** *(P2)* | `115` min | **`145` min** (`+30`) | `dpkg` maintainer scripts & `half-configured` state, `apt-get -s` dry-run, `dpkg -S`/`-L`, `remove` vs. `purge`, DEB822 `Signed-By` vs. `trusted.gpg.d/`, Snap vs. `.deb`; 3 `codeExamples`, 4 `troubleshooting`, 5 `practice`, 5 `assessment.questions` |
| **Ch 10 (`lin-10`)** *(P2)* | `130` min | **`160` min** (`+30`) | `ip route get`, TCP vs. UDP (`UNCONN`), `getent` vs. `dig`, `curl -I` vs. ICMP `ping`, loopback `127.0.0.1` vs. `0.0.0.0`, WSL2 NAT/mirrored; 2 `codeExamples`, 4 `troubleshooting`, 5 `practice`, 5 `assessment.questions` |
| **Ch 11 (`lin-11`)** *(P2)* | `120` min | **`150` min** (`+30`) | TOFU & `known_hosts` vs. `authorized_keys`, `StrictModes` on `ext4` vs. `/mnt/c`, `ssh-agent` `$SSH_AUTH_SOCK` boundary, `scp`/`sftp`/`rsync`, `ssh -L` target perspective; 2 `codeExamples`, 4 `troubleshooting`, 5 `practice`, 5 `assessment.questions` |
| **Ch 12 (`lin-12`)** *(P3)* | `130` min | **`145` min** (`+15`) | Explicit **Symptom -> Hypothesis -> Evidence -> Verified Fix** workflow, version-dependent feature notes (WSL `0.67.6+` systemd, `2.x` mirrored/dnsTunneling), 4 `troubleshooting` scenarios, `lin12-p4` VPN DNS triage |

- **`book.json`:** `estimatedHours` updated from `27.0` to **`30.3`** (`1,820` total chapter minutes; `33.3` hours including the `180`-minute capstone).
- **`curriculum-map.json`:** `assessmentCoverage` updated for all 9 Phase 2 chapters (`01`: 4/4, `02`: 5/5, `03`: 4/4, `04`: 5/5, `05`: 5/5, `08`: 5/5, `10`: 5/5, `11`: 5/5, `12`: 4/4).

---

## 2. Environment Classifications
Every practical activity and `localGuide` across all 12 chapters explicitly distinguishes `[browser]` conceptual models from `[local-wsl2]` Ubuntu 24.04 WSL2 labs, `[local-vm]` bare-metal/VM-only checks (AppArmor enforcement in Ch 5, bare-metal boot targets in Ch 9), and `[windows]` PowerShell commands (Ch 12).

---

## 3. Independent Review, Corrections & Verification
- **Initial Review ([CONTENT_DEPTH_PHASE_2_REVIEW.md](./CONTENT_DEPTH_PHASE_2_REVIEW.md)):** Verdict `CHANGES REQUIRED` (`0` P0, `2` P1, `3` P2, `2` P3).
- **Corrections Applied:**
  - `P1-1` (`01-lin-01`): Added 4th `troubleshooting` scenario (`lsmod` static `=y` WSL2 drivers).
  - `P1-2` (`03-lin-03`): Added 4th `troubleshooting` scenario (dangling symlink `ls -l` / `readlink -f`).
  - `P2-3` (`10-lin-10` `lin10-q1`), `P2-4` (`12-lin-12` `lin12-q2`), `P2-5` (`01-lin-01` `lin01-q2`, `04-lin-04` `lin04-q3`), `P3-7` (`02-lin-02` `lin02-q2`, `11-lin-11` `lin11-q5`): Balanced option lengths and replaced all remaining weak distractors with plausible engineering misconceptions.
  - `P3-6` (`quality-report.json`): Added `Content Depth Revision — Phase 2 (Ch 1-5, 8, 10-12)` check entry.
- **Re-Verification (`ec409582-485c-4119-b40e-8a05f1024810`):** All 7 findings **Verified**; final verdict **`PASS`**.

---

## 4. Validation & Test Results (Post-Final-Edit)
- `npm run validate:curriculum`: **Passed** (`0` error(s), `0` warning(s); `4/4` books passing; reproducible ZIP build **Passed**).
- `wsl -d Ubuntu-24.04 -- python3` (all 12 chapters' `experiment.starterCode` + `masteryChallenge`): **Passed** (`12/12` `starterCode` failed `pythonTestHarness` as expected; `12/12` `solutionCode` passed).
- `npm test`: **Passed** (`72/72` tests passed, `0` failed, `0` skipped).

---

## 5. Capstone Reassessment Plan (Not Implemented in Phase 2)
Now that all 12 chapters meet `CONTENT_DEPTH_STANDARD.md`, a focused capstone depth pass should later:
1. Add explicit **Symptom -> Hypothesis -> Evidence -> Fix** prompts to M5–M7 fault-triage milestones (matching Ch 12's deepened playbook).
2. Cross-reference Ch 4's `PIPESTATUS` / `set -o pipefail` and Ch 7's `if ! ...; then ... fi` pattern explicitly in M4 (`healthcheck.sh`).
3. Keep `projects/lin-capstone-service-diag.json` (`180` min) untouched until approved for its own depth pass.
