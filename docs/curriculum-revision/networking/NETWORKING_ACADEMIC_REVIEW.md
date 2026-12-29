# Networking Fundamentals — Independent Academic Review & Resolution Log

**Review Date:** 2026-12-29  
**Reviewer:** Independent Academic Reviewer Subagent (`d074653b-b20b-463e-b68c-6c7dcb41c384`)  
**Standards Audited Against:** `CURRICULUM_STANDARDS.md`, `.agents/skills/pedagogical-reviewer/SKILL.md`, `src/components/visualizations/NetworkingVisuals.tsx`, `src/lib/packages/schemas.ts`, `PACK_03_BOOK_CATALOG.md`, and `lin-10-networking-diagnostics.json`.

---

## 1. Independent Review Findings & Post-Review Resolution Status

| Severity | Finding | Where Found | Post-Review Resolution Applied | Status |
|---|---|---|---|---|
| **P0-1** | **Forward dependencies in M1 (`net-01`–`net-03`):** `net-01` asked for IP MTU fragmentation flags before IP headers; `net-02` placed `parse_host_port()`, `http.server`, and `ss -tulnp` before ports (`net-04`) and HTTP (`net-07`); `net-03` placed port-based NAPT before `net-04`. | `NETWORKING_CHAPTER_CATALOG.md`, `NETWORKING_PRACTICAL_LAB_PLAN.md`, `NETWORKING_ASSESSMENT_STRATEGY.md` | Moved `parse_host_port()`, `127.0.0.1`/`0.0.0.0` binding, `ss -tulnp`, and port-overloaded NAPT cleanly into `net-04`; kept `net-01` on link MTU payload fit (`fits_mtu: bool`) and PDUs; scoped `net-03` to IP-level Basic NAT + IPv4 frag/PMTUD. | **RESOLVED** |
| **P0-2** | **Nonexistent TCP `RESET` state:** `net-04` mastery challenge listed `"RESET"` as a TCP connection state, contradicting RFC 9293 §3.3.2 (`RST` is a flag aborting a socket to `CLOSED`). | `NETWORKING_CHAPTER_CATALOG.md`, `NETWORKING_ASSESSMENT_STRATEGY.md` | Replaced `"RESET"` state with `CLOSED` + `reset_aborted` event/counter tracking. | **RESOLVED** |
| **P1-3** | **Firewall split contradiction between `net-08` and `net-09`:** `net-08` included `ufw` firewalls in progression despite `net-09` owning firewall labs, `net-firewall-lb`, and `route_edge_request()`. | `NETWORKING_ACADEMIC_BLUEPRINT.md`, `NETWORKING_CHAPTER_CATALOG.md`, `NETWORKING_TOPIC_COVERAGE_MATRIX.md` | Consolidated **all** firewall mechanics (`ufw`, stateless/stateful filtering, `DROP` vs `REJECT`, Security Groups vs NACLs) into `net-09`; focused `net-08` cleanly on TLS 1.3, PKI/X.509, and protocol threat models. | **RESOLVED** |
| **P1-4** | **Stale repository inventory claims:** Earlier audit/blueprint text claimed `content/catalog/catalog.json` still had `"prerequisites": ["cs"]`, claimed `pack.json` ordered `networking` before `cs` and marked `git`/`proposed` incorrectly, and cited approximate `linux`/`git` hours. | `NETWORKING_COVERAGE_AUDIT.md`, `NETWORKING_ACADEMIC_BLUEPRINT.md` | Verified exact disk state (`catalog.json` L2173–L2253 already has `prerequisites: []`, `12h`, `6` chapters; `pack.json` has `cs` `order: 4`, `networking` `order: 5` `proposed`; `linux` = `30.3h`, `git` = `14.5h` + `2.5h` capstone) and corrected all tables. | **RESOLVED** |
| **P1-5** | **Overloaded `net-03` & tight M1/M2/Capstone durations:** `net-03` bundled NAPT + IPv6 + routing + ARP + ICMP; 2.5h was tight for 6 hybrid capstone milestones. | `NETWORKING_ACADEMIC_BLUEPRINT.md`, `NETWORKING_CHAPTER_CATALOG.md`, `NETWORKING_PRACTICAL_LAB_PLAN.md` | Moved NAPT port mechanics out of `net-03` into `net-04`; rebalanced chapter minutes (`1,200m = 20.0h`) and updated Capstone estimate to **`3.5h`** (`23.5h` total). *(Provisional vs. revised time explicitly flagged as an approval decision.)* | **RESOLVED** |
| **P1-6** | **RFC citation inaccuracies in `EVIDENCE_REGISTER.md`:** Cited `RFC 9110 (Forwarded)` instead of `RFC 7239`, omitted `RFC 6125` → `RFC 9525` obsoletion, and omitted `traceroute` UDP vs. Windows `tracert` ICMP default difference. | `research/EVIDENCE_REGISTER.md` (`NET-EV-08`, `NET-EV-17`, `NET-EV-18`) | Updated `NET-EV-18` to RFC 7239 + RFC 9110, `NET-EV-17` to RFC 9525 (noting RFC 6125), and `NET-EV-08` with UDP vs. ICMP probe distinction. | **RESOLVED** |
| **P1-7** | **Runtime & schema alignment:** Chapters vs. Capstone schema runtimes (`network-sim` vs `pyodide`/`local-cli`, `pythonTestHarness` vs `testHarness`). | `NETWORKING_PRACTICAL_LAB_PLAN.md`, `NETWORKING_ASSESSMENT_STRATEGY.md`, `NETWORKING_ACADEMIC_BLUEPRINT.md` | Standardized chapters on `experiment.runtime: "network-sim"` (`pythonTestHarness`) and Capstone milestones on `"pyodide"` / `"local-cli"` (`testHarness`). | **RESOLVED** |
| **P2-8** | **`NetworkingVisuals.tsx` & `VisualizationHost.tsx` audit accuracy:** `DnsVisual` mislabels iterative referrals as `"Recursive Walk"`; `HttpWireVisual` omits `Content-Length` & reason phrases; `IpSubnetVisual` slider stops at `/30`; `VisualizationHost` does not render SVGs. | `NETWORKING_ACADEMIC_BLUEPRINT.md` (§5) | Corrected §5 critique table against exact source code (`IpSubnetVisual` `/31`/`/32` logic already exists; `TcpUdpVisual` drop note accurate) and specified `diagram` `contentBlocks[]` for all 5 SVGs. Platform TSX visual fixes logged for pre-publish UI pass. | **RESOLVED** |
| **P2-9** | **Cross-OS `localGuide` gap:** `NETWORKING_PRACTICAL_LAB_PLAN.md` listed only Linux commands despite `prerequisites: []` supporting Windows/macOS learners. | `NETWORKING_PRACTICAL_LAB_PLAN.md` (§1–§2) | Added Windows (`ipconfig`, `route print`, `netstat -ano`, `Resolve-DnsName`, `tracert`) and macOS (`ifconfig`, `netstat -rn`, `lsof -i`) equivalents alongside WSL2 Ubuntu 24.04. | **RESOLVED** |
| **P2-10** | **Offline reproducibility in `net-04` and `net-10`:** `net-04` used `curl`/HTTP before `net-07`; `net-10` lacked an offline `openssl s_server` target. | `NETWORKING_PRACTICAL_LAB_PLAN.md` (§2 `net-04`, `net-10`) | Replaced `net-04` `curl` with a user Python TCP `socket` loopback demo; paired `net-10` `openssl s_client` with a local disposable `openssl s_server`. | **RESOLVED** |
| **P2-11** | **Exercise formats, `contentBlocks[]`, & competency ID:** Missing `ordering`/`matching`/`multiple-select` and `comp-networking-*` clarity. | `NETWORKING_ASSESSMENT_STRATEGY.md`, `NETWORKING_ACADEMIC_BLUEPRINT.md` | Added full `ValidatedExerciseSchema` format mix (`ordering`, `matching`, `fill-code`, `multiple-select`), explicit `contentBlocks[]` target, and planned `comp-networking-protocols-diagnostics` ID. | **RESOLVED** |

---

## 2. Final Academic Readiness Verdict

With both P0 blockers and all P1/P2 findings resolved across the blueprint package:
- **Protocol Accuracy:** Verified against primary IETF RFCs (`768`, `792`, `826`, `1034/1035`, `1122`, `1918`, `3021`, `3022`, `4291`, `4632`, `5280`, `7239`, `8200`, `8446`, `9000`, `9110–9114`, `9293`, `9525`) and local WSL2 Ubuntu 24.04 observations.
- **Prerequisite Integrity:** Strictly acyclic (`net-01` → `net-02` → `net-03` → `net-04` → `{net-05, net-06}` → `net-07` → `net-08` → `net-09` → `net-10`), zero content-level forward dependencies, and `prerequisites: []` (independent of CS Fundamentals and Linux).
- **Redundancy & Depth:** Clean boundaries with `python` (`pyf-21`), `linux` (`lin-10`–`lin-12`), `cs`, and Pack 03 (`fastapi-backend-engineering`, `reliable-api-engineering`).

---

## 3. Unresolved Decisions Requiring Maintainer Approval Before Authoring

1. **Approved Hour Total (`23.5h` vs. `22.0h`):** Confirm the post-review time allocation (**20.0 hours** across 10 chapters + **3.5 hours** for the 6-milestone capstone = **23.5 hours total**, replacing both the legacy `3.6h` draft and `12h` 6-chapter placeholder).
2. **Pack Ordering Reconciliation (`pack.json` vs. `subjects.json`):** Decide whether `programming-foundations/pack.json` (`cs` order `4`, `networking` order `5`) or `proposed/subjects.json` (`networking` order `4`, `computer-science` order `5`) is canonical when Pack 01 is rebuilt.
3. **UI Fix Timing for `NetworkingVisuals.tsx`:** Decide whether to ship the `DnsVisual` (`"Iterative Referrals"`) and `HttpWireVisual` (`Content-Length` + reason phrases) React fixes before or alongside chapter authoring.
4. **Competency Registration (`comp-networking-protocols-diagnostics`):** Confirm adding the new Networking competency to `content/competencies/competencies.json` so Pack 03 Books can reference it cleanly without Book-level coupling.
