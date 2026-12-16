# Practical Experimentation Log & Backlog

**Target Environment:** `Ubuntu-24.04` (`Ubuntu 24.04.5 LTS`, Noble Numbat) on WSL `2.7.14.0`, kernel `6.18.33.2-microsoft-standard-WSL2`, Windows host `DisplayVersion 26H2`, `CurrentBuild 26300`, `UBR 10253`.  
**Execution Date:** `2026-12-15`

---

## 1. Completed Experiments

### EXP-01: Baseline OS, Kernel, Shell, and Package Versions
- **Claim tested:** Target environment versions (`Ubuntu 24.04.5`, Bash `5.2.21`, systemd `255.4`, `/bin/sh -> dash`).
- **Command:** `uname -a; cat /etc/os-release; readlink -f /bin/sh; dpkg-query -W -f='${Package} ${Version}\n' dash bash systemd apt dpkg sudo`
- **Relevant Output:**
  - Kernel: `6.18.33.2-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC Thu Jun 18 21:54:43 UTC 2026 x86_64`
  - OS: `Ubuntu 24.04.5 LTS (Noble Numbat)`
  - `/bin/sh`: `/usr/bin/dash` (`dash 0.5.12-6ubuntu5`)
  - `bash 5.2.21-2ubuntu4`, `systemd 255.4-1ubuntu8.17`, `apt 2.8.3`, `dpkg 1.22.6ubuntu6.6`, `sudo 1.9.15p5-3ubuntu5.24.04.2`
- **Establishes:** Exact runtime versions for the WSL2 Ubuntu 24.04.5 lab environment.
- **Does NOT establish:** Bare-metal Ubuntu 24.04 Server kernel version (`6.8` GA) or non-Ubuntu distributions.
- **Environmental Limitations:** WSL2 uses a Microsoft-compiled kernel rather than Ubuntu's `linux-image-generic`.

### EXP-02: `/bin/sh` (`dash`) `set -o pipefail` Support
- **Claim tested:** Whether Ubuntu 24.04.5's `/bin/sh` (`dash 0.5.12-6ubuntu5`) implements POSIX.1-2024's `set -o pipefail`.
- **Command:** `sh -c 'set -o pipefail' 2>&1; echo "sh_pipefail_rc=$?"`
- **Relevant Output:** `sh: 1: set: Illegal option -o pipefail` / `sh_pipefail_rc=2`
- **Establishes:** `dash 0.5.12-6ubuntu5` on Ubuntu 24.04.5 does **not** support `set -o pipefail`, despite standardization in POSIX.1-2024 Issue 8.
- **Does NOT establish:** Future `dash` versions (e.g., `0.5.13+`) or other POSIX shells (`ksh`, `zsh`, `bash`).

### EXP-03: Command Search Precedence (Bash Default vs. `bash --posix` vs. `dash`)
- **Claim tested:** Whether Bash default mode allows shell functions to override special built-ins, unlike POSIX.1-2024 `2.9.1.4`.
- **Commands:**
  - `bash -c 'eval() { echo "func_eval"; }; eval echo hi'` -> `func_eval`
  - `bash --posix -c 'eval() { echo "func_eval"; }; eval echo hi'` -> `bash: line 1: 'eval': is a special builtin`
  - `dash -c 'eval() { echo "func_eval"; }; eval echo hi'` -> `dash: 1: Syntax error: Bad function name`
  - `bash -c 'cd() { echo "func_cd"; }; cd /tmp'` -> `func_cd`
- **Establishes:** Bash default mode places shell functions ahead of special built-ins; `--posix` and `dash` enforce special built-in precedence over functions.
- **Does NOT establish:** Behavior of aliases or reserved words (not tested in this run).

### EXP-04: Pipeline Subshell Variable Scoping
- **Claim tested:** Whether pipeline stages in Bash default mode execute in subshells and lose variable mutations.
- **Commands:** `x=before; echo after | read x; echo "after_pipe_read_x=$x"; read x < <(echo after); echo "after_procsub_read_x=$x"`
- **Relevant Output:** `after_pipe_read_x=before` / `after_procsub_read_x=after`
- **Establishes:** Standard `cmd | read` runs `read` in a subshell in Bash default mode; process substitution `< <(...)` runs `read` in the parent shell.
- **Does NOT establish:** Behavior when `shopt -s lastpipe` is enabled (with job control off).

### EXP-05: cgroups v2 & `/proc/self/status` Inspection
- **Claim tested:** Unified cgroups v2 hierarchy and unprivileged process credentials/capabilities.
- **Commands:** `stat -fc %T /sys/fs/cgroup`; `cat /proc/self/cgroup`; `grep -E '^(Uid|Gid|CapEff|NSpid):' /proc/self/status`
- **Relevant Output:** `cgroup2fs`; `0::/init.scope`; `Uid: 1000 1000 1000 1000`; `Gid: 1000 1000 1000 1000`; `NSpid: 398`; `CapEff: 0000000000000000`
- **Establishes:** Unified cgroups v2 is active and unprivileged shell processes have zero effective capabilities.
- **Does NOT establish:** Specific resource controller limits (`cpu`, `memory`) delegated to user slices.

### EXP-06: `/usr`-Merge, Mount Layout, and Hard Link vs. Symlink Inodes
- **Claim tested:** `/usr`-merge symlinks, WSL2 mount points, and inode/link-count semantics in a disposable `/tmp` directory.
- **Commands:** `ls -ld /bin /sbin /lib /lib64`; `findmnt -rn -o TARGET,SOURCE,FSTYPE,OPTIONS`; `ln` / `ln -s` / `stat` / `rm` in `mktemp -d /tmp/englab-fs.XXXXXX`
- **Relevant Output:**
  - `/bin -> usr/bin`, `/lib -> usr/lib`, `/lib64 -> usr/lib64`, `/sbin -> usr/sbin`
  - `/` is `ext4` (`/dev/sdd`, `data=ordered`), `/mnt/c` is `9p` (`drvfs` without `metadata`), `/run` is `tmpfs`
  - `orig` & `hard` shared `inode=46455 links=2`; `sym` had `inode=46456 links=1`; after `rm orig`, `hard` remained readable (`links=1`) while `sym` failed with `No such file or directory`.
- **Establishes:** Ubuntu 24.04.5 `/usr`-merge layout, WSL2 mount types, and POSIX hard/symlink inode behavior.
- **Does NOT establish:** `ext4`-specific behavior inside `/tmp` (note `/tmp` is on `/` `ext4` in this mount table, not a separate `tmpfs`).

### EXP-07: AppArmor Status in WSL2
- **Claim tested:** Whether AppArmor is enabled and enforcing in the WSL2 Ubuntu 24.04.5 environment.
- **Commands:** `cat /sys/module/apparmor/parameters/enabled`; `aa-status 2>&1`
- **Relevant Output:** `N`; `apparmor filesystem is not mounted. apparmor module is loaded.`
- **Establishes:** AppArmor is **not enabled / not enforcing** in this WSL2 kernel.
- **Does NOT establish:** AppArmor status on bare-metal/VM Ubuntu 24.04 (where it is enabled by default).

### EXP-08: DrvFs `/mnt/c` `chmod` Behavior Without `metadata`
- **Claim tested:** Whether `chmod` persists Linux permissions on `/mnt/c` when `metadata` is absent from mount options.
- **Commands:** Created disposable Windows temp file, checked `stat -c 'before mode=%a uid=%u gid=%g'`, ran `chmod 600`, re-checked `stat`, then deleted temp file.
- **Relevant Output:** `before mode=777 uid=1000 gid=1000` -> `after_600 mode=777 uid=1000 gid=1000` (no error printed by `chmod`).
- **Establishes:** Without `metadata`, `chmod` does not change reported POSIX mode bits on `/mnt/c`.
- **Does NOT establish:** Behavior when `[automount] options="metadata"` is enabled in `/etc/wsl.conf`.

### EXP-09: APT DEB822 `ubuntu.sources` & `man 8 apt` / `man 5 sources.list`
- **Claim tested:** Presence of DEB822 `ubuntu.sources`, legacy `/etc/apt/sources.list` comment, and `apt(8)` script warning.
- **Commands:** Inspected `/etc/apt/sources.list`, `/etc/apt/sources.list.d/ubuntu.sources`, `man 8 apt`, `man 5 sources.list`.
- **Relevant Output:** `ubuntu.sources` uses DEB822 stanzas with `Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg`; `/etc/apt/sources.list` is a comment pointing to `ubuntu.sources`; `man 5 sources.list` confirms both one-line and DEB822 formats.
- **Establishes:** Exact Ubuntu 24.04.5 APT repository layout and `apt(8)` scripting guidance.

### EXP-10: systemd PID 1 & Service Status in WSL2
- **Claim tested:** Whether `systemd` is PID 1 and running cleanly in WSL2 Ubuntu 24.04.5.
- **Commands:** `cat /etc/wsl.conf`; `ps -p 1 -o pid,ppid,comm=`; `systemctl is-system-running`; `systemctl status --no-pager`
- **Relevant Output:** `/etc/wsl.conf` has `[boot] systemd=true`; PID 1 is `systemd`; `systemctl is-system-running` -> `running` (`357 loaded`, `0 failed`).
- **Establishes:** systemd `255.4-1ubuntu8.17` is active as PID 1 in this WSL2 distro.

### EXP-11: WSL2 Networking, DNS, and `ss -tulnp` Unprivileged Visibility
- **Claim tested:** Actual network/DNS configuration in WSL2 Ubuntu 24.04.5 and `ss -p` unprivileged process visibility.
- **Commands:** `ip -br addr`; `ip route`; `ls -la /etc/netplan`; `ls -l /etc/resolv.conf`; `cat /etc/resolv.conf`; `resolvectl status`; Python listening socket + `ss -tulnp`.
- **Relevant Output:**
  - `eth0 UP 172.31.251.67/20`, `default via 172.31.240.1 dev eth0 proto kernel`
  - `/etc/netplan` is empty
  - `/etc/resolv.conf -> /mnt/wsl/resolv.conf` (`nameserver 10.255.255.254`); `resolvectl status` shows `resolv.conf mode: foreign`
  - `ss -tulnp` showed `users:(("python3",pid=400,fd=3))` for user-owned `127.0.0.1:45173`, and blank `Process` for root-owned `127.0.0.53:53`.
- **Establishes:** WSL2 DNS/network config diverges from standard Ubuntu Server Netplan defaults, and unprivileged `ss -p` hides other users' socket PIDs.

### EXP-12: Windows Host Version Identification
- **Claim tested:** Exact Windows host build/version without inferring from `10.0` or `ProductName`.
- **Command:** `Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' | Select-Object ProductName, DisplayVersion, CurrentBuild, UBR, EditionID`
- **Relevant Output:** `ProductName: Windows 10 Home Single Language`, `DisplayVersion: 26H2`, `CurrentBuild: 26300`, `UBR: 10253`, `EditionID: CoreSingleLanguage`.
- **Establishes:** Exact build `26300.10253` (`26H2`) and demonstrates why `ProductName` / `10.0` prefix should not be used to infer OS marketing name.

### EXP-13: Deleted-but-Open File Descriptor Retention
- **Claim tested:** Unlinking an open file removes its directory entry while the kernel retains the inode and data until the last open file description is closed (`FS-02`).
- **Environment:** `Ubuntu 24.04.5 LTS` on WSL2 (`6.18.33.2-microsoft-standard-WSL2`), `/tmp` (`ext4`).
- **Commands used:** Created `mktemp -d /tmp/englab-exp13.XXXXXX`, wrote `payload.txt`, opened it from a Python3 child (`pid=375`, `fd=3`), unlinked `payload.txt`, inspected `ls -la` and `ls -l /proc/375/fd`, signaled `SIGUSR1` to read via open FD, then closed FD and removed temp dir.
- **Relevant Output:**
  - Before unlink: `-rw-r--r-- 1 ayith ayith 30 Dec 15 14:35 payload.txt`
  - After unlink: `ls -la` showed only `.` and `..`; `/proc/375/fd` showed `3 -> /tmp/englab-exp13.9kXnzQ/payload.txt (deleted)`
  - Read via open FD after unlink: `READ_AFTER_UNLINK='englab-exp13-retained-content\n'`
  - After close/exit: `CHILD_RC=0`, `PROC_EXISTS_AFTER_EXIT=False`, `CLEANUP_EXISTS=no`
- **Establishes:** Directory entries, inodes, and open file descriptions are distinct; unlinking removes the directory entry while open file descriptions keep the inode readable until closed.
- **Does NOT establish:** Identical `(deleted)` symlink formatting or retention semantics on non-Linux OSes or every network/virtual filesystem (e.g., some NFS/9P implementations).
- **Cleanup result:** `CLEANUP_EXISTS=no` (child exited `0`, temp dir removed).
- **Limitations:** Tested on local `ext4` (`/tmp`); does not test cross-filesystem or `9p` unlinking while open.

### EXP-14: Interactive PTY Job Control (`Ctrl+Z`, `jobs -l`, `bg`, `fg`, `SIGTTIN`)
- **Claim tested:** Interactive Bash job control on a real PTY: `Ctrl+Z` (`SIGTSTP`), `jobs -l`, `bg`, `fg`, `Ctrl+C`, and background terminal read (`SIGTTIN`) (`PRC-03`, `PRC-04`, `PRC-05`).
- **Environment:** `Ubuntu 24.04.5 LTS` WSL2, `bash --norc --noprofile -i` (`5.2.21(1)-release`) attached to `/dev/pts/2` via Python `pty.openpty()` (`flags=himBHs`, `shell_pid=424`).
- **Commands used:** Started `sleep 60`, sent `\x1a` (`Ctrl+Z`), ran `jobs -l; ps -o pid,ppid,pgid,tpgid,stat,comm`, ran `bg %1; jobs -l`, ran `fg %1` + `\x03` (`Ctrl+C`), ran `cat &; jobs -l`, then `kill %1; wait; exit`.
- **Relevant Output:**
  - `^Z` -> `[1]+  Stopped                 sleep 60`
  - `jobs -l` -> `[1]+   426 Stopped                 sleep 60`; `ps` -> `PID=426 PGID=426 TPGID=427 STAT=T sleep`
  - `bg %1` -> `[1]+ sleep 60 &` / `[1]+   426 Running                 sleep 60 &`
  - `fg %1` + `^C` -> `sleep 60` terminated; `jobs -l` empty
  - `cat &` -> `[1] 428`, then `jobs -l` -> `[1]+   428 Stopped (tty input)     cat` (`SIGTTIN`)
  - Exit: `PTY_BASH_RC=0`
- **Establishes:** Real TTY line-discipline `SIGTSTP` on `\x1a`, separate job PGIDs, `bg`/`fg` state transitions, and `SIGTTIN` suspension on background terminal reads.
- **Does NOT establish:** `SIGTTOU` behavior (`stty tostop`) or non-interactive shell behavior (`set +m`).
- **Cleanup result:** Background job `428` killed, PTY closed, `PTY_BASH_RC=0`.
- **Limitations:** Driven programmatically via `pty.openpty()` rather than a human terminal emulator, though using a genuine kernel PTY (`/dev/pts/2`).

### EXP-15: WSL2 `ext4` vs. `/mnt/c` (`9p`/`drvfs`) Small-File I/O Benchmark
- **Claim tested:** Small-file metadata and creation I/O difference between Linux `ext4` (`$HOME`) and Windows `9p`/`drvfs` (`/mnt/c`) (`WSL-04`).
- **Environment:** `Ubuntu 24.04.5 LTS` on WSL `2.7.14.0`, kernel `6.18.33.2-microsoft-standard-WSL2`. `findmnt` confirmed `/` is `/dev/sdd ext4 (rw,relatime,discard,errors=remount-ro,data=ordered)` and `/mnt/c` is `C:\ 9p (rw,noatime,aname=drvfs;...;cache=0x5,access=client,msize=65536,...)`.
- **Commands used:** Python3 `time.monotonic_ns()` benchmark creating 1,000 64-byte files, calling `os.stat()` on all 1,000, and unlinking all 1,000, repeated 3 times in disposable `$HOME/englab-exp15.ECq4ZY` and `/mnt/c/Users/ayith/AppData/Local/Temp/englab-exp15.FQ5Lqh`.
- **Relevant Output:**
  - `ext4` (`$HOME`): rep 1 `20.33 ms` (`create=16.21`, `stat=0.81`, `unlink=3.31`); rep 2 `14.22 ms`; rep 3 `13.30 ms`
  - `drvfs` (`/mnt/c`): rep 1 `11192.42 ms` (`create=6258.12`, `stat=2475.19`, `unlink=2459.10`); rep 2 `8984.70 ms`; rep 3 `8877.29 ms`
- **Establishes:** For this 1,000-file small-file create/stat/unlink workload, `/mnt/c` (`9p`) took ~8.88–11.19 s versus ~13.30–20.33 ms on `ext4`, with cold-vs-warm cache improvement between rep 1 and reps 2–3.
- **Does NOT establish:** Performance ratios for large sequential file I/O, `fsync`-heavy database workloads, or non-WSL2 filesystems.
- **Cleanup result:** `CLEANUP_EXT4=no`, `CLEANUP_DRVFS=no` (both temp dirs removed, `exit 0`).
- **Limitations:** Single-threaded Python workload; Windows Defender/host I/O activity can introduce variance on `/mnt/c`.

### EXP-16: Bash `lastpipe` Behavior (`set +m` vs. `set -m`)
- **Claim tested:** Whether `shopt -s lastpipe` runs the final pipeline stage in the current shell only when job control is disabled (`SH-07`).
- **Environment:** `Ubuntu 24.04.5 LTS`, `GNU bash, version 5.2.21(1)-release`.
- **Commands used:** Ran baseline (`echo after | read x`), `shopt -s lastpipe; set +m` (inspecting `$BASHPID` and `$-`), and `shopt -s lastpipe; set -m`.
- **Relevant Output:**
  - Baseline (`shopt -u lastpipe`, `flags=hBc`): `baseline=before`
  - `shopt -s lastpipe; set +m` (`flags=hBc`): `inside_last_stage_bashpid=410 parent_bashpid=410`, `lastpipe=after`
  - `shopt -s lastpipe; set -m` (`flags=hmBc`): `inside_last_stage_bashpid=415 parent_bashpid=413`, `lastpipe_with_jobctl=before`
- **Establishes:** `lastpipe` is disabled by default (`shopt -u lastpipe`); when enabled with job control off (`set +m`), the final pipeline stage executes in the current shell (`$BASHPID` matches parent) and preserves `read x`; when job control is active (`set -m`, as in interactive shells), `lastpipe` has no effect and a subshell is still used.
- **Does NOT establish:** Behavior in POSIX `sh` (`dash`) or non-Bash shells (`lastpipe` is Bash-specific).
- **Cleanup result:** Subshells exited cleanly (`exit 0`); no files created.
- **Limitations:** Tested in non-interactive `bash -c`; interactive shells have `set -m` enabled by default.

---

## 2. Failed or Inconclusive Experiments

- **None** (an initial DrvFs path-interpolation typo in PowerShell was corrected and re-run cleanly as EXP-08).

---

## 3. Experiments Not Yet Performed (Safe / Read-Only or Disposable)

- **None** — all 16 safe/disposable experiments (`EXP-01`–`EXP-16`) are completed.

---

## 4. Experiments Requiring User Approval (Configuration / Package / Privilege Changes)

1. **EXP-A1 (`strace` syscall tracing):** Requires checking/installing `strace` if not present.
2. **EXP-A2 (`sudo ss -tulnp` & `sudo` sticky-bit multi-user test):** Requires `sudo` elevation or a second unprivileged user.
3. **EXP-A3 (DrvFs `metadata` & WSL2 `mirrored` networking):** Requires editing `/etc/wsl.conf` or `%UserProfile%\.wslconfig` and running `wsl --shutdown`.
