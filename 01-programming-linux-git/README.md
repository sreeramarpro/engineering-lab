# Stage 1: Programming, Linux and Git

**Goal**: Build rock-solid engineering fluency in Python, Linux shell workflows (WSL Ubuntu-24.04), and Git version control before touching databases or cloud infrastructure.

---

## Core Topics to Master

### 1. Python Engineering (Not Just Scripting)
- Data structures & complexity: `list`, `dict`, `set`, `tuple`, `collections` (`Counter`, `defaultdict`, `deque`)
- Writing clean, modular functions with type hints (`typing`, `dataclasses`)
- File I/O (`pathlib`), CSV/JSON/JSONL streaming with generators (`yield`)
- Error handling, custom exceptions, `logging` (instead of `print`), `argparse` CLIs
- Testing with `unittest` / `pytest` and virtual environments (`python -m venv .venv`)

### 2. Linux & Bash (via WSL `Ubuntu-24.04`)
- Filesystem navigation, permissions (`chmod`, `chown`), symlinks, processes (`ps`, `htop`, `kill`, `ss`)
- Text & stream processing: `grep`/`rg`, `awk`, `sed`, `sort`, `uniq`, `cut`, `jq`, pipes & redirection (`>`, `>>`, `2>&1`)
- Writing safe Bash scripts (`set -euo pipefail`, exit codes, loops, environment variables)
- SSH keys, `curl`, cron basics

### 3. Git Mastery
- Mental model: working tree -> staging area -> commit DAG -> branches/HEAD
- Daily workflow: `status`, `diff`, `add -p`, atomic commits, `.gitignore`
- Collaboration & recovery: `branch`, `merge`, `rebase` (interactive `-i`), resolving merge conflicts, `cherry-pick`, `bisect`, `reflog`

---

## Hands-On Labs Included in This Folder

1. **[python-drills/](./python-drills/README.md)** — Implement core data-engineering Python utilities in `exercises.py` and verify them against `test_exercises.py`.
2. **[linux-labs/](./linux-labs/README.md)** — Practice Bash, `awk`, `grep`, `sed`, and pipeline commands on realistic server logs inside WSL.
3. **[git-katas/](./git-katas/README.md)** — Run local Git challenges (merge conflict resolution, interactive rebase, `git bisect` bug hunting, `reflog` rescue).

---

## Exit Project: Production-Style CLI Log Analyzer

Build a Python CLI tool (`log_analyzer.py`) inside a dedicated folder/branch that:
1. Streams large `.log` or `.jsonl` files line-by-line (constant memory via generators).
2. Computes error rates by service, p95/max latency, and top failing endpoints.
3. Outputs a structured JSON report and clean terminal summary via `argparse`.
4. Uses `logging`, type hints, and has >= 8 unit tests passing.
5. Is developed on a feature branch, squashed/rebased cleanly, and merged to `main`.

**Mark complete when done**:
- `python ../progress.py complete 1.1` (Python drills)
- `python ../progress.py complete 1.2` (Linux labs)
- `python ../progress.py complete 1.3` (Git katas)
- `python ../progress.py complete 1.4` (Exit Project)

---

## Curated Resources
- *Missing Semester of Your CS Education* (MIT) — Shell, Vim/editors, Git
- *Official Python Docs* (`docs.python.org/3/library/`) — `pathlib`, `collections`, `itertools`, `unittest`
- *Learn Git Branching* (`learngitbranching.js.org`) — Visual DAG intuition
