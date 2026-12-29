# Networking Fundamentals — Topic Coverage & Boundary Matrix

---

## 1. Required Academic Areas Mapped to Chapters & Evidence

| Audit Area | Subtopics Required | Target Chapter(s) | Primary Evidence IDs | Boundary / Exclusion Check |
|---|---|---|---|---|
| **A. Foundations** | Communication models, LAN/WAN, topologies, OSI & TCP/IP, PDUs & encapsulation, link MTU fit, switches vs. routers, NIC/MAC/Ethernet | `net-01` | `NET-EV-01`, `NET-EV-02` | Introduces layering as a diagnostic map; excludes physical-layer modulation/EE signaling and IP header fragmentation details (deferred to `net-03`). |
| **B. IP & Network Layer** | IPv4 binary/masks, CIDR (`/8`–`/32`, `/31`), RFC 1918 vs. loopback vs. link-local vs. public, network/broadcast, gateways, LPM routing, IPv4 frag/PMTUD, IPv6 (`::`, `/64`, `fe80::`), Basic IP NAT, ARP, ICMP | `net-02`, `net-03` | `NET-EV-03` – `NET-EV-08`, `NET-EV-19` | Focuses on IP addressing, routing, ARP, Basic NAT, ICMP, IPv6; defers port-based NAPT (`RFC 3022`) and `0.0.0.0` socket binds to `net-04`. Excludes BGP/OSPF ISP internals. |
| **C. Transport Layer** | TCP vs. UDP, 3-way handshake & 4-way teardown (`FIN`, `TIME-WAIT`, `RST` → `CLOSED`), byte-offset `seq`/ACK/retransmission, `rwnd` flow vs. `cwnd` congestion control, ports, ephemeral ports, `127.0.0.1` vs `0.0.0.0`, 5-tuple sockets, NAPT port translation | `net-04`, `net-05` | `NET-EV-06`, `NET-EV-09` – `NET-EV-11` | Conceptual `rwnd`/`cwnd`; excludes Linux C `socket()` syscalls & TCP congestion math proofs. |
| **D. DNS** | Hierarchy, recursive stub query vs. iterative referrals, `A`/`AAAA`/`CNAME`/`MX`/`NS`/`TXT`/`PTR`/`SOA`, TTL & negative caching, `/etc/hosts`, UDP→TCP fallback, `NXDOMAIN`/`SERVFAIL` | `net-06` | `NET-EV-12`, `NET-EV-13` | Teaches DNS mechanics + `dig`/`getent`; Linux `systemd-resolved` config remains in `lin-10`. |
| **E. Web & Application** | HTTP/1.1 framing, methods/idempotency, status codes (`2xx`–`5xx`, `401` vs `403`, `429`), headers/cookies/caching basics, `Keep-Alive` pooling, HTTP/2 & HTTP/3 (QUIC), reverse proxies & load balancers | `net-07`, `net-09` | `NET-EV-14`, `NET-EV-15`, `NET-EV-18` | Excludes Python `urllib`/`httpx` APIs (`pyf-21`) and FastAPI/Pydantic/OAuth 2.0 (Pack 03). |
| **F. Network Security** | TLS 1.3 hybrid crypto & forward secrecy, X.509 chains & RFC 9525 SANs, protocol threats (MITM, spoofing, SYN flood), stateless vs. stateful firewalls (`ufw`, `DROP` vs `REJECT`), TLS troubleshooting | `net-08`, `net-09` | `NET-EV-16` – `NET-EV-18`, `NET-EV-20` | Threat models & TLS/PKI in `net-08`; all firewall filtering & Security Groups consolidated cleanly in `net-09`. Excludes custom crypto, JWT internals, OAuth 2.0 (Pack 03). |
| **G. Practical Engineering** | Config/route inspection (`ip`, `ss`), DNS/HTTP/TLS troubleshooting (`dig`, `curl -v`, `openssl`), `ping`/`traceroute`, latency/throughput/jitter/loss, Wireshark/`tshark`/`tcpdump` capture analysis | `net-03` – `net-10`, Capstone | `NET-EV-08`, `NET-EV-11`, `NET-EV-13`, `NET-EV-19` – `NET-EV-22` | Distinguishes browser `network-sim` from local CLI (Linux + Windows/macOS equivalents) and external Wireshark tools honestly. |
| **H. Modern Infra & Distributed** | Service-to-service (`127.0.0.1` vs container/LAN IPs), proxies vs LBs vs API gateways, timeouts (DNS/connect/read) & partial failures, conceptual VPC/subnets/IGW/NAT GW/Security Groups | `net-04`, `net-07`, `net-09`, `net-10`, Capstone | `NET-EV-05`, `NET-EV-06`, `NET-EV-18` | Introductory systems model only; excludes Terraform/AWS IAM/Kubernetes CNI deep dives. |

---

## 2. Archived Book Disposition Matrix

| Archived Chapter | Disposition in Revised 10-Chapter Curriculum | What Is Reused vs. Replaced |
|---|---|---|
| `01-net-01-ip-ports-subnetting` | **Split & Expanded** across `net-01` (new Foundations), `net-02` (IPv4/CIDR), `net-03` (Routing/ARP/Basic NAT/IPv6), and `net-04` (Ports/Sockets/`parse_host_port`/`127.0.0.1` vs `0.0.0.0`). | **Reuse:** `ipaddress` example, `same_subnet()`, `parse_host_port()`, `net-ip-subnet` visual. **Remove:** `cs-06` prereq, placeholder SVG. |
| `02-net-02-tcp-vs-udp` | **Split & Expanded** across `net-04` (Ports/Sockets/NAPT/Handshake/Teardown/UDP) and `net-05` (Reliability/Flow/Congestion/Metrics). | **Reuse:** `missing_sequences()`, `deliver_in_order()`, `net-tcp-udp` visual. **Add:** `FIN`/`TIME-WAIT`/`RST`→`CLOSED`, `rwnd`/`cwnd`, throughput/loss. |
| `03-net-03-dns-resolution` | **Expanded** into `net-06`. | **Reuse:** `resolve_cname()`, `DnsCache`, `net-dns` visual. **Add:** Recursive vs. iterative contrast, `MX`/`NS`/`TXT`/`PTR`, negative TTL. |
| `04-net-04-http-methods-status` | **Expanded** into `net-07`. | **Reuse:** `parse_http_status_and_headers()`, `should_retry()`, `net-http` visual. **Add:** `Keep-Alive`, cookies/caching basics, HTTP/2 & HTTP/3 (QUIC). |
| `05-net-05-https-tls-certs` | **Expanded** into `net-08`. | **Reuse:** `verify_cert()`, `matches_san()` (updated to RFC 9525), `days_until_expiry()`, `net-tls` visual. **Add:** Protocol threat models, ECDHE/TLS 1.3 details. |
| `06-net-06-firewalls-proxies-lb` | **Expanded** into `net-09`. | **Reuse:** `evaluate_firewall()`, `RoundRobinBalancer`, `net-firewall-lb` visual. **Add:** `DROP` vs `REJECT`, L4/L7 routing, `502`/`504`, timeouts, VPC concepts. |

---

## 3. Cross-Book Non-Duplication Verification

- **`networking` vs. `cs`:** `networking` has `prerequisites: []` and zero references to `cs-*` chapter IDs.
- **`networking` vs. `linux`:** `networking` uses `ip`/`ss`/`dig`/`curl`/`openssl` without duplicating Linux OS internals (`systemd-resolved` DBus config, Netplan YAML syntax, `/proc/<pid>` ownership details in `lin-10`, SSH tunnels in `lin-11`, WSL2 `.wslconfig` in `lin-12`).
- **`networking` vs. `python` (`pyf-21`):** `networking` teaches protocol framing and safe retry semantics rather than `urllib`/`requests` Python libraries.
- **`networking` vs. Pack 03 (`fastapi-backend-engineering`, `reliable-api-engineering`):** `networking` teaches reverse proxies, network timeouts, and TLS boundaries conceptually, leaving ASGI/FastAPI, Pydantic, OAuth 2.0, rate-limit algorithms, and PostgreSQL idempotency stores cleanly to Pack 03.
