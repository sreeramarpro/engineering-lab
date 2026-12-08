# Module 1.2 — Linux Shell & Log-Wrangling Labs (WSL Ubuntu-24.04)

Open WSL in this directory:

```powershell
wsl --cd "c:\Users\ayith\OneDrive\Desktop\learning\01-programming-linux-git\linux-labs"
```

---

## Challenges (Solve with Shell Pipelines Only — No Python!)

### Drill 1: Filtering & Counting (`grep`, `wc`, `sort`, `uniq`)
1. Count total `ERROR` lines in `sample_app.log`.
2. List each unique `service=...` and how many requests it handled, sorted descending.
3. Find the top 2 endpoints returning HTTP `5xx` errors (`status=5`).

### Drill 2: Field Extraction & Math (`awk`, `sed`)
1. Using `awk`, print only `timestamp`, `service`, and `latency_ms` for lines where `latency_ms > 100`.
2. Compute the average `latency_ms` across all requests in `sample_app.log` using a single `awk` one-liner.
3. Normalize `sample_app.log` timestamps from ISO `T`/`Z` format into `YYYY-MM-DD HH:MM:SS` using `sed` (without modifying the original file).

### Drill 3: JSONL Processing (`jq`)
*(If `jq` isn't installed in WSL yet: `sudo apt update && sudo apt install -y jq`)*
1. From `sample_events.jsonl`, extract all `event_id` values where `status == "failed"`.
2. Count events grouped by `source`.
3. Deduplicate `sample_events.jsonl` by `event_id` or list duplicate `event_id`s using `jq` + `sort` + `uniq -d`.

### Drill 4: Bash Scripting & Permissions
Write an executable Bash script `log_health.sh` that:
1. Starts with `#!/usr/bin/env bash` and `set -euo pipefail`.
2. Accepts a log file path as `$1` (and exits with code `1` + usage message to `stderr` if missing or unreadable).
3. Prints total lines, total `5xx` errors, and exits with code `2` if the `5xx` error rate exceeds `20%` (otherwise exits `0`).
4. Make it executable with `chmod +x log_health.sh` and test it on `sample_app.log`.

---

When complete, mark milestone `1.2`:

```powershell
python ../../progress.py complete 1.2
```
