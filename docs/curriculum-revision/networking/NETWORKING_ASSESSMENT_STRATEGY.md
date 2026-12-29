# Networking Fundamentals — Assessment Strategy

---

## 1. Assessment Philosophy & Alignment with `CURRICULUM_STANDARDS.md`

Networking assessments move away from the archived book's pattern (1 MCQ + 2 short items per chapter) toward Engineering Lab's standard rigor (`python`, `linux`, `git`):

- **No trivia-only recall:** Questions test mechanism causality, state transitions, and failure triage rather than memorizing arbitrary port numbers without context.
- **Misconception-targeted distractors:** Every question tests real engineering traps (e.g., `/25` halving rather than doubling subnet size; `ping` timeout ≠ TCP unreachable; `401` vs. `403`; `POST` timeout double-write hazard vs. `429` pre-execution rejection; asymmetric vs. symmetric crypto roles in TLS; firewall `DROP` vs. `REJECT`; `X-Forwarded-For` vs. TCP `remote_addr`; `RST` aborting to `CLOSED` rather than a fictional `"RESET"` state).
- **Rich Schema Formats:** Utilize `ValidatedExerciseSchema` formats across chapters: `mcq`, `predict-output`, `debug`, `fill-code`, `coding`, `ordering` (e.g., encapsulation stack, DNS iterative path, 3-way handshake), `matching` (e.g., DNS RR types, HTTP status families), and `multiple-select`.
- **Deterministic Browser Verification:** All interactive coding practice and `masteryChallenge` assessments run offline in Pyodide `0.27.3` with zero network dependencies, tested via strict edge-case assertions (`pythonTestHarness` in chapters; `testHarness` in Capstone).

---

## 2. Per-Chapter Assessment Blueprint

Each of the 10 chapters (`net-01` through `net-10`) uses `contentSchemaVersion: "1.0.0"` `contentBlocks[]` and must satisfy:

| Component | Target Count per Chapter | Design Requirements |
|---|---|---|
| **Guided Practice (`practice[]`)** | **3–4 items** (mix of `predict-output`, `debug`, `fill-code`, `ordering`, `matching`, `coding`, `mcq`) | Progressive hints (`hints[]`, 1–3 steps) + post-attempt explanation linking back to internal mechanism. |
| **Troubleshooting Registry (`troubleshooting[]`)** | **2–4 realistic scenarios** | Concrete `symptom → cause → fix` entries (replacing the empty `[]` arrays in the archived book), grounded in real `curl`, `ss`, `dig`, `ip`, `openssl`, and browser/backend error messages. |
| **Conceptual & Diagnostic Assessment (`assessment.questions`)** | **4–5 items** (`mcq`, `multiple-select`, `predict-output`, `ordering`, scenario triage) | Each chapter `learningObjective` must be covered in `assessedBy` with no orphan objectives. |
| **Mastery Challenge (`assessment.masteryChallenge`)** | **1 non-trivial Python challenge** | Verified by multi-case `pythonTestHarness` covering normal cases, boundary cases (e.g., `/31`, `/32`, empty chains, TTL exact-expiry boundary, `CNAME` cycles, unordered segments), and invalid inputs (`ValueError`). |

---

## 3. Mastery Challenge Quality Gate Across Chapters

| Chapter | Mastery Challenge | Core Invariants & Edge Cases Verified by Harness |
|---|---|---|
| `net-01` | `encapsulate_and_decapsulate` | Header layering order (`Ethernet → IP → Transport → App Payload`), link MTU (`1500` B) fit check (`fits_mtu: bool`), malformed header rejection. |
| `net-02` | `split_and_allocate_subnets` | Non-overlapping CIDR splits, `/31` (`RFC 3021` `2` hosts) & `/32` (`1` host) vs `/26` (`62` hosts), RFC 1918/loopback/link-local/public classification. |
| `net-03` | `longest_prefix_next_hop` | Tie-breaking by longest prefix (`/26` wins over `/24` and `0.0.0.0/0`), no default route → `None`, Basic IP NAT mapping, IPv4 DF/PMTUD & IPv6 prefix classification. |
| `net-04` | `track_tcp_state_and_sockets` & `parse_host_port` | Validated `host:port` parsing, NAPT port translation, `SYN-SENT` → `ESTABLISHED` → `TIME-WAIT` / `CLOSED` transitions (`RST` aborts to `CLOSED` with `reset_aborted` count), 5-tuple isolation. |
| `net-05` | `deliver_in_order_with_window` | Byte-offset segment reassembly, duplicate segment idempotency, gap stalling (HoL blocking), rejecting segments exceeding `rwnd` buffer ceiling. |
| `net-06` | `DnsResolverSimulator` | `now == inserted_at + ttl` expiry boundary (`>=` expired), `CNAME` hop limit + cycle breaking, negative `NXDOMAIN` TTL caching. |
| `net-07` | `parse_and_classify_http` | `\\r\\n\\r\\n` framing, `Content-Length` handling, case-insensitive headers, `GET`/`PUT`/`DELETE` vs. `POST` retry safety (`429`/`502`/`503`/`504`). |
| `net-08` | `validate_tls_chain` | Root → Intermediate → Leaf signature link validation, expired intermediate invalidates fresh leaf, RFC 9525 single-label `*.a.b` SAN wildcard check. |
| `net-09` | `route_edge_request` | First-match stateful firewall evaluation (shadowed rule trap, `ALLOW`/`DENY`/`REJECT`), `X-Forwarded-For` / `Forwarded` update, `503` when all backends unhealthy, `502` on upstream reset. |
| `net-10` | `triage_packet_trace` | Correlates captured `(layer, event, flags/code)` sequence to isolate exact root layer (`L1/L2`, `L3 Route`, `DNS`, `TCP Port/Firewall`, `TLS`, `L7 Proxy/App`). |

---

## 4. Capstone Assessment Rubric (`network-traffic-and-outage-lab`)

1. **Automated Milestone Harnesses (`pyodide`, `testHarness`):** Each of the 6 milestones (`M1`–`M6`) passes deterministic verification harnesses testing routing accuracy, TCP failure classification, DNS cycle/TTL repair, TLS chain validation, firewall/LB behavior, and packet-trace diagnosis.
2. **Evidence & Deliverable Review:** Learners submit diagnostic artifacts matching real engineering incident runbooks (observed symptom, command/trace evidence, root-cause layer, minimal fix, verification proof), evaluated against explicit acceptance criteria (`r-addressing-routing`, `r-transport-dns`, `r-web-tls-edge`, `r-triage-runbook`).
3. **Zero Unreachable External Dependencies:** Passing assessments and capstone milestones **never** require internet access, paid cloud accounts, or root `sudo` packet sniffing.
