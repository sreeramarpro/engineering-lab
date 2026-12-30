# Networking Fundamentals — Learner Execution & Time-Budget Guide

This guide explains how browser simulations, local terminal labs, and external tools work together in **Networking Fundamentals** (`20.0h` across 10 chapters + `3.5h` capstone = **`23.5h`** total).

---

## 1. Execution Tiers & Tool Requirements

### A. Browser-Only Simulations (`runtime: "network-sim"` / `"pyodide"`)
- **What runs here:** All chapter `experiment` starter cells, `code-challenge` practice exercises, `masteryChallenge` assessments, interactive React visualizers (`net-ip-subnet`, `net-tcp-udp`, `net-dns`, `net-http`, `net-tls`, `net-firewall-lb`), and all 6 capstone milestone `testHarness` graders (`pyodide` v0.27.3 WebAssembly Worker).
- **What they simulate:** Bitwise CIDR/VLSM math, encapsulation/LPM routing, 5-tuple TCP state transitions, HoL reassembly buffers, DNS cache TTLs/`CNAME` loops, HTTP framing/retry policies, simplified X.509 metadata checks, firewall rule order, and packet-trace event correlation.
- **Hard Limitations:** Browser Pyodide **cannot** open raw OS sockets, send ICMP `ping` probes, query live UDP `:53` DNS servers, perform cryptographic TLS handshakes, or sniff live NIC traffic. Always treat in-browser Python outputs as deterministic educational models rather than live OS observations.

### B. WSL2 / Linux Terminal Activities (`localGuide` & `net04-p5`)
- **Core Zero-Install Tools (Ubuntu 24.04 / Linux):** `ip` (`ip link`, `ip -br addr`, `ip route`, `ip neigh`), `ss` (`ss -tulnp`, `ss -tan`), `ping`, `getent hosts`, `curl`, `openssl`, and `python3`.
- **Expected Permissions:** All required local drills (including `net04-p5` port-conflict resolution on `127.0.0.1:18094` and disposable `openssl s_server` / `s_client` checks) run **unprivileged** without `sudo`. Note that unprivileged `ss -tulnp` intentionally hides `Process` PIDs for root-owned listeners (such as `systemd-resolved` on `:53`).
- **Cross-OS Equivalents:** Windows (`ipconfig`, `route print`, `arp -a`, `netstat -ano`, `Resolve-DnsName`, `tracert`) and macOS (`ifconfig`, `netstat -rn`, `lsof -i`) equivalents are noted alongside Linux commands.

### C. External / Optional Tools
- **`curl` & `openssl`:** Preinstalled on most Linux/WSL2/macOS setups; used offline against local loopback servers (`127.0.0.1`) in Chapters 07, 08, 10, and Capstone M4.
- **`dig` (`dnsutils`) & `traceroute` (`iputils-tracepath` / `traceroute`):** Often absent on minimal WSL2 images; taught with authentic sample outputs so skipping installation never blocks chapter completion.
- **`tcpdump` & `Wireshark` / `tshark`:** Live NIC capture requires host installation and elevated permissions (`CAP_NET_RAW` / `wireshark` group / Administrator). Inside WSL2, `eth0` captures guest VM traffic only, not host Wi-Fi frames directly. **All packet-trace labs and Capstone M6 run deterministically in browser Pyodide over supplied trace datasets; live capture is strictly optional.**

### D. Required vs. Optional & Evidence Retained for Capstone
- **Required for Mastery:** Chapter `experiment` run, all `practice[]` exercises (including self-rubric `short-answer` and `practical-challenge` items), all `assessment.questions[]`, `masteryChallenge`, and Capstone M1–M6 harnesses + `RUNBOOK.md` + `tests/test_diagnostics.py`.
- **Optional (Non-Blocking):** Installing `dig`/`traceroute`, capturing `.pcap` files in `tcpdump`/Wireshark.
- **Evidence to Retain:** Save your `RUNBOOK.md` entries, `ss -tulnp` / `openssl` / `curl -iv` outputs, and verified `src/diagnostics/m1_routing.py`–`m6_triage.py` solutions for final submission.

---

## 2. Reconciled Learning-Time Breakdown (`23.5h` Total Estimate)

*Note: Per-section minutes below are instructional design estimates calibrated to reading depth, worked examples, and hands-on tasks. In particular, Chapter 07 (`120m`) is preserved as a **provisional estimate** (alongside the `20.0h` chapter / `23.5h` total budget) and should be recalibrated against actual learner completion times when the user studies the Book.*

| Chapter / Project | Reading & Concepts (`A`+`B`) | Worked Examples & Visual (`C`+`D`) | Experiment & Guided Practice (`E`+`F`) | Troubleshooting, Context & Assessment (`G`+`H`+`T`) | Total |
|---|---:|---:|---:|---:|---:|
| **Ch 01:** `net-01` Models & Encapsulation | `30m` | `30m` | `30m` | `15m` | **105m** (`1.75h`) |
| **Ch 02:** `net-02` IPv4 & CIDR/VLSM | `35m` | `30m` | `35m` | `20m` | **120m** (`2.00h`) |
| **Ch 03:** `net-03` Routing, ARP, NAT, ICMP, IPv6 | `40m` | `30m` | `40m` | `25m` | **135m** (`2.25h`) |
| **Ch 04:** `net-04` Ports, Sockets, UDP & TCP | `40m` | `30m` | `40m` | `25m` | **135m** (`2.25h`) |
| **Ch 05:** `net-05` TCP Reliability & BDP | `30m` | `30m` | `30m` | `15m` | **105m** (`1.75h`) |
| **Ch 06:** `net-06` DNS Hierarchy & Caching | `30m` | `30m` | `30m` | `15m` | **105m** (`1.75h`) |
| **Ch 07:** `net-07` HTTP Semantics & Evolution | `35m` | `30m` | `35m` | `20m` | **120m** (`2.00h`) |
| **Ch 08:** `net-08` HTTPS, TLS 1.3 & PKI | `35m` | `30m` | `35m` | `20m` | **120m** (`2.00h`) |
| **Ch 09:** `net-09` Firewalls, Proxies & LBs | `35m` | `30m` | `35m` | `20m` | **120m** (`2.00h`) |
| **Ch 10:** `net-10` Diagnostics & Wireshark | `40m` | `30m` | `35m` | `30m` | **135m** (`2.25h`) |
| **Chapters Subtotal** (`10` Chapters) | **350m** | **300m** | **345m** | **205m** | **1,200m (`20.0h`)** |
| **Capstone:** `network-traffic-and-outage-lab` (`M1`–`M6` × `~35m`) | — | — | `175m` (M1–M5) | `35m` (M6 + Runbook) | **210m (`3.5h`)** |
| **Book + Capstone Total** | **350m** | **300m** | **520m** | **240m** | **1,410m (`23.5h`)** |
