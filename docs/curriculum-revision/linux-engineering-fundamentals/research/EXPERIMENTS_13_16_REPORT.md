# Experiments 13–16 Execution Report

**Execution Date:** `2026-12-15`  
**Environment:** `Ubuntu 24.04.5 LTS` (Noble Numbat) on WSL `2.7.14.0`, kernel `6.18.33.2-microsoft-standard-WSL2`, Bash `5.2.21(1)-release`.  
**Constraints Observed:** No `sudo`, no package installs, no `/etc/wsl.conf` or `.wslconfig` edits, no Git operations, temporary directories/files cleaned up.

---

## Summary Table

| ID | Experiment | Outcome | Key Evidence |
| :--- | :--- | :--- | :--- |
| **EXP-13** | Deleted-but-open FD retention | **COMPLETED** | `ls -l /proc/375/fd` showed `3 -> /tmp/englab-exp13.9kXnzQ/payload.txt (deleted)`; child read `'englab-exp13-retained-content\n'` after `unlink`; `CLEANUP_EXISTS=no` (`exit 0`). |
| **EXP-14** | Interactive PTY job control | **COMPLETED** | Real PTY `/dev/pts/2` (`flags=himBHs`); `\x1a` (`^Z`) produced `[1]+ Stopped sleep 60` (`STAT=T`, `PGID=426`); `bg %1`, `fg %1` + `\x03` (`^C`), and `cat &` -> `[1]+ 428 Stopped (tty input) cat` (`SIGTTIN`); `PTY_BASH_RC=0`. |
| **EXP-15** | WSL2 `ext4` vs. `/mnt/c` I/O benchmark | **COMPLETED** | 3 reps x 1,000 64B create+stat+unlink: `ext4` (`$HOME`) `20.33`, `14.22`, `13.30 ms`; `/mnt/c` (`9p` `drvfs`) `11192.42`, `8984.70`, `8877.29 ms`; `CLEANUP_EXT4=no`, `CLEANUP_DRVFS=no` (`exit 0`). |
| **EXP-16** | Bash `lastpipe` behavior | **COMPLETED** | Baseline (`shopt -u lastpipe`, `hBc`): `baseline=before`; `lastpipe` + `set +m` (`hBc`): `$BASHPID=410` matched parent `410`, `lastpipe=after`; `lastpipe` + `set -m` (`hmBc`): `$BASHPID=415` != parent `413`, `lastpipe_with_jobctl=before` (`exit 0`). |

---

## Key Caveats & Boundaries

1. **EXP-13:** Demonstrates Linux `ext4` + `/proc/<pid>/fd` retention; does not establish identical `(deleted)` representation or unlinking semantics across all filesystems (e.g., network/9P mounts) or non-Linux OSes.
2. **EXP-14:** Executed via Python `pty.openpty()` driving `bash --norc --noprofile -i` on `/dev/pts/2`; `SIGTTOU` (`stty tostop`) was not tested.
3. **EXP-15:** Measures a single-threaded 1,000-file metadata-heavy workload; rep 1 vs. reps 2–3 reflect cold-vs-warm caching and Windows host/9P overhead. Must not be generalized to large sequential disk I/O.
4. **EXP-16:** `lastpipe` is Bash-specific, disabled by default (`shopt -u lastpipe`), and inactive whenever job control (`set -m`, default in interactive shells) is enabled.
