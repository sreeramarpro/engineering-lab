# Chapter Specifications — Linux Engineering Fundamentals (Chapters 1–6)

**Book ID:** `linux` | **Slug:** `linux-fundamentals` | **Lifecycle:** `draft` (`pending_human_review`)  
**Part 1 (Modules 1–2, Chapters 1–6)** — See [CHAPTER_SPECIFICATIONS_PART2.md](./CHAPTER_SPECIFICATIONS_PART2.md) for Chapters 7–12 and Capstone.

---

## Chapter 1: `lin-01-kernel-userspace-wsl2`
- **Slug:** `kernel-userspace-and-wsl2` | **Module:** `lin-m1-foundations` (*System Architecture, Shell Execution & Filesystem Model*)
- **Order / Week / Est. Minutes:** `1` / `1` / `120` min
- **Prerequisites:** `[]` | **Prerequisite Concepts:** Basic programming variables, files, typing commands
- **Related Chapters:** `lin-02-shell-execution-quoting`, `lin-03-filesystem-inodes-mounts`
- **Purpose (`shortDescription`):** Separate the Linux kernel from GNU/Ubuntu userspace, trace how programs cross the syscall boundary into `/proc` and `/sys`, and understand how WSL2 runs a real Linux kernel inside a Windows utility VM.
- **Learning Objectives:**
  - `lin01-obj-1` (`understand`): Distinguish the Linux kernel, C library (`glibc`), and userspace utilities (`bash`, `apt`), explaining why userspace tools can vary across distributions (`KRN-01`, `KRN-06`) -> `lin01-p1`, `lin01-q1`
  - `lin01-obj-2` (`understand`): Explain how `/proc` and `/sys` expose kernel and process state as virtual files rather than disk-backed storage (`KRN-02`, `KRN-03`) -> `lin01-p2`, `lin01-q2`
  - `lin01-obj-3` (`apply`): Inspect kernel version, distribution metadata, and unified cgroups v2 state on Ubuntu 24.04 (`KRN-05`, `EXP-01`, `EXP-05`) -> `lin01-p3`, `lin01-mastery`
  - `lin01-obj-4` (`analyze`): Contrast WSL2's utility VM + shared-kernel namespace isolation against WSL1 syscall translation and bare-metal Linux (`KRN-04`, `WSL-01`, `WSL-06`) -> `lin01-q3`, `lin01-mastery`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) Userspace call to `glibc` wrapper -> (2) CPU mode switch (`syscall` instruction) into kernel -> (3) Kernel VFS/proc/cgroup handler -> (4) Return value or `-errno` to userspace. `deepDiveNote`: WSL2 shares one Microsoft-compiled kernel (`6.18.33.2-microsoft-standard-WSL2`) across distros in separate namespaces, whereas Ubuntu 24.04 GA bare-metal ships kernel `6.8`.
  - `misconceptions`: (1) "Linux" = `bash`/`apt` -> Kernel vs. userspace separation; (2) `/proc` files are 0-byte empty files on disk -> Virtual kernel-generated views; (3) Containers are lightweight VMs -> Namespaces + cgroups sharing one kernel (unlike WSL2's utility VM).
- **Visual & Assets:** `assets/diagrams/kernel-userspace-wsl2.svg` (Userspace <-> `glibc`/Syscalls <-> Kernel <-> Hardware/Hyper-V VM).
- **Experiment (`runtime: "wsl-local"`):** Python simulation of syscall dispatch + `/proc/self/status` parser in browser, paired with `localGuide` (`uname -a`, `cat /etc/os-release`, `stat -fc %T /sys/fs/cgroup`, `cat /proc/self/cgroup`).
- **Practical Application:** Backend Engineer (diagnosing container vs. host kernel limits), SRE (reading `/proc` and cgroups v2 state during incidents).
- **Practice & Assessment:** 3 practice items (`mcq`, `predict-output`, `debugging`) + 3 troubleshooting items (0-byte `/proc` file size, kernel version mismatch in WSL2, inferring Windows 10 from `10.0` prefix) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` parsing `/proc/self/status` & `os-release` fields).
- **References:** `intro(2)`, `syscalls(2)`, `namespaces(7)`, `cgroups(7)`, Kernel Docs `proc.html` & `sysfs.html`, Microsoft Learn WSL `comparing-wsl`.

---

## Chapter 2: `lin-02-shell-execution-quoting`
- **Slug:** `shell-execution-and-quoting` | **Module:** `lin-m1-foundations`
- **Order / Week / Est. Minutes:** `2` / `1` / `130` min
- **Prerequisites:** `["lin-01-kernel-userspace-wsl2"]` | **Prerequisite Concepts:** Kernel vs. userspace, process boundary
- **Related Chapters:** `lin-04-streams-redirection-pipelines`, `lin-07-environment-bash-scripting`
- **Purpose:** Master how Bash 5.2 tokenizes, quotes, expands, and resolves commands—and why `/bin/sh` (`dash`) behaves differently from interactive `bash`.
- **Learning Objectives:**
  - `lin02-obj-1` (`understand`): Distinguish terminal emulator, kernel PTY, and shell process (`bash` vs. `dash`). -> `lin02-p1`, `lin02-q1`
  - `lin02-obj-2` (`analyze`): Predict quoting (`'...'`, `"..."`, `\`) and Bash 5.2's 5-stage expansion order (brace; simultaneous left-to-right pass including tilde, parameter, arithmetic, command substitution, and named process substitution; word splitting; globbing; quote removal) (`SH-01`, `SH-02`, `SH-05`). -> `lin02-p2`, `lin02-q2`, `lin02-mastery`
  - `lin02-obj-3` (`analyze`): Contrast POSIX.1-2024 `2.9.1.4` command search order (special built-in -> unspecified table -> function -> intrinsic -> `PATH`) with Bash default mode (function -> built-in -> `PATH`) (`SH-03`, `SH-04`, `EXP-03`). -> `lin02-p3`, `lin02-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) Line continuation & token recognition -> (2) Brace expansion -> (3) Simultaneous left-to-right pass (tilde, parameter/variable, arithmetic, command substitution, and named process substitution) -> (4) Word splitting (`$IFS`) & filename globbing -> (5) Quote removal & command search (`2.9.1.4` vs. Bash default). `deepDiveNote`: POSIX `2.9.1.4` reserves an unspecified-results table (`local`, `declare`, `source`, `shopt`) between special built-ins and functions; `bash --posix` restores POSIX lookup precedence.
  - `misconceptions`: (1) `echo $var` passes one argument -> Unquoted `$var` undergoes `$IFS` splitting and globbing; (2) `/bin/sh` is Bash -> On Ubuntu it is `dash`; (3) `\'` escapes a single quote inside `'...'` -> Single quotes allow no escaping inside.
- **Visual & Assets:** `assets/diagrams/bash-expansion-pipeline.svg` (5-stage expansion flow + left-to-right stage 2 callout).
- **Experiment (`runtime: "wsl-local"`):** Python tokenizer/quoting/expansion tracer in browser + `localGuide` (`readlink -f /bin/sh` [glossed: follows the `/bin/sh` symlink], `bash -c 'eval() { echo func_eval; }; eval echo hi'`, `bash --posix -c 'eval() { echo func_eval; }; eval echo hi'`, `dash -c 'type eval'`).
- **Scope Guardrail:** Process substitution is *named* in stage 2 (`SH-01`), while `< <(...)` syntax and `set -o pipefail` (`EXP-02`) are deferred to `lin-04` and `lin-07`.
- **Practical Application:** Platform Engineer (writing portable shell invocations), Backend Engineer (avoiding word-splitting bugs in filenames with spaces).
- **Practice & Assessment:** 3 practice items (`predict-output`, `ordering`, `debugging`) + 3 troubleshooting items (unquoted `$var` word-splitting, `[[` failing under `#!/bin/sh` `dash`, `'` inside `'...'`) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` simulating Bash quoting & word-splitting).
- **References:** POSIX.1-2024 `V3_chap02.html` (`2.2`, `2.9.1.4`), GNU Bash Manual (`3.1.2`, `3.5`), Ubuntu `dash 0.5.12`.

---

## Chapter 3: `lin-03-filesystem-inodes-mounts`
- **Slug:** `filesystem-inodes-and-mounts` | **Module:** `lin-m1-foundations`
- **Order / Week / Est. Minutes:** `3` / `2` / `135` min
- **Prerequisites:** `["lin-01-kernel-userspace-wsl2", "lin-02-shell-execution-quoting"]` | **Prerequisite Concepts:** Kernel VFS, shell quoting & path arguments
- **Related Chapters:** `lin-04-streams-redirection-pipelines`, `lin-05-permissions-ownership-security`, `lin-12-wsl2-troubleshooting-workflows`
- **Purpose:** Understand the single-root VFS tree, FHS 3.0 vs. Ubuntu `/usr`-merge, the separation of directory entries, inodes, open file descriptions, and file descriptors, and how mounts (`ext4` vs. `tmpfs` vs. `DrvFs`/`9p`) affect real I/O.
- **Learning Objectives:**
  - `lin03-obj-1` (`understand`): Map FHS 3.0 directories (`/`, `/etc`, `/var`, `/usr`, `/tmp`, `/run`) and explain Ubuntu 24.04 `/usr`-merge symlinks (`FS-01`, `FS-05`, `EXP-06`). -> `lin03-p1`, `lin03-q1`
  - `lin03-obj-2` (`analyze`): Distinguish directory entries, inodes, open file descriptions, and file descriptors, and predict hard-link vs. symlink and deleted-but-open FD behavior (`FS-02`, `EXP-06`, `EXP-13`). -> `lin03-p2`, `lin03-q2`, `lin03-mastery`
  - `lin03-obj-3` (`apply`): Inspect VFS mount points (`findmnt`) and contrast `ext4` (`data=ordered`, extents) with `tmpfs` and WSL2 `/mnt/c` (`DrvFs`/`9p`, `EXP-15` small-file workload) (`FS-03`, `FS-04`, `WSL-04`). -> `lin03-p3`, `lin03-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) Path lookup traverses dentries to resolve inode number -> (2) `open()` creates a kernel open file description (offset, flags, inode ref) and per-process FD -> (3) `unlink()` removes dentry and decrements link count (`st_nlink`), reclaiming inode only when `st_nlink == 0` AND open file description refcount == 0 -> (4) VFS dispatches to filesystem driver (`ext4` extents, `tmpfs` pages, or `9p` RPCs). `deepDiveNote`: Extent trees and `data=ordered` are `ext4` implementation details, not universal Linux filesystem guarantees.
  - `misconceptions`: (1) Filenames live inside inodes -> Filenames live in directory entries; (2) `rm` immediately frees disk space for open logs -> Open file descriptions retain the inode (`EXP-13`); (3) `/mnt/c` (`DrvFs`/`9p`) has native Linux I/O speed -> Cross-OS 9P RPCs took ~8.88–11.19 s vs. ~13.30–20.33 ms on `ext4` for 1,000 small files (`EXP-15`).
- **Visual & Assets:** `assets/diagrams/dentry-inode-openfd.svg` (Process FD table -> Kernel Open File Description -> Inode <- Directory Entries).
- **Experiment (`runtime: "wsl-local"`):** Python inode/dentry/open-FD reference-count simulator + `localGuide` (`ls -ld /bin /sbin /lib`, `findmnt`, disposable `/tmp` `ln`/`ln -s`/`stat`, `EXP-13` deleted-open FD demo).
- **Practical Application:** SRE (diagnosing "disk full" when `df` and `du` disagree due to deleted-but-open FDs), Software Engineer (choosing `~/projects` on `ext4` over `/mnt/c`).
- **Practice & Assessment:** 3 practice items (`predict-output`, `mcq`, `debugging`) + 3 troubleshooting items (disk full from deleted-but-open log FD, dangling symlink after `mv`, slow `git` in `/mnt/c` `DrvFs`/`9p`) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` modeling dentry/inode/open-FD refcounts).
- **References:** FHS 3.0, `hier(7)`, `inode(7)`, `mount(8)`, `ext4(5)`, `EXP-06`, `EXP-13`, `EXP-15`.

---

## Chapter 4: `lin-04-streams-redirection-pipelines`
- **Slug:** `streams-redirection-and-pipelines` | **Module:** `lin-m2-streams-security-processes` (*Streams, Security & Process Control*)
- **Order / Week / Est. Minutes:** `4` / `2` / `125` min
- **Prerequisites:** `["lin-02-shell-execution-quoting", "lin-03-filesystem-inodes-mounts"]` | **Prerequisite Concepts:** Command search/expansion, open file descriptions & FDs
- **Related Chapters:** `lin-06-processes-signals-job-control`, `lin-07-environment-bash-scripting`
- **Purpose:** Master FD `0`/`1`/`2` redirection, pipeline dataflow, why pipeline stages lose variable mutations in Bash subshells (`EXP-04`, `EXP-16`), and composable text-processing filters.
- **Learning Objectives:**
  - `lin04-obj-1` (`apply`): Redirect stdin, stdout, and stderr accurately, predicting why `>file 2>&1` differs from `2>&1 >file`. -> `lin04-p1`, `lin04-q1`
  - `lin04-obj-2` (`analyze`): Explain pipeline subshell variable scoping, process substitution (`< <(cmd)`), and non-interactive `shopt -s lastpipe` (`SH-07`, `EXP-04`, `EXP-16`). -> `lin04-p2`, `lin04-q2`, `lin04-mastery`
  - `lin04-obj-3` (`apply`): Compose `grep`, `sort`, `uniq`, `wc`, `cut`, `sed`, and `awk` pipelines to extract and summarize structured log data. -> `lin04-p3`, `lin04-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) Left-to-right `dup2` redirection wiring on FDs 0/1/2 -> (2) `pipe()` kernel buffer creation & subshell `fork` for pipeline stages -> (3) Process substitution (`< <(...)`) exposing a `/dev/fd/N` FIFO/pipe to the parent shell -> (4) Non-interactive `lastpipe` running the final stage in-shell (deferred pointer to `set +m` in `lin-06`).
  - `misconceptions`: (1) `2>&1 >file` sends both streams to `file` -> Order matters (`dup2` copies FD 1 *before* FD 1 is redirected); (2) `echo x | read a` sets `a` in the parent shell -> Subshell isolation (`EXP-04`).
- **Visual & Assets:** `assets/diagrams/fd-redirection-pipe.svg` (FD 0/1/2 `dup2` wiring for `>file 2>&1` vs. `2>&1 >file` and pipe subshells).
- **Experiment (`runtime: "wsl-local"`):** Python FD-table redirection simulator + `localGuide` (`>out 2>&1` vs `2>&1 >out`, `echo after | read x` vs `read x < <(echo after)`, non-interactive `lastpipe`).
- **Scope Guardrail:** `lastpipe` (`EXP-16`) is demonstrated in non-interactive scripts (job control off by default), with a forward pointer to `set +m` / `set -m` in `lin-06`.
- **Practical Application:** Data Engineer (building streaming CLI log ETLs), Backend Engineer (separating stdout data from stderr diagnostics).
- **Practice & Assessment:** 3 practice items (`predict-output`, `debugging`, `fill-code`) + 2 troubleshooting items (`2>&1 >log` losing stderr, empty variable after `| while read`) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` simulating FD `dup2` redirection order).
- **References:** POSIX.1-2024 `2.7 Redirection`, Bash Manual `3.5.6` & `3.6`, `EXP-04`, `EXP-16`.

---

## Chapter 5: `lin-05-permissions-ownership-security`
- **Slug:** `permissions-ownership-and-security` | **Module:** `lin-m2-streams-security-processes`
- **Order / Week / Est. Minutes:** `5` / `3` / `130` min
- **Prerequisites:** `["lin-03-filesystem-inodes-mounts"]` | **Prerequisite Concepts:** Inodes, directory entries, `/mnt/c` `DrvFs`/`9p` mounts
- **Related Chapters:** `lin-08-packages-apt-dpkg`, `lin-09-systemd-services-logs`, `lin-11-ssh-remote-workflows`
- **Purpose:** Reason about Linux access control from `credentials(7)` and DAC mode bits through `umask`, special bits, `capabilities(7)`, `sudo`, AppArmor, and WSL2 `DrvFs` / `9p` permission boundaries.
- **Learning Objectives:**
  - `lin05-obj-1` (`analyze`): Evaluate file vs. directory `rwx` checks and `umask` defaults using process UID/GID credentials (`SEC-01`, `SEC-03`). -> `lin05-p1`, `lin05-q1`, `lin05-mastery`
  - `lin05-obj-2` (`understand`): Explain SUID, SGID, and the sticky bit (`1000`, restricted deletion flag including privileged-process exemption) (`SEC-03`). -> `lin05-p2`, `lin05-q2`
  - `lin05-obj-3` (`analyze`): Distinguish `capabilities(7)`, `sudo`, AppArmor (active on bare-metal Ubuntu, `enabled=N` on observed WSL2 `SEC-04`), and `DrvFs`/`9p` `chmod` behavior without `metadata` (`SEC-02`, `SEC-05`, `EXP-07`, `EXP-08`). -> `lin05-p3`, `lin05-q3`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) Process `credentials(7)` (euid, egid, supplementary GIDs, `CapEff`) -> (2) Kernel DAC check (owner -> group -> other, short-circuiting on first match) -> (3) Directory `x` traversal vs. `w` entry mutation vs. sticky bit check -> (4) Linux capabilities & LSM hook (AppArmor on bare-metal Ubuntu; disabled in WSL2 kernel `enabled=N`).
  - `misconceptions`: (1) Deleting a file needs write permission on the file -> Needs `w`+`x` on parent directory; (2) `chmod 777` is a safe fix -> Breaks security boundaries (`ssh`/`sudo` reject it); (3) AppArmor is active everywhere on Ubuntu -> Disabled in observed WSL2 (`EXP-07`).
- **Visual & Assets:** `assets/diagrams/dac-capabilities-lsm.svg` (Process Credentials -> DAC Mode Check -> Capabilities -> LSM Hook).
- **Experiment (`runtime: "wsl-local"`):** Python DAC + sticky-bit + `umask` permission evaluator + `localGuide` (`id`, `grep -E '^(Uid|Gid|CapEff):' /proc/self/status` [glossed: filters credential lines from `/proc/self/status`], `aa-status`, disposable `/tmp` vs `/mnt/c` `chmod` `EXP-08`).
- **Practical Application:** Security/Systems Engineer (least-privilege service accounts), Developer on WSL2 (fixing SSH `600` key errors on `/mnt/c`).
- **Practice & Assessment:** 3 practice items (`predict-output`, `mcq`, `debugging`) + 3 troubleshooting items (`chmod 600` ignored on `/mnt/c` without `metadata`, `Permission denied` on directory missing `x`, `sudo` vs. `CapEff`) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` implementing kernel DAC + sticky-bit permission checker).
- **References:** `credentials(7)`, `capabilities(7)`, `chmod(1)`, Ubuntu Server AppArmor Docs, `EXP-07`, `EXP-08`.

---

## Chapter 6: `lin-06-processes-signals-job-control`
- **Slug:** `processes-signals-and-job-control` | **Module:** `lin-m2-streams-security-processes`
- **Order / Week / Est. Minutes:** `6` / `3` / `130` min
- **Prerequisites:** `["lin-01-kernel-userspace-wsl2", "lin-04-streams-redirection-pipelines"]` | **Prerequisite Concepts:** Kernel/userspace, FDs & pipelines
- **Related Chapters:** `lin-07-environment-bash-scripting`, `lin-09-systemd-services-logs`, `lin-10-networking-diagnostics`
- **Purpose:** Understand how Linux creates and reaps processes (`fork`/`execve`/`wait`), delivers signals, and coordinates foreground/background jobs through process groups and sessions.
- **Learning Objectives:**
  - `lin06-obj-1` (`understand`): Trace `fork(2)`, `execve(2)`, `wait(2)`, process states (`R`, `S`, `D`, `T`, `Z`), and zombies vs. orphans (`PRC-01`, `PRC-05`). -> `lin06-p1`, `lin06-q1`
  - `lin06-obj-2` (`apply`): Contrast `SIGTERM` (graceful, trappable) with `SIGKILL` (uncatchable) and async-signal safety (`PRC-02`). -> `lin06-p2`, `lin06-q2`
  - `lin06-obj-3` (`analyze`): Use PGIDs, `TPGID`, and PTY job control (`^Z`, `jobs -l`, `bg`, `fg`, `SIGTTIN`) to control foreground and background jobs (`PRC-03`, `PRC-04`, `EXP-14`). -> `lin06-p3`, `lin06-q3`, `lin06-mastery`
- **Internal Mechanisms & Misconceptions:**
  - `mechanismSteps`: (1) `fork(2)` (copy-on-write on Linux) + `execve(2)` image replacement -> (2) `exit()` -> zombie `Z` until parent `wait(2)` -> (3) Signal delivery (`SIGTERM` handler vs. `SIGKILL` immediate termination) -> (4) TTY foreground `TPGID` routing `SIGINT`/`SIGTSTP`, and `SIGTTIN` on background reads.
  - `misconceptions`: (1) `kill` always kills -> Sends any signal (`SIGTERM` default); (2) `kill -9` kills zombies -> Zombies are already dead, awaiting `wait(2)`; (3) `kill -9` is safe for databases -> Prevents flush/cleanup.
- **Visual & Assets:** `assets/diagrams/process-lifecycle-pgid.svg` (`fork`/`execve`/`wait`/Zombie state machine + Session/PGID/TPGID).
- **Experiment (`runtime: "wsl-local"`):** Python process/PGID/signal state-machine simulator + `localGuide` (`ps -eo pid,ppid,pgid,sid,stat,comm`, `trap` `SIGTERM` demo, interactive PTY `sleep 60` + `^Z` + `jobs -l` + `bg` + `fg` + `cat &` `SIGTTIN` `EXP-14`).
- **Practical Application:** SRE (graceful service shutdowns and zombie triage), Backend Engineer (managing worker pools and background jobs).
- **Practice & Assessment:** 3 practice items (`ordering`, `predict-output`, `debugging`) + 2 troubleshooting items (stuck zombie process, `Stopped (tty input)` background job) + 3 assessment questions + `masteryChallenge` (`code-challenge` `pythonTestHarness` modeling process state transitions, PGIDs, and zombie reaping).
- **References:** `fork(2)`, `execve(2)`, `wait(2)`, `signal(7)`, `signal-safety(7)`, Bash Manual Job Control, `EXP-14`.
