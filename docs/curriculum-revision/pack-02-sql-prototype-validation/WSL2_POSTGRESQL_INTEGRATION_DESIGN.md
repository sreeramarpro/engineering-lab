# WSL2 PostgreSQL Integration Design

**Context:** Browser WASM (`PGlite`) runs PostgreSQL in single-user mode and cannot demonstrate multi-session MVCC locks, deadlocks, `psycopg_pool`, `pg_dump`/`pg_restore`, or 500k-row disk benchmarks.

---

## 1. Evaluation of Integration Options

| Option | Setup Complexity | Security / Port Exposure | Offline | Beginner Usability | Verdict |
|---|---|---|---|---|---|
| **1. Learner uses `psql` directly in WSL2** | Low (`sudo apt install postgresql`) | **Best** (Unix socket `peer` auth, no TCP exposure) | 100% | High (with guided commands) | **Recommended** (paired with Option 2 & 3) |
| **2. Guided terminal commands + SQL scripts** | Low | **Best** (no background HTTP bridge) | 100% | High | **Recommended (Primary)** |
| **3. Import/Export `.sql` & Project ZIPs** | Low (reuses `ProjectZipWorkflow`) | **Best** (no live DB port exposed to browser) | 100% | High | **Recommended (Primary)** |
| **4. Local HTTP/WebSocket-to-PG bridge** | High (user must run local Node/Python daemon, manage tokens & CORS) | **High Risk** (local API executing arbitrary SQL from browser opens CSRF/RCE surface) | 100% | Low (fragile daemon debugging) | **Rejected for v1** |
| **5. Local CLI runner (`pytest` / verification script)** | Low–Medium | **Best** (runs locally inside WSL2 against `localhost`/`unix` socket) | 100% | Medium–High | **Recommended for Book 2.4 & Project** |

---

## 2. Recommended First-Release Workflow (*Architectural recommendation*)

1. **Zero Browser-to-Localhost Bridge:** Never expose PostgreSQL or a local SQL proxy to browser JavaScript.
2. **WSL2 Setup & Preflight Script:** Provide a deterministic setup checklist (`sudo apt update && sudo apt install -y postgresql postgresql-contrib`, `systemctl status postgresql`, `psql --version`, `sudo -u postgres createuser ...`) plus a preflight Python/Bash check script inside starter ZIPs.
3. **Clear Execution & Assessment Split:**
   - **Auto-executed & auto-graded in Browser (`PGlite`):** Books 2.1, 2.2, DDL/constraints/`JSONB` in 2.3, single-session `EXPLAIN` reading in 2.4, and star-schema SQL drills in 2.5.
   - **Executed in WSL2 terminal by learner:** Multi-terminal `BEGIN; SELECT ... FOR UPDATE;` lock/deadlock labs, `pg_stat_activity` inspection, `pg_dump -Fc` / `pg_restore`, Alembic migrations, `psycopg_pool`, and 500k-row `EXPLAIN (ANALYZE, BUFFERS)` benchmarks.
   - **Assessed automatically in Engineering Lab:** (a) Browser PGlite `sqlTestHarness` challenges, (b) `predict-output` / `debugging` / `mcq` items analyzing captured `EXPLAIN (ANALYZE, BUFFERS)` plans and concurrency traces, and (c) `ProjectZipWorkflow` validation (`projectSubmissionService.ts`) + local `pytest` verification suites run by the learner in WSL2 before ZIP upload.
   - **Manual / Rubric Self-Verification:** Live multi-terminal lock observation and `pg_restore` row-count verification checklists (`rubric-self`).
