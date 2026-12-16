# Batch 3 Pedagogical Review — Linux Engineering Fundamentals (`lin-07`, `lin-08`, `lin-09`)

**Reviewer:** Independent Pedagogical Reviewer (`self` subagent `a0461c53-c3bc-445c-a277-760a932d369c`)  
**Review Date:** `2026-12-16`  
**Target Files:** `content/samples/linux-engineering-fundamentals/` (`chapters/07`–`09`, `assets/diagrams/env-startup-inheritance.svg`, `apt-dpkg-trust.svg`, `systemd-unit-cgroups.svg`, `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`)  
**Initial Reviewer Verdict:** `CONDITIONAL PASS` (`0` P0, `0` P1, `3` P2, `1` P3)  
**Post-Resolution Status:** **All P0, P1, P2, and P3 findings resolved**. Lifecycle remains `draft` / `pending_human_review`.

---

## Findings & Resolution Log

| ID | Severity | Location | Issue | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **P2-1** | **P2** | `09-lin-09-...json` (`lin09-mastery.prompt`) | Stated each dict represents `"a unit's [Service] keys"` while checking `[Unit]` keys (`Requires`, `After`). | **Resolved** — updated prompt to `"for a unit's keys (across [Unit] and [Service])"`. |
| **P2-2** | **P2** | `07-lin-07-...json` (`lin07-mastery.pythonTestHarness`) | Missing edge-case assertions for `#!/bin/bash` and `#!/bin/sh` with `rm -rf $tmp`. | **Resolved** — added assertions for `['#!/bin/bash', 'echo ok']` and `['#!/bin/sh', 'rm -rf $tmp']`. |
| **P2-3** | **P2** | `09-lin-09-...json` (`lin09-mastery.pythonTestHarness`) | Missing assertions for `run_cfg` middle-tier precedence, `dropin_cfg` supplying `After=`, and partial multi-unit `Requires=`. | **Resolved** — added `eff3`/`eff4` assertions covering all three cases. |
| **P3-1** | **P3** | `08-lin-08-...json` (`lin08-mastery`) | Raw `'ubuntu.com' not in uri` substring check. | **Resolved** — upgraded to `urllib.parse.urlparse(uri).hostname` check (`ubuntu.com` or `.ubuntu.com`) with spoofing test case. |
