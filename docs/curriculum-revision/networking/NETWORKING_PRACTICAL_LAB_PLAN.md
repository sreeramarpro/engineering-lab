# Networking Fundamentals — Practical Lab Plan & Capstone Specification

---

## 1. Execution Tier & Schema Alignment

Engineering Lab separates every practical networking activity into three explicit tiers so learners never confuse in-browser Python simulations with live kernel packet operations:

1. **Tier 1 — In-Browser Deterministic Simulations (`runtime: "network-sim"` on chapters; executed via `pyodideRunner` in Pyodide `0.27.3` Web Worker)**
   - **Capabilities:** Bitwise CIDR math (`ipaddress`), PDU encapsulation/decapsulation, longest-prefix routing table lookup, TCP state-machine & reassembly buffers, DNS cache/CNAME simulators, HTTP framing parsers, X.509/SAN validators, firewall/LB routers, and text/JSON packet-capture trace analyzers.
   - **Hard Limit:** No raw OS sockets, no ICMP `ping`, no live DNS UDP `:53`, no live packet sniffing. All exercises label themselves `# SIMULATION (browser-only)`.
   - **Schema Note:** Chapter `experiment.runtime` uses `"network-sim"`; Capstone `ProjectMilestoneSchema.practicalTask.runtime` uses `"pyodide"` / `"local-cli"` with `testHarness` per `src/lib/packages/schemas.ts`.

2. **Tier 2 — Local OS Terminal Verification (`localGuide`, non-privileged & offline-reproducible by default)**
   - **Core Zero-Install Tools Verified on Ubuntu 24.04 WSL2:** `ip -br addr`, `ip route`, `ip neigh`, `ss -tulnp`, `ping -c 1 127.0.0.1`, `getent hosts`, `curl -i`/`-v` against disposable local `python3` servers, and `openssl x509` / `openssl s_server` + `openssl s_client` on local disposable certs.
   - **Cross-OS Equivalents:** Every `localGuide` targeting non-Linux learners includes concise Windows (`ipconfig`, `route print`, `netstat -ano`, `Resolve-DnsName`, `tracert`) and macOS (`ifconfig`, `netstat -rn`, `lsof -i`) equivalents in `comparisonNote` or sidebars.
   - **Optional Package Tools (Documented Clearly as Optional):** `dig` / `nslookup` (`dnsutils`), `traceroute` / `tracepath` (`iputils-tracepath`).

3. **Tier 3 — External Packet Capture & Inspection (`Wireshark` / `tshark` / `tcpdump`)**
   - **Why External:** Live capture requires host OS tools + elevated capture permissions (`wireshark` group / Admin / `sudo`), and WSL2 cannot capture physical Wi-Fi NICs directly.
   - **Zero-Blocker Design:** Module 4 (`net-10`) and Capstone M6 supply **deterministic packet-trace datasets** readable directly in browser Python **plus** matching Wireshark display-filter instructions (`tcp.flags.syn == 1`, `dns`, `http`, `tls.handshake.type == 1`) for learners running Wireshark locally.

---

## 2. Chapter-by-Chapter Practical Lab Progression

| Chapter | Browser Simulation Lab (`runtime: "network-sim"`) | Local Terminal / External Companion Lab (`localGuide`) |
|---|---|---|
| `net-01` | Encapsulation/decapsulation PDU layer builder & link MTU (`1500` B) fit checker. | Linux `ip link show` / Windows `ipconfig /all` / macOS `ifconfig` (observe MTU and MAC addresses). |
| `net-02` | `ipaddress` CIDR splitter, host count (`/8`–`/32`, `/31` point-to-point), `same_subnet()`, RFC 1918 classifier. | Linux `ip -br addr` / Windows `ipconfig` / macOS `ifconfig` (inspect private vs loopback prefixes; no ports/`ss` yet). |
| `net-03` | Longest-prefix routing table simulator + Basic IP-level NAT table + IPv4 frag/PMTUD & IPv6 classifier. | Linux `ip route`, `ip neigh`, `ping -c 2 127.0.0.1` / Windows `route print`, `arp -a`, `tracert` (optional: `traceroute`/`tracepath`). |
| `net-04` | `parse_host_port()`, NAPT port-translation simulator, 5-tuple TCP state table (`SYN-SENT`, `ESTABLISHED`, `TIME-WAIT`, `CLOSED` on `RST`). | User Python `socket` TCP loopback server (`127.0.0.1` vs `0.0.0.0`) + `ss -tulnp` / `ss -tan` (Windows `netstat -ano`; macOS `lsof -i`) — zero HTTP dependency. |
| `net-05` | Ordered byte-offset segment reassembly with `rwnd` sliding-window ceiling & packet-loss HoL trace. | Loopback vs. local LAN `ping` RTT variance (`min/avg/max/mdev`). |
| `net-06` | Recursive vs. iterative step simulator, `CNAME` loop guard, `DnsCache` positive & `NXDOMAIN` TTLs. | Linux `getent hosts localhost` + `/etc/hosts` / Windows `Resolve-DnsName` (optional `dig +trace` / `nslookup`). |
| `net-07` | HTTP/1.1 framing parser, idempotency retry policy, HTTP/1.1 vs HTTP/2 stream multiplexer trace. | Disposable `python3 -m http.server` + `curl -i`/`-v` inspecting headers & `Content-Length`. |
| `net-08` | X.509 chain + date + RFC 9525 wildcard verifier + MITM/untrusted-CA/missing-intermediate simulation. | Generate disposable local cert (`openssl req -x509 ...`) and inspect with `openssl x509 -noout -subject -dates`. |
| `net-09` | Ordered firewall evaluator (`ALLOW`/`DENY`/`REJECT`) + `X-Forwarded-For`/`Forwarded` proxy + health-checked L4/L7 balancer (`502`/`503`/`504`). | Inspect local loopback reverse-proxy simulation cleanly in Python (no `sudo ufw` required). |
| `net-10` | Multi-layer outage packet-trace analyzer (`DNS`, `SYN` drop, `RST`, `TLS`, `HTTP 502/504`). | Disposable local `openssl s_server` + `openssl s_client` offline TLS check + optional Wireshark display-filter walkthrough (`ip`, `ss`, `getent`, `curl -v`). |

---

## 3. Capstone Design: **Network Traffic & Outage Investigation Lab**

- **Target ID:** `network-traffic-and-outage-lab` (book-scoped capstone for `networking`, `executionMode: "hybrid"`, **`estimatedHours: 3.5`**, milestone runtimes: `"pyodide"` / `"local-cli"`, verified via `testHarness`)
- **Scenario:** A team's newly deployed internal analytics API (`api.metrics.internal`) is unreachable or intermittently failing across staging and production hosts. Learners investigate captured diagnostics, repair simulated routing/DNS/TLS/proxy configs, and verify local loopback service reachability.

| Milestone | Core Concept Integrated | Expected Learner Deliverable / Evidence | Verification Mode |
|---|---|---|---|
| **M1: Subnet & Gateway Route Repair** (`~35m`) | CIDR `/25` split, default gateway, LPM route (`net-02`, `net-03`) | Identify overlapping/wrong CIDR mask and supply corrected routing table so traffic reaches the gateway. | Browser `pyodide` `testHarness` + optional `local-cli` `ip route` check |
| **M2: Socket Bind & TCP Connection Triage** (`~35m`) | `127.0.0.1` vs `0.0.0.0`, `ECONNREFUSED` (`RST` → `CLOSED`) vs `ETIMEDOUT`, `TIME-WAIT` (`net-04`, `net-05`) | Distinguish missing listener (`RST`) from firewall drop (`SYN` timeout) and rebind loopback socket cleanly (`ss -tulnp`). | Browser `pyodide` `testHarness` + `local-cli` Python TCP socket & `ss -tulnp` |
| **M3: DNS Resolution & Stale Cache Diagnosis** (`~35m`) | `CNAME` cycle, `NXDOMAIN` negative cache, high TTL (`net-06`) | Trace resolver output to break a `CNAME` loop, compute lowered migration TTL, and verify cache expiry. | Browser `pyodide` `testHarness` + `getent hosts` / optional `dig` |
| **M4: HTTP Framing & TLS Trust-Chain Fix** (`~35m`) | Missing intermediate CA, RFC 9525 SAN wildcard failure, safe retries (`net-07`, `net-08`) | Reject unsafe `verify=False`, repair incomplete certificate chain order, and fix non-idempotent `POST` retry policy. | Browser `pyodide` `testHarness` + `local-cli` `openssl x509` / `s_client` |
| **M5: Firewall Rule Order & Reverse Proxy `502`/`504`** (`~35m`) | Rule precedence, TLS termination, `X-Forwarded-For` / `Forwarded`, health checks (`net-09`) | Reorder shadowed firewall rules (`DENY *` before `ALLOW 443`), configure `/health` backend removal, and set connect/read timeouts. | Browser `pyodide` `testHarness` |
| **M6: Packet Trace Correlation & Incident Runbook** (`~35m`) | Wireshark display filters + 6-layer triage (`net-10`) | Inspect structured packet-capture events (or optional `.pcap` in Wireshark), classify exact failing layer per symptom, and produce a verified incident runbook. | Deterministic `pyodide` packet-trace `testHarness` + deliverable rubric |
