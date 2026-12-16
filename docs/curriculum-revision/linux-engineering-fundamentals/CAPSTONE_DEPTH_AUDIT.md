# Capstone Depth Audit — `lin-capstone-service-diag`

**Target Inspected:** `content/samples/linux-engineering-fundamentals/projects/lin-capstone-service-diag.json`  
**Benchmark:** Revised Chapters 1–12 (`CONTENT_DEPTH_STANDARD.md`, Phases 1 & 2)

---

## 1. Existing Strengths
- Preserves a coherent 8-milestone deployment -> supervision -> monitoring -> fault-triage -> verification/runbook arc.
- Enforces safe, reversible boundaries (`ext4` workspace, `0750`/`0640` permissions, no `chmod 777`, no `kill -9` first, no `wsl --unregister`, optional local SSH).
- Separates browser `pyodide` models (`m1`–`m7`) from `localCommands` and `local-cli` (`m8`).

---

## 2. Weaknesses & Missing Integration Identified Against Revised Chapters 1–12

1. **Diagnostic Milestones (M5–M7) Disclose Answers Too Early:**
   - M5 (`title` & `instructions`), M6, and M7 tell the learner the exact broken line or fix upfront instead of presenting **Symptom -> Evidence to gather -> Progressive Hints (Subsystem -> Investigation -> Mechanism)** and letting the learner form and test a hypothesis.
2. **Unused Natural Chapter Integrations:**
   - **Ch 1 & Ch 8 (Kernel/Userspace & Package Inspection):** M1 does not verify `python3` package ownership (`dpkg -S "$(command -v python3)"`, `apt-cache policy python3`) or `/proc/self/cgroup` (`cgroup2fs`) before deploying a Python `systemd` service.
   - **Ch 2 & Ch 4 (Quoting, Arrays & Pipeline Exit Status):** M4 (`healthcheck.sh`) does not leverage `PIPESTATUS` / stream separation or array-based check reporting.
   - **Ch 10 (Network Layering):** M7/M8 can reinforce `ss -tulnp` unprivileged PID hiding (`sudo` needed to see `status-svc` PID if owned by another user) and `curl -fsS` vs. `ss` socket state.
3. **Deliverable & Evaluation Depth:**
   - M8 `RUNBOOK.md` lacks a concise **Incident Report** section (`Symptom -> Hypothesis -> Evidence -> Root Cause -> Verified Fix`) and explicit human-review verification criteria in `acceptanceCriteria`.
   - `pyodide` harnesses in M1–M7 are valid but can test slightly richer diagnostic edge cases (e.g., M4 checking `PIPESTATUS` / multiple failures, M5–M7 classifying evidence bundles rather than single-flag shortcuts).
4. **Environment Tagging:**
   - Milestone `instructions` and `localCommands` should explicitly tag `[browser]`, `[local-wsl2]`, `[local-vm]`, and `[windows]` consistently with Phase 1 & Phase 2 chapters.
5. **Revised Duration Estimate:**
   - With added preflight package/cgroup inspection, array/pipeline health-check depth, investigation-first fault triage, and incident report documentation, realistic completion time increases from `180` min (`3.0` h) to **`210` min (`3.5` hours)**.

---

## 3. Recommended Changes (Preserving `lin-capstone-service-diag` & 8 Milestones)
Proceed to `CAPSTONE_DEPTH_DESIGN.md` to strengthen all 8 milestones using only schema-supported `CapstoneMilestone` fields.
