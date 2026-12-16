# 01 — Linux Kernel and Userspace Architecture

## Essential Concepts

- **Kernel vs. Userspace Privilege Boundary:** The kernel runs in privileged CPU mode with direct hardware and memory management; userspace processes run unprivileged and request kernel services via the system call (syscall) interface.
- **System Call Interface (`syscalls(2)`, `intro(2)`):** The stable kernel-userspace ABI boundary (invoked via C library wrappers such as `glibc`).
- **Virtual Pseudo-Filesystems (`proc(5)`, `sysfs`):** Kernel data structures, per-process state (`/proc/<pid>`), runtime tunables (`/proc/sys`), and `kobject` device/driver hierarchies (`/sys`) exposed through VFS file interfaces.
- **Kernel Isolation Primitives (`namespaces(7)`, `cgroups(7)`):** Namespaces isolate global system resources (PID, mount, network, user, IPC, UTS, cgroup, time) per process; control groups (cgroups v2 unified hierarchy) meter and limit resource usage.

## Authoritative Sources & Versions

- `syscalls(2)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man2/syscalls.2.html
- `intro(2)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man2/intro.2.html
- `namespaces(7)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man7/namespaces.7.html
- `cgroups(7)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man7/cgroups.7.html
- Linux Kernel User-Space API Guide (`kernel.org`): https://www.kernel.org/doc/html/latest/userspace-api/index.html
- Linux Kernel `/proc` Documentation (`kernel.org`): https://www.kernel.org/doc/html/latest/filesystems/proc.html
- Linux Kernel `sysfs` Documentation (`kernel.org`): https://www.kernel.org/doc/html/latest/filesystems/sysfs.html
- Observed WSL2 kernel: `6.18.33.2-microsoft-standard-WSL2` (2026-12-15); Ubuntu 24.04 GA kernel: `6.8`.

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| POSIX system interface concepts (`fork`, `execve`, file descriptors) | Portable (POSIX.1-2024) | Standardized C/POSIX semantics; syscall numbers/ABI are OS- and arch-specific |
| `/proc`, `/sys` (`sysfs`), `namespaces(7)`, `cgroups(7)` | Linux-specific | Not defined by POSIX; BSD/macOS use `sysctl`, jails, etc. |
| `strace` syscall tracing | Linux-specific | Uses `ptrace(2)` |
| Utility VM sharing one Microsoft-compiled kernel across distros | WSL2-specific | Distros run in isolated namespaces sharing one VM kernel |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| KRN-01 | Linux system calls form the kernel-userspace ABI boundary documented in section 2 of the Linux manual. | **A** | `intro(2)`, `syscalls(2)` (`man7.org`) | Linux kernel / man-pages | Verified. |
| KRN-02 | `/proc` acts as a pseudo-filesystem exposing process and kernel data structures and runtime `/proc/sys` tunables. | **A, B** | Kernel Docs: `filesystems/proc.html`; locally read `/proc/self/status`, `/proc/self/cgroup` (2026-12-15) | Linux kernel `6.18.33.2-microsoft-standard-WSL2` | Verified. |
| KRN-03 | `sysfs` is a RAM-based virtual filesystem tied to `kobject` infrastructure exporting device and driver hierarchies to userspace. | **A, B** | Kernel Docs: `filesystems/sysfs.html`; `findmnt` shows `/sys` mounted `sysfs` (2026-12-15) | Linux kernel | Verified. |
| KRN-04 | Linux namespaces wrap global system resources in abstractions so processes appear to have isolated instances. | **A** | `namespaces(7)` (`man7.org`) | Linux kernel | Verified. |
| KRN-05 | Ubuntu 24.04.5 on WSL2 uses the unified **cgroups v2** hierarchy (`cgroup2fs` at `/sys/fs/cgroup`, `/proc/self/cgroup` shows `0::/init.scope`). | **A, B, F** | `cgroups(7)`; `stat -fc %T /sys/fs/cgroup` -> `cgroup2fs`; `cat /proc/self/cgroup` -> `0::/init.scope` (2026-12-15) | Ubuntu 24.04.5 LTS / WSL2 `systemd 255.4` | Verified locally; older distros/kernels may use cgroups v1 or hybrid. |
| KRN-06 | Separating kernel mechanisms (syscalls, VFS, namespaces) from userspace policy/tooling (`glibc`, `systemd`, `bash`) explains why userspace components are replaceable. | **D** | Reasoned pedagogical framing from Linux architecture | General Linux | Conceptual model; not a formal standard clause. |

## Common Technical Misconceptions

1. **Conflating "Linux" (the kernel) with GNU/Ubuntu userspace:** `ls`, `apt`, and `bash` are userspace programs invoking syscalls via `glibc`, not part of the kernel.
2. **Treating `/proc` and `/sys` files as regular disk-backed files:** They are virtual kernel interfaces; reading/writing invokes kernel handlers rather than disk I/O, and reported file sizes (e.g., `0` bytes) do not reflect readable content length.
3. **Assuming containers are lightweight VMs:** Containers are userspace processes isolated by `namespaces(7)` and constrained by `cgroups(7)` sharing the host kernel—unlike WSL2's utility VM, which runs an actual Linux kernel inside a hypervisor.

## Conflicting or Version-Sensitive Information

- **cgroups v1 vs. cgroups v2:** Locally confirmed as `cgroup2fs` (unified v2) on Ubuntu 24.04.5 WSL2. Legacy tutorials referencing `/sys/fs/cgroup/memory/...` (v1) do not apply here.
- **Kernel version divergence:** Ubuntu 24.04 GA bare-metal ships kernel `6.8`, whereas local WSL2 runs `6.18.33.2-microsoft-standard-WSL2`. Kernel module availability differs (e.g., AppArmor is not enabled in the observed WSL2 kernel).

## Topics Requiring Practical Experimentation

- Trace a simple userspace command with `strace` (if installed or in a lab container) to observe `execve`, `openat`, `read`, `write`, `close`, and `exit_group`. (Not yet executed; `strace` installation not performed to keep environment unmodified.)
