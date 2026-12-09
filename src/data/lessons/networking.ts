import { Lesson } from '@/types/curriculum';

export const NETWORKING_LESSONS: Lesson[] = [
  {
    id: 'net-01-ip-ports-subnetting',
    slug: 'ip-addresses-ports-subnetting',
    courseId: 'networking',
    moduleId: 'networking-core',
    moduleTitle: 'Network Protocols & Infrastructure',
    order: 1,
    week: 5,
    title: 'IP Addresses, Ports and Subnetting',
    shortDescription:
      'Understand IPv4 32-bit addresses, private vs public ranges, loopback (`127.0.0.1`), TCP/UDP ports (`0–65535`), and CIDR subnet masks.',
    estimatedMinutes: 40,
    prerequisites: ['cs-06-memory-cpu-storage'],
    relatedLessons: ['net-02-tcp-vs-udp', 'net-06-firewalls-proxies-lb'],
    keywords: ['IPv4', 'CIDR', 'subnet', 'port', '127.0.0.1', 'localhost', '0.0.0.0', 'NAT', 'RFC1918'],
    commands: ['ip addr', 'ss -tulnp', 'ipcalc'],
    objectives: [
      'Convert an IPv4 dotted-quad (`192.168.1.10`) into its 32-bit binary network prefix + host suffix.',
      'Calculate network address, broadcast address, and usable host count from CIDR notation (`/24`, `/26`, `/16`).',
      'Explain why an IP identifies a machine/interface while a port (`:8000`, `:443`) identifies a specific listening process.',
      'Distinguish `127.0.0.1` (loopback only) from `0.0.0.0` (bind all interfaces).',
    ],
    explanation: {
      overview: [
        'Every packet crossing a network needs two addressing layers: an **IP address** (which host on the network should receive this packet) and a **port number** (`0–65535`, which process/socket on that host should receive the bytes).',
        'An IPv4 address is a 32-bit integer written as four 8-bit octets (`0–255`), like `192.168.1.10`. **CIDR notation** (`192.168.1.0/24`) splits those 32 bits into two halves: the first `24` bits identify the **network (subnet)**, and the remaining `32 - 24 = 8` bits identify **hosts** inside that subnet.',
        'Well-known ports standardize services: `22` (SSH), `53` (DNS), `80` (HTTP), `443` (HTTPS), `5432` (PostgreSQL).',
      ],
      whyItExists:
        'Without subnet prefixes, internet routers would have to store 4 billion individual host routes; CIDR lets routers forward packets by network prefix.',
      problemItSolves:
        'Enables hierarchical packet routing across LANs/VPCs and lets multiple server programs share one IP via distinct ports.',
      definitions: [
        {
          term: 'CIDR Prefix (`/N`)',
          definition:
            'The number of leading network bits (`0–32`). Usable host addresses in an IPv4 subnet equal `2^(32 - N) - 2` (reserving network address and broadcast address).',
        },
        {
          term: '`127.0.0.1` vs `0.0.0.0`',
          definition:
            'Binding a server to `127.0.0.1:8000` accepts connections ONLY from the same machine; binding to `0.0.0.0:8000` listens on all network interfaces (required inside Docker containers or remote servers).',
        },
      ],
      realWorldExamples: [
        'Checking why a web app inside WSL2 or Docker isn’t reachable from another device: it bound to `127.0.0.1` instead of `0.0.0.0`, or port `8000` is blocked by a firewall.',
      ],
      codeExamples: [
        {
          title: 'Python stdlib ipaddress module (included in Python 3.14)',
          language: 'python',
          code: `import ipaddress

net = ipaddress.ip_network("10.20.4.0/26")
print("Network:", net.network_address)
print("Broadcast:", net.broadcast_address)
print("Total IPs:", net.num_addresses, "| Usable hosts:", net.num_addresses - 2)
print("Is 10.20.4.42 inside?", ipaddress.ip_address("10.20.4.42") in net)`,
        },
      ],
      misconceptions: [
        {
          myth: 'Changing `/24` to `/25` doubles the number of IP addresses.',
          reality:
            'Increasing the prefix from `/24` to `/25` leaves FEWER host bits (`32 - 25 = 7`), cutting the subnet size in HALF (128 total IPs instead of 256)!',
        },
      ],
    },
    internals: {
      summary:
        'Routers perform longest-prefix bitmask matching (`ip & mask == network`) in hardware to forward packets toward the next hop.',
      mechanismSteps: [
        { step: 1, title: 'Bitwise Subnet Check', detail: 'Sender checks `(dest_ip & netmask) == (my_ip & netmask)`.' },
        { step: 2, title: 'Local ARP vs Default Gateway', detail: 'If same subnet -> deliver directly on LAN; if different subnet -> forward packet to default gateway router.' },
      ],
      deepDiveNote:
        'RFC 1918 private ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are never routed on the public internet; home routers and cloud VPCs use NAT to translate private IPs to a public IP.',
    },
    visualization: {
      id: 'net-ip-subnet',
      title: 'Interactive IPv4 Binary & CIDR Subnet Explorer',
      description:
        'Adjust an IPv4 address and CIDR prefix slider (`/16` to `/30`) to see the 32-bit network vs host bit split, netmask, broadcast address, and usable host range.',
      whatYouAreSeeing:
        'Live 32-bit binary bitmask highlighting network bits (cyan) vs host bits (amber).',
    },
    experiment: {
      title: 'Calculate Subnets & Check IP Membership with `ipaddress`',
      instructions:
        'Run Python’s `ipaddress` module in Pyodide to inspect `/24`, `/26`, and private RFC1918 checks.',
      runtime: 'pyodide',
      starterCode: `import ipaddress

for cidr in ["192.168.1.0/24", "10.0.0.0/26", "172.16.4.0/28"]:
    net = ipaddress.ip_network(cidr)
    print(f"{cidr:18} netmask={net.netmask}  total={net.num_addresses:4}  usable={max(0, net.num_addresses - 2)}")

ip = ipaddress.ip_address("10.0.0.45")
print("Is private?", ip.is_private, "| In 10.0.0.0/26?", ip in ipaddress.ip_network("10.0.0.0/26"))
`,
      suggestedTweaks: ['Try splitting `192.168.1.0/24` into `/26` subnets using `list(ipaddress.ip_network("192.168.1.0/24").subnets(new_prefix=26))`.'],
      whyItHappens:
        'Each additional prefix bit halves the host space: `/24` -> 256, `/25` -> 128, `/26` -> 64, `/28` -> 16.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 / Windows PowerShell',
        filename: 'inspect_ports.sh',
        terminalCommands: [
          'ip addr show',
          'ss -tulnp   # list listening TCP/UDP ports on Linux',
        ],
        comparisonNote: 'Python `ipaddress` works identically in Pyodide and local Python 3.14.7; `ip addr` / `ss` inspect real local interfaces.',
      },
    },
    practice: [
      {
        id: 'net01-p1',
        kind: 'mcq',
        title: 'CIDR Usable Hosts',
        prompt: 'How many total IP addresses and usable host IP addresses are in a `/26` IPv4 subnet?',
        options: [
          '26 total, 24 usable',
          '64 total, 62 usable',
          '128 total, 126 usable',
          '32 total, 30 usable',
        ],
        correctAnswer: 1,
        hints: ['Host bits = `32 - 26 = 6`. Compute `2^6`.'],
        explanation: '`2^6 = 64` total addresses; subtracting network and broadcast leaves `62` usable hosts.',
      },
      {
        id: 'net01-p2',
        kind: 'coding',
        title: 'Check Same-Subnet Routing',
        prompt:
          'Write `same_subnet(ip_a: str, ip_b: str, cidr_prefix: int) -> bool` using `ipaddress.ip_network(f"{ip_a}/{cidr_prefix}", strict=False)` to test whether two hosts sit on the same LAN subnet.',
        starterCode: `import ipaddress

def same_subnet(ip_a: str, ip_b: str, cidr_prefix: int) -> bool:
    # TODO: Return True if ip_b belongs to ip_a's /cidr_prefix subnet
    pass
`,
        pythonTestHarness: `assert same_subnet("192.168.1.10", "192.168.1.200", 24) is True
assert same_subnet("192.168.1.10", "192.168.1.200", 25) is False
print("ALL_TESTS_PASSED")`,
        hints: ['Create `net = ipaddress.ip_network(f"{ip_a}/{cidr_prefix}", strict=False)` and check `ipaddress.ip_address(ip_b) in net`.'],
        explanation: 'Notice how `.10` and `.200` share a `/24` subnet, yet fall into separate halves under `/25`!',
        solutionCode: `import ipaddress

def same_subnet(ip_a: str, ip_b: str, cidr_prefix: int) -> bool:
    net = ipaddress.ip_network(f"{ip_a}/{cidr_prefix}", strict=False)
    return ipaddress.ip_address(ip_b) in net`,
      },
    ],
    practicalApplication: {
      summary: 'IPs, ports, and CIDR blocks show up everywhere: Docker networks, AWS VPCs, firewalls, and local server debugging.',
      useCases: [
        { role: 'Cloud / Backend Engineer', scenario: 'Designs `/24` VPC subnets and binds containers to `0.0.0.0:8000` behind reverse proxies.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify binding semantics (`127.0.0.1` vs `0.0.0.0`) and implement a CIDR allocator helper.',
      questions: [
        {
          id: 'net01-a1',
          kind: 'mcq',
          title: 'Loopback vs All Interfaces',
          prompt: 'You run a Python web server inside a container bound to `127.0.0.1:8000`, and port-forward host `8000` -> container `8000`, yet connections fail. Why?',
          options: [
            'Port 8000 is reserved for SSH.',
            '`127.0.0.1` only accepts connections originating inside the same container loopback interface; bind to `0.0.0.0:8000`.',
            'IPv4 does not support port 8000.',
            'Python requires HTTPS on port 8000.',
          ],
          correctAnswer: 1,
          hints: ['External/forwarded traffic arrives on `eth0`, not `lo` (`127.0.0.1`).'],
          explanation: 'Binding to `0.0.0.0` listens on all interfaces (`lo` and `eth0`).',
        },
      ],
      masteryChallenge: {
        id: 'net01-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Port & Endpoint Validator',
        prompt:
          'Write `parse_host_port(endpoint: str) -> tuple[str, int]` parsing `"host:port"` (like `"10.0.0.5:8080"` or `"api.local:443"`), validating non-empty host and integer port in `1..65535`, raising `ValueError` otherwise.',
        starterCode: `def parse_host_port(endpoint: str) -> tuple[str, int]:
    # TODO: Split, validate non-empty host and port in [1, 65535]
    pass
`,
        pythonTestHarness: `assert parse_host_port("127.0.0.1:8000") == ("127.0.0.1", 8000)
for bad in ["localhost", ":8080", "host:0", "host:70000", "host:abc"]:
    try:
        parse_host_port(bad)
        assert False, bad
    except ValueError:
        pass
print("MASTERY_PASSED")`,
        hints: ['Use `rsplit(":", 1)`, verify both sides non-empty, parse `int(port_str)`, check `1 <= port <= 65535`.'],
        explanation: 'Validating `host:port` endpoints cleanly catches misconfigured service URLs early.',
        solutionCode: `def parse_host_port(endpoint: str) -> tuple[str, int]:
    if ":" not in endpoint:
        raise ValueError("Missing port separator")
    host, port_str = endpoint.rsplit(":", 1)
    host = host.strip()
    if not host:
        raise ValueError("Empty host")
    port = int(port_str.strip())
    if not (1 <= port <= 65535):
        raise ValueError("Port out of range")
    return host, port`,
      },
    },
  },

  {
    id: 'net-02-tcp-vs-udp',
    slug: 'tcp-versus-udp',
    courseId: 'networking',
    moduleId: 'networking-core',
    moduleTitle: 'Network Protocols & Infrastructure',
    order: 2,
    week: 5,
    title: 'TCP versus UDP',
    shortDescription:
      'Contrast TCP’s reliable, ordered byte stream (3-way handshake, ACKs, retransmissions, flow control) with UDP’s low-latency datagrams.',
    estimatedMinutes: 35,
    prerequisites: ['net-01-ip-ports-subnetting'],
    relatedLessons: ['net-03-dns-resolution', 'net-04-http-methods-status'],
    keywords: ['TCP', 'UDP', 'SYN', 'SYN-ACK', 'ACK', 'handshake', 'RTT', 'packet loss', 'retransmission'],
    objectives: [
      'Trace the TCP 3-way handshake (`SYN` -> `SYN-ACK` -> `ACK`) and explain why it takes 1 RTT before sending data.',
      'Explain how sequence numbers, ACKs, and retransmission turn an unreliable IP network into an ordered stream.',
      'Identify when engineers choose UDP (DNS queries, live video/audio, gaming) vs TCP (HTTP, databases, SSH).',
    ],
    explanation: {
      overview: [
        'IP packets are "best-effort": routers can drop them, duplicate them, or deliver them out of order. **TCP** and **UDP** sit directly above IP to serve two very different engineering needs.',
        '**TCP** creates a reliable, ordered, congestion-controlled byte stream between two endpoints. Before data flows, client and server synchronize sequence numbers via the **3-way handshake** (`SYN`, `SYN-ACK`, `ACK`). Every segment is acknowledged (`ACK`) and lost segments are retransmitted.',
        '**UDP** sends individual connectionless datagrams with almost zero overhead (8-byte header). If a packet drops, UDP does NOT pause or retransmit—making it ideal for real-time audio/video or tiny 1-packet DNS lookups.',
      ],
      whyItExists:
        'Different workloads value reliability vs real-time latency differently.',
      problemItSolves:
        'TCP guarantees file downloads and API JSON arrive intact without corruption; UDP avoids head-of-line blocking stalls for live streams.',
      definitions: [
        {
          term: 'Head-of-Line Blocking',
          definition:
            'In TCP, if packet #2 drops while packets #3 and #4 arrive, the receiver holds #3 and #4 until #2 is retransmitted—preserving byte order at the cost of latency.',
        },
        {
          term: 'RTT (Round-Trip Time)',
          definition:
            'Time for a packet to travel from client to server and back (~2ms on LAN, ~80ms transcontinental).',
        },
      ],
      realWorldExamples: [
        'HTTP/1.1 & HTTP/2 run over TCP; HTTP/3 (QUIC) runs over UDP and implements smarter per-stream reliability in user space.',
      ],
      codeExamples: [
        {
          title: 'Estimating connection setup latency (TCP vs TCP+TLS)',
          language: 'python',
          code: `rtt_ms = 40
tcp_setup_ms = 1 * rtt_ms        # SYN -> SYN-ACK (data can ride with final ACK)
tls_13_setup_ms = 1 * rtt_ms     # +1 RTT for TLS 1.3 handshake
first_http_byte_ms = tcp_setup_ms + tls_13_setup_ms
print(f"First byte latency at {rtt_ms}ms RTT: {first_http_byte_ms}ms")`,
        },
      ],
      misconceptions: [
        {
          myth: 'TCP sends discrete "messages" so one `send()` on the server equals one `recv()` on the client.',
          reality:
            'TCP is an unstructured **byte stream**, not a message queue! One `send(1000 bytes)` may arrive as two `recv()` chunks of 600 and 400 bytes—which is why HTTP uses headers like `Content-Length` to frame messages.',
        },
      ],
    },
    internals: {
      summary:
        'The OS kernel’s TCP state machine tracks `SYN_SENT`, `ESTABLISHED`, sliding congestion windows (`cwnd`), and `TIME_WAIT` sockets.',
      mechanismSteps: [
        { step: 1, title: 'SYN (Client -> Server)', detail: 'Client chooses random Initial Sequence Number (ISN) `seq=x`.' },
        { step: 2, title: 'SYN-ACK (Server -> Client)', detail: 'Server replies with `seq=y, ack=x+1`.' },
        { step: 3, title: 'ACK + Stream (Client -> Server)', detail: 'Client confirms `ack=y+1`; bidirectional byte stream is now `ESTABLISHED`.' },
      ],
      deepDiveNote:
        'Connection pooling (`httpx.Client`) reuses already-`ESTABLISHED` TCP connections across hundreds of API requests, saving 1–2 RTTs on every call!',
    },
    visualization: {
      id: 'net-tcp-udp',
      title: 'TCP 3-Way Handshake & Packet Loss vs UDP Animator',
      description:
        'Step through TCP `SYN -> SYN-ACK -> ACK -> DATA` with simulated packet loss & retransmission, and compare side-by-side with connectionless UDP.',
      whatYouAreSeeing:
        'Client/server sequence timeline showing RTT cost, sequence numbers, and ACK retransmission.',
    },
    experiment: {
      title: 'Simulate TCP Reordering & Retransmission Buffer',
      instructions:
        'Run the simulation to see how a TCP receiver reorders out-of-order segments and detects a missing packet gap before delivering bytes in order.',
      runtime: 'network-sim',
      starterCode: `# SIMULATION: TCP ordered reassembly buffer vs UDP immediate delivery
incoming_packets = [(1, "GET "), (3, "HTTP/1.1"), (2, "/api ")]  # packet 2 arrived late!

print("UDP delivers immediately in arrival order:")
print(" ", "".join(data for _, data in incoming_packets))

# TCP buffers out-of-order segments until gap is filled
buffer = {seq: data for seq, data in incoming_packets}
expected = 1
stream = []
while expected in buffer:
    stream.append(buffer[expected])
    expected += 1
print("TCP reassembles in exact sequence:")
print(" ", "".join(stream))
`,
      suggestedTweaks: ['Remove `(2, "/api ")` to observe TCP stalling at `expected=2` (head-of-line blocking).'],
      whyItHappens:
        'TCP guarantees applications never see out-of-order bytes, holding packet 3 until packet 2 arrives.',
      localGuide: {
        environmentLabel: 'Windows / Ubuntu WSL2',
        filename: 'tcp_check.sh',
        terminalCommands: [
          'ss -tan | head -n 15   # inspect TCP states like LISTEN, ESTABLISHED, TIME-WAIT',
        ],
        comparisonNote: 'Simulated in browser; `ss -tan` shows real OS kernel TCP socket states.',
      },
    },
    practice: [
      {
        id: 'net02-p1',
        kind: 'mcq',
        title: 'TCP vs UDP Trade-off',
        prompt: 'Why does standard DNS (over port 53) default to UDP for small queries instead of TCP?',
        options: [
          'UDP encrypts DNS traffic automatically.',
          'A single request + response fits in 1 round trip without paying TCP’s 3-way handshake overhead.',
          'TCP cannot carry text.',
          'UDP guarantees zero packet loss.',
        ],
        correctAnswer: 1,
        hints: ['Count the RTTs for a tiny 60-byte lookup.'],
        explanation: 'UDP avoids the extra handshake RTT for small stateless lookups (and falls back to TCP if the response exceeds UDP size limits).',
      },
      {
        id: 'net02-p2',
        kind: 'coding',
        title: 'Detect Missing TCP Sequence Numbers',
        prompt:
          'Write `missing_sequences(received: list[int], total_expected: int) -> list[int]` returning a sorted list of missing sequence IDs from `1..total_expected` that need retransmission.',
        starterCode: `def missing_sequences(received: list[int], total_expected: int) -> list[int]:
    # TODO: Return sorted missing packet IDs in range 1..total_expected
    pass
`,
        pythonTestHarness: `assert missing_sequences([1, 3, 5, 3], 5) == [2, 4]
assert missing_sequences([1, 2, 3], 3) == []
print("ALL_TESTS_PASSED")`,
        hints: ['Convert `received` to a `set` for O(1) lookups across `range(1, total_expected + 1)`.'],
        explanation: 'Selective Acknowledgments (SACK) report exactly which missing sequence chunks the sender must retransmit.',
        solutionCode: `def missing_sequences(received: list[int], total_expected: int) -> list[int]:
    got = set(received)
    return [seq for seq in range(1, total_expected + 1) if seq not in got]`,
      },
    ],
    practicalApplication: {
      summary: 'Explains connection timeouts, socket exhaustion, and why connection pooling speeds up APIs.',
      useCases: [
        { role: 'Backend Engineer', scenario: 'Reuses one `httpx.Client` session across 500 API calls to avoid 500 fresh TCP+TLS handshakes.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify TCP handshake mechanics and implement a RTT latency calculator.',
      questions: [
        {
          id: 'net02-a1',
          kind: 'mcq',
          title: 'TCP Handshake Sequence',
          prompt: 'What is the exact packet order of the TCP three-way handshake?',
          options: [
            'ACK -> SYN -> SYN-ACK',
            'SYN -> SYN-ACK -> ACK',
            'FIN -> ACK -> SYN',
            'HELLO -> TLS -> GET',
          ],
          correctAnswer: 1,
          hints: ['Synchronize, Synchronize-Acknowledge, Acknowledge.'],
          explanation: 'Client sends `SYN`, server replies `SYN-ACK`, client confirms `ACK`.',
        },
      ],
      masteryChallenge: {
        id: 'net02-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Sliding Window Delivery Simulator',
        prompt:
          'Write `deliver_in_order(chunks: list[tuple[int, str]]) -> tuple[str, list[int]]` taking `(seq_id, text)` starting at `seq_id = 1`. Assemble the contiguous prefix starting from `1` into a string, and return `(assembled_text, buffered_out_of_order_seqs)` where the second element lists sorted sequence IDs that arrived ahead of a gap and remain stuck waiting.',
        starterCode: `def deliver_in_order(chunks: list[tuple[int, str]]) -> tuple[str, list[int]]:
    # TODO: Assemble contiguous prefix from 1 and return remaining waiting seq IDs
    pass
`,
        pythonTestHarness: `text, waiting = deliver_in_order([(1, "A"), (2, "B"), (4, "D"), (5, "E")])
assert text == "AB" and waiting == [4, 5], (text, waiting)
assert deliver_in_order([(2, "B")]) == ("", [2])
print("MASTERY_PASSED")`,
        hints: ['Store chunks in `buf = dict(chunks)`, advance `seq = 1` while `seq in buf`, then collect sorted remaining keys `> seq`.'],
        explanation: 'Models TCP’s exact receive buffer behavior during head-of-line blocking.',
        solutionCode: `def deliver_in_order(chunks: list[tuple[int, str]]) -> tuple[str, list[int]]:
    buf = dict(chunks)
    seq = 1
    out: list[str] = []
    while seq in buf:
        out.append(buf.pop(seq))
        seq += 1
    waiting = sorted(k for k in buf if k > seq)
    return "".join(out), waiting`,
      },
    },
  },

  {
    id: 'net-03-dns-resolution',
    slug: 'dns-and-domain-resolution',
    courseId: 'networking',
    moduleId: 'networking-core',
    moduleTitle: 'Network Protocols & Infrastructure',
    order: 3,
    week: 5,
    title: 'DNS and Domain Resolution',
    shortDescription:
      'Trace hierarchical DNS resolution from stub resolver -> recursive resolver -> Root -> TLD -> Authoritative nameserver, record types (`A`, `AAAA`, `CNAME`), and TTL caching.',
    estimatedMinutes: 35,
    prerequisites: ['net-01-ip-ports-subnetting', 'net-02-tcp-vs-udp'],
    relatedLessons: ['net-04-http-methods-status', 'net-05-https-tls-certs'],
    keywords: ['DNS', 'A record', 'AAAA', 'CNAME', 'TTL', 'resolver', 'NXDOMAIN', 'dig', 'nslookup'],
    commands: ['dig api.github.com', 'nslookup api.github.com', 'cat /etc/resolv.conf'],
    objectives: [
      'Trace a cache-miss DNS query across Root (`.`), TLD (`.com`), and Authoritative nameservers.',
      'Explain `A`, `AAAA`, `CNAME`, `MX`, and `TXT` DNS record types.',
      'Understand TTL caching and diagnose `NXDOMAIN` vs stale-cache propagation delays.',
    ],
    explanation: {
      overview: [
        'Computers communicate using IP addresses (`140.82.121.6`), not domain names (`api.github.com`). **DNS** is the distributed hierarchical phonebook translating names to IPs.',
        'When your Python app requests `api.github.com`, your OS checks its local cache and `/etc/hosts`, then asks a **Recursive Resolver** (your ISP, router, or `1.1.1.1`/`8.8.8.8`). On a cache miss, the recursive resolver walks the tree: **Root server** (`.` -> points to `.com`) -> **TLD server** (`.com` -> points to GitHub’s nameservers) -> **Authoritative server** (returns the `A` record IP + **TTL**).',
      ],
      whyItExists:
        'One giant central `hosts.txt` file could never scale to billions of domains updated every minute.',
      problemItSolves:
        'Decentralizes ownership by domain hierarchy while keeping lookups fast (~1–20ms) via aggressive TTL caching.',
      definitions: [
        { term: '`A` / `AAAA` Record', definition: 'Maps a domain name directly to an IPv4 (`A`) or IPv6 (`AAAA`) address.' },
        { term: '`CNAME` Record', definition: 'Alias pointing one domain name (`www.example.com`) to another canonical domain (`edge.cdn.net`).' },
        { term: 'TTL (Time To Live)', definition: 'Seconds a resolver is allowed to cache an answer before re-querying.' },
      ],
      realWorldExamples: [
        'Deploying a new server IP and seeing half of users still reach the old server for 1 hour because the previous `A` record had `TTL=3600`.',
      ],
      codeExamples: [
        {
          title: 'Inspecting DNS records from Ubuntu / Windows',
          language: 'bash',
          code: `dig +short api.github.com A
dig example.com +trace   # watch Root -> TLD -> Authoritative walk!`,
        },
      ],
      misconceptions: [
        {
          myth: 'DNS changes propagate across the entire internet simultaneously.',
          reality:
            'Resolvers around the world cache old answers until their previous `TTL` expires—which is why engineers lower TTL to 60s *before* migrating servers.',
        },
      ],
    },
    internals: {
      summary:
        'DNS is a tree read right-to-left (`api` . `github` . `com` . ``) where each zone delegates authority to child nameservers via `NS` records.',
      mechanismSteps: [
        { step: 1, title: 'OS Stub & Cache', detail: 'Checks `/etc/hosts` and local DNS cache.' },
        { step: 2, title: 'Recursive Resolver Walk', detail: 'Queries Root -> `.com` TLD -> Authoritative NS if uncached.' },
        { step: 3, title: 'Cache with TTL', detail: 'Stores answer for `TTL` seconds before expiry.' },
      ],
      deepDiveNote:
        '`NXDOMAIN` means the authoritative server confirmed the domain does NOT exist (often a typo in a URL), whereas `SERVFAIL` means the nameserver failed or timed out.',
    },
    visualization: {
      id: 'net-dns',
      title: 'Hierarchical DNS Lookup & TTL Cache Simulator',
      description:
        'Resolve domains (`api.github.com`, `cdn.example.org`, `bad.invalid`) in Warm-Cache vs Cold-Cache mode to watch Root -> TLD -> Authoritative steps and TTL countdown.',
      whatYouAreSeeing:
        'Step-by-step packet hops between Stub, Recursive Resolver, Root, TLD, and Authoritative servers.',
    },
    experiment: {
      title: 'Simulate Recursive DNS Resolution & TTL Caching',
      instructions:
        'Run the Python DNS resolver + TTL cache simulation and watch cache hits vs cold recursive lookups.',
      runtime: 'network-sim',
      starterCode: `# SIMULATION: DNS Recursive Resolver with TTL cache & CNAME following
RECORDS = {
    "www.lab.dev": ("CNAME", "edge.lab.dev", 60),
    "edge.lab.dev": ("A", "203.0.113.42", 300),
}
cache = {}

def resolve(domain: str, now: int) -> str:
    if domain in cache and cache[domain]["expires"] > now:
        print(f"CACHE HIT {domain} -> {cache[domain]['val']}")
        val = cache[domain]["val"]
        rtype = cache[domain]["type"]
    else:
        print(f"CACHE MISS {domain} -> querying authoritative NS")
        rtype, val, ttl = RECORDS[domain]
        cache[domain] = {"type": rtype, "val": val, "expires": now + ttl}
    return resolve(val, now) if rtype == "CNAME" else val

print("t=0  :", resolve("www.lab.dev", now=0))
print("t=10 :", resolve("www.lab.dev", now=10))
print("t=100:", resolve("www.lab.dev", now=100))
`,
      suggestedTweaks: ['Test `now=400` to observe both cached records expiring and re-fetching.'],
      whyItHappens: 'CNAME records redirect the resolver to resolve the canonical target domain recursively.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 / Windows PowerShell',
        filename: 'dns_check.sh',
        terminalCommands: ['nslookup api.github.com', 'dig api.github.com +noall +answer'],
        comparisonNote: 'Simulated in browser; run `dig` in Ubuntu WSL2 to inspect real TTLs live.',
      },
    },
    practice: [
      {
        id: 'net03-p1',
        kind: 'mcq',
        title: 'Zero-Downtime IP Migration',
        prompt: 'You plan to move `api.mysite.com` to a new server IP tomorrow. What should you do 24 hours in advance?',
        options: [
          'Set the DNS `A` record TTL to a low value (e.g. `60` seconds) before switching.',
          'Increase TTL to `86400` seconds.',
          'Delete the `A` record completely.',
          'Switch TCP to UDP.',
        ],
        correctAnswer: 0,
        hints: ['Resolvers keep cached old IPs until the old TTL expires.'],
        explanation: 'Lowering TTL ahead of migration ensures resolvers pick up the new IP quickly when you cut over.',
      },
      {
        id: 'net03-p2',
        kind: 'coding',
        title: 'Follow CNAME Chains Safely',
        prompt:
          'Write `resolve_cname(records: dict[str, tuple[str, str]], domain: str) -> str | None` where `records` maps `{name: (type, target)}`. Follow `"CNAME"` hops up to 10 steps (returning `None` on cycle or missing domain) until reaching `"A"`.',
        starterCode: `def resolve_cname(records: dict[str, tuple[str, str]], domain: str) -> str | None:
    # TODO: Follow CNAMEs safely with cycle protection, return A record value
    pass
`,
        pythonTestHarness: `recs = {
    "a.dev": ("CNAME", "b.dev"),
    "b.dev": ("A", "198.51.100.1"),
    "loop1.dev": ("CNAME", "loop2.dev"),
    "loop2.dev": ("CNAME", "loop1.dev"),
}
assert resolve_cname(recs, "a.dev") == "198.51.100.1"
assert resolve_cname(recs, "loop1.dev") is None
assert resolve_cname(recs, "missing.dev") is None
print("ALL_TESTS_PASSED")`,
        hints: ['Keep a `seen` set and loop at most 10 times.'],
        explanation: 'Real DNS resolvers enforce CNAME hop limits and loop detection to avoid infinite resolution cycles.',
        solutionCode: `def resolve_cname(records: dict[str, tuple[str, str]], domain: str) -> str | None:
    cur = domain
    seen: set[str] = set()
    for _ in range(10):
        if cur in seen or cur not in records:
            return None
        seen.add(cur)
        rtype, target = records[cur]
        if rtype == "A":
            return target
        cur = target
    return None`,
      },
    ],
    practicalApplication: {
      summary: 'Diagnosing DNS failures (`NXDOMAIN`, stale TTLs) is one of the fastest ways to solve "site unreachable" bugs.',
      useCases: [
        { role: 'DevOps / Backend Engineer', scenario: 'Uses `dig` to verify DNS records and TTL propagation before switching production traffic.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify DNS hierarchy knowledge and implement a TTL-aware resolver cache.',
      questions: [
        {
          id: 'net03-a1',
          kind: 'mcq',
          title: 'DNS Hierarchy Order',
          prompt: 'On a cold cache miss for `api.example.com`, in what order does a recursive resolver contact authoritative servers?',
          options: [
            '`.com` TLD -> Root -> `example.com` Authoritative',
            'Root (`.`) -> `.com` TLD -> `example.com` Authoritative',
            '`example.com` -> Root -> `.com`',
            'Client browser -> `example.com` directly',
          ],
          correctAnswer: 1,
          hints: ['Read `api.example.com.` right-to-left: `.` then `com` then `example.com`.'],
          explanation: 'Resolution walks Root -> TLD -> Authoritative nameserver.',
        },
      ],
      masteryChallenge: {
        id: 'net03-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: TTL-Aware DNS Cache',
        prompt:
          'Implement `DnsCache` with `.put(domain: str, ip: str, ttl: int, now: int)` and `.get(domain: str, now: int) -> str | None`. Return `ip` ONLY if `now < inserted_at + ttl`; otherwise purge expired entry and return `None`.',
        starterCode: `class DnsCache:
    def __init__(self) -> None:
        self._store: dict[str, tuple[str, int]] = {}

    def put(self, domain: str, ip: str, ttl: int, now: int) -> None:
        pass

    def get(self, domain: str, now: int) -> str | None:
        pass
`,
        pythonTestHarness: `c = DnsCache()
c.put("api.test", "1.2.3.4", ttl=60, now=100)
assert c.get("api.test", now=159) == "1.2.3.4"
assert c.get("api.test", now=160) is None
print("MASTERY_PASSED")`,
        hints: ['Store `(ip, now + ttl)` and compare `now < expires_at`.'],
        explanation: 'Respecting exact expiry boundaries prevents serving stale IPs past their TTL.',
        solutionCode: `class DnsCache:
    def __init__(self) -> None:
        self._store: dict[str, tuple[str, int]] = {}

    def put(self, domain: str, ip: str, ttl: int, now: int) -> None:
        self._store[domain] = (ip, now + ttl)

    def get(self, domain: str, now: int) -> str | None:
        entry = self._store.get(domain)
        if not entry:
            return None
        ip, expires_at = entry
        if now >= expires_at:
            del self._store[domain]
            return None
        return ip`,
      },
    },
  },

  {
    id: 'net-04-http-methods-status',
    slug: 'http-methods-and-status-codes',
    courseId: 'networking',
    moduleId: 'networking-core',
    moduleTitle: 'Network Protocols & Infrastructure',
    order: 4,
    week: 5,
    title: 'HTTP Methods and Status Codes',
    shortDescription:
      'Read raw HTTP request/response wire messages, choose `GET`/`POST`/`PUT`/`PATCH`/`DELETE` properly, and decode `2xx`/`3xx`/`4xx`/`5xx` status families.',
    estimatedMinutes: 35,
    prerequisites: ['net-02-tcp-vs-udp', 'net-03-dns-resolution'],
    relatedLessons: ['py-08-http-rest-apis', 'net-05-https-tls-certs'],
    keywords: ['HTTP', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'headers', '200', '201', '400', '401', '403', '404', '429', '500'],
    commands: ['curl -i', 'curl -X POST -H "Content-Type: application/json"'],
    objectives: [
      'Anatomy-check an HTTP/1.1 request and response (start-line, headers, blank CRLF line, body).',
      'Distinguish safe/idempotent methods (`GET`, `PUT`, `DELETE`) from non-idempotent `POST`.',
      'Interpret `2xx`, `3xx`, `4xx` (caller fault) vs `5xx` (server fault) status codes accurately.',
    ],
    explanation: {
      overview: [
        'HTTP is a plain-text (or binary in HTTP/2+) application protocol riding over TCP (or QUIC). A request has a **method + path** (`GET /v1/users`), **headers** (`Host`, `Accept`, `Authorization`), a blank line, and an optional **body**.',
        'Methods express intent: `GET` (read, no body, safe & idempotent), `POST` (create/trigger action, NOT idempotent), `PUT` (replace full resource, idempotent), `PATCH` (partial update), `DELETE` (remove, idempotent).',
        'Status codes tell clients what happened: `200 OK`, `201 Created`, `301/302` Redirect, `400 Bad Request`, `401 Unauthorized` (missing/invalid credentials), `403 Forbidden` (authenticated, lacks permission), `404 Not Found`, `429 Too Many Requests`, `500 Internal Server Error`, `503 Service Unavailable`.',
      ],
      whyItExists:
        'Shared HTTP semantics allow browsers, Python scripts, load balancers, and CDNs to cache, retry, and route requests without custom per-app protocols.',
      problemItSolves:
        'Separates client errors (`4xx`—fix your request!) from transient server errors (`5xx`—safe to retry with backoff).',
      definitions: [
        { term: '`401` vs `403`', definition: '`401 Unauthorized` means "who are you?" (unauthenticated); `403 Forbidden` means "I know who you are, and you aren’t allowed."' },
      ],
      realWorldExamples: [
        'Using `curl -i` to see `301 Moved Permanently` + `Location: https://...` when hitting an `http://` URL.',
      ],
      codeExamples: [
        {
          title: 'Raw HTTP/1.1 Request and Response over TCP',
          language: 'text',
          code: `GET /repos/python/cpython HTTP/1.1
Host: api.github.com
User-Agent: EngineeringLab/1.0
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Cache-Control: public, max-age=60

{"id": 81598961, "name": "cpython"}`,
        },
      ],
      misconceptions: [
        {
          myth: 'Retrying failed `POST /orders` requests automatically on timeout is always safe.',
          reality:
            'If the server processed the first `POST` and only the response dropped, retrying `POST` can charge a credit card twice! Only retry idempotent operations or use an `Idempotency-Key` header.',
        },
      ],
    },
    internals: {
      summary:
        'HTTP/1.1 uses `Content-Length` or `Transfer-Encoding: chunked` over a single persistent TCP stream (`Keep-Alive`); HTTP/2 multiplexes concurrent streams on one TCP connection to avoid HTTP-level head-of-line blocking.',
      mechanismSteps: [
        { step: 1, title: 'Request Framing', detail: 'Start line + headers end at `\\r\\n\\r\\n`.' },
        { step: 2, title: 'Status + Header Routing', detail: 'Caches/proxies inspect `Cache-Control`, `Authorization`, and status code before forwarding body.' },
      ],
      deepDiveNote:
        'HTTP headers are case-insensitive (`Content-Type` == `content-type`), which is why Python HTTP libraries normalize header lookups cleanly.',
    },
    visualization: {
      id: 'net-http',
      title: 'Interactive HTTP Request / Response Wire Explorer',
      description:
        'Pick an HTTP method (`GET`, `POST`, `PUT`, `DELETE`), path, headers, and server scenario (`200`, `201`, `301`, `401`, `429`, `503`) to inspect exact raw HTTP wire text and retry guidance.',
      whatYouAreSeeing:
        'Serialized HTTP request, server processing decision, and raw HTTP response headers + body.',
    },
    experiment: {
      title: 'Parse Raw HTTP/1.1 Wire Messages in Python',
      instructions:
        'Run the Python HTTP parser to split start-line, case-insensitive headers, and JSON body.',
      runtime: 'network-sim',
      starterCode: `import json

raw_http = (
    "HTTP/1.1 200 OK\\r\\n"
    "Content-Type: application/json\\r\\n"
    "X-RateLimit-Remaining: 59\\r\\n"
    "\\r\\n"
    '{"status": "healthy", "version": 1}'
)

head, body = raw_http.split("\\r\\n\\r\\n", 1)
lines = head.split("\\r\\n")
proto, code, reason = lines[0].split(" ", 2)
headers = {k.strip().lower(): v.strip() for line in lines[1:] for k, v in [line.split(":", 1)]}

print("Status:", int(code), reason)
print("Headers:", headers)
print("Parsed JSON:", json.loads(body))
`,
      suggestedTweaks: ['Change `200 OK` to `429 Too Many Requests` and inspect how a client should react.'],
      whyItHappens:
        'Every HTTP message separates header lines from body payload using an empty `\\r\\n\\r\\n` boundary.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 / PowerShell',
        filename: 'http_inspect.sh',
        terminalCommands: ['curl -i -sS "https://api.github.com/zen"'],
        comparisonNote: '`curl -i` prints the exact HTTP status line and response headers from live servers.',
      },
    },
    practice: [
      {
        id: 'net04-p1',
        kind: 'mcq',
        title: '401 vs 403 Semantics',
        prompt: 'A logged-in standard user requests `/admin/delete-user`, and the server sees a valid JWT token without the `admin` role. Which status code should the server return?',
        options: ['200 OK', '401 Unauthorized', '403 Forbidden', '500 Internal Server Error'],
        correctAnswer: 2,
        hints: ['The server already verified *who* they are; they lack *permission*.'],
        explanation: '`403 Forbidden` indicates valid identity but insufficient permissions.',
      },
      {
        id: 'net04-p2',
        kind: 'coding',
        title: 'Parse HTTP Response Header Block',
        prompt:
          'Write `parse_http_status_and_headers(raw_response: str) -> tuple[int, dict[str, str]]` splitting at `"\\r\\n\\r\\n"` (or `"\\n\\n"` fallback), returning `(status_code, lowercase_headers_dict)`.',
        starterCode: `def parse_http_status_and_headers(raw_response: str) -> tuple[int, dict[str, str]]:
    # TODO: Extract integer status code and lowercased header dict
    pass
`,
        pythonTestHarness: `raw = "HTTP/1.1 201 Created\\r\\nContent-Type: application/json\\r\\nX-Req-Id: abc\\r\\n\\r\\n{}"
code, hdrs = parse_http_status_and_headers(raw)
assert code == 201 and hdrs == {"content-type": "application/json", "x-req-id": "abc"}, (code, hdrs)
print("ALL_TESTS_PASSED")`,
        hints: ['Split start line with `lines[0].split(" ", 2)` so `code = int(parts[1])`.'],
        explanation: 'Normalizing header keys to lowercase matches RFC 9110 case-insensitivity.',
        solutionCode: `def parse_http_status_and_headers(raw_response: str) -> tuple[int, dict[str, str]]:
    sep = "\\r\\n\\r\\n" if "\\r\\n\\r\\n" in raw_response else "\\n\\n"
    head = raw_response.split(sep, 1)[0]
    lines = head.splitlines()
    status = int(lines[0].split(" ", 2)[1])
    headers: dict[str, str] = {}
    for line in lines[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            headers[k.strip().lower()] = v.strip()
    return status, headers`,
      },
    ],
    practicalApplication: {
      summary: 'Fluent HTTP debugging turns API errors from guesswork into 10-second diagnoses.',
      useCases: [
        { role: 'API / Full-Stack Engineer', scenario: 'Designs REST endpoints with accurate status codes (`201`, `400`, `401`, `403`, `404`, `429`).' },
      ],
    },
    assessment: {
      passingDescription: 'Verify HTTP method idempotency and implement a retry policy check.',
      questions: [
        {
          id: 'net04-a1',
          kind: 'mcq',
          title: 'Method Idempotency',
          prompt: 'Which HTTP method is specifically designed NOT to be idempotent by default?',
          options: ['GET', 'PUT', 'POST', 'DELETE'],
          correctAnswer: 2,
          hints: ['Submitting a form or creating a new payment/order each call.'],
          explanation: '`POST` creates a new side effect each time; `GET`, `PUT`, and `DELETE` are idempotent by spec.',
        },
      ],
      masteryChallenge: {
        id: 'net04-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Idempotent Retry Policy',
        prompt:
          'Write `should_retry(method: str, status: int) -> bool`. Only retry if `method.upper() in {"GET", "PUT", "DELETE", "HEAD"}` AND `status in {429, 502, 503, 504}`.',
        starterCode: `def should_retry(method: str, status: int) -> bool:
    # TODO: Return True only for idempotent methods + transient status codes
    pass
`,
        pythonTestHarness: `assert should_retry("GET", 503) is True
assert should_retry("get", 429) is True
assert should_retry("POST", 503) is False
assert should_retry("GET", 404) is False
print("MASTERY_PASSED")`,
        hints: ['Check both method idempotency and transient status membership.'],
        explanation: 'Never auto-retry `POST` on ambiguous network failures unless you pass an idempotency key.',
        solutionCode: `def should_retry(method: str, status: int) -> bool:
    idempotent = method.strip().upper() in {"GET", "PUT", "DELETE", "HEAD"}
    transient = status in {429, 502, 503, 504}
    return idempotent and transient`,
      },
    },
  },

  {
    id: 'net-05-https-tls-certs',
    slug: 'https-tls-and-certificates',
    courseId: 'networking',
    moduleId: 'networking-core',
    moduleTitle: 'Network Protocols & Infrastructure',
    order: 5,
    week: 6,
    title: 'HTTPS, TLS and Certificates',
    shortDescription:
      'Understand why plaintext HTTP leaks tokens, how TLS combines asymmetric certificates with fast symmetric encryption, and how X.509 trust chains verify servers.',
    estimatedMinutes: 35,
    prerequisites: ['net-03-dns-resolution', 'net-04-http-methods-status'],
    relatedLessons: ['linux-06-cli-tools-ssh', 'net-06-firewalls-proxies-lb'],
    keywords: ['HTTPS', 'TLS', 'X.509', 'CA', 'certificate', 'asymmetric', 'symmetric', 'MITM', 'SNI'],
    commands: ['openssl s_client -connect example.com:443', 'curl -vI https://example.com'],
    objectives: [
      'Explain the three guarantees of TLS: Confidentiality (encryption), Integrity (tamper detection), and Authentication (server identity).',
      'Explain why TLS uses asymmetric keys during the handshake to agree on a symmetric session key for data transfer.',
      'Trace X.509 certificate chain verification (Root CA -> Intermediate CA -> Leaf cert matching hostname & expiry).',
    ],
    explanation: {
      overview: [
        'Plaintext HTTP sends URLs, cookies, API keys, and JSON bodies in clear ASCII across every Wi-Fi router and ISP along the path. Anyone on the path can read or alter it.',
        '**HTTPS** wraps HTTP inside **TLS (Transport Layer Security)** right on top of TCP. During the **TLS 1.3 handshake** (just 1 RTT!), client and server exchange key shares, verify the server’s **X.509 certificate** signed by a trusted **Certificate Authority (CA)**, and derive shared **symmetric session keys** (AES-GCM / ChaCha20).',
        'Never disable TLS verification (`verify=False` or `curl -k`) in production—that lets an attacker impersonate your API with a fake self-signed certificate.',
      ],
      whyItExists:
        'Public networks are untrusted; encryption without identity verification still falls to Man-in-the-Middle (MITM) attacks.',
      problemItSolves:
        'Prevents eavesdropping, payload tampering, and server impersonation across the internet.',
      definitions: [
        { term: 'Certificate Authority (CA)', definition: 'Trusted organization (e.g., Let’s Encrypt, DigiCert) whose root certificates ship inside your OS/browser trust store.' },
        { term: 'SNI (Server Name Indication)', definition: 'TLS extension sending the target hostname (`api.github.com`) in the `ClientHello` so one IP can serve certificates for hundreds of domains.' },
      ],
      realWorldExamples: [
        'Encountering `CERTIFICATE_VERIFY_FAILED` when an internal cert expired or corporate proxy certificates aren’t in Python’s CA bundle.',
      ],
      codeExamples: [
        {
          title: 'Inspecting live TLS handshake & cert expiry in WSL2',
          language: 'bash',
          code: `curl -vI https://api.github.com 2>&1 | grep -E "SSL|subject|expire|issuer"
openssl s_client -connect api.github.com:443 -servername api.github.com </dev/null 2>/dev/null | openssl x509 -noout -dates -subject`,
        },
      ],
      misconceptions: [
        {
          myth: 'TLS encrypts all HTTP traffic using the server’s RSA/ECDSA public key directly.',
          reality:
            'Asymmetric crypto is far too slow for gigabytes of data and lacks forward secrecy if a key leaks later. TLS uses asymmetric crypto + Diffie-Hellman ONLY during the handshake to agree on ephemeral **symmetric** session keys.',
        },
      ],
    },
    internals: {
      summary:
        'TLS 1.3 completes key exchange and server certificate verification in 1 RTT using ephemeral ECDHE keys (giving Forward Secrecy).',
      mechanismSteps: [
        { step: 1, title: 'ClientHello', detail: 'Sends supported cipher suites, SNI hostname, and ephemeral public key share.' },
        { step: 2, title: 'ServerHello + Certificate + Verify', detail: 'Server sends its key share, X.509 chain, and signature proving it owns the private key.' },
        { step: 3, title: 'Symmetric Encrypted Stream', detail: 'Both sides derive identical AES/ChaCha20 session keys; HTTP bytes now flow encrypted.' },
      ],
      deepDiveNote:
        'Because `curl -k` or Python `verify=False` skips step 2’s CA & hostname check, any attacker can intercept traffic silently.',
    },
    visualization: {
      id: 'net-tls',
      title: 'TLS 1.3 Handshake & Certificate Chain Verifier',
      description:
        'Step through ClientHello -> ServerHello/Cert -> Symmetric Encrypted Stream, and test certificate failure modes (expired cert, hostname mismatch, untrusted CA).',
      whatYouAreSeeing:
        'Asymmetric handshake verification transitioning into symmetric encrypted HTTP stream.',
    },
    experiment: {
      title: 'Simulate X.509 Certificate Verification Rules',
      instructions:
        'Run the simulated certificate verifier to test expiry timestamps, Subject Alternative Name (SAN) hostnames, and CA signature trust.',
      runtime: 'network-sim',
      starterCode: `# SIMULATION: What TLS client verification checks on a server's certificate
TRUSTED_CAS = {"LetsEncrypt_R3", "DigiCert_G2"}

def verify_cert(cert: dict, target_host: str, now_day: int) -> tuple[bool, str]:
    if cert["issuer"] not in TRUSTED_CAS:
        return False, "UNTRUSTED_CA"
    if not (cert["valid_from"] <= now_day <= cert["valid_to"]):
        return False, "CERT_EXPIRED_OR_NOT_YET_VALID"
    if target_host not in cert["san_hosts"]:
        return False, "HOSTNAME_MISMATCH"
    return True, "TLS_VERIFIED"

good_cert = {"issuer": "LetsEncrypt_R3", "valid_from": 1, "valid_to": 90, "san_hosts": ["api.lab.dev"]}
print("Valid:", verify_cert(good_cert, "api.lab.dev", 45))
print("Expired:", verify_cert(good_cert, "api.lab.dev", 120))
print("Wrong host:", verify_cert(good_cert, "evil.lab.dev", 45))
`,
      suggestedTweaks: ['Test a self-signed cert whose `issuer` is `"SelfSigned"` to see why browsers show a security warning.'],
      whyItHappens:
        'All three checks—trusted CA signature, valid date window, and matching hostname—must pass before sending credentials.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 Terminal',
        filename: 'tls_check.sh',
        terminalCommands: ['curl -vI https://example.com 2>&1 | head -n 30'],
        comparisonNote: 'Simulated in browser; `curl -vI` inspects real live TLS certificates.',
      },
    },
    practice: [
      {
        id: 'net05-p1',
        kind: 'mcq',
        title: 'Why `verify=False` Is Unsafe',
        prompt: 'What vulnerability do you introduce if you disable TLS certificate verification (`verify=False`)?',
        options: [
          'DNS lookups stop working.',
          'An attacker on the network can present a fake certificate and read/modify your HTTPS traffic (MITM).',
          'JSON becomes CSV.',
          'TCP switches to UDP.',
        ],
        correctAnswer: 1,
        hints: ['Encryption without authentication lets anyone pretend to be the server.'],
        explanation: 'Skipping certificate verification leaves you vulnerable to Man-in-the-Middle attacks.',
      },
      {
        id: 'net05-p2',
        kind: 'coding',
        title: 'Wildcard Hostname Matcher for Certificates',
        prompt:
          'Write `matches_san(pattern: str, hostname: str) -> bool` supporting exact match (`"api.lab.dev"`) and single-label wildcard certs (`"*.lab.dev"` matches `"api.lab.dev"` but NOT `"a.b.lab.dev"` or `"lab.dev"`). Case-insensitive.',
        starterCode: `def matches_san(pattern: str, hostname: str) -> bool:
    # TODO: Support exact and single-subdomain '*.' wildcard matching
    pass
`,
        pythonTestHarness: `assert matches_san("api.lab.dev", "API.lab.dev") is True
assert matches_san("*.lab.dev", "api.lab.dev") is True
assert matches_san("*.lab.dev", "a.b.lab.dev") is False
assert matches_san("*.lab.dev", "lab.dev") is False
print("ALL_TESTS_PASSED")`,
        hints: ['If `pattern.startswith("*.")`, check `host.endswith(pattern[1:])` and that the prefix before it has no `"."` and is non-empty.'],
        explanation: 'RFC 6125 restricts TLS wildcard certificates strictly to a single subdomain label.',
        solutionCode: `def matches_san(pattern: str, hostname: str) -> bool:
    p = pattern.strip().lower()
    h = hostname.strip().lower()
    if p.startswith("*."):
        suffix = p[1:]  # '.lab.dev'
        if not h.endswith(suffix):
            return False
        prefix = h[: len(h) - len(suffix)]
        return bool(prefix) and "." not in prefix
    return p == h`,
      },
    ],
    practicalApplication: {
      summary: 'Understanding TLS chains lets you fix certificate errors properly instead of disabling security checks.',
      useCases: [
        { role: 'Backend / Security Engineer', scenario: 'Automates Let’s Encrypt certificate renewals and keeps CA bundles updated.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify TLS hybrid encryption and implement a certificate chain expiry auditor.',
      questions: [
        {
          id: 'net05-a1',
          kind: 'mcq',
          title: 'Hybrid Cryptography in TLS',
          prompt: 'Why does TLS combine asymmetric cryptography with symmetric cryptography?',
          options: [
            'Asymmetric verifies identity and establishes keys during the handshake; symmetric encrypts bulk data fast.',
            'Symmetric keys are public; asymmetric keys are fast.',
            'Asymmetric only works on port 80.',
            'TLS does not use symmetric keys.',
          ],
          correctAnswer: 0,
          hints: ['Handshake uses asymmetric signatures/key-exchange; payload uses fast AES/ChaCha20.'],
          explanation: 'Hybrid crypto gets the trust benefits of asymmetric PKI and the high throughput of symmetric ciphers.',
        },
      ],
      masteryChallenge: {
        id: 'net05-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Certificate Chain Expiry Checker',
        prompt:
          'Write `days_until_expiry(chain: list[dict], current_day: int) -> int | None` where each cert dict has `{"name": str, "expires_day": int}`. A chain is valid only if EVERY cert in the chain has `expires_day > current_day`. Return the minimum remaining days across the chain, or `None` if any cert is expired (`expires_day <= current_day`) or chain is empty.',
        starterCode: `def days_until_expiry(chain: list[dict], current_day: int) -> int | None:
    # TODO: Return min(expires_day - current_day) if all valid, else None
    pass
`,
        pythonTestHarness: `assert days_until_expiry([{"name": "leaf", "expires_day": 120}, {"name": "root", "expires_day": 500}], 100) == 20
assert days_until_expiry([{"name": "leaf", "expires_day": 120}, {"name": "inter", "expires_day": 95}], 100) is None
assert days_until_expiry([], 100) is None
print("MASTERY_PASSED")`,
        hints: ['An expired intermediate cert breaks the entire chain even if the leaf cert looks fresh!'],
        explanation: 'Monitoring the *minimum* remaining lifetime across the full chain prevents surprise intermediate-CA outages.',
        solutionCode: `def days_until_expiry(chain: list[dict], current_day: int) -> int | None:
    if not chain:
        return None
    remaining = [c["expires_day"] - current_day for c in chain]
    if any(r <= 0 for r in remaining):
        return None
    return min(remaining)`,
      },
    },
  },

  {
    id: 'net-06-firewalls-proxies-lb',
    slug: 'firewalls-proxies-load-balancing',
    courseId: 'networking',
    moduleId: 'networking-core',
    moduleTitle: 'Network Protocols & Infrastructure',
    order: 6,
    week: 7,
    title: 'Firewalls, Proxies and Load Balancing',
    shortDescription:
      'Control traffic with stateful firewalls (`ufw`), contrast forward proxies vs reverse proxies (Nginx), and distribute traffic across backends with health-checked load balancers.',
    estimatedMinutes: 35,
    prerequisites: ['net-01-ip-ports-subnetting', 'net-04-http-methods-status', 'net-05-https-tls-certs'],
    relatedLessons: ['linux-04-processes-systemd', 'git-05-github-actions'],
    keywords: ['firewall', 'ufw', 'forward proxy', 'reverse proxy', 'load balancer', 'Nginx', 'TLS termination', 'health check'],
    commands: ['sudo ufw status', 'sudo ufw allow 443/tcp'],
    objectives: [
      'Write default-deny firewall allowlists allowing only required ports (`22`, `80`, `443`) while keeping database ports (`5432`) private.',
      'Contrast a Forward Proxy (acts on behalf of clients) vs a Reverse Proxy (acts in front of backend servers).',
      'Explain how Load Balancers perform TLS termination, health checks, and round-robin/least-connections routing.',
    ],
    explanation: {
      overview: [
        'In production, you almost never expose a Python process directly on port 443 to the public internet. Traffic passes through **firewalls**, **reverse proxies**, and **load balancers**.',
        'A **firewall** (e.g., Ubuntu `ufw` or cloud Security Groups) filters packets by IP/CIDR, protocol, and port—defaulting to DENY inbound and explicitly allowing only SSH (`22` from trusted IPs) and HTTPS (`443`).',
        'A **reverse proxy** (like Nginx or Caddy) sits in front of your backend: it terminates TLS, serves static files, adds `X-Forwarded-For`, and forwards clean HTTP to `127.0.0.1:8000`. A **load balancer** extends that across multiple backend instances, removing unhealthy nodes automatically via `/health` checks.',
      ],
      whyItExists:
        'Exposing databases directly to the internet invites immediate brute-force attacks, and a single Python process cannot survive a crash or traffic spike alone.',
      problemItSolves:
        'Protects internal ports, centralizes TLS certificates, and enables zero-downtime horizontal scaling.',
      definitions: [
        { term: 'Forward vs Reverse Proxy', definition: 'Forward proxy hides/controls **clients** going out to the internet; Reverse proxy sits in front of **servers** accepting incoming requests.' },
        { term: 'TLS Termination', definition: 'Decrypting HTTPS once at the reverse proxy/load balancer and forwarding plain HTTP over a private network to backend workers.' },
      ],
      realWorldExamples: [
        'Closing port `5432` (PostgreSQL) on the public internet and exposing only port `443` via Nginx reverse proxy.',
      ],
      codeExamples: [
        {
          title: 'Minimal Ubuntu UFW firewall + Nginx reverse proxy concept',
          language: 'bash',
          code: `sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose`,
        },
      ],
      misconceptions: [
        {
          myth: 'With a reverse proxy in front, backend logs automatically see the real user IP in `remote_addr`.',
          reality:
            'The TCP connection to your Python backend comes from the proxy’s IP (`127.0.0.1` or `10.0.x.x`)! Backends must inspect trusted `X-Forwarded-For` headers.',
        },
      ],
    },
    internals: {
      summary:
        'Stateful firewalls track active connection tuples `(src_ip, src_port, dst_ip, dst_port)` so replies to allowed outbound requests return without needing wide-open inbound ports.',
      mechanismSteps: [
        { step: 1, title: 'Firewall Packet Filter', detail: 'Drops disallowed inbound ports (e.g., `5432`) at kernel netfilter before any app sees them.' },
        { step: 2, title: 'Reverse Proxy / LB', detail: 'Terminates TLS, checks backend `/health` status, routes via round-robin to healthy backends.' },
      ],
      deepDiveNote:
        'Health checks allow zero-downtime deploys: remove instance A from LB -> upgrade & restart A -> wait for `/health` 200 -> rotate to instance B.',
    },
    visualization: {
      id: 'net-firewall-lb',
      title: 'Firewall Rule Evaluator & Health-Checked Load Balancer',
      description:
        'Send packets to different ports (`22`, `443`, `5432`) through stateful firewall rules, and toggle backend node health to watch the Load Balancer route around crashed servers.',
      whatYouAreSeeing:
        'Packet filter allow/drop decisions and dynamic round-robin distribution across healthy backends.',
    },
    experiment: {
      title: 'Simulate Stateful Firewall & Round-Robin Load Balancer',
      instructions:
        'Run the simulation combining first-match firewall rules with a health-aware round-robin backend router.',
      runtime: 'network-sim',
      starterCode: `# SIMULATION: Firewall rules + Health-checked Round-Robin LB
rules = [
    {"action": "ALLOW", "port": 443, "cidr": "0.0.0.0/0"},
    {"action": "ALLOW", "port": 22, "cidr": "10.0.0.0/8"},
    {"action": "DENY", "port": "*", "cidr": "0.0.0.0/0"},
]
backends = [
    {"name": "app-1", "healthy": True},
    {"name": "app-2", "healthy": False},  # crashed!
    {"name": "app-3", "healthy": True},
]

healthy = [b["name"] for b in backends if b["healthy"]]
for req_i in range(4):
    target = healthy[req_i % len(healthy)]
    print(f"Req #{req_i+1} on :443 -> routed to {target}")
`,
      suggestedTweaks: ['Set `app-2` back to `healthy: True` and observe traffic balance across all 3 nodes.'],
      whyItHappens:
        'Health checks prune crashed instances from the rotation pool automatically.',
      localGuide: {
        environmentLabel: 'Ubuntu Server / WSL2',
        filename: 'firewall_rules.sh',
        terminalCommands: ['sudo ufw status numbered'],
        comparisonNote: 'Simulated in browser; `ufw` controls real Linux iptables/nftables rules.',
      },
    },
    practice: [
      {
        id: 'net06-p1',
        kind: 'mcq',
        title: 'Forward vs Reverse Proxy',
        prompt: 'Which component sits in front of your Python web servers to terminate HTTPS, rate-limit, and route `/api` to backend port `8000`?',
        options: ['Forward Proxy', 'Reverse Proxy', 'DNS Root Server', 'ARP Table'],
        correctAnswer: 1,
        hints: ['It acts on behalf of the origin servers, not client browsers.'],
        explanation: 'Nginx / Caddy acting in front of origin servers is a **Reverse Proxy**.',
      },
      {
        id: 'net06-p2',
        kind: 'coding',
        title: 'First-Match Firewall Rule Evaluator',
        prompt:
          'Write `evaluate_firewall(rules: list[tuple[str, int | None]], port: int) -> str` where `rules` are ordered `(action, target_port)` (`target_port=None` is wildcard `*`). Return the first matching `action` (`"ALLOW"` or `"DENY"`), defaulting to `"DENY"` if none match.',
        starterCode: `def evaluate_firewall(rules: list[tuple[str, int | None]], port: int) -> str:
    # TODO: Return first matching rule action, default 'DENY'
    pass
`,
        pythonTestHarness: `rules = [("ALLOW", 443), ("DENY", 5432), ("ALLOW", 22), ("DENY", None)]
assert evaluate_firewall(rules, 443) == "ALLOW"
assert evaluate_firewall(rules, 5432) == "DENY"
assert evaluate_firewall(rules, 8080) == "DENY"
print("ALL_TESTS_PASSED")`,
        hints: ['Check `rule_port is None or rule_port == port` in order.'],
        explanation: 'Firewall rules are order-dependent—putting `DENY *` first would block rules below it!',
        solutionCode: `def evaluate_firewall(rules: list[tuple[str, int | None]], port: int) -> str:
    for action, rule_port in rules:
        if rule_port is None or rule_port == port:
            return action
    return "DENY"`,
      },
    ],
    practicalApplication: {
      summary: 'Firewalls, reverse proxies, and load balancers turn local apps into secure, scalable cloud services.',
      useCases: [
        { role: 'Cloud / SRE Engineer', scenario: 'Configures security groups, Nginx TLS termination, and health-checked target groups.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify reverse proxy IP headers and implement a health-checked load balancer.',
      questions: [
        {
          id: 'net06-a1',
          kind: 'mcq',
          title: 'Client IP Behind Reverse Proxy',
          prompt: 'Which HTTP header does a reverse proxy typically add so the backend knows the original client IP?',
          options: ['Content-Length', 'X-Forwarded-For', 'User-Agent', 'Cache-Control'],
          correctAnswer: 1,
          hints: ['Starts with `X-Forwarded-...`.'],
          explanation: '`X-Forwarded-For` carries the original client IP address across trusted proxies.',
        },
      ],
      masteryChallenge: {
        id: 'net06-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Health-Aware Round-Robin Balancer',
        prompt:
          'Implement `RoundRobinBalancer(backends: list[str])` with `.set_health(name: str, healthy: bool)` and `.next_backend() -> str | None` that cycles smoothly through ONLY currently healthy backends (returning `None` if all are unhealthy).',
        starterCode: `class RoundRobinBalancer:
    def __init__(self, backends: list[str]) -> None:
        # TODO: Track backends, health map, and round-robin index
        pass

    def set_health(self, name: str, healthy: bool) -> None:
        pass

    def next_backend(self) -> str | None:
        pass
`,
        pythonTestHarness: `lb = RoundRobinBalancer(["b1", "b2", "b3"])
assert [lb.next_backend() for _ in range(4)] == ["b1", "b2", "b3", "b1"]
lb.set_health("b2", False)
assert [lb.next_backend() for _ in range(3)] == ["b1", "b3", "b1"]
lb.set_health("b1", False); lb.set_health("b3", False)
assert lb.next_backend() is None
print("MASTERY_PASSED")`,
        hints: ['Filter `healthy_list = [b for b in self._backends if self._healthy.get(b, False)]` and advance `self._idx = (self._idx + 1) % len(healthy_list)`.'],
        explanation: 'Round-robin balancing spreads load evenly while health checks isolate crashed servers automatically.',
        solutionCode: `class RoundRobinBalancer:
    def __init__(self, backends: list[str]) -> None:
        self._backends = list(backends)
        self._healthy = {b: True for b in backends}
        self._idx = 0

    def set_health(self, name: str, healthy: bool) -> None:
        if name in self._healthy:
            self._healthy[name] = healthy

    def next_backend(self) -> str | None:
        pool = [b for b in self._backends if self._healthy.get(b, False)]
        if not pool:
            return None
        chosen = pool[self._idx % len(pool)]
        self._idx += 1
        return chosen`,
      },
    },
  },
];
