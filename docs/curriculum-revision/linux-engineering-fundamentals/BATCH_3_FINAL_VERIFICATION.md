# Batch 3 Final Verification Report (`lin-07`, `lin-08`, `lin-09`)

**Verifier:** Independent `self` subagent (`912b5de4-a2b0-4681-8c52-b38572a6763e`)  
**Verification Date:** `2026-12-16`  
**Source Review:** `docs/curriculum-revision/linux-engineering-fundamentals/BATCH_3_PEDAGOGICAL_REVIEW.md`  
**Independent Verdict:** **PASS** (all 4 findings `VERIFIED`, `0` regressions)

---

## 1. Finding-by-Finding Verification

| Finding ID | Files & Fields Inspected | Result | Technical & Pedagogical Reasoning |
| :--- | :--- | :--- | :--- |
| **P2-1** | `09-lin-09-systemd-services-logs.json` (`assessment.masteryChallenge.prompt`, L338) | **VERIFIED** | Prompt now reads `"for a unit's keys (across [Unit] and [Service])"`, accurately reflecting that `Requires`/`After` belong to `[Unit]` while `ExecStart`/`Restart` belong to `[Service]`. |
| **P2-2** | `07-lin-07-environment-bash-scripting.json` (`assessment.masteryChallenge.pythonTestHarness` & `solutionCode`, L346–347) | **VERIFIED** | Harness now asserts `['#!/bin/bash', 'echo ok'] == ['missing-set-eu']` and `['#!/bin/sh', 'rm -rf $tmp'] == ['unquoted-rm']`, testing `#!/bin/bash` handling and ensuring `missing-set-eu` is not falsely applied to POSIX `sh`. Additional edge cases (`[]`, `['#!/bin/bash', 'set -eu', 'echo ok']`, `['#!/bin/sh', 'rm -rf "$tmp"']`) passed empirically. |
| **P2-3** | `09-lin-09-systemd-services-logs.json` (`assessment.masteryChallenge.pythonTestHarness` & `solutionCode`, L340–341) | **VERIFIED** | Harness now asserts `run_cfg` middle-tier precedence over `usr_cfg` (`eff3`), `dropin_cfg` supplying `After='db.service'` (`st3 == 'ordered'`), and multi-unit `Requires='a.service b.service'` with partial `After='a.service'` (`st4 == 'concurrent-warning'`). |
| **P3-1** | `08-lin-08-packages-apt-dpkg.json` (`assessment.masteryChallenge.prompt`, `starterCode`, `solutionCode`, `pythonTestHarness`, L331–334) | **VERIFIED** | Uses `urllib.parse.urlparse(uri).hostname` (`host != 'ubuntu.com' and not host.endswith('.ubuntu.com')` when `parsed.scheme == 'http'`), catching spoofed `http://ubuntu.com.evil.example/apt` without claiming full URL validation beyond `http://` hostname scoping. Edge cases (`''`, missing `URIs`, `'https://'`, `'http://'`, `'http://ARCHIVE.UBUNTU.COM/ubuntu/'`) behaved as specified. |

---

## 2. Regression Inspection
- **JSON & Schema Integrity:** All 14 JSON files in `content/samples/linux-engineering-fundamentals/` (`book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`, `chapters/01`–`09`) parsed cleanly.
- **Mastery Harnesses (Ch 1–9):** All 9 (`lin01-mastery` through `lin09-mastery`) executed and passed in Python.
- **Cross-References & Assets:** `0` missing references (`15` entries in `references.json`), `0` missing SVG assets (`9` files in `assets/diagrams/`), `17` glossary terms, `chapterOutcomes` covers `lin-01`–`lin-09`.
- **Chapters 1–6 & Lifecycle:** Unchanged; `book.json`, `quality-report.json`, and all 9 chapters remain `lifecycleStatus: "draft"` (`pedagogicalVerification: "pending_human_review"`).

## 3. Remaining Limitations
- `lin07-mastery` uses explicit pattern matching (`'rm -rf $'`) rather than full shell AST parsing, and `lin09-mastery` models flat dict overrides rather than systemd's empty-string `ExecStart=` list reset—both accurately match their stated challenge prompts.
- Batch 4 (Chapters 10–12 and Capstone) remains unauthored pending human approval.
