# Networking Fundamentals — Comprehensive Curriculum Coverage Audit

**Date:** 2026-12-29  
**Book ID / Slug:** `networking` / `networking-fundamentals`  
**Pack Membership:** `programming-foundations` (Pack 01 — Phase 1: *Become Technically Independent*)  
**Lifecycle Status Audited:** `proposed` (`content/proposed/`, `content/catalog/`) / `draft` (`content/archive/networking-fundamentals/`)  
**Audit Type:** Read-only academic & repository coverage audit (pre-blueprint)

---

## Executive Summary

The existing Networking curriculum artifacts consist of two divergent layers: a **3.6-hour, 6-chapter archived draft** (`content/archive/networking-fundamentals/`) migrated from Phase 1 TypeScript data, and a **12-hour, 6-chapter proposed outline** (`content/proposed/books.json`, `content/catalog/books/networking.json`) that retains the exact same six chapter IDs with inflated 2.0-hour placeholder estimates.

While the existing six topics capture essential developer checkpoints (IPv4/CIDR, TCP vs. UDP, DNS, HTTP/1.1, TLS, firewalls/proxies/LB), **both the archived book and the 6-chapter preview are significantly under-scoped** for building durable mental models and diagnostic fluency in modern software and data engineering. Major foundational layers—network communication models, OSI vs. TCP/IP encapsulation, L2 switching/MAC/Ethernet/ARP, routing tables and default gateways, NAT/PAT, IPv6, ICMP diagnostics, TCP teardown/congestion control, HTTP/2 and HTTP/3 (QUIC), practical packet-capture analysis (Wireshark/`tcpdump`), and distributed-system failure behaviors (timeouts, resets, retry amplification, VPC/subnet isolation)—are missing or reduced to single sentences.

Furthermore, a **prerequisite defect persists in the archived Networking artifacts** (`content/archive/networking-fundamentals/book.json` and `curriculum-map.json`), which list `"prerequisites": ["cs"]` and `cs-06-memory-cpu-storage`, whereas `content/proposed/books.json`, `content/catalog/books/networking.json`, and `content/catalog/catalog.json` (`L2173–L2253`) already align on `"prerequisites": []` (`estimatedHours: 12`, `chapterCount: 6`). Meanwhile, `content/packs/programming-foundations/pack.json` orders `cs` at `order: 4` and `networking` at `order: 5`, whereas `content/proposed/subjects.json` orders `networking` `4` and `computer-science` `5`.

**Key Audit Recommendations:**
1. **Do not constrain the redesign to 6 chapters or 12 hours.** A rigorous, first-principles Networking Book meeting Engineering Lab's standard (`CURRICULUM_STANDARDS.md`, matching `linux` and `git`) requires **~20–24 hours across ~10 structured chapters** (organized into 4 modules plus an integrated capstone/diagnostic project).
2. **Enforce strict prerequisite independence:** Keep `prerequisites: []` (no dependency on Computer Science Fundamentals); assume only basic terminal familiarity and introductory Python/programming literacy.
3. **Preserve and upgrade interactive UI capabilities:** Reuse the six already-registered React visualizers (`net-ip-subnet` through `net-firewall-lb`), replace the generic 3-box placeholder `network-request-lifecycle.svg`, migrate all chapters to `contentSchemaVersion: "1.0.0"` `contentBlocks[]`, and clearly separate browser-safe `network-sim`/`pyodide` models from local CLI (`ip`, `ss`, `dig`, `curl`, `openssl`, `ping`, `traceroute`) and packet-capture (`Wireshark`/`tshark`/`tcpdump`) labs.

---

## 1. Existing Curriculum Inventory

### 1.1 Repository & Metadata Artifacts

| Artifact | Current State / Key Values | Findings & Discrepancies |
|---|---|---|
| [content/proposed/books.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/proposed/books.json) | `id: "networking"`, `estimatedHours: 12`, `prerequisites: []`, `proposedChapters`: 6 chapters (`2.0h` each), `net-lo-1`..`net-lo-5`. | Explicitly states *"Independently accessible without prior Computer Science Fundamentals"*; 2.0h/chapter is an uncalibrated placeholder over the archived 35–40m chapters. |
| [content/proposed/subjects.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/proposed/subjects.json) | `id: "networking"`, `title: "Computer Networks & Web Protocols"`, `order: 4`. | Placed before `computer-science` (`order: 5`), consistent with no CS prerequisite. |
| [content/catalog/books/networking.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/catalog/books/networking.json) | Matches `content/proposed/books.json` (`12h`, `chapterCount: 6`, `prerequisites: []`, `publicationStatus: "proposed"`). | Notes `offlineSupported: false`, `practicalExercisesCount: 0`, `assessmentQuestionsCount: 0`, `glossaryTermsCount: 0`. |
| [content/catalog/catalog.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/catalog/catalog.json#L2173-L2253) | `prerequisites: []`, `estimatedHours: 12`, `chapterCount: 6`, 5 `net-lo-*` outcomes. | Matches `content/proposed/books.json` (`12h` / `6`-chapter placeholder) and must be updated via `npm run build:catalog` when the expanded blueprint is authored. |
| [content/packs/programming-foundations/pack.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/packs/programming-foundations/pack.json#L54-L69) | `cs` (`order: 4`, `required: false`, `lifecycleHint: "proposed"`); `networking` (`order: 5`, `required: false`, `lifecycleHint: "proposed"`). | Orders `cs` before `networking`, whereas `content/proposed/subjects.json` orders `networking` (`4`) before `computer-science` (`5`). *(Also note `git` still shows `lifecycleHint: "published"` despite being `draft`.)* |
| [content/archive/networking-fundamentals/book.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/archive/networking-fundamentals/book.json) | `"Course 4 — Networking Fundamentals"`, `estimatedHours: 3.6`, `prerequisites: ["cs"]`, `lifecycleStatus: "draft"`. | Legacy `"Course 4 — "` naming; `3.6h` (`215` mins total) reflects surface-level coverage. |
| [content/archive/networking-fundamentals/curriculum-map.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/archive/networking-fundamentals/curriculum-map.json) | `bookPrerequisites: ["cs"]`, `externalPrerequisites: ["cs-06-memory-cpu-storage"]`. | **Stale broken dependency:** `cs-06-memory-cpu-storage` was an archived CS chapter ID (`cs-06` in the revised CS blueprint is OS Filesystems & System Calls, unrelated to networking). |
| [content/archive/networking-fundamentals/glossary.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/archive/networking-fundamentals/glossary.json) | Only **4 terms**: `g-cidr`, `g-tcp-handshake`, `g-dns`, `g-tls`. | Severely incomplete; omits OSI/TCP-IP, MAC, ARP, Gateway, NAT, IPv6, ICMP, UDP, Socket, Ephemeral Port, `TIME_WAIT`, Congestion Control, HTTP/2, QUIC, X.509, CA, SNI, Forward/Reverse Proxy, Load Balancer. |
| [content/archive/networking-fundamentals/references.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/archive/networking-fundamentals/references.json) | Only **2 references**: RFC 9110 (HTTP Semantics) and MDN HTTP Overview. | Missing primary IETF/RFC and tooling references for IPv4/CIDR (RFC 4632), RFC 1918, IPv6 (RFC 8200), TCP (RFC 9293), UDP (RFC 768), DNS (RFC 1034/1035), TLS 1.3 (RFC 8446), HTTP/2 (RFC 9113), HTTP/3 (RFC 9114), Linux `ip`/`ss`, `dig`, `curl`, Wireshark. |
| [content/archive/networking-fundamentals/assets/network-request-lifecycle.svg](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/archive/networking-fundamentals/assets/network-request-lifecycle.svg) | Generic 3-box template (`1. Concept & Model` → `2. Internal State` → `3. Verified Lab Task`). | **Placeholder diagram** — depicts zero actual networking mechanics. Must be discarded and replaced. |
| [content/archive/networking-fundamentals/quality-report.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/archive/networking-fundamentals/quality-report.json) | `lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`. | Notes verbatim Phase 1 migration prior to `CURRICULUM_STANDARDS.md` authoring depth. |

### 1.2 Platform Execution & Visualization Inventory

- **Execution Runtimes ([src/lib/packages/schemas.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/schemas.ts#L158)):**
  - `ChapterSchema` supports `experiment.runtime`: `'pyodide' | 'wsl-local' | 'git-sim' | 'network-sim' | 'declarative'`.
  - **Pyodide `0.27.3` ([src/lib/pyodide/runtimeCache.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/pyodide/runtimeCache.ts)):** Executes in a browser Web Worker (`/workers/pyodide-worker.js`). Supports pure-Python standard library computation (`ipaddress`, `urllib.parse`, string/packet struct parsing, protocol state machines), but **cannot** open raw OS TCP/UDP sockets, send ICMP `ping` packets, perform `traceroute`, execute live UDP DNS queries, or capture network frames (`pcap`).
  - **Existing UI Visualizations ([src/components/visualizations/NetworkingVisuals.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/NetworkingVisuals.tsx) & [visualizationRegistry.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/visualizationRegistry.tsx)):**
    Six interactive React components are already built and registered:
    `net-ip-subnet`, `net-tcp-udp`, `net-dns`, `net-http`, `net-tls`, `net-firewall-lb`.
    Additional chapters beyond those six can use declarative visual specs (`VisualizationHost` fallback) paired with real, dedicated offline SVG diagrams under `assets/` without modifying platform code.

---

## 2. Chapter-by-Chapter Coverage Assessment (Archived Book vs. Standards)

Every archived chapter (`01-net-01` through `06-net-06`) fails modern `CURRICULUM_STANDARDS.md` requirements in structure (no `contentSchemaVersion: "1.0.0"` `contentBlocks[]`, empty `"troubleshooting": []`, `1` assessment MCQ + `2` practice items) and depth (`35–40` minutes each). However, several Python simulations and coding challenges are sound and reusable.

| Archived Chapter | Existing Strengths & Reusable Assets | Deficiencies, Omissions & Inaccuracies | Reuse Verdict |
|---|---|---|---|
| **Ch 1:** `net-01-ip-ports-subnetting` (`40m`) | Clear `/24` vs `/25` misconception, Python `ipaddress` code example, `same_subnet()` practice, `parse_host_port()` mastery, `127.0.0.1` vs `0.0.0.0` binding question, `net-ip-subnet` interactive visual. | **False prerequisite:** depends on `cs-06-memory-cpu-storage`. Skips OSI/TCP-IP layering, MAC/Ethernet, ARP (`L2`↔`L3`), routing tables / longest-prefix match mechanics, NAT/PAT, IPv6, and ICMP. No `troubleshooting[]`. `192.168.1.0/24` claims `254 usable` without noting RFC 3021 (`/31` point-to-point) or cloud reserved IPs. Uses stale `assets/network-request-lifecycle.svg`. | **Split & Expand:** Separate **Foundations/L2/Encapsulation** from **IP Addressing, CIDR, Routing, NAT & IPv6**. Reuse `ipaddress`, `same_subnet`, and `parse_host_port`. |
| **Ch 2:** `net-02-tcp-vs-udp` (`35m`) | Good `TCP` byte-stream vs message misconception, `SYN → SYN-ACK → ACK` step-up, `deliver_in_order()` sliding-window/HoL challenge, `missing_sequences()`, `net-tcp-udp` visual. | `experiment.starterCode` is hardcoded to `"network-sim"` but explains packet arrival conceptually without demonstrating TCP **teardown** (`FIN`/`ACK`, `TIME_WAIT`, `RST`), **flow control (`rwnd`) vs. congestion control (`cwnd`)**, ephemeral source ports, 4-tuple socket identity, or realistic timeout vs. `ECONNREFUSED` diagnostics. | **Expand deeply:** Add termination, `TIME_WAIT`, `RST`, flow vs. congestion control, socket 4-tuples, and diagnostic labs. Reuse `missing_sequences` and `deliver_in_order`. |
| **Ch 3:** `net-03-dns-resolution` (`35m`) | Clear TTL migration scenario (`net03-p1`), `resolve_cname()` cycle-safe lab, `DnsCache` expiry mastery (`net03-mastery`), `dig +trace` snippet, `net-dns` visual. | Conflates recursive and iterative queries in a single walk without contrasting what the **stub resolver**, **recursive resolver**, and **authoritative server** each do. Omits `MX`, `NS`, `PTR`, `SOA` explanation, negative TTL caching (`NXDOMAIN`), `/etc/hosts` + OS stub precedence, and DNS over UDP→TCP fallback. | **Reuse core + Expand:** Retain `resolve_cname` and `DnsCache`; deepen resolver mechanics, record types, and `dig`/`nslookup` troubleshooting. |
| **Ch 4:** `net-04-http-methods-status` (`35m`) | Accurate `401` vs `403` distinction, idempotency + `POST` double-charge misconception, `parse_http_status_and_headers()`, `should_retry()`, `net-http` visual. | Covers **only HTTP/1.1** in any depth (HTTP/2 multiplexing is one sentence; HTTP/3/QUIC is unmentioned). Missing cookies/headers depth, `Keep-Alive` connection reuse, content negotiation, `Cache-Control`/`ETag`, and `chunked` vs `Content-Length` framing examples. Note: `relatedChapters` points to `pyf-21-http-web-apis` (valid Python ID, though Pack 01 learners may study Networking before finishing Ch 21). | **Reuse core + Expand:** Keep parser and idempotent retry challenges; expand connection reuse, HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC), headers, and cookies/caching. |
| **Ch 5:** `net-05-https-tls-certs` (`35m`) | Strong hybrid-crypto misconception (asymmetric handshake → symmetric stream), `verify_cert()`, `matches_san()` RFC 6125 wildcard challenge, `days_until_expiry()` chain mastery, `openssl s_client` snippet, `net-tls` visual. | Missing TLS 1.2 vs TLS 1.3 handshake differences, ECDHE / Forward Secrecy explanation, root vs intermediate vs leaf CA verification details, OCSP/revocation concepts, and broader **Network Security** (threat model: eavesdropping, MITM, DNS/ARP spoofing, SYN flood/DoS, port scanning). References stale `linux-06-cli-tools-ssh`. | **Expand into Security + TLS:** Keep `matches_san` and `days_until_expiry`; add PKI/chain validation depth, security threat models, and `openssl`/`curl` failure triage. |
| **Ch 6:** `net-06-firewalls-proxies-lb` (`35m`) | Good `X-Forwarded-For` misconception, `evaluate_firewall()` first-match order lab, `RoundRobinBalancer` mastery, `ufw` snippet, `net-firewall-lb` visual. | Jams **three distinct topics** (stateful firewalls, reverse proxies, load balancing) into 35 minutes. Omits L4 vs. L7 load balancing, least-connections / weighted routing, proxy timeouts (`502`/`504` vs `503`), connection draining, and cloud security groups / VPC boundary mapping. References stale `linux-04-processes-systemd` and `git-05-github-actions`. | **Split & Expand:** Separate **Firewalls & Security Boundaries** (or pair with Network Security) from **Reverse Proxies, Load Balancers & Modern App Networking**. |

---

## 3. Missing and Underdeveloped Concepts (By Investigation Area)

### A. Networking Foundations — **Severely Underdeveloped (Mostly Missing)**
- **Missing:** Network communication models (circuit-switched vs. packet-switched, client-server vs. peer-to-peer), LAN vs. WAN vs. MAN/VPN scope, physical/logical topologies (star/switched LAN, mesh WAN), **OSI (7-layer) and TCP/IP (4/5-layer) models** (taught critically as diagnostic reference maps, not rote memorization), **encapsulation & decapsulation** (Application data → TCP segment → IP packet → Ethernet frame → wire bits), network device responsibilities (L2 Switch MAC table vs. L3 Router routing table vs. Access Point vs. Gateway), NICs, MAC addresses (OUI + device ID, broadcast `ff:ff:ff:ff:ff:ff`), and Ethernet frames/MTU (`1500` bytes).
- **Assessment:** Learners currently jump straight into `192.168.1.10/24` without understanding *how* a frame travels across a local switch vs. across routers, or what happens to headers at each layer.

### B. IP Addressing and Network Layer — **Partially Covered; Critical Mechanisms Missing**
- **Covered:** IPv4 dotted-quad, basic CIDR (`/24`, `/26`), RFC 1918 private ranges, `127.0.0.1` vs `0.0.0.0`.
- **Missing / Underdeveloped:**
  - Network address vs. broadcast address vs. usable host math across variable prefixes (`/16`..`/32`) and subnet splitting (VLSM intuition).
  - **Default gateways** and **routing tables** (longest-prefix match across local subnet route `scope link`, default route `0.0.0.0/0 via <gw>`, multi-hop forwarding).
  - **ARP (Address Resolution Protocol):** Why L3 IP needs L2 MAC on Ethernet LANs (`who-has`), ARP cache, and why routers rewrite L2 MAC headers per hop while preserving end-to-end src/dst IPs.
  - **NAT & PAT (Network Address / Port Translation):** Why RFC 1918 hosts cannot route directly on the public internet, how stateful NAT rewrites `(private_ip:port ↔ public_ip:port)`, and why inbound connections fail without port forwarding / reverse proxies.
  - **IPv6 fundamentals:** Why 4.3B IPv4 addresses exhausted, 128-bit hex compression (`::`), `/64` interface prefix, global unicast vs. loopback (`::1`) vs. link-local (`fe80::/10`), dual-stack precedence.
  - **ICMP:** Error/control plane (`Echo Request`/`Reply`, `Destination Unreachable`, `Time Exceeded`), and why blocked ICMP (`ping` failing) does **not** mean TCP `:443` is unreachable.

### C. Transport Layer — **Half-Covered; Reliability & State Lifecycles Underdeveloped**
- **Covered:** TCP 3-way handshake, sequence numbers, basic HoL blocking, TCP vs. UDP overview.
- **Missing / Underdeveloped:**
  - **Connection termination:** 4-way `FIN`/`ACK` close, half-closed sockets, **`TIME_WAIT`** (preventing delayed old segments from corrupting a reused port), **`RST` (Reset)** packets (`Connection reset by peer` vs. `Connection refused` when no process listens).
  - **Flow control (`rwnd`) vs. Congestion control (`cwnd`):** Distinguishing receiver buffer backpressure from network-path congestion control (slow start, AIMD / loss detection) conceptually.
  - **Ports, sockets & multiplexing:** Well-known (`0–1023`), registered (`1024–49151`), and ephemeral client ports (`49152–65535` / OS-configured range); how one server process on `:443` serves 10,000 concurrent clients using the **5-tuple** `(proto, src_ip, src_port, dst_ip, dst_port)`.

### D. DNS and Name Resolution — **Partially Covered; Resolution Mechanics & Failures Thin**
- **Covered:** Hierarchy overview (`Root → TLD → Auth`), `A`/`AAAA`/`CNAME`, basic TTL caching.
- **Missing / Underdeveloped:**
  - Explicit distinction between **recursive queries** (stub → recursive resolver) and **iterative queries** (recursive resolver → Root → TLD → Authoritative).
  - Record types beyond `A`/`AAAA`/`CNAME`: **`NS`** (zone delegation), **`MX`** (mail exchange priority), **`TXT`** (domain ownership verification, SPF/DKIM), **`PTR`** (reverse DNS IP→name).
  - OS resolution chain (`/etc/hosts` vs. stub resolver `/etc/resolv.conf` / `systemd-resolved` `127.0.0.53`), negative caching (`NXDOMAIN` caching via SOA minimum TTL), DNS over UDP (`53`) vs. TCP fallback (`TC` truncated flag for large responses / DNSSEC).

### E. Application Layer and Web Networking — **HTTP/1.1 Only; Evolution & Reuse Missing**
- **Covered:** HTTP/1.1 wire syntax, `GET`/`POST`/`PUT`/`PATCH`/`DELETE`, idempotency, `2xx`–`5xx` status families, `401` vs `403`.
- **Missing / Underdeveloped:**
  - **Headers, cookies, and sessions:** `Host`, `Content-Type`/`Accept`, `Authorization`, `Set-Cookie`/`Cookie` (`HttpOnly`, `Secure`, `SameSite` conceptually—while deferring full JWT/OAuth2 flows to Pack 03).
  - **Connection reuse & Keep-Alive:** Eliminating repeated TCP + TLS handshakes; connection pooling latency math.
  - **HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC):** HTTP/1.1 HoL blocking & 6-connection browser workaround; HTTP/2 binary frames, stream multiplexing, and HPACK header compression (still suffers TCP-layer HoL); HTTP/3 running over **QUIC (UDP)** to give independent stream loss recovery and faster connection migration.
  - **Reverse proxies & load balancers:** Dedicated depth on TLS termination, buffering, path/host routing, `X-Forwarded-For`/`Proto`, active/passive health checks, round-robin vs. least-connections vs. hash/sticky routing, and `502 Bad Gateway` vs. `503 Service Unavailable` vs. `504 Gateway Timeout`.

### F. Network Security — **TLS Basics Present; Broader Network Security Missing**
- **Covered:** TLS 1.3 handshake overview, hybrid asymmetric/symmetric model, basic SAN/expiry validation.
- **Missing / Underdeveloped:**
  - Certificate chain trust (Root CA store vs. Intermediate CAs vs. Leaf certs, why missing intermediates break `curl`/Python even when browsers succeed via AIA fetching), self-signed vs. CA-signed certs, certificate renewal/revocation concepts.
  - **Network threat concepts (conceptual literacy):** Passive eavesdropping, Man-in-the-Middle (MITM), ARP/DNS spoofing, SYN flood / volumetric DoS, port scanning & lateral movement inside flat networks.
  - **Firewall fundamentals:** Stateless packet filters vs. **stateful connection tracking** (`ESTABLISHED,RELATED`), default-deny ingress rules, egress filtering, host firewalls vs. cloud Security Groups.
  - **Security troubleshooting:** Diagnosing expired certs, missing intermediates, SAN mismatches, corporate TLS-inspection proxies, and firewall `DROP` (timeout) vs. `REJECT` (`ICMP`/`RST` immediate failure).

### G. Practical Network Engineering — **Severely Underdeveloped**
- **Covered:** Isolated 1–2 line commands in `localGuide` (`ip addr show`, `ss -tulnp`, `dig`, `curl -i`, `ufw status`).
- **Missing:**
  - **Performance metrics:** Latency (propagation + transmission + queuing + processing), RTT vs. bandwidth vs. throughput vs. goodput, jitter, packet loss (and why 2% packet loss devastates TCP throughput).
  - **Systematic troubleshooting methodology:** Bottom-up / divide-and-conquer triage (Interface/Link → Local Subnet/Gateway → Routing → DNS → TCP Port/Firewall → TLS → HTTP Payload).
  - **Diagnostic toolkit in context:** Reading real outputs of `ip addr`, `ip route`, `ss -tulnp`, `ping`, `traceroute`/`tracepath`, `dig` (`HEADER`, `ANSWER`, `AUTHORITY`, `QUERY TIME`, `flags`), `nslookup`, `curl -v`, and `openssl s_client`.
  - **Packet captures & Wireshark / `tcpdump`:** Reading packet summaries, display filters (`tcp.port == 443`, `dns`, `http`, `tcp.flags.syn == 1`), identifying SYN/SYN-ACK/ACK, DNS query/response pairs, retransmissions, and RST packets.

### H. Modern Infrastructure and Distributed Systems — **Missing (Needs Careful Introductory Depth)**
- **Needs Introductory Engineering Depth (Without Crossing into Pack 03 or Cloud Admin):**
  - **Client-server & service-to-service topology:** `localhost` vs. LAN vs. container/Docker bridge vs. cloud private network; why binding to `127.0.0.1` breaks container-to-container or host-to-WSL2 calls.
  - **Network failure behaviors in distributed systems:** Connect timeout vs. read/request timeout, partial failure (request processed by server, response lost in transit), `ECONNREFUSED` vs. `ETIMEDOUT` vs. `ECONNRESET`, why missing timeouts hang worker pools and why naive retries trigger retry storms.
  - **Cloud networking mental model:** Virtual networks (VPCs/VNets), public vs. private subnets, Internet Gateways vs. NAT Gateways, Security Groups (stateful) vs. Network ACLs (stateless), managed load balancers.

---

## 4. Recommended Academic Scope & Curriculum Boundaries

### 4.1 Cross-Book Boundary Matrix

| Topic / Concept | **Networking Fundamentals** (This Book) | Other Engineering Lab Book (Avoid Duplication) |
|---|---|---|
| **Python HTTP clients (`urllib`/`httpx`), JSON parsing, backoff code, `MockTransport`** | Explain wire format, retryability (`GET`/`PUT`/`429`/`503`), and timeout semantics at protocol level. | **Python Fundamentals (`pyf-21`)** & **Pack 03 (`rapi-05`, `rapi-07`)**: `urllib`/`httpx` APIs, Python retry decorators, unit test injection. |
| **FastAPI servers, Pydantic, OAuth 2.0 flows, JWT internals, `Idempotency-Key` tables** | Brief protocol motivation for stateless HTTP, `401`/`403`, cookies, and reverse proxies in front of app servers. | **Pack 03 (`fastapi-backend-engineering`, `reliable-api-engineering`)**: ASGI server internals, REST API design, OAuth 2.0 flows, rate limiters, idempotency stores. |
| **Linux OS networking tools (`ip`, `ss`, `dig`, `/etc/hosts`, `systemd-resolved`, WSL2 NAT/mirrored)** | Teach these commands as **cross-OS network diagnostic instruments** to inspect routes, sockets, DNS answers, and packet captures. | **Linux (`lin-10`, `lin-11`, `lin-12`)**: Linux `systemd-resolved`/Netplan architecture, unprivileged `ss -p` `/proc` permissions, SSH keys/tunnels (`ssh -L`), WSL2 `.wslconfig`. |
| **OS kernel process scheduling, threads, locks, virtual memory, Big-O** | **Not covered.** Networking treats processes as endpoints owning sockets/ports. | **Computer Science Fundamentals (`cs-01`..`cs-09`)**: CPU/RAM hierarchy, virtual memory, concurrency locks, complexity bounds. |
| **Graph shortest-path algorithms (Dijkstra, Bellman-Ford)** | Conceptual routing forwarding tables and hop counts (`traceroute`, TTL) only. | **DSA (`dsa-21`)**: Formal Dijkstra/Bellman-Ford implementations and proofs. |

### 4.2 Prerequisite & Dependency Verification
- **Networking MUST remain independently accessible (`prerequisites: []`):**
  - Requires only basic terminal fluency and introductory programming literacy (variables, loops, lists/dicts for browser Python models).
  - **No prerequisite on `cs` (Computer Science Fundamentals):** Networking concepts (binary bitmasks, layered packets, state transitions, RTT math) are self-contained and taught from scratch.
  - **No hard prerequisite on `linux`:** Where Linux CLI commands (`ip`, `ss`, `dig`, `tcpdump`) appear in `localGuide` / WSL2 labs, explain what the networking output means concisely (with optional cross-reference notes for learners taking `linux`), plus Windows/macOS equivalents where helpful (`ipconfig`, `netstat`, `nslookup`, `curl`, Wireshark).

---

## 5. Proposed Chapter Progression (Recommended Architecture)

To address all missing foundations without bloated chapters or excessive overlap with Pack 03, the audit recommends expanding from the 6-chapter sketch to a **10-chapter, 4-module curriculum** (~**20–22 hours** including an integrated capstone lab):

### Module 1: Network Models, Link Layer & IP Routing (~6.0 hours)
1. **`net-01` — How Networks Communicate: Models, Layers & Encapsulation** (~1.5h)
   - *Covers:* Packet switching vs. circuit intuition, client-server/P2P, LAN/WAN, TCP/IP vs. OSI models, PDU encapsulation/decapsulation, Ethernet frames, MAC addresses, L2 switches vs. L3 routers.
2. **`net-02` — IPv4 Addressing, CIDR Subnetting & Subnet Design** (~2.0h)
   - *Covers:* 32-bit binary IPv4, masks & CIDR (`/8`–`/32`), network/broadcast/usable host ranges, RFC 1918 private vs. public vs. loopback (`127.0.0.1`) vs. `0.0.0.0`, splitting subnets. *(Reuses & deepens archived `net-01` + `net-ip-subnet` visual.)*
3. **`net-03` — Routing, ARP, NAT, ICMP & IPv6 Fundamentals** (~2.5h)
   - *Covers:* Routing tables & longest-prefix match, default gateways, ARP bridging IP↔MAC across hops, NAT/PAT mechanics, ICMP (`ping`, `TTL Exceeded`, `Destination Unreachable`), IPv6 notation, link-local vs. global unicast, dual-stack.

### Module 2: Transport Layer & Name Resolution (~5.0 hours)
4. **`net-04` — Ports, Sockets & UDP vs. TCP Foundations** (~2.0h)
   - *Covers:* Well-known/registered/ephemeral ports, 5-tuple socket identity, listening vs. connected sockets, UDP header/use cases, TCP 3-way handshake (`SYN`/`SYN-ACK`/`ACK`), connection termination (`FIN`, `TIME_WAIT`, `RST`). *(Reuses & deepens `net-02` + `net-tcp-udp` visual.)*
5. **`net-05` — TCP Reliability, Flow Control & Network Performance** (~1.5h)
   - *Covers:* Sequence numbers, ACKs, retransmissions, head-of-line blocking, receiver flow control (`rwnd`) vs. congestion control (`cwnd`), latency vs. throughput vs. jitter vs. packet loss.
6. **`net-06` — DNS Hierarchy, Resolution, Record Types & Caching** (~1.5h)
   - *Covers:* Stub vs. recursive vs. iterative resolution, Root/TLD/Authoritative walk, `A`/`AAAA`/`CNAME`/`MX`/`NS`/`TXT`/`PTR`, TTL & negative caching (`NXDOMAIN` vs. `SERVFAIL`), `/etc/hosts`, UDP/53 vs. TCP fallback. *(Reuses `net-03` + `net-dns` visual.)*

### Module 3: Web Protocols, TLS & Edge Infrastructure (~6.0 hours)
7. **`net-07` — HTTP/1.1 Semantics, Connection Reuse & HTTP/2–3 Evolution** (~2.0h)
   - *Covers:* Raw HTTP wire format, methods & safety/idempotency, `2xx`–`5xx` status families, headers/cookies/caching basics, `Keep-Alive` pooling, HTTP/2 multiplexing vs. HTTP/3 (QUIC over UDP). *(Reuses `net-04` + `net-http` visual.)*
8. **`net-08` — HTTPS, TLS 1.3, PKI Certificates & Network Security** (~2.0h)
   - *Covers:* Threat model (eavesdropping, MITM, ARP/DNS spoofing, SYN flood), hybrid cryptography & ECDHE forward secrecy, X.509 trust chains (Root/Intermediate/Leaf, SAN, expiry, `verify=False` dangers), stateful vs. stateless firewalls (`ufw`). *(Reuses `net-05` + firewall portion of `net-06` + `net-tls` visual.)*
9. **`net-09` — Reverse Proxies, Load Balancing & Modern Cloud/App Networking** (~2.0h)
   - *Covers:* Forward vs. reverse proxy (`Nginx`/`Caddy`), TLS termination, `X-Forwarded-*` headers, L4 vs. L7 load balancing, health checks, timeouts/partial failures (`502`/`503`/`504`, connect vs. read timeouts), VPC/subnet/IGW/NAT Gateway/Security Group mental model. *(Reuses LB portion of `net-06` + `net-firewall-lb` visual.)*

### Module 4: Practical Diagnostics & Packet Analysis (~2.5 hours + ~2.5h Capstone)
10. **`net-10` — Layered Network Diagnostics & Packet Capture Analysis** (~2.5h)
    - *Covers:* Systematic bottom-up troubleshooting (`ip`, `ss`, `ping`, `traceroute`/`tracepath`, `dig`, `curl -v`, `openssl s_client`), reading packet captures in Wireshark / `tshark` / `tcpdump` (handshake, DNS, TLS ClientHello/SNI, retransmissions, `RST` vs. silent `DROP`), diagnosing real multi-layer outages.

### Integrated Capstone Project (`projects/network-traffic-and-outage-lab.json`, ~2.5 hours)
- A hybrid (`in-browser-pyodide` + `local-wsl2`/Wireshark) end-to-end diagnostic capstone where learners diagnose and resolve simulated and local multi-layer outages (CIDR/gateway misroute, `127.0.0.1` vs `0.0.0.0` bind + firewall drop, stale DNS/CNAME loop, TLS chain/SAN failure, TCP reset/timeout, and reverse proxy health-check failure) and inspect sample packet-capture traces.

---

## 6. Practical Exercise & Lab Recommendations

### 6.1 Explicit Environment Boundaries (Browser vs. Local vs. External Tools)

| Environment | Genuine Capabilities | Hard Limitations (Never Misrepresent) | Recommended Exercises |
|---|---|---|---|
| **In-Browser (`network-sim` & `pyodide` 0.27.3)** | Pure-Python stdlib (`ipaddress`, `urllib.parse`), deterministic bitmask math, TCP/DNS/HTTP/TLS/firewall state-machine simulators, parsing pre-captured text/hex packet traces, interactive React visualizers (`net-*`). | Runs inside a browser Web Worker—**cannot** open raw sockets, run ICMP `ping`, execute `traceroute`, bind ports, query live UDP `:53`, or capture live NIC traffic. | Encapsulation wrapper/unwrapper, CIDR subnet splitter, longest-prefix router simulator, TCP reassembly & `TIME_WAIT`/congestion trace, DNS recursive/TTL cache, HTTP parser & retry checker, TLS chain validator, hex/ASCII frame decoder. |
| **Local Terminal (`wsl-local` / Windows / macOS)** | Real kernel networking stack, real socket bindings, real DNS queries, real TLS verification against loopback test servers or public endpoints. | Requires local OS terminal (WSL2 Ubuntu 24.04 or host shell); corporate/campus firewalls may block ICMP or external `:53`/`:443`; WSL2 uses NAT/mirrored virtual NICs. | `ip addr`, `ip route`, `ss -tulnp` on local Python `http.server` bound to `127.0.0.1` vs `0.0.0.0`; `dig +trace`; `curl -v`; `openssl s_client`; `ping` + `traceroute` comparison. |
| **External Packet Capture Tools (`Wireshark` / `tshark` / `tcpdump`)** | Full L2–L7 frame inspection, timing deltas, TCP sequence/ACK graphs, TLS `ClientHello` SNI inspection. | Cannot run inside browser Pyodide; live capture often needs admin/root or `wireshark` group privileges; WSL2 `eth0` captures virtualized traffic rather than physical Wi-Fi frames. | Guided Wireshark filter lab using safe, offline sample trace data (both JSON/text packet-summary dissection in browser and optional `.pcap` inspection in Wireshark locally). |

---

## 7. Assessment Recommendations

To match Engineering Lab benchmarks (`python`, `linux`, `git`), every chapter should include:
1. **Conceptual & Trace Questions (3–5 MCQs / predict-output checks per chapter):** Focusing on causality and misconceptions (e.g., *"Why did `ping` time out while `https://service` succeeded?"*, *"Why does `http.post()` timeout still create a risk of duplicate orders?"*, *"Why did a router rewrite the destination MAC address while keeping the destination IP unchanged?"*).
2. **Guided Practice Labs (2–3 items per chapter):** Mixing Python stdlib/simulation coding tasks with authentic CLI/output-interpretation exercises (e.g., reading a `dig` answer section or a `tcpdump` handshake trace to identify which side sent `RST`).
3. **Deterministic Mastery Challenges (1 per chapter):** Testable cleanly inside Pyodide via `pythonTestHarness` (e.g., longest-prefix routing table lookup, TCP state/retransmission tracker, TTL-aware DNS cache, HTTP/1.1 framing parser, RFC 6125 wildcard + chain validator, firewall + health-checked LB router, packet-trace anomaly detector).
4. **Explicitly Scoped Troubleshooting Entries (`troubleshooting[]` >= 2–3 per chapter):** Documenting real `symptom → cause → fix` failure paths (replacing the empty `[]` arrays in all 6 archived chapters).

---

## 8. Estimated Learning Hours

| Source | Chapter Count | Total Time | Adequacy Assessment |
|---|---|---|---|
| Archived `content/archive/networking-fundamentals/` | 6 chapters (`35–40m` each) | **3.6 hours** | Far too compressed; reads like summary cheat sheets with ~1–2 paragraphs per topic. |
| Proposed Preview `content/proposed/books.json` | 6 chapters (`2.0h` placeholder each) | **12.0 hours** | Arbitrary 2.0h × 6 estimate on an incomplete 6-chapter topic list; omits Foundations/L2/Routing/NAT/IPv6/ICMP/Wireshark/Cloud/Security depth. |
| **Recommended Blueprint Scope** | **10 chapters** + **Capstone** | **~22.0–23.5 hours** | Calibrated against Engineering Lab's authored Phase 1 depth standards (`linux`: `30.3h` / 12 ch + capstone; `git`: `14.5h` chapters + `2.5h` capstone). Provides authentic practice without bloat. |

---

## 9. Curriculum Overlap & Dependency Analysis

1. **Resolution of the `cs` Prerequisite Defect:**
   - **Finding:** `content/archive/networking-fundamentals/book.json` (`"prerequisites": ["cs"]`) and `curriculum-map.json` (`"externalPrerequisites": ["cs-06-memory-cpu-storage"]`) falsely gate Networking behind Computer Science Fundamentals, whereas `content/proposed/books.json`, `content/catalog/books/networking.json`, and `content/catalog/catalog.json` already specify `"prerequisites": []`.
   - **Required Blueprint Action:** Preserve `prerequisites: []` in the new `book.json`, `curriculum-map.json`, and downstream catalog builds, and reconcile the order discrepancy between `pack.json` (`cs` 4, `networking` 5) and `subjects.json` (`networking` 4, `computer-science` 5). Do not reference any `cs-*` chapter IDs as prerequisites.
2. **Relationship with `linux` (`lin-10`, `lin-11`, `lin-12`):**
   - `linux` covers Linux OS specifics (`systemd-resolved` `127.0.0.53`, Netplan vs. WSL2 `/etc/netplan`, `/proc` PID hiding in `ss -p`, `ssh -L` port forwarding, WSL2 NAT vs. mirrored).
   - `networking` covers protocol & network engineering fundamentals (`ip`, `ss`, `dig`, `curl`, `ping`, `traceroute`, `tcpdump`/Wireshark as cross-platform tools) **without** duplicating Linux systemd/WSL2 configuration internals. Recommend optional cross-reference notes (`relatedChapters`) rather than hard `prerequisites: ["linux"]` so Windows/macOS and standalone learners can install `networking` independently.
3. **Relationship with `python` (`pyf-21`) and Pack 03 (`fastapi-backend-engineering`, `reliable-api-engineering`):**
   - `networking` owns the wire protocols, HTTP/1.1–3 transport semantics, TLS trust, timeouts/resets at the network boundary, and reverse proxies/LBs.
   - `python` owns `urllib`/`requests` client implementation (`pyf-21`).
   - Pack 03 owns server-side ASGI/FastAPI, Pydantic, OAuth 2.0/JWT flows, rate-limiting algorithms, and idempotency-key stores (`comp-backend-fastapi-rest`, `comp-api-auth-reliability`).
   - Defining a clean Networking competency (e.g., `comp-networking-protocols-diagnostics`) lets Pack 03 optionally recommend it without creating circular Pack 01 ↔ Pack 03 dependencies.

---

## 10. Explicit Recommendations for the Academic Blueprint Stage

1. **Conduct an `academic-research` Pass First:** Before authoring the Blueprint or Chapter Specifications, compile a verified primary-source Evidence Register (`docs/curriculum-revision/networking/research/`) anchored in IETF RFCs (RFC 1918, 4632, 8200, 792, 9293, 768, 1034/1035, 9110, 9112/9113/9114, 8446, 5280), Linux `ip`/`ss` man-pages, BIND `dig` docs, and Wireshark/libpcap docs—and verify local WSL2 networking commands empirically.
2. **Adopt the 10-Chapter, 4-Module + Capstone Blueprint (~22h):** Break out L1–L3 Foundations/Routing/NAT/IPv6 (`net-01`..`net-03`), Transport & DNS (`net-04`..`net-06`), Web/TLS/Security/Edge Proxies (`net-07`..`net-09`), and Layered Diagnostics & Packet Capture (`net-10`), culminating in `projects/network-traffic-and-outage-lab.json`.
3. **Preserve Registered Visualizers & Replace Placeholder Art:** Map the 6 existing React visualizers (`net-ip-subnet`, `net-tcp-udp`, `net-dns`, `net-http`, `net-tls`, `net-firewall-lb`) onto the corresponding revised chapters without breaking their IDs, discard the 3-box `network-request-lifecycle.svg` placeholder, and plan 4–5 authentic technical SVGs (encapsulation stack, routing/NAT hop flow, TCP handshake/teardown/congestion, HTTP/1.1 vs HTTP/2 vs HTTP/3, and layered outage triage).
4. **Target `contentSchemaVersion: "1.0.0"` `contentBlocks[]` From Day One:** Follow `CURRICULUM_STANDARDS.md` and use `linux-engineering-fundamentals` and `git-and-github` as structural/pedagogical benchmarks while keeping `lifecycleStatus: "draft"` and `pedagogicalVerification: "pending_human_review"` throughout development.
5. **Keep Catalog & Pack Metadata Consistent When Authorized:** Ensure `content/proposed/books.json`, `content/catalog/books/networking.json`, and `pack.json` ordering are updated via canonical catalog build tooling when `networking` transitions from `proposed` to authored `draft` (and fix unrelated `pack.json` `lifecycleHint` drift separately when authorized).
