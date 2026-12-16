# Capstone Design — `lin-capstone-service-diag`

**Book:** `linux` (`Linux Engineering Fundamentals`)  
**Target File:** `content/samples/linux-engineering-fundamentals/projects/lin-capstone-service-diag.json`  
**Book Manifest Link:** `book.json` -> `"projectsPath": "projects/lin-capstone-service-diag.json"`  
**Estimated Duration:** `180` minutes (`3.0` hours), bringing the full course total to `28.5` hours (`25.5` h chapters + `3.0` h capstone).  
**Prerequisites:** Completion of Modules 1–4 (`lin-01` through `lin-12`).

---

## 1. Scenario & Engineering Rationale

- **Role:** Junior Infrastructure Engineer onboarding a lightweight Python HTTP health/status service (`status-svc`) onto an Ubuntu 24.04 LTS host (WSL2 with `[boot] systemd=true` or an Ubuntu VM).
- **Operational Problem:** A developer handed off a broken prototype under `/mnt/c` with world-writable permissions, no `systemd` supervision, no automated health check, and three latent operational faults. The learner must deploy the service cleanly on `ext4`, lock down permissions, supervise it with `systemd`/`journald`, automate health verification in Bash, diagnose and repair three injected faults using reversible methods, and document an operational runbook.
- **Why this fits:** Directly synthesizes `lin-01`–`lin-12` (`ext4` vs `/mnt/c`, shebang/`PATH`, `750`/`640` permissions, `systemd`/`journald`, defensive Bash `set -euo pipefail` + `trap`, `ss -tulnp`, deleted-open log FDs, optional local SSH tunneling, and reversible 4-layer triage) without forcing unrelated chapters into an artificial checklist.

---

## 2. Learning Outcomes & Chapter Coverage

| Outcome | Chapters Applied |
|---|---|
| Provision service workspaces on Linux `ext4` rather than DrvFs `/mnt/c` and verify `systemd` PID 1 availability | `lin-01`, `lin-03`, `lin-09`, `lin-12` |
| Enforce least-privilege directory/file modes (`750`/`640`) and troubleshoot permission failures without `chmod 777` | `lin-05` |
| Configure and inspect a `systemd` service unit with `journald` logging | `lin-06`, `lin-09` |
| Write a defensive Bash health-check script (`set -euo pipefail`, `trap`, `systemctl`, `ss`, `df`) | `lin-02`, `lin-04`, `lin-07`, `lin-10` |
| Diagnose and resolve broken shebang/`PATH`, permission mismatches, port conflicts, and deleted-open FDs without `kill -9` shortcuts | `lin-03`, `lin-06`, `lin-09`, `lin-10`, `lin-12` |
| Verify end-to-end health, optional local SSH port forwarding, and document a reversible runbook | `lin-10`, `lin-11`, `lin-12` |

---

## 3. Eight-Milestone Architecture

1. **M1 — Provision `ext4` Service Workspace & Verify `systemd` Host (`~20` min)**
   - **Task:** Verify `findmnt -T "$HOME"` is `ext4` (not `9p` `/mnt/c`), verify `ps -p 1 -o comm=` is `systemd`, and create `~/services/status-svc/{bin,config,logs}` (`0750`).
   - **Browser Task (`pyodide`):** Implement `validate_workspace_preflight(fs_type, pid1_comm, mount_path)` rejecting `9p`/`drvfs` and non-`systemd` PID 1 with actionable fixes.
   - **Deliverable:** Verified `~/services/status-svc` tree on `ext4`.

2. **M2 — Deploy Python Status Worker & Least-Privilege Config (`~20` min)**
   - **Task:** Create `status_worker.py` (stdlib `http.server` serving `{"status":"ok"}` on `127.0.0.1:8099`) and `config/service.env` (`0640`), verifying modes with `stat -c '%a %U:%G'`.
   - **Browser Task (`pyodide`):** Implement `audit_service_modes(dir_mode, script_mode, config_mode)` enforcing `0750`/`0750` (or `0700`) and `0640`/`0600` and rejecting world-writable/group-writable `777`/`666` modes.
   - **Deliverable:** Executable `status_worker.py` (`0750`) and `service.env` (`0640`).

3. **M3 — Configure `systemd` Service Unit & `journald` Logging (`~25` min)**
   - **Task:** Author a `systemd` unit (`status-svc.service`, user or system unit) with `[Unit]` (`After=network.target`), `[Service]` (`ExecStart`, `EnvironmentFile`, `Restart=on-failure`, `StandardOutput=journal`), and `[Install]`; run `systemd-analyze verify` and `systemctl start`/`status`.
   - **Browser Task (`pyodide`):** Implement `validate_unit_spec(unit_dict)` checking required `[Unit]`, `[Service]`, `[Install]` keys, absolute `ExecStart`, and safe `Restart` policy.
   - **Deliverable:** Active `status-svc.service` with logs visible in `journalctl`.

4. **M4 — Author Defensive Bash Health-Check Script (`~25` min)**
   - **Task:** Write `bin/healthcheck.sh` with `#!/usr/bin/env bash`, `set -euo pipefail`, `trap` cleanup of a temp file, checking `systemctl is-active`, `ss -tln` on `127.0.0.1:8099`, and `df` threshold, exiting `0` only when all checks pass.
   - **Browser Task (`pyodide`):** Implement `evaluate_healthcheck(service_active, port_listening, disk_pct_used)` returning `(exit_code, diagnostic_lines)` with non-zero exit codes per failure mode.
   - **Deliverable:** `bin/healthcheck.sh` returning `0` on healthy service and non-zero with clear stderr diagnostics on fault.

5. **M5 — Triage Fault 1: Broken Shebang / `PATH` in Service Startup (`~20` min)**
   - **Task:** Diagnose a failing unit whose `ExecStart` relies on an unquoted/relative script or broken shebang (`#!/usr/bin/python` missing in Ubuntu 24.04) via `journalctl -u` (`status=203/EXEC`), and fix with `#!/usr/bin/env python3` and explicit absolute `ExecStart`.
   - **Browser Task (`pyodide`):** Implement `diagnose_exec_failure(exit_status, journal_line, shebang)` identifying `203/EXEC` / broken interpreter path and returning the safe remediation.
   - **Deliverable:** Root-cause note + restored `active (running)` service.

6. **M6 — Triage Fault 2: Permission Denied on Config File (`~20` min)**
   - **Task:** Diagnose a service failing to read `config/service.env` (`Permission denied`, `status=1/FAILURE`) using `stat` and `id`, and repair ownership/mode to `0640` (never `chmod 777`).
   - **Browser Task (`pyodide`):** Implement `diagnose_config_permission(file_mode, file_owner, service_user, err_msg)` distinguishing missing `x` traversal on parent dirs vs missing `r` on config file.
   - **Deliverable:** Least-privilege `0640`/`0750` fix verified by `healthcheck.sh`.

7. **M7 — Triage Fault 3: Port Conflict & Deleted-Open Log FD (`~25` min)**
   - **Task:** Diagnose `Address already in use` on `127.0.0.1:8099` using `ss -tulnp` (with `sudo` if needed for PID visibility) and a `(deleted)` open log FD using `/proc/<pid>/fd` / `lsof +L1` where `df -h` diverges from `du -sh`; resolve via graceful `SIGTERM` / `systemctl restart` (never `kill -9` first).
   - **Browser Task (`pyodide`):** Implement `triage_port_and_fd(ss_output, df_pct, du_pct, deleted_fds)` classifying port conflict vs deleted-open FD retention and recommending graceful restart.
   - **Deliverable:** Cleared port conflict, reclaimed disk blocks, healthy service.

8. **M8 — End-to-End Verification, Optional SSH Tunnel & Runbook (`~20` min)**
   - **Task (`local-cli`):** Run `bin/healthcheck.sh`, `curl -fsS http://127.0.0.1:8099/health`, and `journalctl` verification; optionally test `ssh -N -L 18099:127.0.0.1:8099 localhost` if `openssh-server` is installed; write `RUNBOOK.md` summarizing architecture, recovery commands, and safety rules.
   - **Deliverable:** Passing `healthcheck.sh` output + `RUNBOOK.md`.

---

## 4. Environment Honesty & Safety Boundaries

- **Browser vs. Local:** Browser `pyodide` tasks in M1–M7 are explicitly labeled as Python diagnostic/verification models (`runtime: "pyodide"`), while all real Linux operations run in the learner's Ubuntu 24.04 WSL2 environment (`localCommands`) and M8 is `"runtime": "local-cli"`.
- **Reversible & Safe:** All files live inside `~/services/status-svc` (disposable workspace); no public servers, real secrets, `chmod 777`, `StrictHostKeyChecking=no`, `wsl --unregister`, or `kill -9` shortcuts are used.
- **Evaluation Strategy:** Automated `pythonTestHarness` checks M1–M7 diagnostic models; M8 and live `systemd`/`journald` outputs are verified against explicit acceptance criteria and human-review rubrics.
