# Networking Fundamentals (`networking`) — Academic Blueprint

**Book ID:** `networking`  
**Slug:** `networking-fundamentals`  
**Title:** Networking Fundamentals  
**Short Title:** Networking  
**Subject:** Computer Networks & Web Protocols (`networking`)  
**Pack Membership:** `programming-foundations` (Pack 01 — `order: 5` in `pack.json`, `order: 4` subject in `subjects.json`; no cross-book prerequisite)  
**Target Lifecycle During Authoring:** `draft` / `pending_human_review` (currently `proposed` in catalog)  
**Structure:** 4 Modules · 10 Chapters (1,200 min / 20.0h) + 1 Integrated Capstone (3.5h)  
**Estimated Duration:** **23.5 hours** *(adjusted upward from the 22.0h audit estimate after independent academic review added breathing room to Module 1/2 chapters and re-scoped the 6-milestone capstone from 2.5h to 3.5h)*  
**Difficulty:** Foundational → Intermediate (Applied Engineering)  
**Authoring Schema Target:** `contentSchemaVersion: "1.0.0"` (`contentBlocks[]`), `experiment.runtime: "network-sim"` for chapters, `executionMode: "hybrid"` (`pyodide` / `local-cli`, `testHarness`) for Capstone, and planned competency `comp-networking-protocols-diagnostics` (added only when authorized during authoring).

---

## 1. Academic Philosophy & Engineering Goals

**Networking Fundamentals** replaces the surface-level 6-chapter archived draft (`3.6h`) and uncalibrated `12h` preview with a rigorous, first-principles systems curriculum tailored for software, backend, and data engineers.

1. **Packets and Protocols Before Libraries:** Learners understand what happens on the wire (frames, IP headers, ARP lookups, longest-prefix routing, TCP segments, DNS delegations, HTTP framing, TLS handshakes) before frameworks hide them behind `fetch()` or `httpx`.
2. **Evidence-Grounded Engineering:** Every protocol invariant is backed by primary IETF RFCs and official Linux/BIND/Wireshark references ([EVIDENCE_REGISTER.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-revision/networking/research/EVIDENCE_REGISTER.md)).
3. **Diagnostic Mental Models Over Rote Memorization:** Instead of memorizing OSI layer numbers in a vacuum, learners use layering, routing tables, socket states, and packet traces to isolate failures systematically from L1/L2 up to L7.
4. **Strict Prerequisite Ordering (No Forward Dependencies):** L1–L3 concepts (layers, link MTU, IPv4/CIDR, Basic IP-level NAT, routing, ICMP, IPv6) are mastered **before** L4 TCP/UDP ports, sockets, and port-overloaded NAPT (`net-04`); L4 transport and DNS (`net-04`–`net-06`) precede HTTP, TLS, firewalls/proxies, and packet-trace triage (`net-07`–`net-10`).
5. **Honest Execution Boundaries:** Browser Pyodide/React simulations (`runtime: "network-sim"`) model deterministic protocol math and state transitions; real OS stacks (`ip`, `ss`, `ping`, `getent`, `curl`, `openssl`, `dig`, `traceroute`) and packet captures (`Wireshark`/`tcpdump`) are clearly separated into local/external guides ([LOCAL_VALIDATION_REPORT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-revision/networking/research/LOCAL_VALIDATION_REPORT.md)).

---

## 2. Learner Profile & Prerequisite Contract

### Target Learner
- Engineering students and developers preparing for software engineering, backend APIs, cloud systems, and data pipelines.
- Assumes basic terminal navigation and introductory programming literacy (variables, loops, lists, dicts for browser Python protocol models).

### Entry Prerequisites (Non-Negotiable Independence)
- **`prerequisites: []`** — **Networking Fundamentals has no mandatory prerequisite.**
- **Zero dependency on Computer Science Fundamentals (`cs`)** or Linux (`linux`):
  - Binary masks, CIDR bit arithmetic, sockets, and packet states are taught from scratch.
  - Where Linux CLI diagnostic tools (`ip`, `ss`, `ping`, `getent`, `dig`, `curl`, `openssl`) appear in local verification guides, their networking semantics are explained directly with concise Windows (`ipconfig`, `route print`, `netstat -ano`, `Resolve-DnsName`) and macOS (`ifconfig`, `netstat -rn`, `lsof -i`) equivalents.
- **Catalog & Pack Reconciliation Required (Build Time):**
  - `content/proposed/books.json`, `content/catalog/books/networking.json`, and `content/catalog/catalog.json` (`L2173–L2253`) already specify `"prerequisites": []`, `"estimatedHours": 12`, and `"chapterCount": 6`. When the revised 10-chapter / 23.5h Book is authored, update `content/proposed/books.json` and regenerate `content/catalog/` via canonical catalog tooling (`npm run build:catalog`) rather than manually editing generated files. Also align `pack.json` ordering (`cs` 4, `networking` 5) vs. `subjects.json` (`networking` 4, `computer-science` 5), and ensure archived `book.json` / `curriculum-map.json` `"cs"` prerequisites are never copied forward.

---

## 3. Book-Level Learning Outcomes

Upon completing Networking Fundamentals, a learner will be able to:

1. **Trace Layered Encapsulation & L2/L3 Delivery (`understand`):** Explain how application data is encapsulated across TCP/UDP, IP, and Ethernet frames (`PDU` boundaries, link MTU), and how switches (MAC) and routers (IP + ARP/NDP) cooperate across LANs and WANs.
2. **Design & Evaluate IPv4/CIDR & IPv6 Addressing (`apply`):** Perform CIDR subnet calculations, distinguish private (`RFC 1918`), loopback, link-local, `/31` point-to-point, and `/32` ranges, and read IPv6 notation (`::1`, `fe80::`, `/64`).
3. **Trace Routing, NAT & ICMP Diagnostics (`analyze`):** Predict packet forwarding via longest-prefix routing tables and default gateways, explain IP-level NAT vs. port-overloaded NAPT (`RFC 3022`), and interpret ICMP responses (`Echo`, `Time Exceeded`, `Destination Unreachable`) without conflating ICMP blocking with port unreachability.
4. **Analyze Transport Protocols & Socket Lifecycles (`analyze`):** Contrast UDP datagrams (`RFC 768`) with TCP byte streams (`RFC 9293` — 3-way handshake, `FIN`/`TIME_WAIT`, `RST` abort returning to `CLOSED`, `rwnd` flow control vs. `cwnd` congestion control, 5-tuple multiplexing, `127.0.0.1` vs `0.0.0.0` socket binding).
5. **Diagnose DNS Resolution & Caching (`apply`):** Separate stub recursive queries from iterative referrals across Root/TLD/Authoritative servers, interpret `A`/`AAAA`/`CNAME`/`NS`/`MX`/`TXT`/`PTR`/`SOA` records, and debug TTL propagation and `NXDOMAIN`/`SERVFAIL` outages.
6. **Evaluate HTTP Evolution, TLS Trust & Edge Infrastructure (`evaluate`):** Analyze HTTP/1.1 framing, safe/idempotent retry semantics, HTTP/2 multiplexing and HTTP/3 (QUIC), TLS 1.3 + X.509 (`RFC 5280`, `RFC 9525`) trust validation, stateful firewalls, reverse proxies (`RFC 7239`), load balancers, and cloud VPC/distributed timeout failures.
7. **Investigate Multi-Layer Outages Using Diagnostic Tools (`create`):** Apply a bottom-up troubleshooting workflow (`ip`, `ss`, `ping`, `traceroute`, `dig`, `curl -v`, `openssl s_client`, Wireshark/`tshark` filters) to isolate real connectivity, latency, packet-loss, and security failures.

---

## 4. Module & Chapter Progression Overview (10 Chapters + Capstone)

| Module | Chapter ID | Title | Mins | Hours | Visual / Asset |
|---|---|---|---:|---:|---|
| **M1: Foundations & Addressing** (`6.0h`) | `net-01` | Network Models, Encapsulation & Link Layer | 105 | 1.75h | New SVG: `net-encapsulation-stack.svg` (via `diagram` block) |
| | `net-02` | IPv4 Addressing, CIDR Subnetting & Subnet Design | 120 | 2.0h | Existing React `net-ip-subnet` (upgrade planned) |
| | `net-03` | Routing, Gateways, ARP, Basic NAT, ICMP & IPv6 | 135 | 2.25h | New SVG: `net-routing-arp-nat.svg` (via `diagram` block) |
| **M2: Transport & DNS** (`5.75h`) | `net-04` | Ports, Sockets, UDP, NAPT & TCP Lifecycle | 135 | 2.25h | Existing React `net-tcp-udp` (upgrade planned) |
| | `net-05` | TCP Reliability, Flow/Congestion Control & Metrics | 105 | 1.75h | New SVG: `net-tcp-window-congestion.svg` (via `diagram` block) |
| | `net-06` | DNS Architecture, Records, Caching & Failures | 105 | 1.75h | Existing React `net-dns` (upgrade planned) |
| **M3: Web, Security & Infra** (`6.0h`) | `net-07` | HTTP/1.1 Semantics, Reuse, HTTP/2 & HTTP/3 | 120 | 2.0h | Existing React `net-http` + SVG `net-http-evolution.svg` |
| | `net-08` | HTTPS, TLS 1.3, PKI Trust & Protocol Threat Models | 120 | 2.0h | Existing React `net-tls` (upgrade planned) |
| | `net-09` | Firewalls, Reverse Proxies, Load Balancers & Cloud VPCs | 120 | 2.0h | Existing React `net-firewall-lb` (upgrade planned) |
| **M4: Diagnostics & Engineering** (`5.75h`) | `net-10` | Layered Troubleshooting & Packet Capture (Wireshark) | 135 | 2.25h | New SVG: `net-layered-triage.svg` (via `diagram` block) |
| | `net-capstone` | **Capstone:** Network Traffic & Outage Investigation Lab | — | **3.5h** | 6-milestone hybrid investigation project |
| **Chapters Subtotal** | **10 Chapters** | | **1,200m** | **20.0h** | |
| **Total** | **10 Ch + Capstone** | | **1,200m** | **23.5h** | **6 React visuals + 5 technical SVGs** |

*(Full chapter IDs use the `net-XX-<slug>` convention detailed in `NETWORKING_CHAPTER_CATALOG.md`.)*

---

## 5. Evaluation & Upgrade Plan for Existing React Visualizations

Inspected directly in [NetworkingVisuals.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/NetworkingVisuals.tsx), [visualizationRegistry.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/visualizationRegistry.tsx), and [VisualizationHost.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/VisualizationHost.tsx). All six registered IDs should be **reused** for schema compatibility, with two important platform facts accounted for:

- `VisualizationHost.tsx` renders non-registered visualization IDs (such as `net-01`, `net-03`, `net-05`, `net-10`) as plain descriptive cards (`Mark Visual Model Reviewed`); it does **not** render SVG files. Therefore, all 5 new technical SVGs (`net-encapsulation-stack.svg`, `net-routing-arp-nat.svg`, `net-tcp-window-congestion.svg`, `net-http-evolution.svg`, `net-layered-triage.svg`) must be embedded directly via `type: "diagram"` `contentBlocks[]`.

| Visualization ID | Current Technical Accuracy & Behavior | Required Improvements (When Platform UI Is Updated) |
|---|---|---|
| `net-ip-subnet` | **Mostly accurate:** Already computes 32-bit network, netmask, broadcast, binary split, and `/31` (`2`) / `/32` (`1`) usable counts correctly in code. | Expand slider range from `min={16} max={30}` to `min={8} max={32}` so `/8`, `/31`, and `/32` can be selected; validate octet text cleanly instead of turning invalid input into `0`; show RFC 1918 vs. loopback vs. public badge. |
| `net-tcp-udp` | **Simplified:** Interactive TCP/UDP toggle + Packet #2 drop checkbox; correctly notes UDP drops Datagram #2 without retransmission, and models 3-way handshake and HoL blocking. | Add byte-offset `seq`/`ack` increments, 4-way `FIN`/`TIME_WAIT` teardown, `RST` abort to `CLOSED`, and `rwnd`/`cwnd` concepts; distinguish message boundaries (UDP) from unstructured byte streams (TCP). |
| `net-dns` | **Protocol-label bug:** Labels the Root → `.com` → Authoritative hop sequence **"Cold Cache (Recursive Walk)"**, conflating recursive client queries with **iterative** referrals. | **Priority fix:** Rename label to **"Cold Cache (Iterative Referrals)"**, contrast Step 1 (recursive) vs. Steps 2–4 (iterative), add `/etc/hosts` + stub cache check, `CNAME` chase, `NXDOMAIN` negative cache, and `AAAA` query toggle. |
| `net-http` | **Header/framing gap:** Allows `POST` with JSON body without a `Content-Length` header (violating RFC 9112 §6.3), and omits reason phrases (`HTTP/1.1 200` instead of `200 OK`). | **Priority fix:** Add `Content-Length` automatically on `POST` requests, display RFC 9112 reason phrases (`200 OK`, `201 Created`, `429 Too Many Requests`), add `PUT`/`DELETE`, and add an HTTP/2 multiplexed stream comparison view. |
| `net-tls` | **Accurate for TLS 1.3 happy/fail paths:** Shows ClientHello SNI + ECDHE, ServerHello + Cert + Verify, `valid`/`expired`/`mismatch`. | Add `untrusted_ca` and `missing_intermediate` failure modes; highlight that `ClientHello` SNI is unencrypted by default while server cert is encrypted in TLS 1.3. |
| `net-firewall-lb` | **Accurate LB basics, static firewall:** Models backend health toggles, round-robin routing, and `503` outage. | Make firewall rules interactive (port `:5432` vs `:443` vs `:22`, rule-order trap), show `X-Forwarded-For` insertion, and distinguish `502`/`504` gateway errors from `503`. |

Replace the 3-box placeholder [network-request-lifecycle.svg](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/archive/networking-fundamentals/assets/network-request-lifecycle.svg) with the 5 new technical SVG diagrams above.

---

## 6. Cross-Book Curriculum Boundaries (Avoid Redundancy)

| Book | Boundary Rule |
|---|---|
| **Python Fundamentals (`pyf-21`)** | Networking teaches HTTP wire framing, retry safety, and connect/read timeouts; **does not** teach `urllib`/`requests` client architecture, JSON parsing idioms, or Python dependency injection. |
| **Linux (`lin-10`, `lin-11`, `lin-12`)** | Networking uses `ip`, `ss`, `ping`, `dig`, `curl`, `openssl`, and `tcpdump` as diagnostic lenses across OSes; **does not** duplicate Linux Netplan, `systemd-resolved` DBus config, `/proc` PID permissions, SSH key/tunnel workflows, or WSL2 `.wslconfig`. |
| **CS Fundamentals (`cs`)** | Networking stays completely independent (`prerequisites: []`); **does not** teach CPU caches, page tables, threads/locks, or asymptotic Big-O analysis. |
| **Pack 03 (`fastapi-backend-engineering`, `reliable-api-engineering`)** | Networking introduces stateless HTTP, `401`/`403`, cookies, reverse proxies vs. load balancers vs. API gateways conceptually, and network timeouts/partial failures; **does not** teach FastAPI/ASGI, Pydantic DTOs, OAuth 2.0/JWT flows, token-bucket implementations, or PostgreSQL `Idempotency-Key` tables. |

---

## 7. Capstone Blueprint: **Network Traffic & Outage Investigation Lab**

- **Proposed ID:** `network-traffic-and-outage-lab` (`scope: "book"`, `executionMode: "hybrid"`, **`estimatedHours: 3.5`**, milestone schema runtimes: `"pyodide"` / `"local-cli"` with `testHarness`)
- **Structure:** 6 integrated milestones (detailed in `NETWORKING_PRACTICAL_LAB_PLAN.md`) combining deterministic Pyodide investigation tools with real local WSL2/terminal (`ip`, `ss`, `curl`, `openssl`) and packet-trace analysis:
  - **M1:** Addressing, CIDR & Gateway Routing Diagnosis (fix mis-sized `/25` subnet & missing default route).
  - **M2:** Socket Binding, Ephemeral Ports & TCP Failure Triage (`127.0.0.1` bind failure vs. `SYN` timeout vs. `RST` abort to `CLOSED`).
  - **M3:** DNS Resolution & Stale Cache Diagnosis (`CNAME` loop, `NXDOMAIN` negative cache, stale high-TTL `A` record).
  - **M4:** HTTP Framing, TLS Chain Expiry & SNI Diagnosis (missing intermediate CA, RFC 9525 SAN wildcard failure, retry safety on `POST` vs `GET`).
  - **M5:** Edge Firewall Rule-Order & Reverse Proxy `502`/`503`/`504` Triage (shadowed `DENY`, upstream connect timeout, `X-Forwarded-For` / `Forwarded`).
  - **M6:** End-to-End Packet Trace & Multi-Layer Incident Report (correlate packet-capture timeline + `ip`/`ss`/`curl` evidence into a verified root-cause runbook).
