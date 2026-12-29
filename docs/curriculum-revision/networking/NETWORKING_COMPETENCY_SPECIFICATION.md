# Networking Fundamentals — Competency & Metadata Reconciliation Specification

---

## Part 1 — Proposed Competency Specification

*(Draft specification only. Do NOT modify `content/competencies/competencies.json` during this design task.)*

### Identifier & Registry Entry

- **ID:** `comp-networking-protocols-diagnostics`
- **Name:** Network Protocols, Web Transport & Connectivity Diagnostics
- **Domain:** `networking`
- **Lifecycle Status (during Book authoring):** `proposed` (transitions to `published` only when `networking` completes human pedagogical review and publication).
- **Prerequisites (`prerequisites`):** `[]` *(Strict independence: zero prerequisite on `comp-linux-*`, `comp-py-*`, or Computer Science Fundamentals.)*
- **Proficiency Levels:** `["foundational", "practitioner", "independent"]`

### Description
> Design, analyze, and troubleshoot networked communication across Ethernet/IP routing, TCP/UDP transport sockets, DNS name resolution, HTTP/1.1–3 semantics, TLS/X.509 trust chains, edge firewalls/proxies, and packet-capture diagnostics.

### Observable Capabilities (`observableOutcomes`)
1. Calculate non-overlapping IPv4 CIDR subnets (including `/31` point-to-point and RFC 1918/loopback boundaries), trace longest-prefix routing tables, ARP resolution, Basic NAT/NAPT, ICMP probes, and compressed IPv6 addresses.
2. Contrast UDP datagrams against TCP byte-stream sockets (`SYN`/`ACK`/`FIN`/`TIME-WAIT`/`RST` → `CLOSED`, `rwnd` vs. `cwnd`, 5-tuple multiplexing) and diagnose loopback vs. `0.0.0.0` binding failures.
3. Trace recursive vs. iterative DNS resolution, interpret `A`/`AAAA`/`CNAME`/`NS`/`MX`/`TXT`/`PTR`/`SOA` records, and diagnose TTL propagation and `NXDOMAIN`/`SERVFAIL` outages.
4. Inspect HTTP/1.1 framing, apply method idempotency and timeout retry safety across HTTP/1.1–3, verify TLS 1.3 + X.509 certificate chains, and configure default-deny firewall rules and health-checked reverse proxies/load balancers.
5. Execute a bottom-up 6-layer connectivity triage workflow (`ip`, `ss`, `ping`, `traceroute`, `dig`, `curl -v`, `openssl`, Wireshark/`tcpdump` filters) to isolate real multi-layer network outages.

### Evidence Expectations & Assessment Criteria
- **Evidence Types:**
  1. `chapter-assessment`: Pass mastery challenges and troubleshooting assessments across Modules 1–4 (`net-01` through `net-10`).
  2. `project-milestone`: Complete all 6 diagnostic and repair milestones (`M1`–`M6`) in `network-traffic-and-outage-lab`.
  3. `project-submission`: Deliver a validated `RUNBOOK.md` and passing `src/diagnostics/` suite correlating packet traces with CLI/protocol fixes.
- **Relationship to Book & Capstone:**
  - `net-01`–`net-03` establish L1–L3 addressing, routing, NAT, ICMP, and IPv6 (`M1`).
  - `net-04`–`net-06` establish transport sockets, reliability, and DNS (`M2`, `M3`).
  - `net-07`–`net-09` establish HTTP, TLS, security threats, firewalls, proxies, LBs, and cloud VPCs (`M4`, `M5`).
  - `net-10` synthesizes cross-layer diagnostics and packet capture (`M6`).

### Downstream Reference by Pack 03 (`backend-data-ingestion`)
Once published, Pack 03 Books can reference `comp-networking-protocols-diagnostics` cleanly by competency ID (without Book/chapter coupling):
- **`fastapi-backend-engineering` (Book 3.1):** Recommended/assumed networking baseline explaining *why* ASGI binds to `0.0.0.0:8000`, why reverse proxies pass `X-Forwarded-For`, and why HTTP status codes/TCP keep-alive work as they do.
- **`reliable-api-engineering` (Book 3.2):** Directly builds on HTTP method idempotency (`net-07`), `429` vs. mid-flight `POST` timeout hazards (`net-07`, `net-09`), and TLS verification (`net-08` — rejecting `verify=False`).
- **`data-ingestion-engineering` (Book 3.3):** Directly builds on DNS failure modes, connect vs. read timeouts, and cloud VPC private-subnet routing (`net-06`, `net-09`).

---

## Part 2 — Metadata Ordering Reconciliation (`pack.json` vs. `subjects.json`)

### Observed Repository Discrepancy
Inspected directly in [content/packs/programming-foundations/pack.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/packs/programming-foundations/pack.json), [content/proposed/subjects.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/proposed/subjects.json), and [scripts/build-catalog.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/build-catalog.ts):

| File | Ordering Defined | Actual Sequence Observed |
|---|---|---|
| `content/proposed/subjects.json` | Subject catalog display order (`CatalogSubjectEntry.order`) | `1` programming → `2` operating-systems → `3` version-control → **`4` networking** → **`5` computer-science** |
| `content/packs/programming-foundations/pack.json` | Pack 01 internal `books[].order` (`build-catalog.ts` L473 `.sort((a,b) => a.order - b.order)`) | `1` python → `2` linux → `3` git → **`4` cs** → **`5` networking** *(while `pack.json` `tags[]` lists `"networking"` before `"computer-science"`!)* |
| `content/proposed/books.json` & `content/catalog/catalog.json` | Book prerequisites | Both `networking` and `cs` declare `prerequisites: []`. |

### Canonical Build Mechanics (`scripts/build-catalog.ts`)
1. `content/proposed/subjects.json` is the canonical source for **top-level Subject category order** (`subjects[]` in `catalog.json`).
2. `content/packs/<pack>/pack.json` is the canonical source for **Pack membership (`includedInPackIds`) and intra-Pack book sequence (`books[].order`)**.
3. `content/proposed/books.json` drives upcoming book entries (`publicationStatus: "proposed"`) until an authored Book directory exists under `content/books/<slug>/`, at which point `book.json` takes over during `npm run build:catalog`.

### Reconciliation Decision & Rationale (For Next Implementation Step)
- **Intended Ordering Decision:** Place **`networking` at `order: 4`** and **`cs` at `order: 5`** inside `content/packs/programming-foundations/pack.json` so that Pack 01 matches:
  1. `content/proposed/subjects.json` (`networking: 4`, `computer-science: 5`),
  2. `pack.json`'s own `tags` array (`"python", "linux", "git", "networking", "computer-science"`), and
  3. Pedagogical utility: software/backend learners apply HTTP, DNS, sockets, and network triage immediately after Python/Linux/Git, while deeper OS internals & asymptotic analysis (`cs`, `21.5h`) can run alongside or follow cleanly.
- **Read-Only Constraint Preserved:** Neither `pack.json`, `subjects.json`, `proposed/books.json`, nor `content/catalog/` has been modified in this task. Execute this alignment via `pack.json` + `proposed/books.json` + `npm run build:catalog` only when Book authoring is authorized.
