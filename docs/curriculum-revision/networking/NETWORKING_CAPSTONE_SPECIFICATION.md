# Networking Fundamentals — Capstone Specification

**Project ID:** `network-traffic-and-outage-lab`  
**Title:** Network Traffic & Outage Investigation Lab  
**Scope:** Book-scoped capstone (`scope: "book"`, `referencedByBooks: ["networking"]`)  
**Execution Mode:** `hybrid` (`pyodide` milestone harnesses + optional `local-cli` OS verification + offline packet-trace analysis)  
**Estimated Duration:** **3.5 hours** (6 milestones, ~35 minutes each including root-cause investigation and runbook synthesis)  
**Prerequisites:** Completion of Modules 1–4 (`net-01` through `net-10`)  
**Target Schema Alignment:** `ProjectManifestSchema` in `src/lib/packages/schemas.ts` (`practicalTask.runtime`: `'pyodide' | 'local-cli'`, `practicalTask.testHarness`, `submissionRequirements`)

*(Note: Do NOT author the canonical `content/projects/network-traffic-and-outage-lab.json` or starter ZIP until chapter authoring begins.)*

---

## 1. Capstone Scenario & Starter Environment

### Scenario
A developer team deploys an internal telemetry service (`api.metrics.internal`) behind a reverse proxy (`edge-proxy`) on a private subnet (`10.40.0.0/24`). Staging and production callers report six distinct failure symptoms across the network stack—ranging from unreachable subnets and `Connection refused` / timeouts to DNS loops, `CERTIFICATE_VERIFY_FAILED`, `502`/`503` proxy outages, and unexplained latency spikes.

### Starter Workspace & Provided Evidence (Offline-Self-Contained)
- `README.md`: Incident background, non-privileged WSL2/Windows/macOS inspection guide, and deliverable checklist.
- `evidence/topology_and_routes.json`: Captured interface CIDR configs, host routing tables, and ARP neighbor entries.
- `evidence/sockets_and_tcp_log.json`: Captured `ss -tulnp` snapshots and 5-tuple TCP handshake/reset event logs.
- `evidence/dns_zones_and_cache.json`: Authoritative zone records, `CNAME` aliases, and resolver TTL state.
- `evidence/tls_and_http_logs.json`: Captured HTTP request/response logs and X.509 certificate chains (`Leaf`, `Intermediate`, `Root`).
- `evidence/edge_firewall_proxy.json`: Ordered firewall rules, Nginx-style reverse proxy headers/timeouts, and backend health checks.
- `evidence/outage_packet_trace.json`: Structured Wireshark-style packet capture dataset (`ts`, `src`, `dst`, `proto`, `flags`, `rcode`, `tls_alert`, `http_status`) representing multi-layer outages.
- `src/diagnostics/` & `tests/`: Starter Python diagnostic/repair modules verified in Pyodide.

---

## 2. Six-Milestone Instructional Design

### Milestone 1: Subnet & Gateway Investigation (`m1`, ~35 min)
- **Scenario & Task:** Two hosts (`10.40.0.50` and `10.40.0.140`) are provisioned inside what the team assumes is one `/24` LAN, yet traffic between them hits the default gateway unnecessarily and a third DMZ host lacks a default route to reach `10.99.0.0/24`. Inspect `topology_and_routes.json`, fix the misconfigured `/25` prefix split, and repair the host routing table (`ip route` logic).
- **Starter & Evidence:** `topology_and_routes.json`, `src/diagnostics/m1_routing.py`.
- **Tools & Mode:** Browser `pyodide` (`ipaddress`) + optional `local-cli` (`ip -br addr`, `ip route`, `ip neigh` comparison).
- **Deliverable:** Working `repair_subnet_and_routes(interfaces, routes, dst_ip)` returning non-overlapping subnets, corrected LPM next-hop, and MTU/PMTUD decision.
- **Validation Criteria (`testHarness`):** Longest-prefix match picks `/26` over `/24` and `0.0.0.0/0`; identifies `/25` overlap; returns `None` when no matching/default route exists.
- **Skills Demonstrated:** `net-02`, `net-03` (CIDR math, LPM routing, gateway vs. direct delivery).

### Milestone 2: Socket Binding & TCP Triage (`m2`, ~35 min)
- **Scenario & Task:** After fixing L3 routing, staging containers still fail with `Connection refused`, another service hangs until timeout, and a restarted worker raises `Address already in use`. Inspect `sockets_and_tcp_log.json`, trace why `127.0.0.1:8080` refuses cross-host traffic while `0.0.0.0:8080` succeeds, and classify `RST` (`CLOSED`) vs. silent `DROP` vs. `TIME-WAIT`.
- **Starter & Evidence:** `sockets_and_tcp_log.json`, `src/diagnostics/m2_transport.py`.
- **Tools & Mode:** Browser `pyodide` + `local-cli` (user Python loopback TCP `socket` server on `127.0.0.1` + `ss -tulnp` / `ss -tan`).
- **Deliverable:** `triage_tcp_socket_failure(bind_addr, ss_output, tcp_events)` repairing binding target and mapping observed TCP flags (`SYN → RST` vs. repeated `SYN` vs. `TIME-WAIT`) to exact root causes.
- **Validation Criteria (`testHarness`):** Correctly models `RST` transitioning socket to `CLOSED` (not a fictional `"RESET"` state), isolates `127.0.0.1` loopback-only bind defects, and separates `TIME-WAIT` port reuse from missing listeners.
- **Skills Demonstrated:** `net-04`, `net-05` (5-tuple sockets, binding, TCP lifecycle).

### Milestone 3: DNS Cache & Resolution Investigation (`m3`, ~35 min)
- **Scenario & Task:** Callers querying `metrics.internal` experience intermittent resolution failures, stale IPs after a server move, and an infinite alias loop on `v2.metrics.internal`. Inspect `dns_zones_and_cache.json` and fix the zone records, TTL cutover plan, and resolver loop guard.
- **Starter & Evidence:** `dns_zones_and_cache.json`, `src/diagnostics/m3_dns.py`.
- **Tools & Mode:** Browser `pyodide` + optional `local-cli` (`getent hosts localhost`, `cat /etc/hosts`, optional `dig`).
- **Deliverable:** `diagnose_and_fix_dns(zones, cache, query_name, now)` breaking the `CNAME` cycle, enforcing positive + `NXDOMAIN` negative TTL expiry (`>=`), and verifying final `A`/`AAAA` resolution.
- **Validation Criteria (`testHarness`):** Rejects `CNAME` chains >10 hops or cycles cleanly; enforces exact `now >= expires_at` cache purge; distinguishes `NXDOMAIN` from `SERVFAIL`.
- **Skills Demonstrated:** `net-06` (recursive vs. iterative roles, RR types, TTL & negative caching).

### Milestone 4: HTTP & TLS Investigation (`m4`, ~35 min)
- **Scenario & Task:** HTTPS clients hit `CERTIFICATE_VERIFY_FAILED` despite a valid leaf expiration date, while a client retry wrapper duplicates `POST /v1/ingest` records during transient proxy slowness. Inspect `tls_and_http_logs.json`, identify the missing intermediate CA and wildcard mismatch, and fix the HTTP retry policy.
- **Starter & Evidence:** `tls_and_http_logs.json`, `src/diagnostics/m4_web_tls.py`.
- **Tools & Mode:** Browser `pyodide` + `local-cli` (`openssl req -x509` + `openssl x509 -noout` + disposable `curl -i` loopback check).
- **Deliverable:** `audit_tls_and_http(chain, host, now_day, trusted_roots, method, status, raw_http)` verifying full Root → Intermediate → Leaf chain, RFC 9525 SAN wildcards, `Content-Length` framing, and safe idempotent retries.
- **Validation Criteria (`testHarness`):** Rejects missing intermediate CA even when leaf dates are valid; enforces single-label `*.` wildcard matching; blocks unsafe auto-retry on `POST` timeout/`503` while allowing idempotent `GET`/`PUT`/`DELETE` retries on `{429, 502, 503, 504}`.
- **Skills Demonstrated:** `net-07`, `net-08` (HTTP framing/idempotency, TLS 1.3 PKI chains).

### Milestone 5: Firewall Rule Ordering & Reverse-Proxy Diagnosis (`m5`, ~35 min)
- **Scenario & Task:** The edge proxy rejects HTTPS `:443` traffic silently (`DROP`), exposes PostgreSQL `:5432` in the rule list, logs every caller as `127.0.0.1`, and routes requests to a crashed worker (`app-2`) returning `502`/`503`. Inspect `edge_firewall_proxy.json` and repair the edge pipeline.
- **Starter & Evidence:** `edge_firewall_proxy.json`, `src/diagnostics/m5_edge.py`.
- **Tools & Mode:** Browser `pyodide` simulation (no `sudo ufw` required).
- **Deliverable:** `repair_edge_pipeline(rules, client_ip, dst_port, backends, existing_xff)` enforcing default-deny allowlists without shadowed `DENY *`, preserving/appending `X-Forwarded-For` cleanly, and pruning unhealthy backends.
- **Validation Criteria (`testHarness`):** Verifies `:443` allowed, `:5432` dropped/rejected, shadowed rules detected, `503` returned when zero backends are healthy, and client IP preserved accurately.
- **Skills Demonstrated:** `net-09` (stateful firewalls, reverse proxy trust boundaries, L4/L7 health-checked LB).

### Milestone 6: Packet-Trace Analysis & Incident Runbook (`m6`, ~35 min)
- **Scenario & Task:** Correlate `outage_packet_trace.json` (containing multi-layer captured frames across 4 incident windows) alongside M1–M5 findings to construct Wireshark display-filter queries and deliver a structured Incident Root-Cause Runbook (`RUNBOOK.md`).
- **Starter & Evidence:** `outage_packet_trace.json`, `src/diagnostics/m6_triage.py`, `RUNBOOK.md` template.
- **Tools & Mode:** Browser `pyodide` packet-trace analyzer + optional external Wireshark/`tshark` filter verification.
- **Deliverable:** Completed `m6_triage.py` + `RUNBOOK.md` documenting per-incident symptom, CLI/filter evidence, root-cause layer (`L3 Route`, `DNS`, `TCP Port/Firewall`, `TLS`, `L7 Proxy`), minimal fix, and post-fix verification command.
- **Validation Criteria (`testHarness` & `submissionRequirements`):** Accurately classifies all incident windows in `outage_packet_trace.json`, emits valid Wireshark display filters, and passes submission archive checks (`README.md`, `RUNBOOK.md`, `src/diagnostics/*.py`, `tests/*.py`).
- **Skills Demonstrated:** `net-10` + full-stack synthesis (`NET-EV-01`–`NET-EV-22`).
