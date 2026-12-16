# Architecture and Authoring Report — Linux Engineering Fundamentals

**Date:** `2026-12-15`  
**Book Identity:** `id: "linux"`, `slug: "linux-fundamentals"`, `title: "Linux Engineering Fundamentals"`  
**Working Package Location:** `content/samples/linux-engineering-fundamentals/` (isolated from `content/books/`, `content/packs/`, and `content/catalog/`)

---

## 1. Final Proposed Course Structure
- **12 chapters across 4 modules + 1 Capstone Project:**
  - **Module 1 (`lin-m1-foundations`):** `lin-01-kernel-userspace-wsl2` (120m), `lin-02-shell-execution-quoting` (130m), `lin-03-filesystem-inodes-mounts` (135m)
  - **Module 2 (`lin-m2-streams-security-processes`):** `lin-04-streams-redirection-pipelines` (125m), `lin-05-permissions-ownership-security` (130m), `lin-06-processes-signals-job-control` (130m)
  - **Module 3 (`lin-m3-automation-admin`):** `lin-07-environment-bash-scripting` (135m), `lin-08-packages-apt-dpkg` (115m), `lin-09-systemd-services-logs` (130m)
  - **Module 4 (`lin-m4-networking-workflows`):** `lin-10-networking-diagnostics` (130m), `lin-11-ssh-remote-workflows` (120m), `lin-12-wsl2-troubleshooting-workflows` (130m)
  - **Capstone (`projects/lin-capstone-service-diag.json`):** Production-Style Service Deployment & Incident Triage Lab (180m)
- **Estimated Duration:** `1,530` minutes (`25.5` hours) for the 12 chapters + `180` minutes (`3.0` hours) capstone = **`28.5` hours total** (Batch 1 authored chapters = `385` min / `6.4` hours).

## 2. Independent Blueprint & Specification Reviews
- **Blueprint Review (`BLUEPRINT_PEDAGOGICAL_REVIEW.md`):** Conducted by independent `self` subagent (`035c16f0-12ef-460a-8ec8-c354a9fbb885`). `0` P0, `1` P1 (`masteryChallenge` schema types), `3` P2 (`lin-02` process substitution scope, `lin-04` `lastpipe` + `set +m` scope, `DrvFs`/`9p` terminology), `2` P3 (`estimatedHours`, `lin-08` Snap scope) — **all resolved**.
- **Chapter Specification Review (`0a2dcfd6-03ab-4599-bae0-c0ecc6ea4463`):** `0` P0, `2` P1 (added missing `Practice & Assessment`, `Internal Mechanisms & Misconceptions`, `Visual & Assets`, and `Practical Application` across all chapters), `3` P2 (removed forward `pipefail` from Ch 2 `localGuide`, glossed `grep -E` in Ch 5, split Windows-host vs. Linux-guest commands in Ch 12 & noted `systemd=true` for `resolvectl` in Ch 10), `2` P3 (`slug`, `prerequisiteConcepts`, POSIX `2.9.1.4` unspecified table) — **all resolved**.

## 3. Batch 1 Authoring & Validation
- **Authored:** `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`, 3 local SVG diagrams, and Chapters 1–3 (`01-lin-01-...json`, `02-lin-02-...json`, `03-lin-03-...json`), all in `draft` / `pending_human_review`.
- **Validation (`npm run validate:curriculum`):** **Passed (`0 error(s)`, `5 warning(s)`)** — reproducible ZIP build passed; the 5 warnings are `relatedChapters` in `lin-02` and `lin-03` referencing Chapters 4, 5, 7, and 12 (planned for Batches 2–4).
- **Isolation Confirmed:** `content/books/`, `content/packs/programming-foundations/`, `content/catalog/`, and `content/archive/linux-fundamentals/` were **not modified**. Python remains the sole active learner-facing book.
