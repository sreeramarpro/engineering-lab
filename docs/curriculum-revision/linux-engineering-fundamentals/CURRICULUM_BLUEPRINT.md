# Curriculum Blueprint — Linux Engineering Fundamentals

**Status:** `draft` (Pending Independent Pedagogical Review)  
**Authoring Benchmark:** `content/books/python-fundamentals/` (`Python Fundamentals: Engineering Edition`)  
**Research Baseline:** `docs/curriculum-revision/linux-engineering-fundamentals/research/` (`45` classified claims, `16` completed local experiments `EXP-01`–`EXP-16`)  
**Isolated Development Path:** `content/samples/linux-engineering-fundamentals/` (excluded from `build-packages.ts` and `build-catalog.ts`; validated by `npm run validate:curriculum`)

---

## 1. Course Identity (`book.json`)

- **Book ID (`id`):** `linux` (matches canonical ID in `content/archive/linux-fundamentals/book.json`)
- **Slug (`slug`):** `linux-fundamentals`
- **Full Title (`title`):** `Linux Engineering Fundamentals`
- **Short Title (`shortTitle`):** `Linux Core`
- **Subtitle / Tagline:** *First-Principles Operating Systems, Shell Semantics, Process & Service Engineering, and WSL2 Workflows*
- **Subject Category (`subject`):** `Operating Systems & Shell Engineering`
- **Accent Tag (`accentLabel`):** `LINUX / SH`
- **Icon Key (`iconKey`):** `terminal`
- **Difficulty Tier (`difficulty`):** `foundational`
- **Target `contentVersion` / `schemaVersion`:** `1.0.0` / `1.0.0`
- **Lifecycle Metadata:** `lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`
- **Core Purpose:** Transition engineering students from Windows/GUI habits to principled Linux competence—teaching how the kernel, shell, filesystem, permissions, processes, systemd, networking, and WSL2 actually work internally so learners can build, automate, and troubleshoot real backend and infrastructure systems.
- **Scope & Explicit Exclusions:**
  - *Included:* Userspace/kernel boundary, POSIX/Bash 5.2 semantics, VFS/inodes/mounts, streams/pipelines, DAC/capabilities/sudo/AppArmor, process/signal/PTY job control, `apt`/`dpkg`, `systemd`/`journald`, `ip`/`ss`/DNS, SSH, and WSL2 architecture.
  - *Excluded:* Kernel C development/driver writing, distribution-specific RHEL/SELinux deep dives, Kubernetes/Docker orchestration internals (covered in later tracks), and GUI desktop administration.

---

## 2. Target Learner & Prerequisites

- **Target Learner Profile:** Engineering student with basic programming literacy (variables, functions, files, basic CLI familiarity) aiming for software, backend, infrastructure, or data engineering roles, using Windows + WSL2 Ubuntu (`24.04 LTS`) as their primary local lab environment.
- **Operating Environment Assumptions:**
  - Browser sandbox (`wsl-local` / `declarative` / `network-sim` labels) for safe conceptual traces and Python-based state models.
  - Local Windows host + WSL2 Ubuntu 24.04 (`bash 5.2.21`, `dash 0.5.12`, `systemd 255.4`, `apt 2.8.3`) for authentic Linux CLI labs, with explicit callouts where bare-metal/VM Ubuntu 24.04 differs (e.g., AppArmor, Netplan).
- **Required Prior Book IDs (`manifest.prerequisites`):** `[]` (self-contained foundational book).
- **External Chapter Prerequisites (`curriculumMap.externalPrerequisites`):** `["pyf-20-environments-project-layout"]` (optional/recommended alignment with Python Engineering Edition, not a hard blocker).
- **Assumed Concepts Not Re-taught From Scratch:** Basic programming concepts (variables, loops, exit codes conceptually, plain-text editing).

---

## 3. Book Learning Outcomes (`manifest.learningOutcomes`)

| Outcome ID | Bloom Level | Measurable Statement | `assessedBy` |
| :--- | :--- | :--- | :--- |
| `linux-outcome-1` | `understand` | Trace how userspace commands invoke kernel services via system calls, `/proc`, and `/sys`, and explain how WSL2's utility VM differs from bare-metal Linux. | `lin01-mastery`, `lin03-mastery` |
| `linux-outcome-2` | `analyze` | Predict exact Bash 5.2 quoting, expansion, redirection, and pipeline behavior, distinguishing POSIX `sh` (`dash`) from Bash extensions. | `lin02-mastery`, `lin04-mastery`, `lin07-mastery` |
| `linux-outcome-3` | `apply` | Diagnose filesystem, inode, mount, and permission failures (`rwx`, special bits, `umask`, capabilities, `sudo`, WSL2 `DrvFs`) using `stat`, `findmnt`, and `/proc/<pid>/fd`. | `lin03-mastery`, `lin05-mastery` |
| `linux-outcome-4` | `analyze` | Inspect and control Linux processes, signals, process groups, and `systemd` services/logs (`ps`, `kill`, `jobs`, `systemctl`, `journalctl`). | `lin06-mastery`, `lin09-mastery` |
| `linux-outcome-5` | `apply` | Manage Ubuntu packages safely using `dpkg`, `apt-get`, and DEB822 `Signed-By` repositories while preserving cryptographic trust boundaries. | `lin08-mastery` |
| `linux-outcome-6` | `analyze` | Troubleshoot Linux networking, socket ownership, DNS resolution, SSH authentication, and WSL2 cross-OS workflow failures systematically. | `lin10-mastery`, `lin11-mastery`, `lin12-mastery` |

---

## 4. Module & Chapter Sequence (12 Chapters, 4 Modules, ~25.5 Hours + 3h Capstone)

### Module 1: System Architecture, Shell Execution & Filesystem Model (`lin-m1-foundations`)
1. **`lin-01-kernel-userspace-wsl2`** (Order 1, Week 1, 120 min, prereqs: `[]`)  
   *What Linux Is: Kernel, Userspace, Distributions, and WSL2* — Kernel/userspace boundary, syscalls, `/proc` & `/sys`, distributions, and WSL2 utility VM + shared-kernel namespaces.
2. **`lin-02-shell-execution-quoting`** (Order 2, Week 1, 130 min, prereqs: `["lin-01-kernel-userspace-wsl2"]`)  
   *Shells, Terminals, Quoting, and Command Execution* — Terminal/PTY/shell distinction, quoting, Bash 5.2's 5-stage expansion order (explicitly naming process substitution in stage 2 while deferring `< <(...)` syntax/exercises to `lin-04`), POSIX vs. Bash command search precedence, `/bin/sh` (`dash`) vs. `bash`.
3. **`lin-03-filesystem-inodes-mounts`** (Order 3, Week 2, 135 min, prereqs: `["lin-01-kernel-userspace-wsl2", "lin-02-shell-execution-quoting"]`)  
   *Filesystem Hierarchy, Inodes, Links, and Mounts* — FHS 3.0 vs. Ubuntu `/usr`-merge, directory entries vs. inodes vs. open file descriptions vs. file descriptors (`EXP-13`), hard links vs. symlinks, VFS mounts (`ext4` vs. `tmpfs` vs. `/mnt/c` `DrvFs` / `9p` `EXP-15`).

### Module 2: Streams, Security & Process Control (`lin-m2-streams-security-processes`)
4. **`lin-04-streams-redirection-pipelines`** (Order 4, Week 2, 125 min, prereqs: `["lin-02-shell-execution-quoting", "lin-03-filesystem-inodes-mounts"]`)  
   *Standard Streams, File Descriptors, Redirection, and Pipelines* — FD 0/1/2, redirection evaluation order, pipes, pipeline subshells vs. `< <(...)` & `lastpipe` (`EXP-16`, scoped to non-interactive scripts where job control is off by default, with a forward pointer to `set +m`/`set -m` in `lin-06`), and core text filters (`grep`, `sed`, `awk`, `sort`, `uniq`).
5. **`lin-05-permissions-ownership-security`** (Order 5, Week 3, 130 min, prereqs: `["lin-03-filesystem-inodes-mounts"]`)  
   *Users, Groups, Permissions, Capabilities, and Security Boundaries* — `credentials(7)`, DAC `rwx` (files vs. directories), SUID/SGID/sticky bit (with privileged exemption), `umask`, `capabilities(7)`, `sudo`, AppArmor (bare-metal Ubuntu vs. WSL2 `enabled=N`), and `DrvFs` / `9p` `metadata` (`EXP-08`).
6. **`lin-06-processes-signals-job-control`** (Order 6, Week 3, 130 min, prereqs: `["lin-01-kernel-userspace-wsl2", "lin-04-streams-redirection-pipelines"]`)  
   *Processes, Signals, Process Groups, and Job Control* — `fork(2)`/`execve(2)`/`wait(2)`, process states (`R`, `S`, `D`, `T`, `Z`), zombies vs. orphans, `signal(7)` (`SIGTERM` vs. `SIGKILL`), PGIDs, sessions, and PTY job control (`^Z`, `jobs -l`, `bg`, `fg`, `SIGTTIN`, `EXP-14`).

### Module 3: Automation, Packages & Service Management (`lin-m3-automation-admin`)
7. **`lin-07-environment-bash-scripting`** (Order 7, Week 4, 135 min, prereqs: `["lin-02-shell-execution-quoting", "lin-04-streams-redirection-pipelines", "lin-06-processes-signals-job-control"]`)  
   *Environment Variables, Startup Files, and Reliable Bash Scripting* — Env vs. shell vars, `PATH`, login/interactive startup files, `[[ ]]` vs. `[ ]`, `set -euo pipefail` caveats (`dash` `pipefail` failure `EXP-02`), functions, and `trap` cleanup.
8. **`lin-08-packages-apt-dpkg`** (Order 8, Week 4, 115 min, prereqs: `["lin-03-filesystem-inodes-mounts", "lin-05-permissions-ownership-security"]`)  
   *Software Installation and Package Management on Ubuntu/Debian* — `dpkg(1)` vs. `apt-get(8)` vs. `apt(8)` (`SCRIPT USAGE`), DEB822 `ubuntu.sources` vs. legacy `.list`, `apt-key` deprecation, `Signed-By` trust boundaries, conceptual Snap vs. APT packaging tradeoffs (deferring `snapd` `systemd` service activation to `lin-09`).
9. **`lin-09-systemd-services-logs`** (Order 9, Week 5, 130 min, prereqs: `["lin-05-permissions-ownership-security", "lin-06-processes-signals-job-control", "lin-08-packages-apt-dpkg"]`)  
   *systemd, Service Lifecycle, cgroups v2, and Journald* — PID 1 init (systemd vs. non-systemd Linux), unit files (`[Unit]`, `[Service]`, `[Install]`), `systemctl` (`enable` vs. `start`, drop-ins), `journalctl`, cgroup v2 (`EXP-05`), and WSL2 `[boot] systemd=true`.

### Module 4: Networking, Remote Access & Integrated Workflows (`lin-m4-networking-workflows`)
10. **`lin-10-networking-diagnostics`** (Order 10, Week 5, 130 min, prereqs: `["lin-06-processes-signals-job-control", "lin-09-systemd-services-logs"]`)  
    *Linux Networking Fundamentals and Diagnostics* — Interfaces, IP/CIDR, routing, TCP/UDP sockets, `ip addr`/`ip route`, `ss -tulnp` (and unprivileged `-p` visibility `EXP-11`), DNS (`resolv.conf`, `systemd-resolved` vs. WSL2 `10.255.255.254`), Netplan vs. WSL2.
11. **`lin-11-ssh-remote-workflows`** (Order 11, Week 6, 120 min, prereqs: `["lin-05-permissions-ownership-security", "lin-10-networking-diagnostics"]`)  
    *SSH, Key Authentication, and Secure Remote Workflows* — `ed25519` keys, `known_hosts`, `~/.ssh` permission invariants (`700`/`600`), `ssh_config`, port forwarding, and `scp`/`rsync`.
12. **`lin-12-wsl2-troubleshooting-workflows`** (Order 12, Week 6, 130 min, prereqs: `["lin-07-environment-bash-scripting", "lin-09-systemd-services-logs", "lin-10-networking-diagnostics", "lin-11-ssh-remote-workflows"]`)  
    *WSL2 Engineering Workflows and Systematic Troubleshooting* — `.wslconfig` vs. `/etc/wsl.conf`, `wsl --shutdown`, `ext4.vhdx` vs. `/mnt/c` (`EXP-15`), Windows build identification, and end-to-end diagnostic playbooks.

**Total Chapter Time:** `1,530` minutes (`25.5` hours) across 12 chapters (`book.json` `estimatedHours: 25.5`), plus `180` minutes (`3.0` hours) Capstone Project (`28.5` hours total including capstone).

---

## 5. Practical Learning Strategy & Safety Classification

Every lab explicitly declares its execution boundary:
1. **Browser Sandbox (`wsl-local` / `declarative` / `network-sim`):** Python-based state models (e.g., expansion tracer, permission evaluator, inode/FD table simulator, socket state inspector) explicitly labeled as *simulations*—never claiming to modify the learner's real OS.
2. **Actual WSL2 Ubuntu 24.04 Labs (`localGuide`):** Disposable `/tmp/englab-*` or `$HOME/englab-*` commands (`EXP-01`–`EXP-16` grounded), always ending with `rm -rf` cleanup.
3. **WSL2-Specific Labs:** Explicitly tagged as WSL2 (`wsl --version`, `/etc/wsl.conf`, `findmnt` `/mnt/c` `EXP-08`, `EXP-15`).
4. **Bare-Metal / VM Ubuntu-Only Topics:** AppArmor enforcement (`aa-status`) and Netplan YAML (`/etc/netplan/*.yaml`) are taught with explicit callouts that default WSL2 leaves AppArmor disabled and `/etc/netplan` empty.
5. **Safety Rules:** Never instruct `rm -rf /`, `chmod 777` as a fix, `kill -9` as a routine stop, or `apt-key add`.

---

## 6. Assessment & Mastery Progression

- **Practice (`practice[]`):** 3–4 active exercises per chapter mixing `predict-output`, `mcq`/`multiple-select`, `fill-code`, `debugging`, `ordering`, and `matching`, with 3-stage progressive `hints[]` and post-attempt `explanation`.
- **Assessment (`assessment.questions[]` + `masteryChallenge`):** Every chapter ends with reasoning/diagnostic questions plus an independent `masteryChallenge` using schema-supported verification (`code-challenge` with a Pyodide `pythonTestHarness` state/parser/validator model, `predict-output`, `fill-code`, `debugging`, or `practical-challenge` with `checklistCriteria` and `localCommands` for local WSL2 verification), mapped to `learningObjectives[].assessedBy`.

---

## 7. Capstone Project (`projects/lin-capstone-service-diag.json`)

- **Scenario & Role:** Junior Infrastructure Engineer onboarding a Python worker/HTTP service onto an Ubuntu 24.04 host (`systemd` enabled in WSL2 or Linux VM).
- **Milestones:** (1) Provision dedicated workspace under `ext4` (`~/services/`), not `/mnt/c`; (2) Configure least-privilege permissions (`750`/`640`) and `systemd` service unit with `journald` logging; (3) Write a Bash health-check script (`#!/usr/bin/env bash`, `set -euo pipefail`, `trap` cleanup, `ss` + `systemctl` + `df` checks); (4) Triage 3 injected faults (bad `PATH`/shebang, permission denied on config, port conflict / deleted-open log FD).
- **Acceptance Criteria:** Service `active (running)`, `journalctl -u` clean, health-check exits `0` on healthy state and non-zero with diagnostic message on fault, zero `chmod 777` or `kill -9` shortcuts.
- **Environment Honesty:** Requires Ubuntu 24.04 with `systemd` active (WSL2 `[boot] systemd=true` or Linux VM); SSH milestone is optional/local loopback if `openssh-server` is not installed.
- **Estimated Time:** `180` minutes (`3.0` hours).
