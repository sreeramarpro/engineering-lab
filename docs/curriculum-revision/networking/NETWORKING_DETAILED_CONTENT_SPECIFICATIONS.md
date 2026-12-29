# Networking Fundamentals — Detailed Chapter Content Specifications

**Book ID:** `networking` | **Slug:** `networking-fundamentals` | **Prerequisites:** `[]`  
**Total Duration:** **23.5 hours** (`20.0h` / `1,200` min across 10 chapters + `3.5h` Capstone)  
**Target Schema:** `contentSchemaVersion: "1.0.0"` (`contentBlocks[]`), `experiment.runtime: "network-sim"`  
**Research Baseline:** [EVIDENCE_REGISTER.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-revision/networking/research/EVIDENCE_REGISTER.md), [LOCAL_VALIDATION_REPORT.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-revision/networking/research/LOCAL_VALIDATION_REPORT.md)

---

## Module 1 — Networking Foundations and Addressing (`6.0 hours` / `360 min`)

---

## Chapter 1: `net-01-models-layers-encapsulation` — Network Models, Encapsulation & Link Layer

**Metadata:** `order: 1` | `moduleId: "net-m1-foundations-addressing"` | `estimatedMinutes: 105` | `prerequisites: []`  
**Visual / Assets:** Declarative visual spec + `assets/net-encapsulation-stack.svg` (`diagram` block)

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Every network bug appears mysteriously as "the site won't load" until you can separate physical/link transport, network addressing, transport delivery, and application payload. This chapter introduces how packet-switched networks move data in structured layers (PDUs) and why switches and routers operate at distinct boundaries.
- **Measurable Learning Objectives:**
  - `net01-obj-1` (`understand`): Contrast circuit-switched vs. packet-switched communication, client-server vs. peer-to-peer models, and LAN vs. WAN topologies.
  - `net01-obj-2` (`understand`): Map responsibilities across the 4-layer TCP/IP model and 7-layer OSI reference model without treating OSI L5–L7 as literal OS boundaries.
  - `net01-obj-3` (`apply`): Trace PDU encapsulation/decapsulation (`Payload → Segment/Datagram → Packet → Frame`) and check payload sizes against Ethernet link MTU (`1500` B).
  - `net01-obj-4` (`apply`): Distinguish L2 switches (MAC forwarding tables on a LAN) from L3 routers (inter-network forwarding).
- **Prior Knowledge & First-Time Concepts:** Assumes basic file/terminal literacy only. Introduces packet switching, LAN/WAN, topologies (star/switched, mesh), OSI vs. TCP/IP, PDU, encapsulation/decapsulation, NIC, MAC address (48-bit hex, OUI + device ID, broadcast `ff:ff:ff:ff:ff:ff`), Ethernet frame, link MTU (`1500` B), switch vs. router.
- **Teaching Order:** Why direct point-to-point cables fail (`N(N-1)/2`) → Packet switching & topologies → Client-server vs. P2P → TCP/IP vs. OSI layered responsibilities → PDUs & encapsulation/decapsulation → NICs, MAC addresses, Ethernet frames & MTU fit → Switches vs. routers.
- **Key Terminology:** Packet Switching, LAN/WAN, Protocol Data Unit (PDU: Data, Segment/Datagram, Packet, Frame), Encapsulation, MAC Address, Ethernet MTU, Switch, Router.
- **Misconceptions Addressed:**
  - *Myth:* Modern OS kernels implement 7 separate OSI layers in distinct modules. *Reality:* OSI is a conceptual diagnostic map; real TCP/IP stacks combine session/presentation/application concerns in user-space libraries above the OS transport/IP layers.
  - *Myth:* MAC addresses travel end-to-end across the internet unchanged. *Reality:* Link-layer MAC frames are stripped and rewritten at every router hop.
- **Scope Boundaries:** **In scope:** Conceptual layering, Ethernet framing, MACs, link MTU payload check (`fits_mtu: bool`), switch vs. router roles. **Deferred:** IPv4 header fields, IP fragmentation flags (`DF`/`MF`), ARP lookup mechanics (`net-03`), CIDR (`net-02`), TCP/UDP port numbers (`net-04`).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Why Packet Switching Won:* Dedicated circuit lines waste idle capacity; breaking messages into bounded packets allows statistical multiplexing on shared links.
  2. *LAN, WAN & Communication Models:* Switched star LANs vs. redundant WAN meshes; client-server request/reply vs. peer-to-peer symmetry.
  3. *TCP/IP vs. OSI Reference Models:* Side-by-side table mapping Application / Transport / Internet / Link (`RFC 1122`) to OSI L1–L7, explicitly noting L5–L7 live in user space.
  4. *PDUs & Encapsulation Stack:* Tracing a message wrapped downward (`[Eth [IP [Transport [App Payload]]]]`) and unwrapped upward (`net-encapsulation-stack.svg`).
  5. *Ethernet, MAC Addresses & Link MTU:* 48-bit MAC syntax (`00:15:5d:35:78:40`), unicast vs. broadcast (`ff:ff:ff:ff:ff:ff`), standard 1500-byte Ethernet MTU payload ceiling, and switch CAM table learning vs. router boundary.
- **Worked Examples:**
  1. *Overhead Calculation:* Given a `1460`-byte application payload + `20`-byte transport header + `20`-byte IP header = `1500` bytes inside an Ethernet frame payload (`1514` bytes without 802.1Q VLAN tag or FCS) → fits cleanly in standard `1500`-byte IP MTU; `1461` bytes exceeds it.
  2. *Switch vs. Router Hop Walkthrough:* Host A sends a frame on a switched LAN (same broadcast domain, switch forwards by destination MAC) vs. sending to Host B behind a router (switch delivers to router's MAC; router strips Ethernet header and re-encapsulates for next link).

### C. Practical Work
- **Browser Simulation (`runtime: "network-sim"`):** Python PDU wrapper/unwrapper (`wrap_pdu` / `unwrap_pdu`) taking payload bytes and header sizes per layer, computing total frame payload and `fits_mtu` against `mtu=1500`. Suggested tweaks: vary payload from `1460` to `1600`, swap transport header `8`B vs `20`B.
- **Local CLI (`localGuide`):**
  - *Linux (WSL2 Verified):* `ip link show` — inspect `lo` (`mtu 65536`, `loopback`) vs. `eth0` (`mtu 1500`, `link/ether 00:15:5d:...`, `UP`/`LOWER_UP`).
  - *Windows / macOS equivalents:* `ipconfig /all` (Physical Address, Media State) / `ifconfig` (`ether`, `mtu`).
  - *Boundary & Troubleshooting:* Browser simulation performs zero real NIC IO; local `ip link show` shows virtualized Hyper-V Ethernet on WSL2 rather than physical Wi-Fi radio frames.

### D. Assessment Design
- **Practice (3–4 items):** (1) `ordering`: Order PDUs from top to wire (`Message → Segment → Packet → Frame`); (2) `mcq`: Identify which device inspects MAC destination only (Switch); (3) `coding`: Implement `frame_fits_mtu(payload_bytes, l4_header_bytes, l3_header_bytes, mtu=1500)`.
- **Troubleshooting (`troubleshooting[]`):** (1) Cable/link `NO-CARRIER` / `DOWN` interface before IP checks; (2) Jumbo frame (`9000` B) dropped on a `1500` B standard Ethernet switch port.
- **Assessment Questions (4–5) & Mastery Challenge (`net01-mastery`):** `encapsulate_and_decapsulate(payload: str, transport_hdr: int, ip_hdr: int, mtu: int = 1500) -> dict` returning ordered layer stack, total L3 packet size, `fits_mtu: bool`, and raising `ValueError` on negative header sizes or empty payload.

### E. Content References
- `NET-EV-01` (**RFC 1122** layered host requirements; **RFC 8200** link/internet boundary), `NET-EV-19` (**Linux `ip(8)`** `link` object), `LOCAL_VALIDATION_REPORT.md` (`ip link`).

---

## Chapter 2: `net-02-ipv4-cidr-subnetting` — IPv4 Addressing, CIDR Subnetting & Subnet Design

**Metadata:** `order: 2` | `moduleId: "net-m1-foundations-addressing"` | `estimatedMinutes: 120` | `prerequisites: ["net-01-models-layers-encapsulation"]`  
**Visual / Assets:** Existing React Visualizer `net-ip-subnet`

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Link-layer MACs only scale within a single broadcast domain. IPv4 provides hierarchical logical addressing (`RFC 4632`) so routers can forward packets across billions of devices using network prefixes rather than per-host routes.
- **Measurable Learning Objectives:**
  - `net02-obj-1` (`apply`): Convert dotted-quad IPv4 addresses into 32-bit binary and split network prefix vs. host bits using CIDR notation (`/8`–`/32`).
  - `net02-obj-2` (`apply`): Calculate network address, broadcast address, netmask, and usable host capacity—including `/31` point-to-point links (`RFC 3021`) and `/32` host routes.
  - `net02-obj-3` (`analyze`): Classify IPv4 blocks into RFC 1918 private, loopback (`127.0.0.0/8`), link-local (`169.254.0.0/16`), and public routable ranges, and carve a parent block into non-overlapping subnets.
- **Prior Knowledge & First-Time Concepts:** Builds on `net-01` (MACs do not route globally). Introduces 32-bit IPv4 octets, CIDR `/N`, netmasks, network/broadcast addresses, `/31`/`/32` exceptions, RFC 1918, `127.0.0.0/8`, `169.254.0.0/16`, subnet splitting (VLSM intuition).
- **Teaching Order:** Why flat addressing exhausts router tables → 32-bit binary & dotted-quad → Bitmasks & CIDR `/N` → Network/broadcast/usable host calculations + `/31`/`/32` → Special ranges (RFC 1918, loopback, APIPA link-local) → Splitting subnets cleanly without overlap.
- **Misconceptions Addressed:**
  - *Myth:* Moving from `/24` to `/25` doubles the IP space. *Reality:* Increasing prefix bits leaves fewer host bits (`32 - 25 = 7`), halving the subnet from 256 to 128 addresses.
  - *Myth:* Every subnet always loses exactly 2 addresses (`2^(32-N) - 2`). *Reality:* `/31` provides 2 usable hosts on point-to-point router links (`RFC 3021`), `/32` denotes 1 host route, and cloud VPCs often reserve 4–5 addresses per subnet.
- **Scope Boundaries:** **In scope:** Binary IPv4, CIDR, subnet design, special IPv4 blocks. **Deferred:** Ports, `127.0.0.1` vs `0.0.0.0` listening sockets, `parse_host_port()`, and `ss -tulnp` (`net-04`); routing tables, gateways, ARP, NAT, and IPv6 (`net-03`).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *32 Bits in Four Octets:* Powers of 2 (`128..1`), converting `192.168.1.42` ↔ `11000000.10101000.00000001.00101010`.
  2. *CIDR Bitmasks (`RFC 4632`):* Why prefix length `/N` replaced Class A/B/C; bitwise `IP & mask` yielding network ID and `IP | ~mask` yielding broadcast.
  3. *Usable Hosts & Edge Cases (`RFC 3021`):* Comparing `/24` (`254`), `/26` (`62`), `/30` (`2`), `/31` (`2` point-to-point), `/32` (`1`).
  4. *Private, Loopback, Link-Local & Public Blocks (`RFC 1918`):* `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `169.254.0.0/16`, and cloud VPC caveats.
  5. *Carving Non-Overlapping Subnets:* Splitting `10.20.0.0/24` into four `/26` blocks (`.0`, `.64`, `.128`, `.192`).
- **Worked Examples:**
  1. *WSL2 `/20` Prefix Breakdown:* Inspecting the real observed WSL2 `eth0` address `172.31.251.67/20` → netmask `255.255.240.0`, network `172.31.240.0/20`, broadcast `172.31.255.255`, `4,096` total (`4,094` usable).
  2. *Why `.10` and `.200` Diverge Under `/25`:* Showing `.10` (`00001010`) and `.200` (`11001000`) share `192.168.1.0/24` yet sit in separate `/25` subnets.

### C. Practical Work
- **Interactive Visual:** `net-ip-subnet` (instruct learners to note the planned UI slider limit `/16`–`/30` while testing `/24`/`/25`/`/26`, and verify `/31` & `/8` in Python).
- **Browser Simulation (`runtime: "network-sim"`):** Python `ipaddress` subnet splitter (`ipaddress.ip_network("10.20.0.0/24").subnets(new_prefix=26)`), `same_subnet(ip_a, ip_b, prefix)` reused from archived `net01-p2`, and RFC 1918/loopback/link-local classifier.
- **Local CLI (`localGuide`):**
  - *Linux (WSL2 Verified):* `ip -br addr` (observe `127.0.0.1/8` on `lo` and `172.31.251.67/20` RFC 1918 IP on `eth0`).
  - *Windows / macOS equivalents:* `ipconfig` / `ifconfig` (subnet mask `255.255.240.0` vs CIDR `/20`).
  - *Troubleshooting:* Unassigned `169.254.x.x` APIPA fallback indicates DHCP failure rather than normal LAN routing.

### D. Assessment Design
- **Practice (3–4):** (1) `mcq`: `/26` total vs. usable hosts (`64`/`62`); (2) `predict-output`: Predict whether two IPs share a `/25`; (3) `coding`: `same_subnet(ip_a, ip_b, prefix)`.
- **Troubleshooting (`troubleshooting[]`):** (1) Two VMs in `10.0.0.0/24` overlap with `10.0.0.128/25` causing routing blackholes; (2) `169.254.x.x` link-local self-assignment when DHCP times out.
- **Mastery Challenge (`net02-mastery`):** `split_and_allocate_subnets(cidr: str, new_prefix: int) -> dict` returning `network`, `netmask`, `usable_hosts` (supporting `/31` → `2` and `/32` → `1`), `classification` (`private` | `loopback` | `link_local` | `public`), and ordered list of non-overlapping child subnet strings (raising `ValueError` if `new_prefix < parent.prefixlen` or `> 32`).

### E. Content References
- `NET-EV-03` (**RFC 4632** §§3.1–3.2), `NET-EV-04` (**RFC 3021** §2), `NET-EV-05` (**RFC 1918** §3), `NET-EV-19` (**Linux `ip(8)`** `address`), `LOCAL_VALIDATION_REPORT.md` (`ip -br addr`).

---

## Chapter 3: `net-03-routing-arp-nat-icmp-ipv6` — Routing, Gateways, ARP, Basic NAT, ICMP & IPv6

**Metadata:** `order: 3` | `moduleId: "net-m1-foundations-addressing"` | `estimatedMinutes: 135` | `prerequisites: ["net-02-ipv4-cidr-subnetting"]`  
**Visual / Assets:** Declarative visual spec + `assets/net-routing-arp-nat.svg` (`diagram` block)

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Knowing an IP address is only half the story—how does a host decide whether to hand a frame directly to a neighbor on Ethernet or send it to a default gateway, how do private IPs cross the internet, and what does IPv6 change?
- **Measurable Learning Objectives:**
  - `net03-obj-1` (`analyze`): Evaluate kernel routing tables using longest-prefix match and trace how ARP (`RFC 826`) resolves next-hop IPv4 addresses to MACs while routers rewrite L2 frames per hop.
  - `net03-obj-2` (`understand`): Explain why IP-level Basic NAT (`RFC 3022`) translates private source IPs to public IPs and why IPv4 router fragmentation differs from IPv6 Path MTU Discovery.
  - `net03-obj-3` (`apply`): Read compressed IPv6 addresses (`RFC 4291`: `::1`, `fe80::`, `/64`) and interpret ICMP diagnostics (`ping` Echo vs. `traceroute` UDP/ICMP TTL expiry) accurately.
- **Prior Knowledge & First-Time Concepts:** Builds on `net-01` (MACs, link MTU) and `net-02` (CIDR prefixes, RFC 1918). Introduces routing tables (`scope link` vs `default via`), longest-prefix match (LPM), default gateway, ARP & ARP cache, IP-level Basic NAT (noting 1:N port-based NAPT arrives in `net-04`), IPv4 fragmentation (`DF` flag) vs. IPv6 PMTUD, ICMP (`RFC 792`), IPv6 (`RFC 8200`/`4291`, NDP replacing ARP, no broadcast).
- **Teaching Order:** Same-subnet check & ARP (`RFC 826`) → Routing tables & LPM → Multi-hop MAC rewrite vs. invariant IP → IPv4 fragmentation (`DF`) vs. PMTUD → Basic IP NAT (`RFC 3022`) → ICMP & `ping`/`traceroute` (`UDP` vs `ICMP` probes) → IPv6 addressing & dual-stack (`::1`, `fe80::`).
- **Misconceptions Addressed:**
  - *Myth:* If `ping` fails, the destination host or service is offline. *Reality:* Firewalls frequently drop ICMP Echo (`RFC 792`) while allowing TCP/HTTPS; `traceroute` also behaves differently depending on UDP (Linux default) vs. ICMP (Windows `tracert`) probes.
  - *Myth:* IPv6 uses ARP and broadcast addresses just like IPv4. *Reality:* IPv6 removes broadcast (`RFC 4291`) and uses ICMPv6 Neighbor Discovery (NDP) over multicast.
- **Scope Boundaries:** **In scope:** LPM routing, ARP, Basic 1:1 IP NAT motivation, IPv4/IPv6 MTU/fragmentation, ICMP, IPv6 syntax. **Deferred:** Port numbers and port-overloaded 1:N NAPT (`net-04`); ISP BGP/OSPF internals (out of scope).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Same-LAN Delivery & ARP (`RFC 826`):* Checking `(dst & mask) == (src & mask)`; broadcasting `"Who has 172.31.240.1?"` → caching `lladdr 00:15:5d:35:78:40`.
  2. *Routing Tables & Longest-Prefix Match:* Reading `ip route`: why `/26` beats `/20` (`scope link`) which beats `0.0.0.0/0` (`default via`), and why routers change L2 src/dst MAC at every hop (`net-routing-arp-nat.svg`).
  3. *IPv4 Fragmentation vs. Path MTU Discovery:* Why L3 routers may fragment IPv4 packets unless `DF` is set, whereas IPv6 routers drop oversized packets and send ICMPv6 `Packet Too Big`.
  4. *Why Private Hosts Need NAT (`RFC 3022`):* Translating non-routable RFC 1918 source IPs to public gateway IPs (Basic IP NAT here; port-multiplexed NAPT once ports are learned in `net-04`).
  5. *ICMP & Path Tracing (`ping` / `traceroute`):* `Echo Request/Reply` vs. decrementing IP `TTL` until routers return `Time Exceeded`; why Linux `traceroute` (`UDP` 33434+) vs. Windows `tracert` (`ICMP`) see different firewall drops.
  6. *IPv6 Architecture (`RFC 8200` / `RFC 4291`):* 128-bit hex compression (`2001:db8::1`), `::1` loopback, `fe80::/10` link-local, `/64` LAN prefix, dual-stack `localhost` resolution.
- **Worked Examples:**
  1. *Live WSL2 Routing & ARP Table Trace:* Reading `172.31.240.0/20 dev eth0 scope link` + `default via 172.31.240.1` + `ip neigh` `172.31.240.1 lladdr 00:15:5d:35:78:40 REACHABLE`.
  2. *LPM Tie-Breaker:* Routing `10.1.0.70` given routes `0.0.0.0/0`, `10.1.0.0/24`, and `10.1.0.64/26` → `/26` wins regardless of table row order.

### C. Practical Work
- **Browser Simulation (`runtime: "network-sim"`):** Implement `longest_prefix_next_hop()` + Basic IP NAT translator + IPv6 address expander/classifier (`ipaddress.IPv6Address`).
- **Local CLI (`localGuide`):**
  - *Linux (WSL2 Verified):* `ip route`, `ip neigh`, `ping -c 2 -W 1 127.0.0.1` *(optional if `iputils-tracepath`/`traceroute` installed: `tracepath` / `traceroute -n`)*.
  - *Windows / macOS equivalents:* `route print`, `arp -a`, `ping -n 2 127.0.0.1`, `tracert -d` / `netstat -rn`, `arp -a`, `traceroute -n`.
  - *Troubleshooting:* Missing default gateway allows LAN communication (`scope link`) while failing all off-subnet traffic (`Network is unreachable`).

### D. Assessment Design
- **Practice (3–4):** (1) `mcq`: Longest-prefix match when two routes overlap; (2) `predict-output`: Predict L2 dst MAC vs. L3 dst IP after passing through 1 router; (3) `matching`: Match ICMP types (`Echo Reply`, `Time Exceeded`, `Dest Unreachable`) to causes; (4) `coding`: Expand/classify IPv6 addresses (`::1`, `fe80::1`, `2001:db8::1`).
- **Troubleshooting (`troubleshooting[]`):** (1) `ping` blocked yet website loads; (2) Missing `default via` route causing `ENETUNREACH`; (3) `* * *` mid-path hops in `traceroute`.
- **Mastery Challenge (`net03-mastery`):** `longest_prefix_next_hop(routes: list[dict], dst_ip: str, pkt_bytes: int, df: bool = True, path_mtu: int = 1500) -> dict` returning matched `route`, `next_hop` (`"DIRECT"` for `scope link` or gateway IP, else `None`), and `mtu_action` (`"FORWARD"`, `"FRAGMENT_IPV4"`, or `"DROP_PMTUD"`).

### E. Content References
- `NET-EV-02` (**RFC 826** ARP), `NET-EV-03` (**RFC 4632** LPM), `NET-EV-06` (**RFC 3022** NAT), `NET-EV-07` (**RFC 8200**, **RFC 4291**), `NET-EV-08` (**RFC 792**, `ping(8)`, `traceroute(8)`), `NET-EV-19` (`ip(8)` `route`/`neigh`), `LOCAL_VALIDATION_REPORT.md`.

---

## Module 2 — Transport and Name Resolution (`5.75 hours` / `345 min`)

---

## Chapter 4: `net-04-ports-sockets-tcp-udp` — Ports, Sockets, UDP, NAPT & TCP Lifecycle

**Metadata:** `order: 4` | `moduleId: "net-m2-transport-dns"` | `estimatedMinutes: 135` | `prerequisites: ["net-03-routing-arp-nat-icmp-ipv6"]`  
**Visual / Assets:** Existing React Visualizer `net-tcp-udp`

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** IP delivers packets to a host machine, not a specific running program. Layer 4 ports and sockets multiplex traffic across dozens of concurrent applications, power 1-to-many NAT (NAPT), and force an architectural choice between lightweight UDP datagrams and connection-oriented TCP streams.
- **Measurable Learning Objectives:**
  - `net04-obj-1` (`apply`): Validate `host:port` endpoints, distinguish well-known vs. ephemeral ports, explain `127.0.0.1` vs `0.0.0.0` socket binding (`ss -tulnp`), and trace 5-tuple multiplexing plus NAPT (`RFC 3022`) port translation.
  - `net04-obj-2` (`analyze`): Contrast UDP datagrams (`RFC 768`, 8-byte header, preserved message boundaries) against TCP (`RFC 9293`, 3-way handshake `SYN`/`SYN-ACK`/`ACK`).
  - `net04-obj-3` (`analyze`): Trace TCP 4-way `FIN` teardown, `TIME-WAIT`, and `RST` aborts returning a socket to `CLOSED` (distinguishing `ECONNREFUSED` from silent timeout).
- **Prior Knowledge & First-Time Concepts:** Builds on `net-02`/`net-03` (IPs, Basic NAT). Introduces ports (`0–65535`), ephemeral client ports, `127.0.0.1` vs `0.0.0.0`, 5-tuple `(proto, src_ip, src_port, dst_ip, dst_port)`, NAPT (`RFC 3022`), UDP (`RFC 768`), TCP 3-way handshake & `FIN`/`TIME-WAIT`/`RST` → `CLOSED` (`RFC 9293`).
- **Teaching Order:** Why one IP needs ports → Well-known vs. registered vs. ephemeral → `127.0.0.1` vs `0.0.0.0` binds & 5-tuple multiplexing → How NAPT shares 1 public IP via source-port rewriting → UDP datagrams → TCP 3-way handshake (`1 RTT`) → TCP teardown (`FIN`/`TIME-WAIT`) vs. `RST` → `CLOSED`.
- **Misconceptions Addressed:**
  - *Myth:* Sending a `RST` puts a TCP socket into a `"RESET"` state. *Reality:* Under RFC 9293 §3.3.2, `RST` is a control segment flag that aborts the connection immediately back to **`CLOSED`** (no `"RESET"` TCP state exists in `ss -tan` or RFC 9293).
  - *Myth:* A server on port `:8000` can only serve one client at a time because port `8000` is occupied. *Reality:* Listening sockets spawn per-connection entries keyed by the full **5-tuple**.
- **Scope Boundaries:** **In scope:** Ports, socket binding, 5-tuple, NAPT, UDP, TCP handshake/teardown/`RST`. **Deferred:** Byte-offset `seq`/`ack` reassembly, `rwnd`/`cwnd`, HoL blocking (`net-05`); Linux `/proc` PID visibility internals (`lin-10`).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Ports & Socket 5-Tuples:* Multiplexing 10,000 clients onto `:443` via unique `(client_ip, ephemeral_port)` pairs.
  2. *`127.0.0.1` vs. `0.0.0.0` Binding & `ss -tulnp`:* Why binding to loopback blocks external/host-to-container connections even when firewalls are open, and why unprivileged `ss -tulnp` shows user-owned PIDs while leaving root PIDs blank.
  3. *NAPT (`RFC 3022`):* Rewriting `(192.168.1.5:51234 ↔ 203.0.113.9:60001)` so multiple LAN hosts share one public IP.
  4. *UDP (`RFC 768`):* 8-byte header, 0-RTT connectionless datagrams, message boundary preservation.
  5. *TCP Lifecycle (`RFC 9293`):* `CLOSED` → `LISTEN`/`SYN-SENT` → `SYN-RECEIVED` → `ESTABLISHED` → `FIN-WAIT-1`/`TIME-WAIT` → `CLOSED` (or immediate abort to `CLOSED` on `RST`).
- **Worked Examples:**
  1. *User Python TCP Socket Loopback Check:* Binding a 5-line `socket.socket()` server to `127.0.0.1:<port>` vs `0.0.0.0:<port>`, connecting from a Python TCP client, and inspecting `ss -tulnp` + `ss -tan` (`LISTEN`, `ESTAB`, `TIME-WAIT`).
  2. *NAPT Collision Avoidance:* Two internal hosts both pick ephemeral port `50000` to reach `198.51.100.10:443`; router maps them to distinct public source ports `40001` and `40002`.

### C. Practical Work
- **Interactive Visual:** `net-tcp-udp` (note current static text; reinforce `FIN`/`TIME-WAIT`/`RST` → `CLOSED` in prose).
- **Browser Simulation (`runtime: "network-sim"`):** `parse_host_port()` (reused/refined from archived `net01-mastery`), NAPT translation table simulator, and TCP connection state-machine tracker.
- **Local CLI (`localGuide`):**
  - *Linux (WSL2 Verified):* Start a user-owned Python TCP `socket` loopback listener (`python3 -c "..."`) without `curl`/HTTP, inspect with `ss -tulnp` (observe `users:(("python3",...))`) and `ss -tan`.
  - *Windows / macOS equivalents:* `netstat -ano` / `lsof -i -n -P`.
  - *Troubleshooting:* `Address already in use` when restarting a server with sockets in `TIME-WAIT` (`SO_REUSEADDR`); `Connection refused` (`RST` from host with no listener) vs. silent hang (packet `DROP`).

### D. Assessment Design
- **Practice (3–4):** (1) `ordering`: Order TCP 3-way handshake & `FIN` close steps; (2) `mcq`: Diagnose `127.0.0.1` vs `0.0.0.0` bind failure; (3) `coding`: `parse_host_port(endpoint)` (rejecting `:0`, `:70000`, `host:abc`).
- **Troubleshooting (`troubleshooting[]`):** (1) `ECONNREFUSED` (`RST` → `CLOSED`) vs. `ETIMEDOUT` (`SYN` dropped); (2) `EADDRINUSE` during rapid restart due to `TIME-WAIT`; (3) Container bound to `127.0.0.1` unreachable from host.
- **Mastery Challenge (`net04-mastery`):** `track_tcp_state_and_sockets(events: list[tuple[str, str]]) -> dict` processing `(conn_id, event)` (`"OPEN"`, `"SYN"`, `"SYN_ACK"`, `"ACK"`, `"FIN"`, `"TIME_WAIT_EXPIRE"`, `"RST"`) and tracking valid RFC 9293 states (`CLOSED`, `SYN-SENT`, `ESTABLISHED`, `FIN-WAIT-1`, `TIME-WAIT`) where `"RST"` transitions to `"CLOSED"` and increments `reset_aborted` (no `"RESET"` state).

### E. Content References
- `NET-EV-06` (**RFC 3022** NAPT), `NET-EV-09` (**RFC 9293** §§3.1–3.8), `NET-EV-10` (**RFC 768** UDP), `NET-EV-11` (**Linux `ss(8)`**), `LOCAL_VALIDATION_REPORT.md` (`ss -tulnp` observation).

---

## Chapter 5: `net-05-tcp-reliability-flow-congestion` — TCP Reliability, Flow/Congestion Control & Metrics

**Metadata:** `order: 5` | `moduleId: "net-m2-transport-dns"` | `estimatedMinutes: 105` | `prerequisites: ["net-04-ports-sockets-tcp-udp"]`  
**Visual / Assets:** Declarative visual spec + `assets/net-tcp-window-congestion.svg` (`diagram` block)

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Completing a 3-way handshake only opens the pipe; IP routers still drop, duplicate, and reorder packets. How does TCP deliver an exact byte stream without overwhelming slow receivers or collapsing shared network links—and why does 2% packet loss wreck throughput?
- **Measurable Learning Objectives:**
  - `net05-obj-1` (`understand`): Explain why TCP is an unstructured byte stream (not message-framed) and how byte-offset sequence numbers, cumulative/selective `ACK`s, and retransmissions recover lost segments.
  - `net05-obj-2` (`analyze`): Contrast receiver-driven flow control (`rwnd` advertised window) with sender-side congestion control (`cwnd`, slow start, loss backoff) conceptually.
  - `net05-obj-3` (`evaluate`): Evaluate how RTT, bandwidth, throughput, jitter, and packet loss interact to cause Head-of-Line (HoL) blocking and degraded tail latency.
- **Prior Knowledge & First-Time Concepts:** Builds on `net-04` (TCP handshake, UDP datagrams). Introduces byte-stream `send()`/`recv()` chunking, byte-offset `seq`/`ack` arithmetic, SACK, Head-of-Line blocking, `rwnd` vs. `cwnd`, slow start intuition, latency vs. bandwidth vs. throughput vs. jitter vs. packet loss.
- **Teaching Order:** Byte stream vs. datagram message boundaries → Reordering & cumulative/selective ACKs → Head-of-Line blocking → Receiver flow control (`rwnd`) → Network congestion control (`cwnd`, slow start, effective window `min(rwnd, cwnd)`) → Performance metrics (latency, bandwidth, throughput, jitter, loss).
- **Misconceptions Addressed:**
  - *Myth:* One `socket.send(1000 bytes)` guarantees one `socket.recv(1000)` on TCP. *Reality:* TCP is a byte stream; applications need explicit framing (like HTTP `Content-Length`).
  - *Myth:* High link bandwidth guarantees fast single-stream transfers even across high RTT/packet-loss paths. *Reality:* Effective throughput is bounded by `window / RTT` and drops sharply under packet loss due to `cwnd` backoff and retransmissions.
- **Scope Boundaries:** **In scope:** Stream reassembly, `rwnd` vs `cwnd`, HoL blocking, performance metrics. **Deferred:** TCP CUBIC/BBR mathematical proofs; HTTP/2 & QUIC mitigation of TCP HoL (`net-07`).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Byte Stream vs. Message Frames:* Tracing two `recv()` reads of `600` + `400` bytes from one `1000`-byte `send()`.
  2. *Sequence Numbers, ACKs & Retransmissions:* Advancing `ack = seq + payload_len`; duplicate ACKs triggering retransmission; HoL blocking stalling chunk #3 until chunk #2 recovers (`net-tcp-window-congestion.svg`).
  3. *Flow Control (`rwnd`) vs. Congestion Control (`cwnd`):* Receiver buffer space (`rwnd` prevents receiver OOM) vs. network pipe capacity (`cwnd` probes links via slow start and halves/reduces on loss); `in_flight <= min(rwnd, cwnd)`.
  4. *Latency, Bandwidth, Throughput & Jitter:* Latency = propagation + transmission + queuing + processing; why jitter hurts real-time UDP audio while TCP loss stalls throughput.
- **Worked Examples:**
  1. *`min(rwnd, cwnd)` Bottleneck Calculation:* Given `rwnd = 64 KB`, `cwnd = 16 KB`, `RTT = 80 ms`, calculate max unacknowledged in-flight data (`16 KB`) and max theoretical throughput (`16 KB / 0.08 s = 200 KB/s`).
  2. *HoL Wait Buffer Trace:* Segments `seq=1`, `seq=3`, `seq=4` arrive while `seq=2` is lost → application receives `seq=1` only; `seq=3,4` stay queued until `seq=2` arrives.

### C. Practical Work
- **Browser Simulation (`runtime: "network-sim"`):** Segment reassembly & sliding-window `rwnd` simulator (`deliver_in_order_with_window`), computing assembled stream, HoL waiting queue, and rejected segments exceeding `rwnd`.
- **Local CLI (`localGuide`):**
  - *Linux / Windows / macOS:* Measure loopback RTT baseline (`ping -c 5 127.0.0.1` / `ping -n 5 127.0.0.1`) vs. local LAN gateway RTT to observe `min/avg/max/mdev` jitter.

### D. Assessment Design
- **Practice (3–4):** (1) `predict-output`: Predict bytes released to app when segment #2 drops; (2) `mcq`: Identify whether `rwnd` or `cwnd` limits sending when the network link is clear but the receiver app stops reading; (3) `coding`: `missing_sequences()` (reused from archived `net02-p2`).
- **Troubleshooting (`troubleshooting[]`):** (1) Stalled throughput on a high-RTT WAN despite 1 Gbps NIC (`BDP` / small `rwnd`); (2) Audio/video stutter vs. file download slowness under 2% packet loss.
- **Mastery Challenge (`net05-mastery`):** `deliver_in_order_with_window(chunks: list[tuple[int, str]], rwnd: int) -> dict` returning `assembled` contiguous prefix starting at `1`, `waiting` (buffered future IDs within `[next_expected, next_expected + rwnd)`), and `dropped_over_window` (IDs exceeding `rwnd` ceiling).

### E. Content References
- `NET-EV-09` (**RFC 9293** §§3.1–3.8 flow/congestion concepts), `NET-EV-08` (`ping(8)` RTT/mdev).

---

## Chapter 6: `net-06-dns-hierarchy-records-caching` — DNS Architecture, Records, Caching & Failures

**Metadata:** `order: 6` | `moduleId: "net-m2-transport-dns"` | `estimatedMinutes: 105` | `prerequisites: ["net-04-ports-sockets-tcp-udp"]`  
**Visual / Assets:** Existing React Visualizer `net-dns`

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Applications connect by human hostnames (`api.github.com`), yet routers and TCP sockets only speak IP addresses. DNS translates names globally using decentralized hierarchy, aggressive caching, and mostly UDP transport (with TCP fallback)—making DNS caching and misconfigurations a leading source of outages.
- **Measurable Learning Objectives:**
  - `net06-obj-1` (`understand`): Contrast recursive queries (OS stub → recursive resolver) against iterative referrals (recursive resolver → Root `.` → TLD → Authoritative nameservers).
  - `net06-obj-2` (`apply`): Interpret `A`, `AAAA`, `CNAME`, `NS`, `MX`, `TXT`, `PTR`, and `SOA` resource records and follow `CNAME` aliases with hop limits.
  - `net06-obj-3` (`analyze`): Diagnose positive TTL propagation delays, negative `NXDOMAIN` caching (`SOA`), `/etc/hosts` precedence, `SERVFAIL` upstream outages, and UDP `:53` → TCP fallback (`TC` truncated flag).
- **Prior Knowledge & First-Time Concepts:** Builds on `net-03` (IPv4/IPv6) and `net-04` (UDP/TCP `:53`). Introduces OS stub resolver, `/etc/hosts`, recursive vs. iterative resolution, DNS tree zones, RR types (`A`, `AAAA`, `CNAME`, `NS`, `MX`, `TXT`, `PTR`, `SOA`), TTL & negative caching, `NXDOMAIN` vs. `SERVFAIL`, UDP→TCP fallback.
- **Teaching Order:** Why central `hosts.txt` failed → OS `/etc/hosts` & stub cache → Recursive vs. iterative delegation walk → Core RR types → Positive & negative TTL caching → UDP/53 vs. TCP/53 fallback → Reading `dig` & diagnosing outages.
- **Misconceptions Addressed:**
  - *Myth:* Authoritative servers perform recursive chases across the internet for every client. *Reality:* Stub clients send a **recursive** request to a recursive resolver; Root/TLD servers reply with **iterative** referrals (`NS` pointers) so they stay fast and stateless.
  - *Myth:* Updating an `A` record updates every user immediately. *Reality:* Resolvers serve cached records until the old `TTL` expires—including negative `NXDOMAIN` answers cached using the zone's `SOA` minimum TTL.
- **Scope Boundaries:** **In scope:** Resolution hierarchy, RR types, TTL/negative caching, `dig`/`getent` triage. **Deferred:** Linux `systemd-resolved` (`127.0.0.53`) vs WSL2 `/mnt/wsl/resolv.conf` internals (`lin-10`/`lin-12`).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Local Lookup First (`/etc/hosts` & Stub Cache):* Why `getent hosts localhost` resolves locally (`::1 localhost`) before any network packet leaves the host.
  2. *Recursive Query vs. Iterative Referrals (`RFC 1034`/`1035`):* Separating the client's single `"give me the final IP"` request from the resolver's `.` → `.com` → `example.com` referral loop.
  3. *Resource Record Types:* Summary table of `A` (IPv4), `AAAA` (IPv6), `CNAME` (alias—cannot coexist with apex zone data), `NS` (nameserver delegation), `MX` (mail priority), `TXT` (ownership/SPF verification), `PTR` (reverse IP→name), `SOA` (zone authority + negative cache TTL).
  4. *TTL Caching, `NXDOMAIN` vs. `SERVFAIL` & UDP→TCP Fallback:* Lowering TTL before migrations; truncated UDP answers (`TC=1`) forcing a TCP `:53` retry.
- **Worked Examples:**
  1. *Reading `dig` Output Sections:* Dissecting `HEADER` (`status: NOERROR` vs `NXDOMAIN`), `ANSWER SECTION` (remaining TTL countdown + `CNAME` → `A`), `QUERY TIME`, and `SERVER`.
  2. *Zero-Downtime IP Cutover:* Lowering `TTL=3600` to `TTL=60` at least 1 hour before cutover, verifying old caches drain.

### C. Practical Work
- **Interactive Visual:** `net-dns` *(note in chapter text that Root → `.com` → Authoritative are iterative referrals performed by the recursive resolver, pending UI label fix)*.
- **Browser Simulation (`runtime: "network-sim"`):** `DnsResolverSimulator` (`DnsCache` positive & negative `NXDOMAIN` TTL expiry + `resolve_cname` cycle guard reused/unified from archived `net-03`).
- **Local CLI (`localGuide`):**
  - *Linux (WSL2 Verified):* `getent hosts localhost`, `cat /etc/hosts`. *(Optional when `dnsutils` installed: `dig +noall +answer example.com`, `dig example.com +trace`, `nslookup api.github.com`.)*
  - *Windows / macOS equivalents:* `Resolve-DnsName localhost`, `nslookup`, `Get-Content C:\Windows\System32\drivers\etc\hosts` / `dscacheutil`, `dig` (built-in on macOS).

### D. Assessment Design
- **Practice (3–4):** (1) `matching`: Match `A`, `AAAA`, `CNAME`, `MX`, `TXT`, `PTR` to engineering tasks; (2) `mcq`: Diagnose stale IP after migration (`TTL=3600`); (3) `coding`: `resolve_cname()` with cycle limit.
- **Troubleshooting (`troubleshooting[]`):** (1) Newly created domain stuck returning `NXDOMAIN` due to negative caching; (2) `SERVFAIL` when authoritative NS is unreachable vs `NXDOMAIN` for typo; (3) Stale `/etc/hosts` override masking production DNS changes.
- **Mastery Challenge (`net06-mastery`):** `DnsResolverSimulator` supporting `put_record(name, rtype, value, ttl)`, `resolve(name, now)` caching both positive answers (`ttl`) and negative `NXDOMAIN` misses (`neg_ttl`), expiring cleanly at `now >= expires_at`, and breaking `CNAME` loops (>10 hops or repeat).

### E. Content References
- `NET-EV-12` (**RFC 1034** §§3–5; **RFC 1035** §3.2), `NET-EV-13` (ISC BIND `dig(1)`), `LOCAL_VALIDATION_REPORT.md` (`getent hosts localhost`, `dig` optional).

---

## Module 3 — Web Networking, Security and Infrastructure (`6.0 hours` / `360 min`)

---

## Chapter 7: `net-07-http-semantics-and-evolution` — HTTP/1.1 Semantics, Reuse, HTTP/2 & HTTP/3

**Metadata:** `order: 7` | `moduleId: "net-m3-web-security-infra"` | `estimatedMinutes: 120` | `prerequisites: ["net-05-tcp-reliability-flow-congestion", "net-06-dns-hierarchy-records-caching"]`  
**Visual / Assets:** Existing React Visualizer `net-http` + `assets/net-http-evolution.svg` (`diagram` block)

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Nearly every modern service speaks HTTP, yet HTTP sits on top of TCP/UDP streams with strict framing, method contracts, caching headers, and three major protocol generations (`HTTP/1.1`, `HTTP/2`, `HTTP/3`). Understanding these contracts prevents duplicate writes, slow handshakes, and misdiagnosed `4xx`/`5xx` bugs.
- **Measurable Learning Objectives:**
  - `net07-obj-1` (`apply`): Parse HTTP/1.1 request/response wire framing (`RFC 9112`: start-line, case-insensitive headers, `\r\n\r\n`, `Content-Length` vs. `chunked`) and inspect persistent `Keep-Alive` reuse.
  - `net07-obj-2` (`apply`): Apply RFC 9110 method safety/idempotency (`GET`, `HEAD`, `PUT`, `DELETE` vs. `POST`, `PATCH`), `2xx`–`5xx` status families (`401` vs `403`, `429` pre-execution vs. mid-flight timeout), and core headers (`Host`, `Content-Type`, `Cookie`/`Set-Cookie`, `Cache-Control`, `ETag`).
  - `net07-obj-3` (`analyze`): Contrast HTTP/1.1 (one request in flight per TCP connection), HTTP/2 (`RFC 9113` binary stream multiplexing—solving HTTP HoL while retaining TCP HoL), and HTTP/3 (`RFC 9114` over QUIC/UDP `RFC 9000` eliminating cross-stream TCP HoL).
- **Prior Knowledge & First-Time Concepts:** Builds on `net-05` (TCP byte stream & HoL blocking) and `net-06` (DNS). Introduces HTTP/1.1 wire syntax, `Content-Length` / `chunked`, `Keep-Alive` pooling, idempotency, cookies & caching headers (`Cache-Control`, `ETag`), HTTP/2 frames & HPACK, HTTP/3 + QUIC.
- **Teaching Order:** Framing messages over a raw TCP byte stream → Start-lines, headers, `Content-Length`/`chunked` → Methods, safety & idempotency → Status families (`2xx`–`5xx`) & `429` vs timeout nuance → Headers, cookies & caching → Connection reuse (`Keep-Alive`) → HTTP/1.1 vs HTTP/2 vs HTTP/3 (`net-http-evolution.svg`).
- **Misconceptions Addressed:**
  - *Myth:* Automatically retrying timed-out `POST /orders` requests is safe. *Reality:* If the server executed `POST` and only the response dropped, retrying duplicates the order; contrast this with `429 Too Many Requests` (server explicitly rejected before processing).
  - *Myth:* HTTP/2 eliminates TCP Head-of-Line blocking. *Reality:* HTTP/2 fixes *HTTP-level* HoL over one TCP connection, but a single lost TCP packet still stalls all HTTP/2 streams until retransmitted—which is why HTTP/3 runs over QUIC/UDP.
- **Scope Boundaries:** **In scope:** Wire format, RFC 9110 semantics, cookies/caching conceptually, HTTP/1.1–3 transport evolution. **Deferred:** Python `urllib`/`httpx` APIs (`pyf-21`), FastAPI/Pydantic, OAuth/JWT, and DB `Idempotency-Key` tables (Pack 03).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Framing on a Byte Stream (`RFC 9112`):* Why HTTP/1.1 requires `\r\n\r\n` + `Content-Length` or `Transfer-Encoding: chunked`.
  2. *RFC 9110 Methods & Retry Safety:* `GET`/`HEAD` (safe + idempotent), `PUT`/`DELETE` (idempotent), `POST` (neither), `PATCH`.
  3. *Status Codes & Diagnostic Headers:* `200`/`201`/`204`, `301`/`302`/`304`, `400`/`401`/`403`/`404`/`422`/`429`, `500`/`502`/`503`/`504`; `Cookie`/`Set-Cookie` (`HttpOnly`, `Secure`, `SameSite` flags briefly), `Cache-Control`, `ETag`.
  4. *Connection Reuse & HTTP/1.1 → HTTP/2 → HTTP/3:* Handshake savings from `Keep-Alive`; HTTP/2 binary frames; QUIC (`RFC 9000`) independent streams & firewall UDP caveat.
- **Worked Examples:**
  1. *Live Loopback `curl -i` Inspection:* Starting `python3 -m http.server` on `127.0.0.1` and inspecting `curl -i` response headers (`HTTP/1.0 200 OK`, `Content-type`, `Content-Length`).
  2. *HTTP/1.1 vs HTTP/2 vs HTTP/3 Under 2% Loss:* Comparing latency impact across 6 parallel asset fetches.

### C. Practical Work
- **Interactive Visual:** `net-http` *(note missing `Content-Length` / reason-phrase display in current UI widget pending UI fix)*.
- **Browser Simulation (`runtime: "network-sim"`):** `parse_and_classify_http` parsing raw HTTP/1.1 payloads (start-line, lowercase headers, `Content-Length` mismatch detection) and `should_retry` safety evaluator.
- **Local CLI (`localGuide`):**
  - *Linux (WSL2 Verified) / macOS / Windows:* Disposable `python3 -m http.server 0` on `127.0.0.1` + `curl -i -sS http://127.0.0.1:<port>/` and `curl -v` (`curl.exe -v` on Windows) observing connection setup, request headers, and response framing.

### D. Assessment Design
- **Practice (3–4):** (1) `mcq`: `401 Unauthorized` vs `403 Forbidden`; (2) `multiple-select`: Select methods safe to auto-retry on `503` (`GET`, `PUT`, `DELETE`, `HEAD`); (3) `coding`: `parse_http_status_and_headers()`.
- **Troubleshooting (`troubleshooting[]`):** (1) Truncated JSON body when `Content-Length` is wrong; (2) `429 Retry-After` ignored causing cascading backoff bans; (3) Corporate UDP `:443` block falling back from HTTP/3 to HTTP/2.
- **Mastery Challenge (`net07-mastery`):** `parse_and_classify_http(raw_resp: str, method: str) -> dict` returning `status`, `reason`, `headers` (lowercased), `body_len_ok` (comparing `len(body)` against `Content-Length` if present), and `retry_eligible` (true only for idempotent methods + `{429, 502, 503, 504}`).

### E. Content References
- `NET-EV-14` (**RFC 9110**, **RFC 9112**), `NET-EV-15` (**RFC 9113**, **RFC 9114**, **RFC 9000**), `NET-EV-20` (`curl(1)`), `LOCAL_VALIDATION_REPORT.md` (`curl -i`).

---

## Chapter 8: `net-08-https-tls-pki-network-security` — HTTPS, TLS 1.3, PKI Trust & Protocol Threat Models

**Metadata:** `order: 8` | `moduleId: "net-m3-web-security-infra"` | `estimatedMinutes: 120` | `prerequisites: ["net-07-http-semantics-and-evolution"]`  
**Visual / Assets:** Existing React Visualizer `net-tls`

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Plaintext HTTP exposes tokens, cookies, and payloads to every router and Wi-Fi access point on the path. Encryption alone is not enough—without cryptographic identity verification, an attacker can intercept traffic silently. This chapter teaches network threat models, TLS 1.3, and X.509 certificate trust chains.
- **Measurable Learning Objectives:**
  - `net08-obj-1` (`analyze`): Identify core network threats (passive eavesdropping, Man-in-the-Middle interception, ARP/DNS spoofing, SYN flood / DoS, port scanning) and map how encryption + authentication defend against them.
  - `net08-obj-2` (`understand`): Explain the three TLS guarantees (Confidentiality, Integrity, Authentication) and how TLS 1.3 (`RFC 8446`) uses asymmetric signatures + ephemeral ECDHE during a 1-RTT handshake to derive symmetric session keys with Forward Secrecy.
  - `net08-obj-3` (`evaluate`): Validate X.509 chains (`RFC 5280`: Root CA → Intermediate CA → Leaf cert, validity dates, `RFC 9525` SAN matching) and explain why `verify=False` / `curl -k` defeats TLS authentication.
- **Prior Knowledge & First-Time Concepts:** Builds on `net-03` (ARP), `net-04` (TCP SYN), `net-06` (DNS), `net-07` (HTTP). Introduces network threat models (MITM, spoofing, SYN flood), symmetric vs. asymmetric cryptography, ECDHE & Forward Secrecy, TLS 1.3 1-RTT handshake, SNI (`ClientHello` plaintext vs. encrypted server cert), X.509 PKI chains, `RFC 9525` SAN wildcards, CRL/OCSP revocation concepts.
- **Teaching Order:** Why plaintext HTTP fails (eavesdropping, tampering, MITM, ARP/DNS spoofing, SYN flood) → Three TLS guarantees → Hybrid crypto (asymmetric + ECDHE → AES-GCM/ChaCha20) → TLS 1.3 handshake & SNI → X.509 Root/Intermediate/Leaf chains & `RFC 9525` SAN rules → Why `verify=False` breaks security.
- **Misconceptions Addressed:**
  - *Myth:* HTTPS encrypts bulk HTTP data directly with the server's RSA/ECDSA public key. *Reality:* Asymmetric crypto + ECDHE run only during the handshake to establish ephemeral **symmetric** keys (`AES-GCM`/`ChaCha20`), giving speed and Forward Secrecy.
  - *Myth:* Disabling certificate verification (`verify=False` / `curl -k`) still keeps HTTPS safe from attackers because traffic is encrypted. *Reality:* Encryption without identity verification lets a MITM attacker present a fake cert and read/modify every byte.
- **Scope Boundaries:** **In scope:** Protocol threats, TLS 1.3 mechanics, X.509/SAN validation, cert troubleshooting (`CERTIFICATE_VERIFY_FAILED`). **Deferred:** Stateful firewalls (`net-09`), implementing crypto primitives (out of scope), JWT/OAuth 2.0 application security (Pack 03).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Network Threat Landscape:* Passive sniffing on Wi-Fi, active MITM, ARP/DNS cache poisoning, SYN flood state exhaustion, port scanning reconnaissance.
  2. *TLS 1.3 (`RFC 8446`):* 1-RTT ClientHello (SNI + ECDHE share) → ServerHello + encrypted Certificate + CertificateVerify → symmetric encrypted stream; Forward Secrecy vs. TLS 1.2 2-RTT.
  3. *PKI & X.509 Trust Chains (`RFC 5280`, `RFC 9525`):* Why OS/browser/`certifi` stores hold Root CAs, why servers must send Intermediate CAs, SAN single-label wildcards (`*.lab.dev` matches `api.lab.dev`, not `a.b.lab.dev` or `lab.dev`), date bounds, and revocation concepts (CRL/OCSP).
- **Worked Examples:**
  1. *Disposable OpenSSL Cert Inspection:* Generating a local test X.509 cert (`openssl req -x509 ...`) and inspecting `subject`, `notBefore`, `notAfter` cleanly offline.
  2. *Missing Intermediate Chain Bug:* Why a browser might load a site via cached intermediate certs while `curl` or Python fails with `CERTIFICATE_VERIFY_FAILED`.

### C. Practical Work
- **Interactive Visual:** `net-tls` *(covers valid, expired, SAN mismatch; reinforce missing-intermediate & untrusted-CA cases in prose/labs)*.
- **Browser Simulation (`runtime: "network-sim"`):** `validate_tls_chain` combining `verify_cert`, `matches_san` (`RFC 9525` single-label wildcard), and `days_until_expiry`.
- **Local CLI (`localGuide`):**
  - *Linux (WSL2 Verified) / macOS / Windows (with OpenSSL):* Generate a disposable self-signed cert in `/tmp` and inspect with `openssl x509 -in c.pem -noout -subject -dates -ext subjectAltName`.

### D. Assessment Design
- **Practice (3–4):** (1) `mcq`: Vulnerability exposed by `verify=False`; (2) `matching`: Match threats (MITM, SYN flood, DNS spoofing, sniffing) to mitigations/layers; (3) `coding`: `matches_san()` RFC 9525 wildcard matcher.
- **Troubleshooting (`troubleshooting[]`):** (1) `CERTIFICATE_VERIFY_FAILED` from missing intermediate CA; (2) Hostname SAN mismatch when connecting by raw IP; (3) Corporate TLS inspection proxy root cert missing from Python `certifi` bundle.
- **Mastery Challenge (`net08-mastery`):** `validate_tls_chain(chain: list[dict], target_host: str, now_day: int, trusted_roots: set[str]) -> tuple[bool, str]` verifying non-empty chain `[leaf, ..., root]`, issuer-to-subject continuity, root in `trusted_roots`, valid dates on every cert, and RFC 9525 SAN match on the leaf cert.

### E. Content References
- `NET-EV-16` (**RFC 8446** §2 TLS 1.3), `NET-EV-17` (**RFC 5280** PKI, **RFC 9525** Service Identity / obsoletes **RFC 6125**), `NET-EV-20` (`openssl-x509(1)`, `openssl-s_client(1)`), `LOCAL_VALIDATION_REPORT.md` (`OpenSSL 3.0.13`).

---

## Chapter 9: `net-09-proxies-load-balancing-cloud` — Firewalls, Reverse Proxies, Load Balancers & Cloud VPCs

**Metadata:** `order: 9` | `moduleId: "net-m3-web-security-infra"` | `estimatedMinutes: 120` | `prerequisites: ["net-02-ipv4-cidr-subnetting", "net-07-http-semantics-and-evolution", "net-08-https-tls-pki-network-security"]`  
**Visual / Assets:** Existing React Visualizer `net-firewall-lb`

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** Production services rarely accept direct internet traffic on port `8000` or expose databases publicly. Engineers place stateful firewalls, reverse proxies, and load balancers at the edge of private virtual networks—introducing new failure modes (`502`, `503`, `504`), header trust questions, and timeout interactions.
- **Measurable Learning Objectives:**
  - `net09-obj-1` (`apply`): Design default-deny stateless vs. stateful firewall rules (`ufw`, `DROP` vs `REJECT`, first-match rule precedence) allowing required edge ports (`443`) while keeping databases (`5432`) private.
  - `net09-obj-2` (`analyze`): Contrast forward proxies, reverse proxies (`TLS` termination, buffering, `Forwarded` `RFC 7239` / `X-Forwarded-For`), L4 vs. L7 load balancers (round-robin, least-connections, health checks), and API gateways conceptually.
  - `net09-obj-3` (`understand`): Classify distributed network failure behaviors (DNS vs. connect vs. read timeouts, retry amplification, `502`/`503`/`504`) and map on-prem subnets/firewalls onto cloud VPC concepts (public vs. private subnets, Internet Gateway, NAT Gateway, Security Groups vs. NACLs).
- **Prior Knowledge & First-Time Concepts:** Builds on `net-02` (CIDR), `net-07` (HTTP), `net-08` (TLS). Introduces stateless vs. stateful firewalls, `DROP` (timeout) vs. `REJECT` (`RST`/ICMP), forward vs. reverse proxy, TLS termination, `Forwarded` (`RFC 7239`) / `X-Forwarded-For` spoofing risk, L4 vs. L7 load balancing, health checks, `502`/`503`/`504`, connect/read timeouts & retry storms, cloud VPC/IGW/NAT GW/SG/NACL.
- **Teaching Order:** Stateless vs. stateful firewalls (`DROP` vs `REJECT`, rule order) → Forward proxy vs. reverse proxy vs. load balancer vs. API gateway → TLS termination & `X-Forwarded-*` trust boundaries → L4 vs L7 routing & health checks → Distributed timeouts, partial failures & `502`/`503`/`504` → Cloud VPC networking mental model.
- **Misconceptions Addressed:**
  - *Myth:* A backend behind Nginx automatically sees the real client IP in its TCP socket address (`remote_addr`) and can blindly trust any `X-Forwarded-For` header. *Reality:* TCP `remote_addr` is the proxy's IP, and clients can spoof `X-Forwarded-For` unless the proxy strips/overwrites it and the backend only trusts known proxy IPs.
  - *Myth:* Firewall `DROP` and `REJECT` produce the same error for clients. *Reality:* `DROP` causes a slow client timeout; `REJECT` immediately returns `RST` or ICMP Unreachable (`Connection refused`).
- **Scope Boundaries:** **In scope:** Consolidated firewall filtering, edge proxy/LB architecture, timeouts/partial failures, conceptual VPCs. **Deferred:** Deep `iptables`/`nftables` kernel tables, FastAPI middleware (`fastapi-backend-engineering`), client retry libraries (`rapi-05`), Terraform/AWS IAM.

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Firewalls & Rule Precedence:* Default-deny inbound, stateful return-flow tracking, why placing `DENY *` before `ALLOW 443` breaks production.
  2. *Edge Routing Roles:* Forward proxy (egress client guard), Reverse proxy (TLS termination, static/path routing), Load Balancer (L4 TCP vs. L7 HTTP distribution + `/health` pruning), API Gateway (conceptual auth/rate-limit boundary—implemented in Pack 03).
  3. *`502`, `503`, `504` & Distributed Timeouts:* `502 Bad Gateway` (upstream closed/malformed), `503 Service Unavailable` (zero healthy backends), `504 Gateway Timeout` (upstream slow past read timeout); connect vs. read timeouts and retry storm cascade.
  4. *Cloud VPC Mental Model:* Mapping CIDR blocks (`net-02`) and routes (`net-03`) to public subnets (IGW route `0.0.0.0/0`), private DB subnets (NAT Gateway outbound only), Security Groups (stateful), and NACLs (stateless).
- **Worked Examples:**
  1. *Shadowed Firewall Rule Trace:* Showing `(DENY, *)` ahead of `(ALLOW, 443)` dropping HTTPS traffic silently (`DROP`).
  2. *Multi-Layer Timeout Budget:* Client timeout (`2s`) < Reverse proxy read timeout (`5s`) causing premature client retry while backend finishes work → retry storm.

### C. Practical Work
- **Interactive Visual:** `net-firewall-lb` (toggle `app-1`/`app-2`/`app-3` health to observe round-robin & `503`).
- **Browser Simulation (`runtime: "network-sim"`):** `route_edge_request` combining ordered firewall (`ALLOW`/`DENY`/`REJECT`) evaluation, `X-Forwarded-For` header appending, and health-aware L7 round-robin balancing (`502`/`503`).
- **Local CLI (`localGuide`):** Non-privileged local verification of reverse-proxy port concept using Python simulation + `ss -tulnp` showing backend bound only to `127.0.0.1:8000` (unreachable publicly) while edge listens externally—explicitly noting `sudo ufw status` requires elevated privileges and is optional.

### D. Assessment Design
- **Practice (3–4):** (1) `mcq`: Distinguish `502`, `503`, `504`; (2) `debug`: Fix shadowed firewall rule list; (3) `coding`: `evaluate_firewall()` (reused from archived `net06-p2`).
- **Troubleshooting (`troubleshooting[]`):** (1) All users appear as `127.0.0.1` in app logs; (2) Database port `5432` accidentally placed in public subnet; (3) Timeout mismatch causing client retries to overload a recovering backend.
- **Mastery Challenge (`net09-mastery`):** `route_edge_request(rules, client_ip, dst_port, backends, req_index, existing_xff=None)` returning firewall outcome (`REJECT` -> `connection_refused`, `DENY` -> `timeout`), else routing to next healthy backend (`503` if none healthy, `502` if chosen backend returns `reset`) with sanitized/appended `X-Forwarded-For`.

### E. Content References
- `NET-EV-05` (**RFC 1918** VPC subnets), `NET-EV-18` (**RFC 7239** `Forwarded`, **RFC 9110**, `ufw`/stateful filtering), `NET-EV-22` (simulation boundary).

---

## Module 4 — Network Diagnostics and Practical Engineering (`2.25 hours` + `3.5h` Capstone)

---

## Chapter 10: `net-10-diagnostics-latency-wireshark` — Layered Troubleshooting & Packet Capture (Wireshark)

**Metadata:** `order: 10` | `moduleId: "net-m4-diagnostics-engineering"` | `estimatedMinutes: 135` | `prerequisites: ["net-03-routing-arp-nat-icmp-ipv6", "net-06-dns-hierarchy-records-caching", "net-08-https-tls-pki-network-security", "net-09-proxies-load-balancing-cloud"]`  
**Visual / Assets:** Declarative visual spec + `assets/net-layered-triage.svg` (`diagram` block)

### A. Learning Design
- **Chapter Purpose & Learner Introduction:** When a production request fails, guessing randomly wastes hours. Experienced engineers pair a disciplined bottom-up diagnostic sequence (`ip` → `ss` → `ping`/`traceroute` → `dig` → `curl -v`/`openssl` → packet capture) with Wireshark/`tcpdump` trace analysis to prove *which* layer failed.
- **Measurable Learning Objectives:**
  - `net10-obj-1` (`apply`): Execute a systematic 6-layer bottom-up triage playbook separating interface/routing, DNS, TCP port/firewall, TLS trust, and HTTP/proxy failures.
  - `net10-obj-2` (`apply`): Read packet-capture summaries and write accurate Wireshark display filters (`dns`, `http`, `tls.handshake.type == 1`, `tcp.flags.syn == 1 && tcp.flags.ack == 0`, `ip.addr == ...`) vs. `tcpdump` capture flags (`-nn -i -c -w -r`).
  - `net10-obj-3` (`create`): Correlate CLI outputs and packet timelines to isolate root causes in realistic multi-layer outage scenarios.
- **Prior Knowledge & First-Time Concepts:** Synthesizes Modules 1–3 (`net-01`–`net-09`). Introduces 6-layer diagnostic methodology, capture filters vs. display filters, `tcpdump` options (`-nn`, `-i`, `-c`, `-w`, `-r`, `-X`), Wireshark display-filter syntax (`==`, `&&`, `!`, `tcp.analysis.retransmission`), and offline `openssl s_server` + `s_client` testing.
- **Teaching Order:** The 6-layer bottom-up diagnostic tree (`net-layered-triage.svg`) → Choosing the right CLI tool per hypothesis (`what each command proves vs. cannot prove`) → Packet capture architecture (`tcpdump` capture → `.pcap` → Wireshark display filters) → Signature failure fingerprints in packet captures (`SYN` retries, `RST`, `NXDOMAIN`, TLS alert, HTTP `502`/`504`) → End-to-end outage walkthroughs.
- **Misconceptions Addressed:**
  - *Myth:* Capture filters (`tcpdump`) and display filters (`Wireshark`) use the same syntax. *Reality:* Capture filters use BPF syntax (`host 10.0.0.5 and port 443`) to decide what hits disk; display filters use rich dissected protocol expressions (`ip.addr == 10.0.0.5 && tls`).
  - *Myth:* Always running `tcpdump` without `-nn` is harmless. *Reality:* Without `-nn`, `tcpdump` issues live DNS/port lookups for captured IPs, slowing capture and injecting noisy DNS traffic into your trace.
- **Scope Boundaries:** **In scope:** Cross-layer troubleshooting methodology, reading Wireshark/`tshark`/`tcpdump` traces, diagnostic CLI integration. **Deferred:** Linux-specific WSL2 `.wslconfig`/`systemd-resolved` fixes (`lin-12`).

### B. Explanation & Examples
- **Section-by-Section Outline:**
  1. *Bottom-Up Triage Tree (`net-layered-triage.svg`):* Interface/ARP (`ip addr`, `ip neigh`) → Route (`ip route`, `ping`/`traceroute`) → DNS (`getent`, `dig`) → Transport/Socket (`ss -tulnp`, `SYN` vs `RST`) → TLS (`openssl s_client -servername`) → HTTP/Proxy (`curl -v`).
  2. *Packet Capture Fundamentals (`tcpdump(8)` & `wireshark-filter(4)`):* Capture (`-nn -i eth0 -c 50 -w trace.pcap`) vs. display filters (`tcp.flags.syn == 1 && tcp.flags.ack == 0`, `dns.flags.rcode != 0`, `tcp.flags.reset == 1`).
  3. *Reading Outage Fingerprints:* Distinguishing silent firewall `DROP` (repeated `SYN` at 1s, 2s, 4s) from closed port (`SYN` → immediate `RST, ACK`), DNS `NXDOMAIN`, and TLS `Unknown CA` alert.
- **Worked Examples:**
  1. *Multi-Layer Outage Trace Walkthrough:* Comparing 4 captured packet sequences (`DNS SERVFAIL`, `SYN` retransmit storm, `SYN → RST`, `ClientHello → TLS Alert 48 Unknown CA`) and identifying each root cause.
  2. *100% Offline TLS Loopback Inspection:* Running `openssl s_server -accept 8443 -cert c.pem -key k.pem -www` + `openssl s_client -connect 127.0.0.1:8443 -servername localhost </dev/null` locally.

### C. Practical Work
- **Browser Simulation (`runtime: "network-sim"`):** `triage_packet_trace` dissecting captured event lists (`ts`, `src`, `dst`, `proto`, `summary`, `flags`/`rcode`/`status`) and filtering by display-filter predicates.
- **Local CLI & External Wireshark (`localGuide`):**
  - *Zero-install WSL2 / local loop:* Run full 6-layer local checklist (`ip -br addr`, `ip route`, `ss -tulnp`, `getent hosts localhost`, `curl -v http://127.0.0.1:<port>/`, offline `openssl s_server` + `s_client`).
  - *Optional external Wireshark / `tcpdump`:* Clearly marked optional external exercise (`tcpdump -nn -i lo -c 20 -w lo.pcap` or opening a pre-built capture in Wireshark GUI on Windows/macOS and applying `dns`, `tcp.flags.reset == 1`, `tls` display filters)—noting elevated capture privilege requirements and WSL2 NIC boundaries.

### D. Assessment Design
- **Practice (3–4):** (1) `ordering`: Order diagnostic steps cleanly from Link/Route → DNS → Port → TLS → HTTP; (2) `matching`: Match packet trace symptoms (`SYN` retries, immediate `RST`, `rcode=3`, `HTTP 504`) to failing layer; (3) `fill-code`: Complete Wireshark display filters & `tcpdump -nn` command.
- **Troubleshooting (`troubleshooting[]`):** (1) `tcpdump` missing DNS lookups polluting trace (forgot `-nn`); (2) WSL2 capture not seeing host Wi-Fi frames; (3) Confusing `dig @8.8.8.8` success with local `getent hosts` `/etc/hosts` override.
- **Mastery Challenge (`net10-mastery`):** `triage_packet_trace(packets: list[dict]) -> dict` inspecting synthetic packet capture records (`proto`, `flags`, `rcode`, `tls_alert`, `http_status`, `retransmissions`) to classify root cause (`"DNS_NXDOMAIN"`, `"FIREWALL_DROP_TIMEOUT"`, `"PORT_CLOSED_RST"`, `"TLS_CERT_ERROR"`, `"UPSTREAM_GATEWAY_5XX"`, or `"HEALTHY"`), identify the exact failing layer, and cite the triggering packet index.

### E. Content References
- `NET-EV-19` (`ip(8)`), `NET-EV-20` (`curl(1)`, `openssl-s_client(1)`), `NET-EV-21` (**Wireshark User's Guide**, `wireshark-filter(4)`, `tcpdump(8)`), `NET-EV-22` (browser boundary), `LOCAL_VALIDATION_REPORT.md`.
