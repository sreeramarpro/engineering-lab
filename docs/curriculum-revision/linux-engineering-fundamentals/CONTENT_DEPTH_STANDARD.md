# Content Depth Standard — Linux Engineering Fundamentals

**Purpose:** Define the concrete instructional, technical, and assessment standard that every chapter of *Linux Engineering Fundamentals* must meet before human pedagogical sign-off, using *Python Fundamentals: Engineering Edition* as the quality benchmark while respecting Linux's terminal/OS nature and Engineering Lab's schema contracts.

---

## 1. Seven-Stage Learning Arc per Major Concept

For every major concept in a chapter, the learner must experience:

1. **Conceptual Introduction** — What problem the mechanism solves, why Linux/POSIX behaves this way, and how it interacts with adjacent subsystems (not a bare definition followed immediately by a command).
2. **Mental Model** — How to reason about the mechanism before running a command (e.g., `fork`/`execve`/`wait` ownership, `environ` downward-only copy, `systemd` unit precedence + activation vs. ordering).
3. **Internal Mechanism (`internals`)** — Step-by-step kernel/userspace execution (`mechanismSteps` + `deepDiveNote`) distinguishing POSIX guarantees, Linux kernel implementation details, Bash-specific behavior, Ubuntu 24.04 defaults, and WSL2-specific behavior.
4. **Worked Examples (`codeExamples`, `commandExamples`, `realWorldExamples`)** — Multiple progressive examples (simple -> variation -> edge/failure case), each stating initial conditions, exact commands, representative or locally observed output, line-by-line interpretation, and failure boundaries.
5. **Experiment (`experiment` + `localGuide`)** — Predict -> execute -> explain. Browser `pyodide` models are explicitly labeled as conceptual simulations (`browser`), never disguised as real kernel/shell execution; real Ubuntu 24.04 WSL2 labs (`local-wsl2`) provide prerequisites, exact safe/disposable commands, expected observations, and cleanup.
6. **Troubleshooting (`troubleshooting`)** — At least 4 realistic failure scenarios per chapter (symptom -> root cause -> reversible diagnostic & fix) covering common misconceptions and broken assumptions.
7. **Independent Application (`practice`, `assessment`, `masteryChallenge`)** — Progressive exercises moving from prediction and debugging to fill-in/construction and independent diagnostic reasoning, without relying solely on shallow MCQ recall.

---

## 2. Environment Classification & Honesty Rules

Every practical activity and lab must explicitly classify its execution context in learner-facing instructions:

| Classification | Meaning | Rule |
|---|---|---|
| `browser` | Runs in Engineering Lab's in-browser `pyodide` sandbox | Must be explicitly labeled as a conceptual/diagnostic Python model; never claim it executes real Linux kernel, shell, `systemd`, or PTY operations. |
| `local-wsl2` | Requires Ubuntu 24.04 on WSL2 (or native Linux) | Provide exact prerequisites, disposable paths (`/tmp` or `$HOME`), expected output, and cleanup. |
| `local-vm` | Requires a full Ubuntu VM or bare-metal Linux | Use whenever WSL2 lacks bare-metal boot/hardware/kernel-module behavior (e.g., full bare-metal `systemd` boot targets or AppArmor kernel enforcement). |
| `windows` | Runs in Windows PowerShell / Windows Terminal | Explicitly label as Windows host-side (e.g., `wsl --shutdown`). |

---

## 3. Technical Precision & Evidence Rules

- Never fabricate terminal output or present unexecuted output as locally observed; label illustrative examples as representative.
- Preserve strict boundaries between **POSIX.1-2024**, **Linux kernel**, **GNU/Bash 5.2**, **Ubuntu 24.04 (`dash` `/bin/sh`, `systemd 255.4`)**, and **WSL2**.
- Never recommend unsafe shortcuts (`kill -9` first, `chmod 777`, `#!/bin/sh` with `pipefail`, editing `/usr/lib/systemd/system/` directly).
- Keep all schema fields valid against Engineering Lab's curriculum validator (`book.json`, `curriculum-map.json`, `learningObjectives[i].assessedBy` <-> `objectiveIds`, `estimatedHours`).

---

## 4. Assessment & Time Estimation Rules

- Assessment questions and practice items must test **prediction**, **diagnosis**, **ordering/construction**, and **reasoning about edge cases**, not just flag memorization.
- Recalculate `estimatedMinutes` honestly whenever a chapter's instructional prose, worked examples, labs, and assessments expand.
