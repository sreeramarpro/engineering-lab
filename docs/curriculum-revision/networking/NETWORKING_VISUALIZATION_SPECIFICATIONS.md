# Networking Fundamentals — Visualization & Diagram Specifications

**Scope:** Specifications for preserving and upgrading the 6 existing React interactive visualizers in [NetworkingVisuals.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/NetworkingVisuals.tsx) (`visualizationRegistry.tsx`) and designing 5 new technical SVG diagrams under `assets/` (replacing the 3-box placeholder `network-request-lifecycle.svg`).

**Platform Rendering Rule:** Verified in [VisualizationHost.tsx](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/components/visualizations/VisualizationHost.tsx): `VisualizationHost` renders interactive widgets only for the 6 registered `net-*` IDs and renders unregistered IDs as declarative summary cards. Therefore, **all 5 new technical SVGs must be embedded via `type: "diagram"` blocks inside `contentBlocks[]`** (and listed in `assets[]`), never left solely to `VisualizationHost`.

---

## Part 1 — Existing React Visualizer Audits & Required Improvements

### 1. `net-ip-subnet` (Assigned to `net-02-ipv4-cidr-subnetting`)
- **Current State (`IpSubnetVisual`):** Accurately computes 32-bit network, netmask, broadcast, binary bit-split, and already calculates `/31` (`2`) and `/32` (`1`) usable counts in code.
- **Educational Gaps:** Prefix slider stops at `min={16}`–`max={30}`, preventing learners from testing `/8` (`10.0.0.0/8`), `/31` (`RFC 3021`), or `/32` (`host route`); invalid octets (`Number("abc") || 0`) silently degrade to `0`; does not classify `RFC 1918` vs. loopback vs. link-local vs. public.
- **Required Improvements:**
  1. Widen slider to `min={8} max={32}` with explicit annotation for `/31` (`RFC 3021`, 2 point-to-point hosts) and `/32` (`1` host route).
  2. Validate IPv4 octets (`0–255` integer bounds) with an inline validation badge instead of silent coercion to `0`.
  3. Add a classification pill (`RFC 1918 Private`, `Loopback 127.0.0.0/8`, `Link-Local 169.254.0.0/16`, `Public Routable`).

### 2. `net-tcp-udp` (Assigned to `net-04-ports-sockets-tcp-udp`)
- **Current State (`TcpUdpVisual`):** Interactive `tcp`/`udp` toggle + `Simulate Packet #2 Loss` checkbox showing 1-RTT 3-way handshake, HoL recovery vs. un-retransmitted UDP drop.
- **Educational Gaps:** Uses static 4-line text; uses segment numbers (`#1, #2, #3`) rather than byte-offset `seq`/`ack` arithmetic; omits 4-way `FIN` teardown, `TIME-WAIT`, `RST` abort to `CLOSED`, and `rwnd`/`cwnd` concepts.
- **Required Improvements:**
  1. Add explicit **Connection State** pill (`CLOSED` → `SYN-SENT` → `ESTABLISHED` → `FIN-WAIT-1` → `TIME-WAIT` → `CLOSED`, plus `"Simulate RST"` transition directly to `CLOSED`).
  2. Show byte-offset framing (`seq=101, len=500 -> ack=601`) and contrast TCP's continuous byte stream with UDP's preserved datagram boundaries (showing `{Datagram #1, Datagram #3}` delivered with gap when #2 drops).
  3. Add optional `rwnd`/`cwnd` bottleneck toggle connecting `net-04` to `net-05`.

### 3. `net-dns` (Assigned to `net-06-dns-hierarchy-records-caching`)
- **Current State (`DnsVisual`):** Toggles between Warm Cache hit (`245s` TTL) and Cold Cache walk (`Stub -> Recursive -> Root -> .com TLD -> Auth -> 140.82.121.6`).
- **Educational Gaps:** **Priority Protocol Bug:** Labels the Cold Cache sequence **"Cold Cache (Recursive Walk)"**, conflating the stub client's **recursive** query with the resolver's **iterative** referrals. Omits `/etc/hosts` + OS stub check, `CNAME` chaining, `AAAA` lookups, and `NXDOMAIN` negative caching.
- **Required Improvements:**
  1. **Priority Fix:** Rename button and label from `"Recursive Walk"` to **"Cold Cache (Iterative Referrals)"**, visually tagging Step 1 (`Stub → Resolver`) as **Recursive** and Steps 2–4 (`Resolver ↔ Root / TLD / Auth`) as **Iterative**.
  2. Add a scenario selector: `A Record (api.github.com)`, `CNAME Chain (www → edge)`, and `NXDOMAIN (bad.invalid)` showing SOA negative TTL caching, preceded by Step 0 (`/etc/hosts` + local stub cache check).

### 4. `net-http` (Assigned to `net-07-http-semantics-and-evolution`)
- **Current State (`HttpWireVisual`):** Toggles `GET`/`POST` and status codes (`200`, `201`, `401`, `429`, `503`), rendering raw wire request/response text and `idempotent_retry_safe`.
- **Educational Gaps:** **Priority Framing Bug:** `POST` requests with a JSON body omit `Content-Length` (invalid HTTP/1.1 framing per `RFC 9112`), and response start-lines omit reason phrases (`HTTP/1.1 200` instead of `HTTP/1.1 200 OK`). Lacks `PUT`/`DELETE`, `403`, and HTTP/1.1 vs. HTTP/2 vs. HTTP/3 comparison.
- **Required Improvements:**
  1. **Priority Fix:** Compute and display `Content-Length: <bytes>` automatically on `POST`/`PUT` payloads and render standard RFC 9112 reason phrases (`200 OK`, `201 Created`, `401 Unauthorized`, `403 Forbidden`, `429 Too Many Requests`, `503 Service Unavailable`).
  2. Add `PUT` and `DELETE` methods and clarify `429` (safe pre-execution rate-limit rejection vs. ambiguous `504`/timeout on `POST`).
  3. Add an `HTTP/1.1 vs HTTP/2 vs HTTP/3` view illustrating TCP HoL blocking vs. independent QUIC streams.

### 5. `net-tls` (Assigned to `net-08-https-tls-pki-network-security`)
- **Current State (`TlsVisual`):** Demonstrates TLS 1.3 ClientHello (SNI + ECDHE share), ServerHello + Cert + Verify, and `valid`/`expired`/`mismatch` failure outcomes cleanly.
- **Educational Gaps:** Missing `untrusted_ca` (self-signed/MITM) and `missing_intermediate` (incomplete chain breaking `curl`/Python) failure modes; does not explicitly mark `ClientHello` SNI as plaintext on the wire vs. TLS 1.3 encrypted Server Certificate.
- **Required Improvements:**
  1. Add `Cert: untrusted CA` and `Cert: missing intermediate` state buttons.
  2. Color-code wire visibility: `[Plaintext SNI]` on Step 1 vs. `[Encrypted Certificate & Traffic]` on Steps 2–3 (`RFC 8446`).

### 6. `net-firewall-lb` (Assigned to `net-09-proxies-load-balancing-cloud`)
- **Current State (`FirewallLbVisual`):** Toggles `app-1`/`app-2`/`app-3` health and demonstrates round-robin LB + `503 NO HEALTHY BACKENDS`.
- **Educational Gaps:** Static text for `"Firewall allows :443 -> Reverse Proxy terminates TLS"` without interactive port filtering, shadowed rule-order traps, `DROP` vs `REJECT` distinction, `X-Forwarded-For` insertion, or `502`/`504` proxy errors.
- **Required Improvements:**
  1. Add a **Target Port** selector (`443`, `22`, `5432`) and **"Swap Rule Order (DENY * first)"** toggle showing `DROP` (timeout) vs `REJECT` (`RST`) vs `ALLOW`.
  2. Display the reverse proxy hop explicitly (`Terminates TLS` → injects `X-Forwarded-For: <client_ip>` → connects to backend `app-N:8000` over private subnet) and add a `"Simulate Backend Hang"` toggle (`504 Gateway Timeout`) vs. `"All Down"` (`503`).

---

## Part 2 — Five New Technical SVG Diagrams (Replacing Placeholder Art)

All five SVGs must maintain WCAG-compliant contrast on Engineering Lab dark/light themes, clean monospace/sans typography, and zero decorative filler.

### SVG 1: `assets/net-encapsulation-stack.svg`
- **Placement:** `net-01-models-layers-encapsulation` (Section B/D).
- **Purpose & Learning Objective:** Visualizes downward encapsulation and upward decapsulation (`net01-obj-3`) plus L2 vs. L3 hop replacement (`net01-obj-4`).
- **Components & Labels:** Sender Host (`Application Payload` → `Transport Header` → `IP Header` → `Eth Header | Payload | FCS`) → L2 Switch (inspects `Eth` only, forwards via MAC table) → L3 Router (`Strips Eth`, inspects `IP Dst`, `Re-wraps New Eth Src/Dst MAC`) → Receiver Host (`Decapsulates upward`).
- **Direction & Transitions:** Solid downward arrows (`Encapsulate`), horizontal wire arrows across Switch → Router, color-coded L2 header swap at the Router (`MAC_A→MAC_R1` becomes `MAC_R2→MAC_B` while `IP_A→IP_B` stays invariant).
- **Annotations & Legend:** Color legend distinguishing **App Payload**, **L4 Transport**, **L3 IP (End-to-End)**, and **L2 Ethernet (Per-Hop)**, plus callout marking `1500 B` Ethernet MTU payload boundary.

### SVG 2: `assets/net-routing-arp-nat.svg`
- **Placement:** `net-03-routing-arp-nat-icmp-ipv6` (Section B/D).
- **Purpose & Learning Objective:** Connects Longest-Prefix Match routing tables, ARP resolution (`RFC 826`), and Basic NAT boundary translation (`RFC 3022`) into one unified packet-journey model (`net03-obj-1`, `net03-obj-2`).
- **Components & Labels:** Host (`172.31.251.67/20`), Kernel Route Decision Box (`Same /20 subnet? YES → ARP dst IP; NO → ARP default gateway 172.31.240.1`), Local ARP Cache (`172.31.240.1 -> 00:15:5d:35:78:40`), Edge Router / NAT Gateway (`Translates Src 172.31.251.67 → Public IP`), Remote Server (`198.51.100.10`).
- **Direction & Transitions:** Branching decision arrows (`Scope Link` vs. `Default Via Gateway`), highlighting ARP broadcast (`Who has 172.31.240.1?`) → unicast reply before packet departure, and IP rewrite at the NAT boundary.
- **Annotations & Legend:** Distinguishes **Route Lookup (LPM)**, **ARP Lookup (IP→MAC)**, and **NAT IP Rewrite**.

### SVG 3: `assets/net-tcp-window-congestion.svg`
- **Placement:** `net-05-tcp-reliability-flow-congestion` (Section B/D).
- **Purpose & Learning Objective:** Demystifies why TCP throughput is bounded by `min(rwnd, cwnd) / RTT` and visually contrasts Head-of-Line blocking with `rwnd` vs. `cwnd` (`net05-obj-1`–`net05-obj-3`).
- **Components & Labels:** Sender Sliding Window (`Sent & Acked` | `In-Flight <= min(rwnd, cwnd)` | `Unsent`), Wire Pipe (`Packet #2 Dropped`), Receiver Buffer (`Delivered: #1` | `Out-of-Order Wait Queue: #3, #4` | `Free rwnd space`).
- **Direction & Transitions:** Forward data arrows showing `#2` lost in transit, `#3` & `#4` buffered (not released to app), duplicate ACK returning to Sender, retransmission of `#2`, and `cwnd` halving/backoff vs. slow-start ramp.
- **Annotations & Legend:** Legend for **Acked**, **In-Flight**, **Blocked (HoL)**, and **Lost/Retransmit**, plus explicit formula annotation `Effective Window = min(rwnd, cwnd)`.

### SVG 4: `assets/net-http-evolution.svg`
- **Placement:** `net-07-http-semantics-and-evolution` (Section B/D).
- **Purpose & Learning Objective:** Shows visually why HTTP/1.1 stalls behind slow responses, why HTTP/2 solves HTTP HoL yet retains TCP HoL, and how HTTP/3 over QUIC (`RFC 9000` / `RFC 9114`) achieves independent stream recovery (`net07-obj-3`).
- **Components & Labels:** Three stacked horizontal timeline lanes for fetching resources `A (CSS)`, `B (JS)`, `C (JSON)` with **1 lost packet in Stream A**:
  1. **HTTP/1.1 (Single TCP):** Sequential `Req A → Resp A` before `Req B` (HTTP HoL blocking).
  2. **HTTP/2 (Multiplexed over 1 TCP):** Interleaved frames `[A][B][C]` over one TCP stream; lost TCP packet carrying `A` stalls `B` and `C` inside kernel receive buffer (TCP HoL).
  3. **HTTP/3 (QUIC over UDP):** Independent encrypted UDP streams; packet loss in Stream `A` stalls **only Stream `A`** while `B` and `C` deliver immediately.
- **Annotations & Legend:** Marks **HTTP HoL** vs. **TCP HoL** vs. **Per-Stream Recovery** and notes `1-RTT` QUIC+TLS 1.3 combined setup.

### SVG 5: `assets/net-layered-triage.svg`
- **Placement:** `net-10-diagnostics-latency-wireshark` (Section B/D).
- **Purpose & Learning Objective:** Provides a repeatable 6-layer bottom-up troubleshooting decision tree pairing each layer with its exact diagnostic command and what a pass/fail proves (`net10-obj-1`, `net10-obj-3`).
- **Components & Labels:** Six vertical rungs from bottom to top:
  1. `L1/L2 Interface & ARP` (`ip link`, `ip -br addr`, `ip neigh`)
  2. `L3 Routing & Path` (`ip route`, `ping`, `traceroute`/`tracepath`)
  3. `DNS Resolution` (`getent hosts`, `dig`)
  4. `L4 Port & Firewall` (`ss -tulnp`, `SYN→RST` vs `SYN` timeout)
  5. `TLS Identity & Chain` (`openssl s_client -servername`, `x509`)
  6. `L7 HTTP & Edge Proxy` (`curl -v`, `4xx`/`5xx`/`502`/`504`)
- **Direction & Transitions:** Bottom-up diagnostic flow arrows (`PASS → check next layer up` | `FAIL → isolate root cause + inspect Wireshark display filter`).
- **Annotations & Legend:** Side column listing the matching Wireshark display filter at each layer (`arp`, `icmp`, `dns`, `tcp.flags.reset == 1`, `tls`, `http`).
