# Networking Fundamentals — Local Environment & Workflow Validation Report

**Date:** 2026-12-29  
**Target Environment Tested:** Ubuntu 24.04 on WSL2 (`Linux avatar 6.18.33.2-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC x86_64`)  
**Browser Runtime Audited:** Engineering Lab Pyodide `0.27.3` Web Worker (`src/lib/packages/schemas.ts`, `src/lib/pyodide/runtimeCache.ts`)

---

## 1. Classification of Practical Networking Workflows

### 1.1 Commands Verified Locally (Executed in WSL2)

| Workflow | Command(s) Executed | Observed Result & Takeaways for Curriculum |
|---|---|---|
| **Interface & IPv4/IPv6 inspection** | `ip -br addr` | `lo UNKNOWN 127.0.0.1/8 10.255.255.254/32 ::1/128`; `eth0 UP 172.31.251.67/20 fe80::215:5dff:fe66:883d/64`. Demonstrates loopback IPv4/IPv6, RFC 1918 `/20` address, and IPv6 link-local `fe80::/64` directly. |
| **Routing table inspection** | `ip route` | `default via 172.31.240.1 dev eth0 proto kernel` and `172.31.240.0/20 dev eth0 proto kernel scope link src 172.31.251.67`. Ideal real output for teaching `scope link` vs. default gateway longest-prefix match. |
| **ARP / Neighbor cache** | `ip neigh` | `172.31.240.1 dev eth0 lladdr 00:15:5d:35:78:40 REACHABLE`. Confirms IPv4→MAC resolution to the virtual gateway. |
| **Socket & PID inspection** | `ss -tulnp` | Root-owned DNS sockets (`127.0.0.53%lo:53`, `127.0.0.54:53`, `10.255.255.254:53`) appeared with an empty `Process` column unprivileged; a local user-owned `python3 -m http.server` on `127.0.0.1:42355` showed `users:(("python3",pid=383,fd=3))`. Validates socket ownership and `127.0.0.1` binding labs safely. |
| **ICMP reachability** | `ping -c 1 -W 1 127.0.0.1` | `rc=0`, `64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.026 ms`. |
| **OS Name Resolution (NSS)** | `getent hosts localhost` | Returned `::1 localhost` (IPv6-first resolution on Ubuntu). |
| **HTTP wire inspection** | `curl -i -sS http://127.0.0.1:<port>/` | Returned `HTTP/1.0 200 OK`, `Server: SimpleHTTP/0.6 Python/3.12.3`, headers, and body cleanly against a disposable local loopback server. (`curl 8.5.0` with `OpenSSL/3.0.13` and `nghttp2/1.59.0` confirmed.) |
| **TLS X.509 generation & inspection** | `openssl req -x509 ...` + `openssl x509 -noout -subject -dates` | `OpenSSL 3.0.13` verified installed (`subject=CN = localhost`, validity timestamps parsed cleanly). |

### 1.2 Commands Supported by Primary Documentation (Not Installed in Minimal WSL2 Image)

| Command / Package | Status in Tested WSL2 Image | Official Source | Curriculum Handling |
|---|---|---|---|
| `dig` / `nslookup` (`bind9-dnsutils` / `dnsutils`) | `None` (not preinstalled) | ISC BIND 9 Administrator Reference Manual (`dig(1)`) | Teach `dig` and `nslookup` using primary BIND documentation and sample outputs; provide `getent hosts` as zero-install Ubuntu fallback and clear install note (`sudo apt install dnsutils`) for optional local labs. |
| `traceroute` / `tracepath` (`iputils-tracepath`) | `None` (not preinstalled) | Linux `traceroute(8)` / `tracepath(8)` man-pages | Document TTL-expiration mechanics and hop interpretation; note package installation (`traceroute` or `iputils-tracepath`) as optional local practice. |
| `ufw` / `nft` / `iptables` | `None` (not preinstalled in minimal WSL2) | Ubuntu `ufw(8)` / Netfilter `nft(8)` docs | Keep firewall evaluation deterministic via in-browser `network-sim` rule evaluator + conceptual security-group/UFW syntax rather than requiring root firewall mutation in WSL2. |

### 1.3 Activities Requiring External Tools or Elevated Permissions

| Activity | Requirement & Constraint | Curriculum Handling |
|---|---|---|
| **Live packet capture (`tcpdump`, `tshark`, `Wireshark`)** | Not installed in WSL2 image; live capture requires elevated privileges (`CAP_NET_RAW` / `sudo` / `wireshark` group) and WSL2 `eth0` cannot directly sniff host Wi-Fi frames. | **Never require root live capture to pass.** Provide deterministic in-browser packet-trace dissection exercises (JSON/hex trace logs) **plus** optional local Wireshark / `tshark` walkthroughs on downloadable/self-generated sample captures. |
| **Root-owned `ss -tulnp` PID lookup & `sudo ufw`** | Requires `sudo` / `CAP_SYS_PTRACE` or `CAP_NET_ADMIN`. | Explicitly label elevated-privilege commands and design core local labs around user-owned Python loopback servers (`127.0.0.1:<ephemeral>`) so learners never need `sudo` for socket experiments. |

---

## 2. Browser Pyodide Execution Boundaries

Verified in `src/lib/packages/schemas.ts` (`runtime: 'pyodide' | 'network-sim' | ...`) and `src/lib/pyodide/runtimeCache.ts` (`PYODIDE_VERSION = '0.27.3'`):
- Pyodide executes in a browser Web Worker without OS kernel access.
- **Permitted in Pyodide:** `ipaddress`, `urllib.parse`, `json`, `struct`/byte parsing, protocol state machines, longest-prefix matching, DNS cache TTL simulation, HTTP framing parsers, and certificate/SAN validation logic.
- **Not possible in Pyodide:** Raw TCP/UDP `socket.connect()`, ICMP `ping`, UDP `:53` DNS resolution, live TLS handshakes, or live `pcap` capture. Every in-browser lab must be explicitly marked as a deterministic simulation (`network-sim` / `pyodide`), strictly separated from `localGuide` / WSL2 / Wireshark activities.
