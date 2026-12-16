# Independent Capstone Pedagogical Review — `lin-capstone-service-diag`

**Reviewer:** Capstone Pedagogical Reviewer (`self` subagent, `1dd51e05-5f7d-463e-92c6-208a1325e38d`)  
**Files Inspected:** `content/samples/linux-engineering-fundamentals/projects/lin-capstone-service-diag.json`, `CAPSTONE_DESIGN.md`, `book.json`, `quality-report.json`, and `content/books/python-fundamentals/projects/capstone-personal-data-collector.json`.  
**Initial Verdict:** `CHANGES REQUIRED` (1 P0, 1 P1, 1 P2, 1 P3)

---

## Verification Summary
- **Schema Conformance:** Passed (`schemaVersion: "1.0.0"`, `bookId: "linux"`, 8 milestones matching benchmark structure).
- **`pyodide` `starterCode` & `testHarness`:** Passed (`starterCode` fails cleanly for M1–M7; clean reference solutions pass `MILESTONE_1_PASSED` through `MILESTONE_7_PASSED`).
- **Safety & Book Integration:** Passed (`0` unsafe shortcuts; `book.json` links `projectsPath`; `quality-report.json` tracks capstone under `pending_human_review`).

---

## Findings Register

### P0 — `systemd` `EnvironmentFile=` Privilege Boundary Bug
- **Location:** `projects/lin-capstone-service-diag.json` -> `milestones[5]` (`m6`, `instructions[0]`–`instructions[1]`)
- **Issue:** `EnvironmentFile=` in M3 is read by PID 1 (`systemd` as `root`) before dropping privileges to `User=`, so `chown root:root && chmod 0600` on `service.env` in M6 would not cause `Permission denied` unless `status_worker.py` opens `service.env` directly as the unprivileged user.
- **Correction:** Require `status_worker.py` in M2 to open and parse `~/services/status-svc/config/service.env` (and open `LOG_FILE` in append mode) directly in Python as `User=<your-ubuntu-user>`.

### P1 — M7 Port Conflict Fault Injection Sequencing Error
- **Location:** `projects/lin-capstone-service-diag.json` -> `milestones[6]` (`m7`, `instructions[0]`)
- **Issue:** M6 ends with `status-svc` running on `127.0.0.1:8099`; starting `python3 -m http.server 8099` without stopping `status-svc` first causes `http.server` to fail instead of `status-svc`.
- **Correction:** Instruct `sudo systemctl stop status-svc` first, start `python3 -m http.server 8099 --bind 127.0.0.1 &`, then `sudo systemctl start status-svc` to observe `Address already in use`.

### P2 — Under-Specified `LOG_FILE` Usage (M2) & `set -e` Pipeline Caveat (M4)
- **Location:** `projects/lin-capstone-service-diag.json` -> `milestones[1]` (`m2`, `instructions[0]`) and `milestones[3]` (`m4`, `instructions[2]`)
- **Correction:** Specify in M2 that `status_worker.py` opens `LOG_FILE` in append mode on startup; specify in M4 to guard each check with `if ! ...; then ... fi` under `set -euo pipefail`.

### P3 — M1 `testHarness` & M7 Fallback Command Refinements
- **Location:** `projects/lin-capstone-service-diag.json` -> `m1.practicalTask.testHarness` and `m7.practicalTask.localCommands[1]`
- **Correction:** Add `assert validate_workspace_preflight('ext4', 'systemd', '/mnt/c/services')[0] is False` to M1 `testHarness`; update M7 `localCommands[1]` fallback to `sudo lsof +L1 2>/dev/null || ls -la /proc/$(pgrep -f status_worker.py)/fd`.
