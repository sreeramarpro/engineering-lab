# Networking Fundamentals — Chapter Catalog (10 Chapters + Capstone)

**Book ID:** `networking` | **Prerequisites:** `[]` | **Total Time:** `20.0h` (`1,200` min across 10 chapters) + `3.5h` (capstone) = **`23.5h`**

---

## 1. Chapter Specification Summary

| Order | Chapter ID | Module | Title | Mins | Prereqs (Internal) | Primary Visual / Asset | Mastery Challenge Summary |
|---:|---|---|---|---:|---|---|---|
| 1 | `net-01-models-layers-encapsulation` | M1 | Network Models, Encapsulation & Link Layer | 105 | `[]` | `net-encapsulation-stack.svg` (`diagram`) | `encapsulate_and_decapsulate()` — define & wrap/unwrap App → Transport → IP → Ethernet PDUs & verify payload size against link MTU (`1500` B). |
| 2 | `net-02-ipv4-cidr-subnetting` | M1 | IPv4 Addressing, CIDR Subnetting & Subnet Design | 120 | `["net-01-models-layers-encapsulation"]` | `net-ip-subnet` (React) | `split_and_allocate_subnets()` — carve non-overlapping CIDR subnets, handle `/31` (`RFC 3021`) & `/32`, and classify RFC 1918 vs. loopback vs. link-local. |
| 3 | `net-03-routing-arp-nat-icmp-ipv6` | M1 | Routing, Gateways, ARP, Basic NAT, ICMP & IPv6 | 135 | `["net-02-ipv4-cidr-subnetting"]` | `net-routing-arp-nat.svg` (`diagram`) | `longest_prefix_next_hop()` — simulate kernel LPM routing table lookup, IP-level Basic NAT mapping, Path MTU / IPv4 fragmentation rule, & IPv6 classification. |
| 4 | `net-04-ports-sockets-tcp-udp` | M2 | Ports, Sockets, UDP, NAPT & TCP Lifecycle | 135 | `["net-03-routing-arp-nat-icmp-ipv6"]` | `net-tcp-udp` (React) | `track_tcp_state_and_sockets()` & `parse_host_port()` — validate `host:port`, model NAPT port translation, and track 5-tuple TCP states (`SYN-SENT`, `ESTABLISHED`, `TIME-WAIT`, `CLOSED` with `reset_aborted` on `RST`). |
| 5 | `net-05-tcp-reliability-flow-congestion` | M2 | TCP Reliability, Flow/Congestion Control & Metrics | 105 | `["net-04-ports-sockets-tcp-udp"]` | `net-tcp-window-congestion.svg` (`diagram`) | `deliver_in_order_with_window()` — ordered byte-stream reassembly respecting receiver window (`rwnd`) and Head-of-Line queue. |
| 6 | `net-06-dns-hierarchy-records-caching` | M2 | DNS Architecture, Records, Caching & Failures | 105 | `["net-04-ports-sockets-tcp-udp"]` | `net-dns` (React) | `DnsResolverSimulator` — TTL cache + negative `NXDOMAIN` cache + loop-safe `CNAME` chasing + recursive vs. iterative trace. |
| 7 | `net-07-http-semantics-and-evolution` | M3 | HTTP/1.1 Semantics, Reuse, HTTP/2 & HTTP/3 | 120 | `["net-05-tcp-reliability-flow-congestion", "net-06-dns-hierarchy-records-caching"]` | `net-http` (React) + `net-http-evolution.svg` | `parse_and_classify_http()` — parse HTTP/1.1 framing, normalize headers, and evaluate safe/idempotent retry eligibility (distinguishing `429` pre-exec from ambiguous timeouts). |
| 8 | `net-08-https-tls-pki-network-security` | M3 | HTTPS, TLS 1.3, PKI Trust & Protocol Threat Models | 120 | `["net-07-http-semantics-and-evolution"]` | `net-tls` (React) | `validate_tls_chain()` — verify Root → Intermediate → Leaf CA linkage, validity dates, and RFC 9525 single-label SAN wildcard match. |
| 9 | `net-09-proxies-load-balancing-cloud` | M3 | Firewalls, Reverse Proxies, Load Balancers & Cloud VPCs | 120 | `["net-02-ipv4-cidr-subnetting", "net-07-http-semantics-and-evolution", "net-08-https-tls-pki-network-security"]` | `net-firewall-lb` (React) | `route_edge_request()` — evaluate ordered stateful firewall rules, `X-Forwarded-For` / `Forwarded` update, and health-aware LB routing (`502`/`503`). |
| 10 | `net-10-diagnostics-latency-wireshark` | M4 | Layered Troubleshooting & Packet Capture (Wireshark) | 135 | `["net-03-routing-arp-nat-icmp-ipv6", "net-06-dns-hierarchy-records-caching", "net-08-https-tls-pki-network-security", "net-09-proxies-load-balancing-cloud"]` | `net-layered-triage.svg` (`diagram`) | `triage_packet_trace()` — inspect captured packet events (`DNS`, `SYN`/`RST`/retransmit, `TLS`, `HTTP`) and isolate the failing layer. |

---

## 2. Detailed Chapter Learning Outcomes & Strict Progression

### Module 1 — Networking Foundations and Addressing (`6.0h`)

- **`net-01-models-layers-encapsulation` (105 min)**
  - **Outcomes:** Define Protocol Data Units (**PDUs**: Message, Segment/Datagram, Packet, Frame) and trace encapsulation/decapsulation across TCP/IP and OSI models (`understand`); distinguish packet switching from circuit switching and LAN/WAN topologies (`understand`); explain NIC MAC addressing, Ethernet frames, link MTU (`1500` B), and L2 switches vs. L3 routers (`apply`).
  - **Concept Progression:** Why direct wires don't scale → Packet switching & LAN/WAN → TCP/IP & OSI layers + PDUs → Ethernet MACs & link MTU fit → Switches vs. Routers → Encapsulation trace. *(No forward dependencies on IP header flags or L4 ports.)*

- **`net-02-ipv4-cidr-subnetting` (120 min)**
  - **Outcomes:** Convert dotted-quad IPv4 to 32-bit binary and apply CIDR bitmasks (`apply`); compute network, broadcast, and usable host counts including `/31` (`RFC 3021`) and `/32` edge cases (`apply`); classify RFC 1918 private, loopback (`127.0.0.0/8`), link-local (`169.254.0.0/16`), and public addresses (`analyze`).
  - **Concept Progression:** Why 4B flat routes fail → 32-bit binary & octets → CIDR prefix splitting → `/24`, `/26`, `/31`, `/32` math → RFC 1918, loopback & reserved address classes. *(Ports and `ss` sockets strictly deferred to `net-04`.)*

- **`net-03-routing-arp-nat-icmp-ipv6` (135 min)**
  - **Outcomes:** Trace multi-hop packet delivery using longest-prefix routing tables, default gateways, and per-hop ARP IP→MAC rewriting (`analyze`); explain IP-level Basic NAT (`RFC 3022`) and IPv4 fragmentation vs. Path MTU Discovery (`understand`); read IPv6 `::` compressed addresses (`::1`, `fe80::`, `/64`) and interpret ICMP (`ping` vs. `traceroute` UDP/ICMP TTL expiry) accurately (`apply`).
  - **Concept Progression:** Same-subnet vs. remote-subnet check → ARP & MAC hop rewriting → Routing tables & longest-prefix match → Basic IP NAT + IPv4 fragmentation vs. IPv6 PMTUD → ICMP diagnostics → IPv6 essentials. *(Port-overloaded NAPT is deferred to `net-04` once ports are taught.)*

### Module 2 — Transport and Name Resolution (`5.75h`)

- **`net-04-ports-sockets-tcp-udp` (135 min)**
  - **Outcomes:** Map client ephemeral ports, server listening ports, `127.0.0.1` vs `0.0.0.0` binding, and 5-tuple sockets (`(proto, src_ip, src_port, dst_ip, dst_port)`) to concurrent processes, plus how NAPT (`RFC 3022`) rewrites source ports to share one public IP (`apply`); contrast UDP datagrams (`RFC 768`) with TCP (`RFC 9293`) 3-way handshake (`SYN`/`SYN-ACK`/`ACK`) (`analyze`); trace TCP 4-way teardown (`FIN`), `TIME-WAIT`, and `RST` aborting a socket to `CLOSED` (`analyze`).
  - **Concept Progression:** Well-known vs. ephemeral ports & `host:port` validation → `127.0.0.1` vs `0.0.0.0` binds (`ss -tulnp`) → 5-tuple multiplexing & NAPT port translation → UDP datagrams → TCP 3-way handshake & `FIN`/`TIME-WAIT`/`RST` → `CLOSED`.

- **`net-05-tcp-reliability-flow-congestion` (105 min)**
  - **Outcomes:** Explain how byte-offset sequence numbers, cumulative/selective `ACK`s, and retransmissions recover lost bytes while preserving stream order (`understand`); contrast receiver flow control (`rwnd`) with network congestion control (`cwnd`) conceptually (`analyze`); evaluate how RTT, bandwidth, throughput, jitter, and packet loss interact (`evaluate`).
  - **Concept Progression:** Unstructured byte stream (no message boundaries) → Byte-offset `seq`/`ack`, reordering & Head-of-Line blocking → `rwnd` backpressure vs. `cwnd` congestion avoidance → Latency/throughput/jitter/packet-loss analysis.

- **`net-06-dns-hierarchy-records-caching` (105 min)**
  - **Outcomes:** Contrast recursive stub queries against iterative referrals across Root (`.`), TLD, and Authoritative servers (`understand`); interpret `A`, `AAAA`, `CNAME`, `NS`, `MX`, `TXT`, `PTR`, and `SOA` records (`apply`); diagnose TTL caching, negative `NXDOMAIN` caching, `/etc/hosts` precedence, and UDP/53 vs. TCP fallback failures (`analyze`).
  - **Concept Progression:** Why central `hosts.txt` fails → OS stub + `/etc/hosts` → Recursive query vs. iterative referrals → Record types → Positive/negative TTL caching & `dig` reading.

### Module 3 — Web Networking, Security and Infrastructure (`6.0h`)

- **`net-07-http-semantics-and-evolution` (120 min)**
  - **Outcomes:** Parse HTTP/1.1 request/response wire syntax (`RFC 9112`) including `Content-Length`/`chunked` framing, reason phrases, and case-insensitive headers (`apply`); apply RFC 9110 method safety/idempotency rules (`GET`/`PUT`/`DELETE` vs. `POST`) and `2xx`–`5xx` error meanings (`401` vs `403`, `429` pre-execution rejection vs. ambiguous timeouts) (`apply`); contrast HTTP/1.1 (`Keep-Alive`), HTTP/2 stream multiplexing, and HTTP/3 over QUIC/UDP (`analyze`).
  - **Concept Progression:** Raw TCP text framing → Methods, idempotency, status codes → Headers, cookies & caching basics → `Keep-Alive` pooling → HTTP/2 binary frames vs. HTTP/3 QUIC.

- **`net-08-https-tls-pki-network-security` (120 min)**
  - **Outcomes:** Explain the three TLS guarantees (confidentiality, integrity, authentication) and why TLS 1.3 (`RFC 8446`) uses ECDHE + certificates to derive symmetric session keys with Forward Secrecy (`understand`); validate X.509 chains (Root → Intermediate → Leaf, dates, RFC 9525 SAN wildcards) and reject unsafe `verify=False` workarounds (`evaluate`); identify network protocol threats (passive eavesdropping, MITM, ARP/DNS spoofing, SYN floods) (`analyze`).
  - **Concept Progression:** Network threat model (eavesdropping, MITM, spoofing, SYN floods) → Asymmetric handshake + symmetric encryption → TLS 1.3 flow & plaintext SNI nuance → X.509 chain & wildcard validation. *(All firewall mechanics live cleanly in `net-09`.)*

- **`net-09-proxies-load-balancing-cloud` (120 min)**
  - **Outcomes:** Design default-deny stateless vs. stateful firewall rules (`ufw`, `DROP` vs. `REJECT`, rule-order precedence) (`apply`); contrast forward proxies, reverse proxies (`TLS` termination, buffering, `Forwarded` `RFC 7239` / `X-Forwarded-For`), L4/L7 load balancers, and API gateways conceptually (`analyze`); explain distributed network timeouts (DNS, connect, read) and map LAN/firewall rules onto cloud VPCs, public/private subnets, NAT Gateways, and Security Groups (`understand`).
  - **Concept Progression:** Stateless vs. stateful firewalls (`ufw`) → Forward vs. reverse proxy vs. LB vs. API gateway → TLS termination & `X-Forwarded-For`/`Forwarded` → Health checks & `502`/`503`/`504` timeouts → Cloud VPC mental model.

### Module 4 — Network Diagnostics and Practical Engineering (`2.25h` + `3.5h` Capstone)

- **`net-10-diagnostics-latency-wireshark` (135 min)**
  - **Outcomes:** Execute a bottom-up 6-layer connectivity triage workflow (`ip`, `ss`, `ping`, `traceroute`, `dig`, `curl -v`, offline `openssl s_client`) (`apply`); write basic Wireshark display filters (`dns`, `http`, `tls`, `tcp.flags.syn == 1`, `ip.addr == ...`) and `tcpdump` capture flags (`-nn -i -c -w -r`) (`apply`); correlate CLI evidence and packet traces to diagnose multi-layer outages (`create`).
  - **Concept Progression:** 6-layer bottom-up triage strategy → Reading `ip`/`ss`/`dig`/`curl`/`openssl` together → `tcpdump` capture vs. Wireshark display filters → Dissecting SYN timeout, `RST`, DNS `NXDOMAIN`, and TLS failures in captures.
