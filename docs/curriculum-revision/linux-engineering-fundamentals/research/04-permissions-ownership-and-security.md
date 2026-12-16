# 04 — Linux Permissions, Ownership and Security

## Essential Concepts

- **Discretionary Access Control (DAC) & Mode Bits (`chmod(1)`, `inode(7)`):** User/group/other (`rwx`) bits for files vs. directories (`x` controls traversal/lookup, `r` controls listing, `w` controls entry creation/deletion/renaming).
- **Special Mode Bits (`chmod(1)`):**
  - **SUID (`4000`) / SGID (`2000`):** Effective UID/GID elevation on executables (subject to filesystem `nosuid` and kernel restrictions on scripts); group inheritance on SGID directories.
  - **Sticky Bit / Restricted Deletion Flag (`1000`):** On directories (such as `/tmp`), prevents **unprivileged** users from removing or renaming a file unless they own the file or the directory. Privileged users/processes (`root` / `CAP_FOWNER`) are exempt.
- **Process Credentials (`credentials(7)`):** Real, effective, saved set-user-ID/GID, and filesystem UID/GID, plus supplementary GIDs.
- **Linux Capabilities (`capabilities(7)`):** Divides monolithic `UID 0` privileges into granular per-thread capability sets (e.g., `CAP_NET_BIND_SERVICE`, `CAP_SYS_ADMIN`, `CAP_KILL`, `CAP_FOWNER`).
- **Privilege Elevation (`sudo`):** Controlled delegation via `/etc/sudoers` (`sudo 1.9.15p5-3ubuntu5.24.04.2` observed on Ubuntu 24.04.5).
- **Mandatory Access Control (MAC) — AppArmor:** Linux Security Module (LSM) enabled by default on standard Ubuntu Server/Desktop (`/etc/apparmor.d/`), but **not active** in the observed WSL2 kernel.

## Authoritative Sources & Versions

- `credentials(7)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man7/credentials.7.html
- `capabilities(7)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man7/capabilities.7.html
- `chmod(1)` — Linux man-pages (`man7.org`) & local Ubuntu 24.04.5 `man 1 chmod` (`RESTRICTED DELETION FLAG OR STICKY BIT`): https://man7.org/linux/man-pages/man1/chmod.1.html
- `inode(7)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man7/inode.7.html
- Ubuntu Server Security & AppArmor Documentation (`ubuntu.com`): https://ubuntu.com/server/docs

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| POSIX mode bits (`rwx`, SUID, SGID, `umask`), UID/GID | Portable (POSIX.1-2024) | Sticky bit on directories is universal in practice |
| Linux `capabilities(7)`, `fsuid`/`fsgid` | Linux-specific | Not in POSIX |
| AppArmor LSM (`/etc/apparmor.d/`, `aa-status`) | Ubuntu default (bare-metal/VM) | **Disabled** in observed WSL2 kernel (`N`) |
| `DrvFs` `/mnt/c` permission synthesis without `metadata` | WSL2-specific | `chmod` silently leaves mode `777` without `metadata` |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| SEC-01 | Kernel access control evaluates process real, effective, saved, and filesystem UIDs/GIDs plus supplementary GIDs. | **A, B** | `credentials(7)`; `/proc/self/status` `Uid: 1000 1000 1000 1000` (2026-12-15) | Linux kernel / Ubuntu 24.04.5 | Verified. |
| SEC-02 | Linux divides `UID 0` privileges into distinct capabilities controllable per thread; unprivileged processes show `CapEff: 0000000000000000`. | **A, B** | `capabilities(7)`; `/proc/self/status` `CapEff: 0000000000000000` (2026-12-15) | Linux kernel / Ubuntu 24.04.5 | Verified. |
| SEC-03 | The sticky bit (`1000`, restricted deletion flag) on directories prevents **unprivileged** users from removing/renaming files unless they own the file or directory (privileged users/processes remain exempt). | **A** | Local `man 1 chmod` `RESTRICTED DELETION FLAG OR STICKY BIT`; `chmod(1)` | GNU coreutils / Linux | Verified. |
| SEC-04 | AppArmor is Ubuntu's default MAC LSM on standard Ubuntu installations, **but is NOT active in the observed WSL2 environment** (`enabled` = `N`, `apparmor filesystem is not mounted`). | **A, B, F** | Ubuntu Server Docs; `cat /sys/module/apparmor/parameters/enabled` -> `N`; `aa-status` -> `apparmor filesystem is not mounted. apparmor module is loaded.` (2026-12-15) | Ubuntu 24.04.5 on WSL2 `6.18.33.2-microsoft-standard-WSL2` | **Corrected**: Do not teach AppArmor as active in WSL2. |
| SEC-05 | Without `metadata` in `/etc/wsl.conf` `[automount]`, `/mnt/c` (`9p` `drvfs`) ignores `chmod` mode changes (`stat` remained `777` after `chmod 600`). | **A, B, F** | Microsoft Learn WSL Docs; `findmnt` `/mnt/c` lacks `metadata`; `stat` before/after `chmod 600` stayed `777` (2026-12-15) | WSL2 `Ubuntu-24.04` | Verified locally. |

## Common Technical Misconceptions

1. **Thinking `chmod 777` is a harmless fix:** Breaks DAC boundaries and causes security-sensitive tools (`ssh`, `sudo`) to reject files.
2. **Believing deleting a file requires write permission on the file:** Deletion modifies the *parent directory*, requiring `w` + `x` on the parent directory (subject to sticky bit for unprivileged users).
3. **Assuming `root` cannot be restricted:** Linux capabilities and LSMs (like AppArmor on bare-metal/VM Ubuntu) can constrain `UID 0` processes.

## Conflicting or Version-Sensitive Information

- **AppArmor bare-metal vs. WSL2:** Active by default on Ubuntu 24.04 Server/Desktop VMs/bare-metal, inactive in the observed WSL2 kernel (`enabled=N`).

## Topics Requiring Practical Experimentation

- POSIX ACLs (`getfacl`/`setfacl`) and `umask` interaction (not yet tested; `acl` package presence unchecked).
- Sticky bit demonstration in a disposable `/tmp` directory with two users (not tested—requires second unprivileged user or `sudo`).
