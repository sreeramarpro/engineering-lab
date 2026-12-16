# Batch 1 Technical & Pedagogical Correction Report

**Date:** `2026-12-15`  
**Scope:** `content/samples/linux-engineering-fundamentals/` (Batch 1: `lin-01`, `lin-02`, `lin-03`)  
**Lifecycle:** `draft` / `pending_human_review` (Linux remains offline; Python remains the sole active book)

---

## 1. Files Changed
- `content/samples/linux-engineering-fundamentals/chapters/01-lin-01-kernel-userspace-wsl2.json`
- `content/samples/linux-engineering-fundamentals/chapters/02-lin-02-shell-execution-quoting.json`
- `content/samples/linux-engineering-fundamentals/chapters/03-lin-03-filesystem-inodes-mounts.json`
- `content/samples/linux-engineering-fundamentals/assets/diagrams/kernel-userspace-wsl2.svg`
- `content/samples/linux-engineering-fundamentals/assets/diagrams/bash-expansion-pipeline.svg`
- `content/samples/linux-engineering-fundamentals/assets/diagrams/dentry-inode-openfd.svg`
- `content/samples/linux-engineering-fundamentals/glossary.json`
- `docs/curriculum-revision/linux-engineering-fundamentals/BATCH_1_CORRECTION_REVIEW.md` (created)
- `docs/curriculum-revision/linux-engineering-fundamentals/AUTHORING_PROGRESS.md` (updated)
- `docs/curriculum-revision/linux-engineering-fundamentals/BATCH_1_CORRECTION_REPORT.md` (created)

## 2. Technical, Assessment, and Diagram Corrections Made
- **Chapter 1 (`lin-01`):** Clarified `/proc` and `/sys` are dynamic kernel-generated virtual filesystems distinct from `tmpfs`; clarified `glibc` is a common wrapper rather than mandatory for every syscall (boundary is userspace <-> kernel); removed universal credential-validation phrasing in favor of operation- and subsystem-specific validation; clarified WSL2 distros share one kernel with selected-resource namespaces (not separate VMs or full security isolation). Updated `kernel-userspace-wsl2.svg`, `glossary.json`, `lin01-q1..q3`, and `assets[0].altText`.
- **Chapter 2 (`lin-02`):** Upgraded `lin02-mastery` (`resolve_command`) to model the full POSIX.1-2024 `2.9.1.4` lookup order (`special-builtin` -> `unspecified` -> `function` -> `intrinsic` -> `path`) vs. Bash default (`function` -> `builtin` -> `path`); reframed Python `str.split()` as a simplified illustration; clarified `eval` demonstrates special-built-in precedence specifically; updated `bash-expansion-pipeline.svg` and `lin02-obj-3.assessedBy`.
- **Chapter 3 (`lin-03`):** Separated on-disk directory records from in-memory VFS dentries across prose and `dentry-inode-openfd.svg`; qualified inode reclamation (kernel references + filesystem implementation details, `/tmp` `ext4` scope); reframed `lin03-p3` around the 1,000-file small-file metadata workload without implying all slow Git ops on `/mnt/c` have one cause.
- **Editorial Consistency & Validation Hygiene:** Updated `passingDescription` symbol names in all 3 chapters (`classify_environment`, `resolve_command`, `simulate_fs`), replaced bare internal `EXP-XX` IDs in learner-facing text/SVG with self-contained descriptions, and scoped `relatedChapters` to authored Batch 1 chapters.

## 3. Verification Results
- **`npm run validate:curriculum`:** Passed (`exit 0`, `4/4` books passing, **`0` errors, `0` warnings**, reproducible ZIP passed).
- **Mastery Harnesses (`python3` in Ubuntu 24.04 WSL2):** `lin01-mastery`, `lin02-mastery`, and `lin03-mastery` all passed.
- **`npm test`:** Passed (`exit 0`, **`72/72` tests passing**, `0` failed, `0` skipped) prior to the final `P2-1`/`P2-2`/`P3-1` text-only edits (re-verified schema/ZIP via `npm run validate:curriculum` after the final edits).
