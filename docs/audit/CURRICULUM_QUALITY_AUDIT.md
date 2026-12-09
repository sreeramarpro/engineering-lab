# Engineering Lab — Curriculum Quality Audit

**Audit Scope:** All 5 Phase 1 books under `content/books/` (36 chapters total), [programming-foundations/pack.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/packs/programming-foundations/pack.json), comparison against [benchmark-python-memory](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/samples/benchmark-python-memory/REVIEW_REPORT.md), [authoring-sample-book](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/samples/authoring-sample-book/book.json), and [CURRICULUM_STANDARDS.md](file:///c:/Users/ayith/OneDrive/Desktop/learning/docs/curriculum-authoring/CURRICULUM_STANDARDS.md).

> **Verification Truthfulness Statement:** Technical schema/ID validation reports `0` errors across all 7 workspace books, **yet human pedagogical verification is `pending_human_review` (`0/7` approved)**. None of the 5 Phase 1 books are ready for `reviewed`, `verified`, or strict `published` status.

---

## 1. Cross-Cutting Findings Across All Five Phase 1 Books

| Dimension | `benchmark-python-memory` (Sample Target) | Phase 1 Books (5 Books, 36 Chapters) | Audit Assessment |
|---|---|---|---|
| **Content Format** | `contentSchemaVersion: "1.0.0"`, 14 structured `contentBlocks` (all 9 block types) | Legacy `explanation` fields with inline Markdown (`**...**`, `` `...` ``); **0** chapters use `contentBlocks` | Does not exercise rich renderer or math/table blocks |
| **Assessment Types** | 10 v2 types (`multiple-choice`, `predict-output`, `ordering`, `matching`, `fill-code`, `debugging`, `multiple-select`, `numerical`, `short-answer`, `code-challenge`) + `questionVersion` + `gradingMode` | 146 legacy items total: `mcq` (67), `coding` (72 including 36 mastery), `predict-output` (8), `debug` (1); **0** v2 types (`multiple-select`, `ordering`, `matching`, `fill-code`, `numerical`, `short-answer`, `practical-challenge`); **0** `questionVersion` / `gradingMode` | Heavily skewed toward basic MCQ + Python snippets; misses Linux/Git/Net practical checklists and conceptual rubrics |
| **Troubleshooting (`troubleshooting[]`)** | 2 concrete failure scenarios + `sec-T` | **0 entries on all 36 chapters**; `sec-T` missing | Fails `CURRICULUM_STANDARDS.md` requirement |
| **Diagrams / SVG Assets** | 2 bespoke technical SVGs | 1 placeholder SVG per book on Ch. 1 only; **0 assets on Ch. 2–N**. All 5 SVGs use identical 3-box `buildDiagramSvg` boilerplate (`1. Concept & Model -> 2. Internal State -> 3. Verified Lab Task`) | Misleading visual coverage; `altText` promises diagrams that do not exist in the SVG |
| **Prompt / Contract Alignment** | `passingDescription` matches mastery challenge | **13 of 36 chapters** have `passingDescription` naming a different challenge/function than `masteryChallenge` | Direct editorial mismatch from unreviewed migration |
| **Objective Mapping (`assessedBy`)** | Explicit semantic link per objective | Mechanically assigned round-robin by [migrate-phase1-to-packages.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/scripts/migrate-phase1-to-packages.ts#L320-L328) (`assessableIds[oi % length]`) | Misaligned objective coverage metrics |
| **Lifecycle Status** | `draft` / `pending_human_review` + `REVIEW_REPORT.md` | `draft` / `pending_human_review`, no `reviewedBy` signer, `Editorial & Pedagogical Review: pending` | Correctly held in `draft` in `content/books/`, **but prematurely pushed as `published` in `content/catalog/`** |

### Authoring Audit Tool Blind Spot
[authoringAudit.ts](file:///c:/Users/ayith/OneDrive/Desktop/learning/src/lib/packages/authoringAudit.ts) checks schema validity, ID uniqueness, asset file existence, and field non-emptiness—so `npm run validate:curriculum` prints `0 error(s), 0 warning(s)` even with boilerplate 3-box SVGs, empty `troubleshooting[]`, personal Windows paths (`C:\Users\ayith\...`), raw author scratch notes in prompts, and `passingDescription` mismatches.

---

## 2. Book-by-Book Assessment & Remediation

### Book 1: Python Fundamentals (`id: "python"`, 12 chapters + Capstone)
- **Files:** `content/books/python-fundamentals/` (`book.json`, 12 chapters, [capstone-personal-data-collector.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/books/python-fundamentals/projects/capstone-personal-data-collector.json))
- **Strengths:** Accurately reflects Python 3.14 features (`py-12` notes PEP 649 deferred evaluation/`__annotate__`, modern `list[int]`, `str | None` union syntax); solid topic breadth across fundamentals, HTTP, validation, logging, venvs, and pytest.
- **Observed Defects & Gaps:**
  1. **Broken Capstone Milestone 1 Prompt (`m1`):** Prompt asks learner to write `describe_endpoint(url, params)`, while `starterCode` and `testHarness` call `build_request_url(base_url, params)`.
  2. **6 `passingDescription` Mismatches:** `py-01` (`classify_value` vs `inspect_pair`), `py-02` (`fizz_summary` vs `summarize_levels`), `py-03` (`reconcile_inventory` vs `compare_docs`), `py-04` (`parse_kv_tags` vs `parse_tags`), `py-07` (`summarize_jsonl` vs `load_valid_jsonl`), `py-11` (`pyproject` parser vs `merge_requirements`).
  3. **Edge-Case Bug (`py01-p3`, `calculate_total_cents`):** `parts[1].ljust(2, "0")[:2]` silently truncates >2 decimal places (`"12.345"` → `1234`) and mishandles negative inputs (`"-0.50"`).
  4. **Missing Core Concept:** Unlike `benchmark-python-memory`, all 12 chapters lack shallow vs. deep copying (`copy.copy`/`copy.deepcopy`), `MappingProxyType`, and structured call-by-sharing heap diagrams.
  5. **Sparse Metadata:** Only 4 glossary terms (`Object Reference`, `Mutability`, `Comprehension`, `Virtual Environment`), 2 reference URLs (missing PEPs 8/484/649 and texts), `0` troubleshooting entries, 1 placeholder SVG.
- **Prioritized Remediation:**
  - *Critical:* Fix Capstone `m1` function-name mismatch and all 6 `passingDescription` descriptions.
  - *High:* Integrate `benchmark-python-memory` object/aliasing depth (or merge as upgraded `py-01`), add `troubleshooting[]` across Ch. 1–12, and replace `python-object-model.svg` + add chapter diagrams.
  - *Medium:* Fix synthetic `assessedBy` mappings, expand glossary (4 → 15+ terms) and references, and introduce v2 assessment types (`multiple-select`, `fill-code`, `short-answer` rubric).

---

### Book 2: Linux Fundamentals (`id: "linux"`, 6 chapters)
- **Files:** `content/books/linux-fundamentals/` (`book.json`, 6 chapters)
- **Strengths:** Honest `"wsl-local"` simulation labeling with explicit PowerShell/WSL2 `localGuide` commands; accurate WSL2 `systemd` (`/etc/wsl.conf`) and Ubuntu 24.04 PEP 668 notes.
- **Observed Defects & Gaps:**
  1. **Hardcoded Personal Author Path ([01-linux-01-wsl2-ubuntu.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/books/linux-fundamentals/chapters/01-linux-01-wsl2-ubuntu.json#L233)):** Experiment `starterCode` contains `r"C:\Users\ayith\Desktop\learning"`.
  2. **`passingDescription` Mismatch (`linux-06`):** Claims *"build a JSON stream extractor"* while `lin06-mastery` implements `find_and_grep` (no JSON).
  3. **Domain Misalignment in Assessments:** All coding checks are Python string-parsing helpers (`to_wsl_path`, `resolve_cd`, `octal_to_rwx`) rather than `practical-challenge`, `fill-code` (shell/unit syntax), or `ordering` tasks testing actual Linux command fluency.
  4. **Nuance & Prerequisite Issues:** `linux-03` root permission note should distinguish regular-file `execve()` from directory traversal; `linux-05` declares `py-11-venv-dependencies` as an external prerequisite (coupling standalone Linux readers to Python Ch. 11); 0 `troubleshooting[]` (missing CRLF `^M` errors, `/mnt/c` NTFS permissions, `apt` locks); 4 glossary terms, 2 URLs, 1 placeholder SVG.
- **Prioritized Remediation:**
  - *Critical:* Scrub `C:\Users\ayith\Desktop\learning` from `linux-01` and fix `linux-06` `passingDescription`.
  - *High:* Add authentic WSL2/bash `troubleshooting[]` across Ch. 1–6 and add `practical-challenge`/`fill-code`/`ordering` exercises alongside Python simulations.
  - *Medium:* Replace `linux-vfs-hierarchy.svg` with FHS/inode/pipe SVGs, decouple `py-11` external prerequisite for standalone use, expand glossary/references.

---

### Book 3: Git and GitHub (`id: "git"`, 5 chapters)
- **Files:** `content/books/git-and-github/` (`book.json`, 5 chapters)
- **Strengths:** Accurate `.git/refs/heads/` and `ours`/`theirs` flip explanation during `git rebase` (`git-02`), solid coverage of `.gitignore` vs `git rm --cached` and GitHub Actions YAML.
- **Observed Defects & Gaps:**
  1. **CRITICAL Prompt Defect ([03-git-03-pull-requests-reviews.json](file:///c:/Users/ayith/OneDrive/Desktop/learning/content/books/git-and-github/chapters/03-git-03-pull-requests-reviews.json#L267)):** `git03-mastery.prompt` contains verbatim unedited author self-talk (`"—UNLESS any file ends with '.lock' (exclude lockfiles? No, assume lines_changed already excludes lockfiles... Wait: let’s keep rule crisp..."`).
  2. **`passingDescription` Mismatch (`git-03`):** Claims *"implement a PR review summary builder"* while `git03-mastery` implements `classify_pr`.
  3. **Missing Command Breakdowns & Troubleshooting:** `git-02..05` omit `commandExamples` (`git rebase`, `git merge`, `git diff main...HEAD`, `git rm --cached`); 0 `troubleshooting[]` (missing `detached HEAD`, rejected push/non-fast-forward, accidental secret commit recovery).
  4. **Minimal Glossary & Visuals:** Only **2 glossary terms** across the entire book (`Commit DAG`, `Rebase vs Merge`); 1 placeholder SVG (`git-commit-dag.svg`), 2 URLs.
- **Prioritized Remediation:**
  - *Critical:* Rewrite `git03-mastery.prompt` cleanly and fix `git-03` `passingDescription`.
  - *High:* Add `commandExamples` to `git-02..04`, populate `troubleshooting[]` for Ch. 1–5, and add real DAG/3-way-merge/rebase SVG diagrams.
  - *Medium:* Add v2 assessments (`ordering`, `matching`, `fill-code`, rubric-self) and expand glossary from 2 to 10+ terms.

---

### Book 4: Networking Fundamentals (`id: "networking"`, 6 chapters)
- **Files:** `content/books/networking-fundamentals/` (`book.json`, 6 chapters)
- **Strengths:** Covers CIDR, TCP/UDP, DNS resolution steps, HTTP methods/idempotency, TLS 1.3 handshake/certificates, and firewalls/reverse proxies coherently.
- **Observed Defects & Gaps:**
  1. **2 `passingDescription` Mismatches:** `net-01` (*"CIDR allocator helper"* vs `parse_host_port`); `net-02` (*"RTT latency calculator"* vs `deliver_in_order`).
  2. **`net-02` RTT Imprecision (`codeExamples`):** States `tcp_setup_ms = 1 * rtt_ms`, `tls_13_setup_ms = 1 * rtt_ms`, `first_http_byte_ms = 2 * rtt_ms` without clarifying client-send vs. server-response TTFB (response arrives at 3 RTTs).
  3. **Other Technical & Consistency Gaps:** `net-01` mixes `runtime: "pyodide"` while `net-02..06` use `"network-sim"`; CIDR formula ignores RFC 3021 `/31` and `/32` host routes; **0 `commandExamples`** across all 6 chapters (`ip`, `ss`, `dig`, `curl`, `openssl s_client`, `ufw`); 0 `troubleshooting[]`; 4 glossary terms, 2 URLs, 1 placeholder SVG.
- **Prioritized Remediation:**
  - *High:* Fix `net-01`/`net-02` `passingDescription`, clarify TLS 1.3 TTFB RTT math in `net-02`, add CLI `commandExamples` and diagnostic `troubleshooting[]` (`ConnectionRefusedError` vs timeout, `127.0.0.1` vs `0.0.0.0`, TLS clock/CA failures).
  - *Medium:* Upgrade subnet/RTT questions to `numerical`, handshake/DNS flows to `ordering`/`matching`, add protocol sequence SVGs, and add RFC citations (RFC 8446, 9293, 1918).

---

### Book 5: Computer Science Fundamentals (`id: "cs"`, 7 chapters + 16 Weekly Problems)
- **Files:** `content/books/computer-science-fundamentals/` (`book.json`, 7 chapters, `projects/weekly-cs-problems.json`)
- **Strengths:** All 16 progressive weekly problems (`w1-p1`..`w8-p2`) are crisp and tested; `cs-07` accurately addresses Python 3.14 GIL vs. experimental free-threaded context + `ThreadPoolExecutor`/`ProcessPoolExecutor`.
- **Observed Defects & Gaps:**
  1. **Broken Standalone Chapter Ordering:** `cs-01-arrays-lists` (`order: 1`) requires `cs-06-memory-cpu-storage` (`order: 6`), so reading the standalone book sequentially breaks its own prerequisite DAG on Chapter 1.
  2. **4 `passingDescription` Misstatements:**
     - `cs-01`: claims *"in-place sorted merge challenge"*, while `cs01-mastery` (`merge_sorted`) allocates a new O(n+m) output list.
     - `cs-02`: claims `MiniHashMap` vs actual `group_anagrams`.
     - `cs-03`: claims *"FIFO task scheduler"* vs actual `RateWindow`.
     - `cs-06`: claims *"LRU/size-bounded memory cache"* vs actual FIFO `BoundedCache` (`w6-p2` in weekly problems implements actual LRU, compounding confusion).
  3. **Shallow Narrative Depth:** `cs-01..07` are the shortest chapters in Phase 1 (2–3 brief paragraphs, 1 code snippet, 2 mechanism steps each), lacking `contentBlocks` complexity tables, recursion trees, Big-O math blocks, `troubleshooting[]`, and having only **3 glossary terms** and **1 reference URL** (`wiki.python.org/moin/TimeComplexity`).
- **Prioritized Remediation:**
  - *Critical:* Fix the 4 inaccurate `passingDescription` statements (`in-place` and `LRU` are technically false descriptions of the underlying code).
  - *High:* Reorder standalone chapters (`cs-06` before `cs-01`, or fix standalone prerequisite graph), expand pedagogical depth with `contentBlocks[]`, trace tables, `math` blocks, and `troubleshooting[]`.
  - *Medium:* Replace `memory-complexity-map.svg`, add `numerical`/`ordering`/`short-answer` assessments, and expand glossary (3 → 12+ terms) + CS textbooks/citations.
