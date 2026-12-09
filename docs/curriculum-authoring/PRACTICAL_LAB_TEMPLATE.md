# Engineering Lab — Practical Lab Design Template

Use this template when designing the interactive **Experiment (`experiment`)** and any **Capstone Milestone (`projects/*.json`)** or **Hands-On Lab Exercise (`practice[]` / `masteryChallenge`)**.

---

## 1. Lab Overview

- **Lab Title (`title`)**:
- **Target Chapter ID**:
- **Problem Statement** (what concrete engineering question or failure mode is the learner investigating?):
- **Targeted Learning Objective IDs**:

---

## 2. Environment, Runtime & Prerequisites

- **Runtime Mode**:
  - `pyodide` — Real Python 3.14-compatible code inside browser WebAssembly worker.
  - `wsl-local` — Browser-simulated walkthrough + mandatory Windows PowerShell / Ubuntu WSL2 local guide.
  - `git-sim` — Browser DAG/branch simulation + local `git` CLI instructions.
  - `network-sim` — Browser protocol/packet simulation + local network diagnostic commands (`dig`, `curl`, `ss`).
  - `declarative` — Structured trace/simulation model.
- **Sandbox Honesty Check**: Does the prompt explicitly avoid claiming that browser execution alters the user's real OS, filesystem, network interfaces, or Git remote? (`Yes / Fix needed`)
- **Prerequisite Knowledge**:
- **Required Local Tools** (e.g., `Python 3.14.7`, `VS Code`, `Ubuntu WSL2`, `pytest`, `git`):

---

## 3. Starting Conditions & Starter Code

- **Starting Code (`starterCode`)**:
  - Must run cleanly out-of-the-box without network access or missing files (or deliberately demonstrate a clear, intentional failure when the task is `debug`).
  - Avoid random or non-deterministic outputs unless explaining seeded randomness.
  - In `pyodide`, use only Python standard library modules or pure-Python helpers (never assume third-party C extensions unless standard/pure).

---

## 4. Guided Exploration Tasks (`instructions` & `suggestedTweaks`)

1. **Baseline Run**: Run starter code unchanged and observe the baseline metrics/output.
2. **Controlled Manipulation #1**: Change one explicit parameter/input and observe the difference.
3. **Controlled Manipulation #2**: Introduce or toggle an edge case (e.g., mutable aliasing, timeout=0, duplicate key, `chmod 600` vs `644`).

---

## 5. Expected Observations & Causal Mechanism (`whyItHappens`)

- **Expected Baseline Output**:
- **Why That Output Occurs (internal cause-and-effect)**:
- **Comparison Between Browser Sandbox and Local Machine (`localGuide.comparisonNote`)**:

---

## 6. Verification Criteria & Staged Hints

- **Automated Verification Rule** (for graded lab/challenge tasks):
  - Explicit `pythonTestHarness` `assert` statements covering normal, boundary, and edge cases, OR deterministic output/option verification.
- **Staged Hints (`hints[]`)**:
  - Hint 1 (Conceptual nudge — reminds *what mechanism* matters without giving syntax).
  - Hint 2 (Structural nudge — points to the exact function, flag, or data structure needed).
  - Hint 3 (Near-solution check — warns against the common edge case/bug).

---

## 7. Local Terminal Workflow (`localGuide`)

- **Environment Label (`environmentLabel`, e.g., `Windows PowerShell / VS Code (Python 3.14.7)`)**:
- **Downloadable Script Name (`filename`, e.g., `exp_01_retries.py`)**:
- **Exact Commands (`terminalCommands[]`)**:
  ```bash
  python --version
  python exp_01_retries.py
  ```

---

## 8. Troubleshooting & Reflection Questions

- **Common Environment/Execution Pitfalls (`troubleshooting[]`)**:
  - Symptom:
  - Root Cause:
  - Exact Fix:
- **Reflection Prompt** (question for the learner to record in their Lesson Notes if studying offline):
