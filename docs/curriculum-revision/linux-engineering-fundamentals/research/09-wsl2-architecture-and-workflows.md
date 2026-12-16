# 09 — WSL2 Architecture and Linux Development Workflows

## Essential Concepts

- **WSL2 Architecture vs. WSL1:** WSL1 translated Linux syscalls to Windows NT syscalls. WSL2 runs a Microsoft-compiled Linux kernel inside a lightweight utility VM; distributions run in isolated namespaces sharing that VM kernel.
- **Configuration Split (`.wslconfig` vs. `/etc/wsl.conf`):**
  - `%UserProfile%\.wslconfig` (Windows side): Global WSL2 VM settings (`memory`, `processors`, `swap`, `networkingMode`, `dnsTunneling`, `autoProxy`). Absent on the observed host.
  - `/etc/wsl.conf` (Linux side): Per-distro settings (observed on `Ubuntu-24.04`: `[boot] systemd=true`, `[user] default=ayith`).
  - **Configuration Reload:** Changes require shutting down the WSL2 utility VM (`wsl --shutdown` or waiting after all distros close, documented by Microsoft as ~8 seconds).
- **Filesystem Boundary (`ext4.vhdx` vs. `/mnt/c` `9p`/`drvfs`):**
  - Linux root `/` resides on `ext4` (`/dev/sdd`, backed by `ext4.vhdx`). Microsoft documentation notes that storing project files inside the Linux filesystem provides substantially better I/O performance for tools like `git` and package managers than accessing Windows drives via `/mnt/c` (9P).
  - Without `[automount] options="metadata"`, `/mnt/c` does not persist Linux `chmod` modes (`stat` mode remained `777` after `chmod 600` in local testing).
- **VHDX Storage:** `ext4.vhdx` grows dynamically as files are added and does not automatically shrink when files are deleted.
- **Windows Host Version Identification:** Never infer Windows 10 vs. Windows 11 from the `10.0` version prefix or registry `ProductName` alone; inspect `CurrentBuild`, `DisplayVersion`, and `UBR`.

## Authoritative Sources & Versions

- Microsoft Learn WSL Documentation (`learn.microsoft.com/en-us/windows/wsl/`): Comparing WSL versions, Advanced settings configuration (`wsl.conf` / `.wslconfig`), Systemd support, Networking, File system performance.
- Observed local environment (2026-12-15):
  - `wsl --version`: WSL `2.7.14.0`, Kernel `6.18.33.2-2`, WSLg `1.0.73.2`, Windows version `10.0.26300.10253`.
  - `HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion`: `DisplayVersion 26H2`, `CurrentBuild 26300`, `UBR 10253`, `EditionID CoreSingleLanguage`, `ProductName Windows 10 Home Single Language` (legacy registry string).
  - `wsl -l -v`: `Ubuntu-24.04` (Version `2`, default), `docker-desktop` (Version `2`).

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| Standard Linux POSIX/GNU/systemd workflows inside `/home/<user>` | Portable Linux (inside `ext4`) | Behaves like Linux for most userspace tasks |
| `%UserProfile%\.wslconfig`, `/etc/wsl.conf`, `wsl --shutdown` | WSL2-specific | Not applicable to native Linux or macOS |
| `/mnt/c` `9p` (`drvfs`), `metadata` mount option, `ext4.vhdx` | WSL2-specific | Unique to Windows-Linux VM boundary |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| WSL-01 | WSL2 runs a Linux kernel in a lightweight utility VM, with each distro isolated in namespaces sharing the VM kernel. | **A** | Microsoft Learn WSL Docs (`comparing-wsl`) | WSL2 | Verified. |
| WSL-02 | `%UserProfile%\.wslconfig` configures global WSL2 VM settings on Windows; `/etc/wsl.conf` configures per-distro settings (`[boot] systemd=true`, `[user] default=ayith` observed). | **A, B** | Microsoft Learn WSL Docs (`wsl-config`); local `cat /etc/wsl.conf` & missing `.wslconfig` check (2026-12-15) | WSL `2.7.14.0` / `Ubuntu-24.04` | Verified. |
| WSL-03 | Changes to `.wslconfig` or `/etc/wsl.conf` require restarting the WSL VM (`wsl --shutdown` or waiting ~8 seconds after closing all shells). | **A** | Microsoft Learn WSL Docs (`wsl-config`) | WSL2 | Primary-source verified; not timed locally. |
| WSL-04 | Linux `ext4` is faster than `/mnt/c` (`9p`) for small-file metadata I/O (`13.30–20.33 ms` vs. `8877–11192 ms` for 1,000 files); `/mnt/c` is mounted `9p` without `metadata`, so `chmod 600` left mode `777`. | **A, B, F** | Microsoft Learn WSL Docs; `findmnt`; EXP-08 (`chmod`); EXP-15 (1,000-file benchmark) (2026-12-15) | WSL `2.7.14.0` / `Ubuntu-24.04` | Verified for small-file workload; do not generalize to all disk I/O. |
| WSL-05 | `ext4.vhdx` grows dynamically and does not automatically shrink when files inside Linux are deleted. | **A** | Microsoft Learn WSL Docs | WSL2 | Primary-source verified. |
| WSL-06 | Windows host build is `CurrentBuild 26300`, `DisplayVersion 26H2`, `UBR 10253` (while registry `ProductName` still reads `Windows 10 Home Single Language`). | **B** | `Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'` (2026-12-15) | Windows host | Locally observed. Demonstrates why `10.0` / `ProductName` must not be used to infer Windows 10 vs 11. |

## Common Technical Misconceptions

1. **Keeping Linux development repos in `/mnt/c/...`:** Crosses the 9P boundary and, without `metadata`, loses Linux permission semantics (`chmod` silently leaves `777`).
2. **Expecting `/etc/wsl.conf` edits to apply in a new terminal tab:** The utility VM remains running; `wsl --shutdown` is required.
3. **Inferring Windows 10 vs. 11 from `10.0` or `ProductName`:** Both `wsl --version` (`10.0.26300.10253`) and the registry `ProductName` retain `10.0` / `Windows 10` strings on Windows 11 (`CurrentBuild >= 22000`, here `26300` / `26H2`).

## Conflicting or Version-Sensitive Information

- **Mirrored networking & DNS tunneling:** Supported on modern WSL 2.x builds (`2.7.14.0` observed), not on legacy Windows 10 WSL2 builds.

## Topics Requiring Practical Experimentation

- Safe benchmark comparing small-file creation/stat or `git status` in `/tmp` (`tmpfs`) or `$HOME` (`ext4`) vs. `/mnt/c` (`9p`) in disposable directories to quantify I/O differences before quoting numbers.
