# Capstone Depth Design — `lin-capstone-service-diag`

**Identity Preserved:** `lin-capstone-service-diag` (`projects/lin-capstone-service-diag.json`)  
**Structure:** 8 progressive milestones (`m1`–`m8`)  
**Estimated Duration:** **`210` minutes (`3.5` hours)** (`33.8` hours course total with `30.3` h across 12 chapters).

---

## 1. Coherent Operational Scenario
You are onboarding as a Junior Infrastructure Engineer inheriting `status-svc`, a lightweight Python HTTP status service currently failing in a developer's `/mnt/c` folder with over-permissive modes, no `systemd` supervision, and no automated health check. Over 8 milestones, you will audit the Ubuntu 24.04 host, provision a clean `ext4` workspace, deploy `status_worker.py` with least-privilege permissions, supervise it via `systemd`/`journald`, build a defensive Bash health check, investigate three realistic faults **from symptoms and evidence** (without skipping straight to fixes), verify end-to-end health, and produce `RUNBOOK.md` + a concise incident report.

---

## 2. Milestone Architecture & Chapter Integration

| Milestone | Core Focus | Chapters Integrated | Environment Tags |
|---|---|---|---|
| **M1** | Host preflight (`ext4`, `systemd` PID 1, `cgroup2fs`, `dpkg -S` Python check) & workspace `0750` | Ch 1, 3, 8, 9, 12 | `[browser]`, `[local-wsl2]`, `[windows]` |
| **M2** | Deploy `status_worker.py` (`GET /health`, reads `service.env` + appends `LOG_FILE`) & `0750`/`0640` modes | Ch 2, 3, 5 | `[browser]`, `[local-wsl2]` |
| **M3** | Author `/etc/systemd/system/status-svc.service` (`User=`, `Restart=on-failure`, `journald`), `systemd-analyze verify`, `enable --now` | Ch 6, 9 | `[browser]`, `[local-wsl2]`, `[local-vm]` |
| **M4** | Defensive `healthcheck.sh` (`#!/usr/bin/env bash`, `set -euo pipefail`, `trap EXIT`, array/loop checks, `if ! ...`, `ss`, `df`, `PIPESTATUS`) | Ch 2, 4, 7, 9, 10 | `[browser]`, `[local-wsl2]` |
| **M5** | **Investigation 1:** Service fails on restart (`Active: failed`, `status=203/EXEC`) — gather `journalctl`/`head`/`stat` evidence, diagnose shebang/`PATH` | Ch 2, 7, 9 | `[browser]`, `[local-wsl2]` |
| **M6** | **Investigation 2:** Service exits `status=1/FAILURE` — gather `journalctl`, `stat`, and `id` evidence, distinguish `EnvironmentFile=` (`root`) vs. Python file open (`User=`) | Ch 5, 9 | `[browser]`, `[local-wsl2]` |
| **M7** | **Investigation 3:** Port `8099` bind failure & disk discrepancy (`df -h` vs. `du -sh`) — use `sudo ss -tulnp`, `lsof +L1` / `/proc/<pid>/fd`, graceful `SIGTERM` / `systemctl restart` | Ch 3, 6, 10 | `[browser]`, `[local-wsl2]` |
| **M8** | End-to-end verification (`healthcheck.sh`, `curl -fsS`, `journalctl`), optional local `ssh -N -L` tunnel, and `RUNBOOK.md` + Incident Report | Ch 10, 11, 12 | `[local-wsl2]` (`local-cli`) |

---

## 3. Investigation-First Pedagogy & Progressive Hints
- In **M5–M7**, `instructions` present:
  1. Controlled fault injection (reversible, disposable).
  2. **Symptom & Evidence Gathering** (what to inspect with `journalctl`, `stat`, `id`, `ss`, `/proc/<pid>/fd`) without immediately naming the fix.
  3. **Progressive 3-tier hints** (1: subsystem, 2: investigation command, 3: underlying mechanism) inside `instructions` / `starterCode` comments.
  4. **Verification** via `healthcheck.sh`.

---

## 4. Schema Compliance & Evaluation
- Uses strictly `CapstoneMilestone` fields (`id`, `number`, `title`, `summary`, `instructions`, `acceptanceCriteria`, `practicalTask: { prompt, runtime, filename, starterCode, testHarness, localCommands }`).
- `m1`–`m7` use `runtime: "pyodide"` for diagnostic/validation logic models (explicitly labeled `[browser]` conceptual/triage models) + `localCommands` for real Ubuntu 24.04 WSL2 execution; `m8` uses `runtime: "local-cli"` with explicit human-review acceptance criteria for `RUNBOOK.md` and the incident report.
