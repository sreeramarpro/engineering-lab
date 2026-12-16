# 05 — Processes, Signals and Job Control

## Essential Concepts

- **Process Creation & Replacement (`fork(2)`, `execve(2)`, `wait(2)`):** `fork(2)` duplicates the calling process (copy-on-write on Linux); `execve(2)` replaces the current process image; `wait(2)` / `waitpid(2)` reaps terminated/stopped children and retrieves exit status.
- **Process Lifecycle States:** Running/runnable (`R`), interruptible sleep (`S`), uninterruptible sleep (`D`), stopped (`T`), and zombie (`Z` — terminated, awaiting parent `wait(2)`). Orphaned processes are reparented to PID 1 (or a Linux child subreaper).
- **Signals (`signal(7)`, `signal-safety(7)`):** Asynchronous notifications (`SIGINT`, `SIGTERM`, `SIGKILL`, `SIGHUP`, `SIGTSTP`, `SIGCONT`, `SIGCHLD`, `SIGTTIN`, `SIGTTOU`). `SIGKILL` and `SIGSTOP` cannot be caught, blocked, or ignored. Signal handlers must only call async-signal-safe functions (`signal-safety(7)`).
- **Process Groups, Sessions, and Controlling Terminals (Bash Job Control):** Every pipeline is a job sharing a Process Group ID (PGID). Only the foreground process group receives terminal keyboard signals (`SIGINT`, `SIGTSTP`) and terminal I/O; background jobs attempting terminal I/O receive `SIGTTIN`/`SIGTTOU`.
- **Job Control Built-ins (`jobs`, `bg`, `fg`, `kill`):** Manage jobs via `jobspec` (`%n`, `%+`/`%%`, `%-`, `%string`, `?string`).

## Authoritative Sources & Versions

- `fork(2)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man2/fork.2.html
- `execve(2)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man2/execve.2.html
- `wait(2)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man2/wait.2.html
- `signal(7)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man7/signal.7.html
- `signal-safety(7)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man7/signal-safety.7.html
- GNU Bash Reference Manual — Job Control: https://www.gnu.org/software/bash/manual/bash.html

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| `fork`/`execve`/`wait`, POSIX signals, process groups, sessions, `jobs`/`fg`/`bg` | Portable (POSIX.1-2024) | Core UNIX process & job control model |
| Copy-on-write `fork` via `clone(2)`, `/proc/<pid>`, `NSpid`, `PR_SET_CHILD_SUBREAPER` | Linux-specific implementation | POSIX specifies `fork()` semantics, not copy-on-write or `/proc` |
| `ps` (`procps-ng`) formatting flags | Linux / `procps-ng` | BSD/macOS `ps` flags differ |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PRC-01 | `fork(2)` creates a child process (implemented via copy-on-write on Linux); `execve(2)` replaces the process image; `wait(2)` reaps children. | **A** | `fork(2)`, `execve(2)`, `wait(2)` (`man7.org`) | Linux / POSIX | Verified. Copy-on-write is an implementation detail, not a POSIX mandate. |
| PRC-02 | `signal(7)` defines standard signals and dispositions; `signal-safety(7)` lists async-signal-safe functions; `SIGTERM` can be trapped while `SIGKILL` cannot. | **A, B** | `signal(7)`, `signal-safety(7)`; local `bash -c 'trap "echo caught_TERM; exit 0" TERM; kill -TERM $$; sleep 1'` -> `caught_TERM` (2026-12-15) | Linux / Bash `5.2.21` | Verified. |
| PRC-03 | Bash associates a job with each pipeline, placing all processes in the pipeline in the same process group (PGID). | **A** | GNU Bash Manual: Job Control | Bash 5.2 | Verified. |
| PRC-04 | Only the foreground process group receives keyboard signals (`SIGINT`, `SIGTSTP`) and has terminal I/O rights; background jobs attempting terminal I/O receive `SIGTTIN`/`SIGTTOU`. | **A, B** | GNU Bash Manual: Job Control; EXP-14 (`/dev/pts/2` `^Z`, `bg`, `fg`, `cat &` `Stopped (tty input)`) (2026-12-15) | Bash 5.2 / POSIX | Verified locally on real PTY. |
| PRC-05 | `ps -eo pid,ppid,pgid,sid,stat,comm` exposes Linux process hierarchy, process groups, sessions, and states (`Ss`, `Sl+`, `S<s`, `Ssl`, `S`). | **B, F** | Local `ps -eo pid,ppid,pgid,sid,stat,comm` on Ubuntu 24.04.5 WSL2 (2026-12-15) | `procps-ng` / WSL2 | Locally observed. |

## Common Technical Misconceptions

1. **Thinking `kill` only terminates processes:** `kill` sends *any* signal (defaulting to `SIGTERM`); it can pause (`SIGSTOP`), resume (`SIGCONT`), or trigger reload (`SIGHUP`).
2. **Using `kill -9` (`SIGKILL`) as the routine way to stop services:** `SIGKILL` cannot be caught, preventing graceful cleanup, socket closing, or flushing.
3. **Believing zombie (`Z`) processes consume CPU or can be killed with `kill -9`:** A zombie has already exited and retains only a process table entry until its parent calls `wait(2)` (or exits, reparenting to PID 1/subreaper).

## Conflicting or Version-Sensitive Information

- **Signal numbers across architectures:** Signal names (`SIGTERM`, `SIGUSR1`) are portable, whereas numeric values for some signals vary across Linux architectures. Always use signal names rather than numbers.

## Topics Requiring Practical Experimentation

- Interactive job control (`sleep 60 &`, `Ctrl+Z`, `jobs -l`, `bg`, `fg`) in an interactive PTY session (not yet run in a non-interactive script).
