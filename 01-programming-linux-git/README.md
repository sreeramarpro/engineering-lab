# Stage 1: Programming, Linux and Git

**Goal**: Understand *what does what* in Python, Linux, and Git — step by step, in sequence — and prove it by building tested code and clean Git workflows before moving to Phase 2 (Databases).

---

## Follow This Exact Sequence

### Part A — Python Foundations
1. Read **[01-python-foundations.md](./01-python-foundations.md)** (step-by-step "this does this" breakdown).
2. Complete **[python-drills/](./python-drills/README.md)** (`exercises.py` -> pass all 11 tests in `test_exercises.py`).
3. Mark done: `python ../progress.py complete 1.1`

### Part B — Linux & Shell (WSL Ubuntu-24.04)
1. Read **[02-linux-and-shell.md](./02-linux-and-shell.md)** (every command, stream, pipe, and Bash rule).
2. Complete **[linux-labs/](./linux-labs/README.md)** (`grep`, `awk`, `sed`, `jq`, and `log_health.sh`).
3. Mark done: `python ../progress.py complete 1.2`

### Part C — Git Command-by-Command
1. Read **[03-git-command-by-command.md](./03-git-command-by-command.md)** (3-area mental model + every command).
2. Complete **[git-katas/](./git-katas/README.md)** (conflict resolution, interactive rebase, `git bisect`, `git reflog`).
3. Mark done: `python ../progress.py complete 1.3`

---

## Stage 1 Exit Project: CLI Log Analyzer

Only after Parts A, B, and C are complete, build `log_analyzer.py` on a feature branch:
1. Streams large `.log` or `.jsonl` files line-by-line (constant memory via generators).
2. Computes error rates by service, p95/max latency, and top failing endpoints.
3. Outputs a structured JSON report and clean terminal summary via `argparse`.
4. Uses `logging`, type hints, and has >= 8 unit tests passing.
5. Merged cleanly into `main` from a feature branch.
6. Mark done: `python ../progress.py complete 1.4`
