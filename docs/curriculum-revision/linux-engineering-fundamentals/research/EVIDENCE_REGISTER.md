# Consolidated Evidence Register — Linux Engineering Fundamentals

**Evidence Classification Legend:**  
`A` = Primary-source verified | `B` = Locally observed (2026-12-15) | `C` = Independently corroborated | `D` = Inferred | `E` = Unverified | `F` = Environment-dependent

**Summary Counts:** `45` total claims (`A`: 40, `B`: 30, `C`: 0, `D`: 1, `E`: 0, `F`: 17; claims may carry multiple classifications).

| ID | Subject | Claim | Class | Primary Source | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| KRN-01 | 01. Kernel | Linux syscalls form the kernel-userspace ABI boundary. | **A** | `intro(2)`, `syscalls(2)` (`man7.org`) | Linux kernel | Verified. |
| KRN-02 | 01. Kernel | `/proc` exposes process/kernel state and `/proc/sys` tunables. | **A, B** | Kernel Docs `filesystems/proc.html`; `/proc/self/status`, `/proc/self/cgroup` | Linux `6.18.33.2-microsoft-standard-WSL2` | Verified. |
| KRN-03 | 01. Kernel | `sysfs` exports `kobject` device/driver hierarchies to userspace. | **A, B** | Kernel Docs `filesystems/sysfs.html`; `findmnt` `/sys` | Linux kernel | Verified. |
| KRN-04 | 01. Kernel | Namespaces wrap global resources for per-process isolation. | **A** | `namespaces(7)` (`man7.org`) | Linux kernel | Verified. |
| KRN-05 | 01. Kernel | Ubuntu 24.04.5 WSL2 uses unified cgroups v2 (`cgroup2fs`, `0::/init.scope`). | **A, B, F** | `cgroups(7)`; `stat -fc %T /sys/fs/cgroup`; `/proc/self/cgroup` | Ubuntu 24.04.5 WSL2 / `systemd 255.4` | Verified locally; older kernels/distros may use v1. |
| KRN-06 | 01. Kernel | Separating kernel mechanisms from userspace policy explains replaceable tooling. | **D** | Reasoned pedagogical framing | General Linux | Conceptual model, not a formal spec. |
| FS-01 | 02. Filesystem | FHS 3.0 defines the standard Linux directory hierarchy. | **A** | FHS 3.0 (`fhs-3.0.html`) | FHS 3.0 (2015) | Verified; modern distros apply `/usr`-merge. |
| FS-02 | 02. Filesystem | Inodes store metadata and data backing separate from directory entries; hard links share an inode, symlinks have their own; unlinked open files remain readable via open FD until closed. | **A, B** | `inode(7)`; EXP-06 (`/tmp` `ln`/`stat`); EXP-13 (`/proc/375/fd/3 (deleted)` read) | Linux / Ubuntu 24.04.5 | Verified on `ext4`/`tmpfs`. Hard links cannot cross filesystems. |
| FS-03 | 02. Filesystem | `mount(8)` builds a unified VFS tree; WSL2 mounts `/` (`ext4`), `/run` (`tmpfs`), `/mnt/c` (`9p`). | **A, B, F** | `mount(8)`; `findmnt` | WSL2 Ubuntu 24.04.5 | Verified; mount layout is WSL2-specific. |
| FS-04 | 02. Filesystem | `ext4(5)` supports journaling and extents; `/` uses `data=ordered`. | **A, B, F** | `ext4(5)`; `findmnt` `/` | `ext4` / WSL2 | Verified; `ext4`-specific, not universal. |
| FS-05 | 02. Filesystem | Ubuntu 24.04.5 implements `/usr`-merge (`/bin -> usr/bin`, `/sbin -> usr/sbin`, `/lib -> usr/lib`, `/lib64 -> usr/lib64`). | **B, F** | `ls -ld /bin /sbin /lib /lib64` | Ubuntu 24.04.5 LTS | Locally observed; diverges from unmerged FHS 3.0. |
| SH-01 | 03. Bash | Bash expands tokens in 5 stages: brace; simultaneous left-to-right pass (tilde, param, arith, cmdsub, procsub); word splitting; globbing; quote removal. | **A** | Bash Manual `3.5 Shell Expansions` | Bash 5.2 | Verified verbatim. |
| SH-02 | 03. Bash | Single quotes preserve all characters literally; `'` cannot appear inside `'...'`. | **A** | POSIX.1-2024 `2.2.2`; Bash Manual `3.1.2` | POSIX / Bash 5.2 | Verified. |
| SH-03 | 03. Bash | POSIX.1-2024 `2.9.1.4` searches: special built-in -> unspecified table -> function -> intrinsic -> `PATH`. | **A, B** | POSIX.1-2024 `2.9.1.4`; `bash --posix` & `dash` tests | POSIX.1-2024; `dash 0.5.12` | **Corrected** & verified verbatim. |
| SH-04 | 03. Bash | Bash default mode searches functions *before* all built-ins (even special built-ins). | **A, B, F** | `man bash` `COMMAND EXECUTION`; `bash -c 'eval() ...'` | Bash `5.2.21` | Verified locally; differs from POSIX default. |
| SH-05 | 03. Bash | `[[ ... ]]` suppresses word splitting and globbing on operands. | **A, F** | Bash Manual `6.4` | Bash 5.2 (not `sh`) | Verified. |
| SH-06 | 03. Bash | `set -o pipefail` is in POSIX.1-2024 & Bash 5.2, but **fails** in Ubuntu 24.04.5 `dash` (`/bin/sh`). | **A, B, F** | Bash Manual; `sh -c 'set -o pipefail'` (`rc=2`) | `dash 0.5.12-6ubuntu5` | **Corrected**; do not teach as `#!/bin/sh` portable on Ubuntu 24.04. |
| SH-07 | 03. Bash | Pipeline stages run in subshells by default, unlike `< <(...)`; `shopt -s lastpipe` runs the last stage in-shell only when job control is off (`set +m`). | **A, B, F** | `man bash` (`lastpipe`); EXP-04; EXP-16 (`$BASHPID` & `set +m` vs `set -m`) | Bash `5.2.21` | Verified locally (`lastpipe` disabled by default). |
| SEC-01 | 04. Security | Kernel evaluates real, effective, saved, and filesystem UIDs/GIDs + supplementary GIDs. | **A, B** | `credentials(7)`; `/proc/self/status` | Linux / Ubuntu 24.04.5 | Verified. |
| SEC-02 | 04. Security | Linux capabilities divide `UID 0` privileges per thread (`CapEff: 0` unprivileged). | **A, B** | `capabilities(7)`; `/proc/self/status` | Linux / Ubuntu 24.04.5 | Verified. |
| SEC-03 | 04. Security | Sticky bit (`1000`) restricts **unprivileged** deletion/renaming unless owning file or dir (privileged exempt). | **A** | `man 1 chmod` `RESTRICTED DELETION FLAG OR STICKY BIT` | GNU coreutils / Linux | Verified. |
| SEC-04 | 04. Security | AppArmor is Ubuntu's default MAC LSM on standard installs, **but is NOT active in WSL2** (`enabled=N`). | **A, B, F** | Ubuntu Docs; `/sys/module/apparmor/parameters/enabled`; `aa-status` | WSL2 `6.18.33.2` | **Corrected**; inactive in WSL2. |
| SEC-05 | 04. Security | Without `metadata`, `/mnt/c` (`9p`) ignores `chmod` (`stat` stayed `777` after `chmod 600`). | **A, B, F** | WSL Docs; `findmnt` `/mnt/c`; `stat`/`chmod` test | WSL2 `Ubuntu-24.04` | Verified locally. |
| PRC-01 | 05. Processes | `fork(2)` (COW on Linux), `execve(2)`, `wait(2)` govern process lifecycle. | **A** | `fork(2)`, `execve(2)`, `wait(2)` | Linux / POSIX | Verified. COW is Linux impl detail. |
| PRC-02 | 05. Processes | `signal(7)` / `signal-safety(7)`; `SIGTERM` is trappable, `SIGKILL` is not. | **A, B** | `signal(7)`; `trap` `SIGTERM` test | Linux / Bash `5.2.21` | Verified. |
| PRC-03 | 05. Processes | Bash associates each pipeline with a job sharing a PGID. | **A** | Bash Manual: Job Control | Bash 5.2 | Verified. |
| PRC-04 | 05. Processes | Foreground PGID gets keyboard signals (`^Z`/`^C`) & terminal I/O; background terminal reads trigger `SIGTTIN`. | **A, B** | Bash Manual: Job Control; EXP-14 (`/dev/pts/2` `^Z`, `bg`, `fg`, `cat &` `Stopped (tty input)`) | Bash 5.2 / POSIX | Verified locally on real PTY. |
| PRC-05 | 05. Processes | `ps -eo pid,ppid,pgid,sid,stat,comm` inspects hierarchy, PGIDs, SIDs, and states. | **B, F** | Local `ps` output | `procps-ng` / WSL2 | Locally observed. |
| PKG-01 | 06. Packages | `dpkg(1)` manages local `.deb` installation, removal, and state. | **A, B** | `dpkg(1)`; `dpkg 1.22.6ubuntu6.6` | Ubuntu 24.04.5 | Verified. |
| PKG-02 | 06. Packages | `apt(8)` output is not script-stable; prefer `apt-get(8)`/`apt-cache(8)` in scripts. | **A, B** | `man 8 apt` `SCRIPT USAGE` (`apt 2.8.3`) | Ubuntu 24.04.5 | Verified. |
| PKG-03 | 06. Packages | Ubuntu 24.04 defaults to DEB822 `ubuntu.sources`, while `.list` files remain supported. | **A, B, F** | `man 5 sources.list`; `/etc/apt/sources.list.d/ubuntu.sources` | Ubuntu 24.04.5 | **Corrected**; `.list` still usable. |
| PKG-04 | 06. Packages | `Signed-By` binds keyrings per stanza, isolating repository trust vs. deprecated `apt-key`. | **A, B** | `/etc/apt/sources.list.d/ubuntu.sources`; Ubuntu Docs | Ubuntu 24.04.5 | Verified. |
| SYS-01 | 07. systemd | `systemd.unit(5)` and `systemd.service(5)` define unit and service supervision config. | **A** | `systemd.unit(5)`, `systemd.service(5)` | systemd 255.4 | Verified. |
| SYS-02 | 07. systemd | `systemctl(1)` controls units; `journalctl(1)` queries `systemd-journald` logs. | **A** | `systemctl(1)`, `journalctl(1)` | systemd 255.4 | Verified. |
| SYS-03 | 07. systemd | Observed WSL2 `Ubuntu-24.04` runs `systemd 255.4-1ubuntu8.17` as PID 1 (`running`, `357 loaded`, `0 failed`). | **A, B, F** | WSL Docs; `/etc/wsl.conf`; `ps -p 1`; `systemctl status` | WSL2 Ubuntu 24.04.5 | Verified locally; requires `systemd=true`. |
| NET-01 | 08. Networking | `ip(8)`/`ip-route(8)` manage interfaces/routes (`eth0` `172.31.251.67/20` via `172.31.240.1`). | **A, B, F** | `ip(8)`, `ip-route(8)`; `ip -br addr`, `ip route` | `iproute2` / WSL2 | Verified. |
| NET-02 | 08. Networking | `ss -p` hides process ownership for other users' sockets when run unprivileged. | **A, B** | `ss(8)`; local Python socket vs `127.0.0.53:53` | `iproute2` / Ubuntu 24.04.5 | Verified locally. |
| NET-03 | 08. Networking | WSL2 Ubuntu 24.04.5 has empty `/etc/netplan`, `/etc/resolv.conf -> /mnt/wsl/resolv.conf` (`10.255.255.254`), `resolvectl` `foreign` mode. | **B, F** | `/etc/netplan`, `/etc/resolv.conf`, `resolvectl status`, `ss -tulnp` | WSL2 Ubuntu 24.04.5 | **Corrected**; DNS/Netplan is environment-dependent. |
| NET-04 | 08. Networking | WSL2 supports NAT (default) and `mirrored` networking modes via `.wslconfig`. | **A, B, F** | WSL Docs; `ip -br addr`; absent `.wslconfig` | WSL `2.7.14.0` | Verified for NAT; mirrored not tested. |
| WSL-01 | 09. WSL2 | WSL2 runs a Linux kernel in a utility VM with distros isolated in namespaces. | **A** | WSL Docs (`comparing-wsl`) | WSL2 | Verified. |
| WSL-02 | 09. WSL2 | `.wslconfig` is global (Windows); `/etc/wsl.conf` is per-distro (`systemd=true`, `default=ayith` observed). | **A, B** | WSL Docs (`wsl-config`); `/etc/wsl.conf` | WSL `2.7.14.0` | Verified. |
| WSL-03 | 09. WSL2 | `.wslconfig`/`wsl.conf` edits require VM restart (`wsl --shutdown` or ~8s idle). | **A** | WSL Docs (`wsl-config`) | WSL2 | Primary-source verified. |
| WSL-04 | 09. WSL2 | Linux `ext4` is faster than `/mnt/c` (`9p`) for small-file metadata I/O (`13.30–20.33 ms` vs `8877–11192 ms` for 1,000 files); `/mnt/c` lacks `metadata` locally. | **A, B, F** | WSL Docs; `findmnt`; EXP-08 (`chmod`); EXP-15 (1,000-file benchmark) | WSL `2.7.14.0` | Verified for small-file workload; do not generalize to all disk I/O. |
| WSL-05 | 09. WSL2 | `ext4.vhdx` grows dynamically and does not auto-shrink on file deletion. | **A** | WSL Docs | WSL2 | Primary-source verified. |
| WSL-06 | 09. WSL2 | Windows host is `DisplayVersion 26H2`, `CurrentBuild 26300`, `UBR 10253` (despite `ProductName` registry string). | **B** | Registry `CurrentVersion` | Windows host | Locally observed. |
