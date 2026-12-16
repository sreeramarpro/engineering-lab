# Chapter Specifications — Linux Engineering Fundamentals (Chapters 7–12 & Capstone)

**Book ID:** `linux` | **Slug:** `linux-fundamentals` | **Lifecycle:** `draft` (`pending_human_review`)  
**Part 2 (Modules 3–4, Chapters 7–12 & Capstone)** — See [CHAPTER_SPECIFICATIONS.md](./CHAPTER_SPECIFICATIONS.md) for Chapters 1–6.

---

## Chapter 7: `lin-07-environment-bash-scripting`
- **Slug:** `environment-and-bash-scripting` | **Module:** `lin-m3-automation-admin` (*Automation, Packages & Service Management*)
- **Order / Week / Est. Minutes:** `7` / `4` / `135` min
- **Prerequisites:** `["lin-02-shell-execution-quoting", "lin-04-streams-redirection-pipelines", "lin-06-processes-signals-job-control"]` | **Prerequisite Concepts:** Quoting, expansion order, subshells, signals & `trap`
- **Related Chapters:** `lin-09-systemd-services-logs`, `lin-12-wsl2-troubleshooting-workflows`
- **Purpose:** Write reliable, defensive Bash 5.2 scripts by understanding environment inheritance, startup files, `[[ ]]` vs. `[ ]`, `set -euo pipefail` caveats, and `trap` cleanup.
- **Learning Objectives:**
  - `lin07-obj-1` (`understand`): Distinguish shell variables from exported environment variables (`PATH` lookup, child inheritance) and login vs. interactive startup files. -> `lin07-p1`, `lin07-q1`
  - `lin07-obj-2` (`apply`): Choose `[[ ... ]]` over `[ ... ]` appropriately in Bash scripts and avoid `set -euo pipefail` traps (including `dash` rejecting `pipefail` `SH-06`, `EXP-02`). -> `lin07-p2`, `lin07-q2`, `lin07-mastery`
  - `lin07-obj-3` (`create`): Write a defensive Bash script using `#!/usr/bin/env bash`, quoted expansions, functions with `local`, and `trap ... EXIT` temp-dir cleanup. -> `lin07-p3`, `lin07-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) `execve` passes `environ` array to child processes (`export` promotes shell var to `environ`) -> (2) Login vs. non-login startup file chain (`/etc/profile`, `~/.profile`, `~/.bashrc`) -> (3) `set -euo pipefail` evaluation rules and `errexit` suppression inside conditionals -> (4) `trap ... EXIT` deterministic cleanup.
  - `misconceptions`: (1) `set -e` catches all errors -> Suppressed in `if`/`while`/`&&`/`||`; (2) `#!/bin/sh` supports `set -o pipefail` because POSIX.1-2024 standardized it -> `dash 0.5.12` on Ubuntu 24.04.5 rejects it (`EXP-02`); (3) Child scripts can `export` vars back to the parent shell -> Impossible across process boundaries.
- **Visual & Assets:** `assets/diagrams/env-startup-inheritance.svg` (Shell vars vs. `environ` across `fork`/`execve` + startup file order).
- **Experiment (`runtime: "wsl-local"`):** Python script-linting/exit-status simulator + `localGuide` (`env`, `export`, `sh -c 'set -o pipefail'` vs `bash` `EXP-02`, `trap` `mktemp -d` cleanup).
- **Practical Application:** DevOps / CI Engineer (writing reliable build/deploy scripts), Backend Engineer (debugging `PATH` and `env` mismatches).
- **Practice & Assessment:** 3 practice items (`predict-output`, `debugging`, `fill-code`) + 3 troubleshooting items (`pipefail` under `/bin/sh`, `PATH` changes not persisting, unquoted `$var` in `[ ]`) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` validating Bash script portability & `errexit`/`pipefail` predictions).
- **References:** GNU Bash Manual (`3.7`, `4.3.1`, `6.2`, `6.4`), POSIX.1-2024 Issue 8, `EXP-02`.

---

## Chapter 8: `lin-08-packages-apt-dpkg`
- **Slug:** `package-management-apt-dpkg` | **Module:** `lin-m3-automation-admin`
- **Order / Week / Est. Minutes:** `8` / `4` / `115` min
- **Prerequisites:** `["lin-03-filesystem-inodes-mounts", "lin-05-permissions-ownership-security"]` | **Prerequisite Concepts:** Filesystem hierarchy, `root`/`sudo` permissions
- **Related Chapters:** `lin-09-systemd-services-logs`
- **Purpose:** Manage software safely on Ubuntu/Debian by understanding `dpkg(1)`, `apt-get(8)` vs. `apt(8)`, DEB822 `ubuntu.sources` alongside legacy `.list` support, and `Signed-By` repository trust boundaries.
- **Learning Objectives:**
  - `lin08-obj-1` (`understand`): Distinguish `dpkg(1)` (local `.deb` state) from `apt-get(8)` (script-stable resolver) and `apt(8)` (interactive CLI, `SCRIPT USAGE` warning) (`PKG-01`, `PKG-02`). -> `lin08-p1`, `lin08-q1`
  - `lin08-obj-2` (`apply`): Read DEB822 `.sources` stanzas (`/etc/apt/sources.list.d/ubuntu.sources`), recognize that legacy `.list` files remain usable, and explain why `Signed-By` isolates repository trust vs. deprecated `apt-key` (`PKG-03`, `PKG-04`, `EXP-09`). -> `lin08-p2`, `lin08-q2`, `lin08-mastery`
  - `lin08-obj-3` (`evaluate`): Compare `.deb`/APT packaging with Snap conceptually (confinement/updates, noting `snapd` requires `systemd` covered in `lin-09`). -> `lin08-p3`, `lin08-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) `apt-get update` fetches signed `InRelease` metadata verified against `Signed-By` keyring -> (2) Dependency solver builds install/upgrade plan -> (3) `dpkg` unpacks `.deb` files into FHS paths, runs maintainer scripts, and updates `/var/lib/dpkg/status`.
  - `misconceptions`: (1) Legacy `.list` files no longer work on Ubuntu 24.04 -> Both `.sources` and `.list` are supported (`sources.list(5)`); (2) `apt` is safe for Dockerfiles/CI scripts -> `man 8 apt` warns output is not script-stable; (3) `apt-key add` only trusts one repo -> Global keyring trusts the key for *all* repos.
- **Visual & Assets:** `assets/diagrams/apt-dpkg-trust.svg` (Repository `InRelease` + `Signed-By` -> `apt-get` solver -> `dpkg` unpack/state).
- **Experiment (`runtime: "wsl-local"`):** Python DEB822 stanza validator & trust-boundary analyzer + `localGuide` (`cat /etc/apt/sources.list.d/ubuntu.sources`, `apt-cache policy bash`, `dpkg -S /bin/bash`, `dpkg -L bash`).
- **Practical Application:** Platform / Build Engineer (writing reproducible container builds with `apt-get` and scoped `Signed-By` keys).
- **Practice & Assessment:** 3 practice items (`mcq`, `debugging`, `matching`) + 2 troubleshooting items (stale index `404` from skipping `apt-get update`, `apt-key` deprecation warning) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` validating DEB822 `.sources` stanzas and `Signed-By` trust isolation).
- **References:** `apt(8)`, `apt-get(8)`, `dpkg(1)`, `sources.list(5)`, `EXP-09`.

---

## Chapter 9: `lin-09-systemd-services-logs`
- **Slug:** `systemd-services-and-logs` | **Module:** `lin-m3-automation-admin`
- **Order / Week / Est. Minutes:** `9` / `5` / `130` min
- **Prerequisites:** `["lin-05-permissions-ownership-security", "lin-06-processes-signals-job-control", "lin-08-packages-apt-dpkg"]` | **Prerequisite Concepts:** Permissions, processes/signals, package-installed unit files
- **Related Chapters:** `lin-10-networking-diagnostics`, `lin-12-wsl2-troubleshooting-workflows`
- **Purpose:** Operate and troubleshoot background services using `systemd` (noting it is common on Ubuntu/Linux but not universal), unit files, `systemctl`, `journalctl`, cgroups v2, and WSL2 `[boot] systemd=true`.
- **Learning Objectives:**
  - `lin09-obj-1` (`understand`): Explain PID 1's role, unit precedence (`/etc/systemd/system` overrides `/usr/lib/systemd/system`), and why `systemd` is not universal across all Linux environments (e.g., Alpine/containers/WSL2 without `systemd=true`) (`SYS-01`, `SYS-03`). -> `lin09-p1`, `lin09-q1`
  - `lin09-obj-2` (`apply`): Distinguish `systemctl enable` from `start`, use `systemctl status`/`cat`, and inspect unit logs with `journalctl` (`SYS-02`). -> `lin09-p2`, `lin09-q2`, `lin09-mastery`
  - `lin09-obj-3` (`analyze`): Connect `systemd` slices/scopes to cgroups v2 (`0::/init.scope`) and verify WSL2 `systemd` activation (`EXP-05`, `EXP-10`). -> `lin09-p3`, `lin09-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) PID 1 parses unit hierarchy (`/etc/systemd/system` > `/run/systemd/system` > `/usr/lib/systemd/system`) -> (2) Resolves `After=`/`Requires=`/`Wants=` ordering -> (3) Spawns service into dedicated cgroup v2 slice & tracks main PID -> (4) Captures stdout/stderr into `systemd-journald`.
  - `misconceptions`: (1) `systemctl enable` starts the service now -> Only creates target symlinks unless `--now` is passed; (2) Edit `/usr/lib/systemd/system/*.service` directly -> Overwritten on package upgrade; (3) Every Linux system runs `systemd` -> Alpine, many containers, and WSL2 without `systemd=true` do not.
- **Visual & Assets:** `assets/diagrams/systemd-unit-cgroups.svg` (Unit precedence + `systemd` PID 1 -> cgroup v2 slices -> `journald`).
- **Experiment (`runtime: "wsl-local"`):** Python INI unit-file & precedence validator + `localGuide` (`ps -p 1 -o comm=`, `systemctl is-system-running`, `systemctl status`, `journalctl -n 20`).
- **Practical Application:** SRE / Backend Engineer (deploying supervised services, reading `journalctl` crash logs).
- **Practice & Assessment:** 3 practice items (`mcq`, `predict-output`, `debugging`) + 2 troubleshooting items (forgetting `systemctl daemon-reload` after unit edit, `enable` without `start`) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` resolving unit precedence and diagnosing broken `.service` definitions).
- **References:** `systemd.unit(5)`, `systemd.service(5)`, `systemctl(1)`, `journalctl(1)`, Microsoft Learn WSL systemd, `EXP-05`, `EXP-10`.

---

## Chapter 10: `lin-10-networking-diagnostics`
- **Slug:** `networking-and-diagnostics` | **Module:** `lin-m4-networking-workflows` (*Networking, Remote Access & Integrated Workflows*)
- **Order / Week / Est. Minutes:** `10` / `5` / `130` min
- **Prerequisites:** `["lin-06-processes-signals-job-control", "lin-09-systemd-services-logs"]` | **Prerequisite Concepts:** Processes/PIDs, `systemd` services
- **Related Chapters:** `lin-11-ssh-remote-workflows`, `lin-12-wsl2-troubleshooting-workflows`
- **Purpose:** Diagnose Linux interfaces, routes, listening sockets, and DNS resolution using `ip`, `ss`, and `resolvectl`, understanding unprivileged `ss -p` limits and WSL2 vs. bare-metal Ubuntu DNS/Netplan differences.
- **Learning Objectives:**
  - `lin10-obj-1` (`apply`): Inspect interfaces, CIDR addresses, and routing tables with `ip addr` and `ip route` (`NET-01`). -> `lin10-p1`, `lin10-q1`
  - `lin10-obj-2` (`analyze`): Interpret `ss -tulnp` socket states and explain why unprivileged `ss -p` hides root-owned socket PIDs (`NET-02`, `EXP-11`). -> `lin10-p2`, `lin10-q2`, `lin10-mastery`
  - `lin10-obj-3` (`analyze`): Contrast bare-metal Ubuntu Netplan + `systemd-resolved` (`127.0.0.53`) with WSL2's empty `/etc/netplan`, `/mnt/wsl/resolv.conf` (`10.255.255.254`), and NAT vs. mirrored modes (`NET-03`, `NET-04`, `EXP-11`). -> `lin10-p3`, `lin10-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) `ip` queries kernel netlink for L2/L3 interfaces & route table -> (2) `ss` dumps kernel TCP/UDP socket states (`LISTEN` vs. `UNCONN` vs. `ESTABLISHED`) -> (3) Resolver reads `/etc/resolv.conf` (`127.0.0.53` on bare-metal `systemd-resolved` vs. `/mnt/wsl/resolv.conf` `10.255.255.254` on WSL2).
  - `misconceptions`: (1) Blank `Process` in `ss -tulnp` means a hidden rootkit -> Unprivileged callers cannot read other users' socket PIDs (`EXP-11`); (2) Every Ubuntu 24.04 system uses `/etc/netplan/*.yaml` + `127.0.0.53` in `/etc/resolv.conf` -> WSL2 uses empty `/etc/netplan` and `resolv.conf mode: foreign` (`EXP-11`).
- **Visual & Assets:** `assets/diagrams/linux-network-wsl2-dns.svg` (Socket/Route stack + Bare-metal `systemd-resolved` vs. WSL2 `/mnt/wsl/resolv.conf`).
- **Experiment (`runtime: "network-sim"`):** Python socket/route/DNS diagnostic analyzer + `localGuide` (`ip -br addr`, `ip route`, `ss -tulnp`, `ls -l /etc/resolv.conf`, `resolvectl status` [noted: requires `systemd=true` and reports `foreign` mode on WSL2]).
- **Practical Application:** Backend / Infrastructure Engineer (debugging "address already in use" and DNS resolution failures).
- **Practice & Assessment:** 3 practice items (`predict-output`, `mcq`, `debugging`) + 2 troubleshooting items (blank `ss -p` column, `127.0.0.1` vs `0.0.0.0` bind unreachable from host) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` parsing `ip route` + `ss` output to diagnose bind/route/DNS faults).
- **References:** `ip(8)`, `ip-route(8)`, `ss(8)`, `resolv.conf(5)`, `EXP-11`.

---

## Chapter 11: `lin-11-ssh-remote-workflows`
- **Slug:** `ssh-and-remote-workflows` | **Module:** `lin-m4-networking-workflows`
- **Order / Week / Est. Minutes:** `11` / `6` / `120` min
- **Prerequisites:** `["lin-05-permissions-ownership-security", "lin-10-networking-diagnostics"]` | **Prerequisite Concepts:** File permissions (`700`/`600`), TCP ports & sockets
- **Related Chapters:** `lin-12-wsl2-troubleshooting-workflows`
- **Purpose:** Establish secure, repeatable remote workflows using SSH key pairs, `known_hosts` host-key verification, strict `~/.ssh` permissions, `~/.ssh/config`, port forwarding, and `rsync`.
- **Learning Objectives:**
  - `lin11-obj-1` (`understand`): Explain public-key authentication (`ed25519`) vs. host-key verification (`known_hosts`) and why `StrictHostKeyChecking` prevents MITM attacks. -> `lin11-p1`, `lin11-q1`
  - `lin11-obj-2` (`apply`): Diagnose SSH permission failures (`~/.ssh` `700`, private key `600`, `authorized_keys` `600`) and configure `~/.ssh/config` host aliases. -> `lin11-p2`, `lin11-q2`, `lin11-mastery`
  - `lin11-obj-3` (`apply`): Use local port forwarding (`ssh -L`) and `scp`/`rsync` safely for remote debugging and file sync. -> `lin11-p3`, `lin11-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) TCP handshake to port 22 & server host-key verification against `~/.ssh/known_hosts` -> (2) Client proves possession of private key via signature challenge -> (3) `sshd` checks `StrictModes` permissions on `~/.ssh` & `authorized_keys` -> (4) Encrypted channel multiplexes shell or `-L` port forwarding.
  - `misconceptions`: (1) `known_hosts` authenticates the user -> Authenticates the *server*; (2) SSH key permissions don't matter if the key has a passphrase -> `ssh` refuses `0644` private keys (`UNPROTECTED PRIVATE KEY FILE`), which also breaks keys stored on `/mnt/c` without `metadata`.
- **Visual & Assets:** `assets/diagrams/ssh-handshake-tunnel.svg` (Host key vs. User key verification + `ssh -L` local tunnel).
- **Experiment (`runtime: "wsl-local"`):** Python `ssh_config` & `~/.ssh` permission auditor + `localGuide` (`ssh-keygen -t ed25519` into disposable `/tmp` key, `chmod 700`/`600`, `ssh -G`).
- **Practical Application:** Cloud / Backend Engineer (accessing remote servers and forwarding internal DB/service ports securely).
- **Practice & Assessment:** 3 practice items (`mcq`, `debugging`, `fill-code`) + 2 troubleshooting items (`UNPROTECTED PRIVATE KEY FILE`, `REMOTE HOST IDENTIFICATION HAS CHANGED`) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` auditing `~/.ssh` permissions and `ssh_config` resolution).
- **References:** OpenSSH `ssh(1)`, `ssh_config(5)`, `sshd(8)`.

---

## Chapter 12: `lin-12-wsl2-troubleshooting-workflows`
- **Slug:** `wsl2-workflows-and-troubleshooting` | **Module:** `lin-m4-networking-workflows`
- **Order / Week / Est. Minutes:** `12` / `6` / `130` min
- **Prerequisites:** `["lin-07-environment-bash-scripting", "lin-09-systemd-services-logs", "lin-10-networking-diagnostics", "lin-11-ssh-remote-workflows"]` | **Prerequisite Concepts:** Bash scripting, `systemd`/`journald`, `ip`/`ss`/DNS, SSH
- **Related Chapters:** `lin-01-kernel-userspace-wsl2`, `lin-03-filesystem-inodes-mounts`
- **Purpose:** Integrate WSL2 configuration (`.wslconfig` vs. `/etc/wsl.conf`, `wsl --shutdown`, `ext4.vhdx` vs. `/mnt/c`) with systematic incident troubleshooting across filesystems, permissions, services, and networking.
- **Learning Objectives:**
  - `lin12-obj-1` (`apply`): Configure global `.wslconfig` vs. per-distro `/etc/wsl.conf`, apply changes via `wsl --shutdown`, and identify Windows host build numbers without relying on `10.0` / `ProductName` (`WSL-02`, `WSL-03`, `WSL-06`). -> `lin12-p1`, `lin12-q1`
  - `lin12-obj-2` (`evaluate`): Choose `ext4` (`$HOME`) over `/mnt/c` (`DrvFs`/`9p`) for small-file developer workloads based on empirical `EXP-15` measurements and `ext4.vhdx` behavior (`WSL-04`, `WSL-05`). -> `lin12-p2`, `lin12-q2`
  - `lin12-obj-3` (`analyze`): Execute a structured Linux triage playbook (symptom -> layer isolation -> logs/syscalls/sockets/FDs -> minimal fix) across multi-layer failures. -> `lin12-p3`, `lin12-q3`, `lin12-mastery`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) Global Windows `%UserProfile%\.wslconfig` (VM RAM/CPU/networkingMode) vs. distro `/etc/wsl.conf` (`systemd`, `automount`, `user`) -> (2) VM lifecycle (`wsl --shutdown` / ~8s idle) -> (3) Dynamic `ext4.vhdx` expansion -> (4) 4-layer triage: Disk/Inodes -> Permissions/Credentials -> Process/systemd/Journal -> Sockets/DNS.
  - `misconceptions`: (1) New terminal tab reloads `/etc/wsl.conf` -> Utility VM stays alive until `wsl --shutdown`; (2) `10.0` / `ProductName` identifies Windows 10 -> Build `26300` (`26H2`) still reports `10.0` / `Windows 10` in registry (`EXP-12`).
- **Visual & Assets:** `assets/diagrams/wsl2-config-triage.svg` (Windows `.wslconfig` vs. Linux `/etc/wsl.conf` + 4-layer Linux triage tree).
- **Experiment (`runtime: "wsl-local"`):** Python multi-layer incident triage simulator + `localGuide` (explicitly split: **Windows PowerShell:** `wsl --version`, `wsl -l -v`; **Linux WSL2 guest:** `cat /etc/wsl.conf`, `df -h`, `ss -tulnp`, `systemctl --failed`).
- **Practical Application:** Full-Stack / Infrastructure Engineer (optimizing WSL2 dev environments and triaging multi-layer production incidents).
- **Practice & Assessment:** 3 practice items (`debugging`, `mcq`, `ordering`) + 2 troubleshooting items (`/etc/wsl.conf` ignored until `wsl --shutdown`, multi-layer service startup failure) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` triaging multi-layer incident bundles).
- **References:** Microsoft Learn WSL Docs (`wsl-config`, `comparing-wsl`), `EXP-08`, `EXP-12`, `EXP-15`.

---

## Capstone Specification: `lin-capstone-service-diag`
- **File:** `projects/lin-capstone-service-diag.json`
- **Estimated Time:** `180` minutes (`3.0` hours)
- **Scenario:** Deploy and triage a Python status service on Ubuntu 24.04 (`ext4` workspace, `systemd` service unit, least-privilege permissions, Bash health-check script, and 3 injected faults: bad shebang/`PATH`, permission mismatch, and port conflict / deleted-open log FD).
- **Environment Honesty:** Requires Ubuntu 24.04 with `systemd` active (WSL2 `[boot] systemd=true` or Linux VM); SSH milestone is optional if `openssh-server` is not installed.
