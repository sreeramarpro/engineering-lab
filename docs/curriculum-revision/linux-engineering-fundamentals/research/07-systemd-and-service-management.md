# 07 — systemd and Service Management

## Essential Concepts

- **PID 1 Init & Service Supervisor:** `systemd` is the system and service manager on Ubuntu (PID 1 `/sbin/init`), managing boot targets, unit dependencies, socket activation, and cgroup v2 process supervision. Note: `systemd` is widely used across major Linux distributions, **not** universal to all Linux systems (e.g., Alpine uses OpenRC; many containers run without PID 1 systemd).
- **Unit Files (`systemd.unit(5)`, `systemd.service(5)`):** Declarative INI-style configuration (`[Unit]`, `[Service]`, `[Install]`) in `/usr/lib/systemd/system/`, `/etc/systemd/system/` (admin overrides/drop-ins), and `/run/systemd/system/`.
- **Service Lifecycle & Control (`systemctl(1)`):** `start`, `stop`, `restart`, `reload`, `enable`, `disable`, `status`, `daemon-reload`, `cat`, `edit`. `enable` configures boot/target symlinks; `start` activates at runtime.
- **Centralized Logging (`journalctl(1)`):** Queries structured logs from `systemd-journald` by unit (`-u`), priority (`-p`), boot (`-b`), and time (`--since`).

## Authoritative Sources & Versions

- `systemd.unit(5)` (`freedesktop.org`): https://www.freedesktop.org/software/systemd/man/systemd.unit.html
- `systemd.service(5)` (`freedesktop.org`): https://www.freedesktop.org/software/systemd/man/systemd.service.html
- `systemctl(1)` (`freedesktop.org`): https://www.freedesktop.org/software/systemd/man/systemctl.html
- `journalctl(1)` (`freedesktop.org`): https://www.freedesktop.org/software/systemd/man/journalctl.html
- Microsoft Learn WSL systemd documentation (`learn.microsoft.com`).
- Observed Ubuntu 24.04.5 WSL2 version: `systemd 255.4-1ubuntu8.17` (2026-12-15).

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| `systemd`, `systemctl`, `journalctl`, `.service` units | Common Linux userspace (not POSIX; not universal) | Alpine uses OpenRC; minimal containers omit systemd |
| Unit precedence (`/etc/systemd/system` overrides `/usr/lib/systemd/system`) | systemd standard | Use `systemctl edit` for drop-ins |
| `[boot] systemd=true` in `/etc/wsl.conf` | WSL2-specific | Required for systemd PID 1 in WSL2; observed active on `Ubuntu-24.04` |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| SYS-01 | `systemd.unit(5)` defines common unit options (`[Unit]`, `[Install]`), and `systemd.service(5)` defines `[Service]` supervision options. | **A** | `systemd.unit(5)`, `systemd.service(5)` (`freedesktop.org`) | systemd 255.4 | Verified. |
| SYS-02 | `systemctl(1)` controls and introspects systemd state; `journalctl(1)` queries `systemd-journald` logs. | **A** | `systemctl(1)`, `journalctl(1)` (`freedesktop.org`) | systemd 255.4 | Verified. |
| SYS-03 | In the observed Ubuntu 24.04.5 WSL2 environment, `/etc/wsl.conf` sets `[boot] systemd=true`, PID 1 is `systemd` (`/sbin/init`), and `systemctl is-system-running` reports `running` (`357 loaded`, `0 failed` units). | **A, B, F** | Microsoft Learn WSL Docs; `cat /etc/wsl.conf`; `ps -p 1 -o pid,ppid,comm=`; `systemctl is-system-running`; `systemctl status --no-pager` (2026-12-15) | Ubuntu 24.04.5 WSL2 (`systemd 255.4-1ubuntu8.17`) | Locally observed. WSL2 distros without `systemd=true` do not run systemd as PID 1. |

## Common Technical Misconceptions

1. **Confusing `systemctl enable` with `systemctl start`:** `enable` creates target symlinks for future activation; it does not start the service immediately unless `--now` is passed.
2. **Editing vendor unit files directly:** Package updates overwrite vendor files; use `systemctl edit <unit>` (drop-in override) + `systemctl daemon-reload`.
3. **Conflating `systemd` with the Linux kernel:** `systemd` is a userspace init/service manager, not part of Linux itself and not present in every Linux environment (e.g., Alpine, many containers, or WSL2 without `systemd=true`).

## Conflicting or Version-Sensitive Information

- **WSL2 systemd:** Legacy WSL2 (pre-2022) did not support systemd, spawning third-party workarounds (`genie`, `distrod`). Modern WSL2 supports systemd natively via `/etc/wsl.conf` `[boot] systemd=true`.

## Topics Requiring Practical Experimentation

- Inspect an existing service unit with `systemctl cat` and `journalctl -u` (read-only). Authoring a custom `.service` unit requires root/user-unit setup and is left for lab design.
