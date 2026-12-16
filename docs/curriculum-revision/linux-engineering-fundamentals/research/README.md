# Linux Engineering Fundamentals — Academic Research Evidence Register

This directory contains the primary-source and empirically validated academic research baseline for the **Linux Engineering Fundamentals** Engineering Lab curriculum. It is a **research-only** artifact intended for handoff to `curriculum-architect` and `pedagogical-reviewer`.

## Target Environment & Version Baseline

| Component | Baseline Version / Scope | Source / Observation |
| :--- | :--- | :--- |
| **Standards Baseline** | POSIX.1-2024 (IEEE Std 1003.1-2024 / Issue 8), FHS 3.0 | Open Group Base Specifications Issue 8; Linux Foundation FHS 3.0 |
| **Distribution (Observed)** | Ubuntu 24.04.5 LTS (Noble Numbat) | `/etc/os-release` in WSL2 `Ubuntu-24.04` (2026-12-15) |
| **Linux Kernel** | v6.8 (Ubuntu 24.04 GA) / `6.18.33.2-microsoft-standard-WSL2` (observed) | Ubuntu 24.04 release baseline; `uname -a` in WSL2 (2026-12-15) |
| **Shells (Observed)** | GNU Bash `5.2.21-2ubuntu4`; `dash 0.5.12-6ubuntu5` (`/bin/sh -> /usr/bin/dash`) | `dpkg-query` & `readlink -f /bin/sh` (2026-12-15) |
| **Package Tools (Observed)** | `apt 2.8.3`, `dpkg 1.22.6ubuntu6.6`, `sudo 1.9.15p5-3ubuntu5.24.04.2` | `dpkg-query` (2026-12-15) |
| **Service Manager (Observed)** | `systemd 255.4-1ubuntu8.17` (PID 1 `/sbin/init`) | `dpkg-query` & `ps -p 1` (2026-12-15) |
| **WSL2 & Windows Host (Observed)** | WSL `2.7.14.0`, WSLg `1.0.73.2`, Windows `DisplayVersion 26H2`, `CurrentBuild 26300`, `UBR 10253` (`ProductName` registry key: `Windows 10 Home Single Language`) | `wsl --version` & `HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion` (2026-12-15) |

## Source Hierarchy

1. **Official standards and specifications:** POSIX.1-2024 (IEEE Std 1003.1-2024), Filesystem Hierarchy Standard (FHS 3.0).
2. **Linux kernel documentation:** `kernel.org/doc/html/latest/`.
3. **Linux man-pages:** `man7.org/linux/man-pages/`.
4. **GNU documentation:** GNU Bash Reference Manual (`gnu.org/software/bash/manual/`).
5. **Official Ubuntu documentation & manpages:** `ubuntu.com`, `manpages.ubuntu.com`, and installed Ubuntu 24.04.5 manpages.
6. **Official systemd documentation:** `freedesktop.org/software/systemd/man/`.
7. **Official Microsoft WSL documentation:** `learn.microsoft.com/en-us/windows/wsl/`.

## Evidence Classification System

Every important technical claim in this register is assigned one or more of the following classifications:

- **A. Primary-source verified:** Supported by an authoritative primary source with a precise section, manual page, or specification clause citation.
- **B. Locally observed:** Tested in the actual Ubuntu 24.04.5 WSL2 environment (or Windows host) on 2026-12-15, with exact command and relevant output recorded.
- **C. Independently corroborated:** Supported by multiple credible sources, not directly tested locally.
- **D. Inferred:** Reasoned interpretation of documented behavior (reasoning and limitations stated explicitly).
- **E. Unverified:** Needs further research or empirical testing before being taught as fact.
- **F. Environment-dependent:** Behavior changes according to distribution, kernel, configuration, filesystem, shell, or other environmental factors (conditions stated explicitly).

## Directory Index

### Subject Research Files
1. [01-kernel-and-userspace.md](./01-kernel-and-userspace.md)
2. [02-filesystem-hierarchy-and-concepts.md](./02-filesystem-hierarchy-and-concepts.md)
3. [03-bash-shell-semantics.md](./03-bash-shell-semantics.md)
4. [04-permissions-ownership-and-security.md](./04-permissions-ownership-and-security.md)
5. [05-processes-signals-and-job-control.md](./05-processes-signals-and-job-control.md)
6. [06-package-management-ubuntu-debian.md](./06-package-management-ubuntu-debian.md)
7. [07-systemd-and-service-management.md](./07-systemd-and-service-management.md)
8. [08-networking-and-diagnostics.md](./08-networking-and-diagnostics.md)
9. [09-wsl2-architecture-and-workflows.md](./09-wsl2-architecture-and-workflows.md)

### Audit, Verification & Governance Files
- [EVIDENCE_REGISTER.md](./EVIDENCE_REGISTER.md) — Consolidated index of all classified claims across all 9 subjects
- [CORRECTIONS_AND_VERIFICATION.md](./CORRECTIONS_AND_VERIFICATION.md) — Log of all substantive corrections, empirical tests, and remaining unresolved questions
- [PRACTICAL_EXPERIMENTS.md](./PRACTICAL_EXPERIMENTS.md) — Empirical verification log (completed, pending, and approval-required experiments)
- [RESEARCH_QUALITY_ASSESSMENT.md](./RESEARCH_QUALITY_ASSESSMENT.md) — Independent readiness assessment for curriculum architecture
