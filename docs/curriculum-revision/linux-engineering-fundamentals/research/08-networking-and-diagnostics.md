# 08 — Linux Networking and Diagnostics

## Essential Concepts

- **iproute2 Suite (`ip(8)`, `ip-route(8)`, `ss(8)`):** Netlink-based Linux networking tools replacing deprecated `net-tools` (`ifconfig`, `route`, `netstat`).
  - `ip addr`, `ip link`: Interface state, L2/L3 addresses.
  - `ip route`: Routing table and default gateway.
  - `ss`: Socket statistics (`-tulnp` for listening TCP/UDP sockets, numeric ports, process info).
- **Diagnostic Permission Limits (`ss -p`):** Unprivileged users running `ss -tulnp` see process ownership (`users:(("...",pid=...))`) **only for their own sockets**; root-owned sockets show an empty `Process` column unless inspected with elevated privileges (`sudo` / capabilities).
- **DNS Resolution (`resolv.conf(5)`, `systemd-resolved`):** On standard Ubuntu 24.04, `systemd-resolved` runs a local stub listener (`127.0.0.53` / `127.0.0.54`). **However, DNS configuration is environment-dependent:** on the observed WSL2 Ubuntu 24.04.5 host, `/etc/resolv.conf` is a symlink to `/mnt/wsl/resolv.conf` (`nameserver 10.255.255.254`), and `resolvectl status` reports `resolv.conf mode: foreign`.
- **Network Configuration (Netplan vs. WSL2):** Standard Ubuntu 24.04 Server uses Netplan (`/etc/netplan/*.yaml`) rendered to `systemd-networkd`; on the observed WSL2 environment, `/etc/netplan` is empty and `eth0` (`172.31.251.67/20`) is configured by WSL2 (`proto kernel`).

## Authoritative Sources & Versions

- `ip(8)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man8/ip.8.html
- `ip-route(8)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man8/ip-route.8.html
- `ss(8)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man8/ss.8.html
- `resolv.conf(5)` — Linux man-pages (`man7.org`): https://man7.org/linux/man-pages/man5/resolv.conf.5.html
- Ubuntu 24.04 Netplan & `systemd-resolved` documentation (`ubuntu.com`).
- Microsoft Learn WSL Networking documentation (`learn.microsoft.com`).

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| TCP/IP, DNS, ports, sockets | Portable (IETF RFCs / POSIX sockets) | Universal networking fundamentals |
| `ip(8)`, `ss(8)` (`iproute2`) | Linux-specific | macOS/BSD use `ifconfig`, `netstat`, `route` |
| Netplan (`/etc/netplan/*.yaml`) + `systemd-resolved` | Ubuntu Server/Desktop default | Not used in the observed WSL2 instance (`/etc/netplan` is empty) |
| `/etc/resolv.conf -> /mnt/wsl/resolv.conf` (`10.255.255.254`), `proto kernel` NAT IP | WSL2-specific | Observed locally on 2026-12-15 |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NET-01 | `ip(8)` and `ip-route(8)` manage and display Linux network devices, addresses, and routes; locally `eth0` has `172.31.251.67/20` with default route via `172.31.240.1 proto kernel`. | **A, B, F** | `ip(8)`, `ip-route(8)`; `ip -br addr`; `ip route` (2026-12-15) | `iproute2` / WSL2 Ubuntu 24.04.5 | Verified. NAT IP/route is WSL2-specific. |
| NET-02 | `ss(8)` inspects kernel sockets, and `-p` only reveals process info for sockets the caller has permission to inspect (blank for root-owned sockets when run unprivileged). | **A, B** | `ss(8)`; local Python socket test: own socket `127.0.0.1:45173` showed `users:(("python3",pid=400,fd=3))` while root-owned `127.0.0.53:53` showed blank `Process` (2026-12-15) | `iproute2` / Ubuntu 24.04.5 | Verified locally. |
| NET-03 | Not every Ubuntu environment uses identical DNS or Netplan configuration: in WSL2 Ubuntu 24.04.5, `/etc/netplan` is empty, `/etc/resolv.conf -> /mnt/wsl/resolv.conf` (`10.255.255.254`), and `resolvectl status` reports `resolv.conf mode: foreign` despite `systemd-resolved` listening on `127.0.0.53`/`127.0.0.54`. | **B, F** | `ls -la /etc/netplan`; `ls -l /etc/resolv.conf`; `cat /etc/resolv.conf`; `resolvectl status`; `ss -tulnp` (2026-12-15) | WSL2 Ubuntu 24.04.5 | **Corrected** from prior assumption that Ubuntu 24.04 always uses Netplan + `127.0.0.53` in `/etc/resolv.conf`. |
| NET-04 | WSL2 supports NAT mode (default, observed via `172.31.251.67/20` on `eth0`) and `mirrored` mode via `.wslconfig`. | **A, B, F** | Microsoft Learn WSL Docs; `ip -br addr`; absent `.wslconfig` (2026-12-15) | WSL `2.7.14.0` | Verified. Mirrored mode not tested locally. |

## Common Technical Misconceptions

1. **Relying on `ifconfig` and `netstat`:** Deprecated (`net-tools`); `ip` and `ss` are standard on modern Linux.
2. **Expecting `ss -tulnp` without `sudo` to show all owning PIDs:** Unprivileged `ss -p` omits process info for other users' (e.g., `root` daemons') sockets.
3. **Assuming `/etc/resolv.conf` is static or identical across Ubuntu environments:** On bare-metal Ubuntu it is typically managed by `systemd-resolved` (`127.0.0.53`); on WSL2 it is symlinked to `/mnt/wsl/resolv.conf` (`10.255.255.254`) unless `generateResolvConf = false` is set.

## Conflicting or Version-Sensitive Information

- **Ubuntu Server vs. WSL2 DNS & Netplan:** Standard Ubuntu 24.04 Server uses Netplan + `systemd-resolved` stub; WSL2 Ubuntu 24.04.5 leaves `/etc/netplan` empty and uses WSL-generated `/mnt/wsl/resolv.conf` (`resolv.conf mode: foreign`).

## Topics Requiring Practical Experimentation

- Test `sudo ss -tulnp` (with user-approved privilege elevation) to confirm root-owned socket process visibility.
- Test DNS query resolution path (`resolvectl query` vs `dig` / `getent hosts`) in WSL2.
