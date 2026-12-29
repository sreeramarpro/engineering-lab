# Archive Audit & Reuse Inventory — Git & GitHub (`git`)

**Audit Date:** 2026-12-23  
**Audited Sources:**
- `content/archive/git-and-github/` (`book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, `quality-report.json`, `assets/git-commit-dag.svg`, and 5 chapter JSONs)
- `content/catalog/books/git.json` and `content/catalog/subjects/version-control.json`
- `content/packs/programming-foundations/pack.json`
- `docs/curriculum-authoring/CURRICULUM_STANDARDS.md`

---

## 1. Executive Audit Summary

The archived `git-and-github` package is a **5-chapter, 2.9-hour (~175-minute) Phase 1 migration** (`278–327` lines per chapter JSON). While its core conceptual explanations (commits as snapshots in a DAG, the 3 local areas, `git switch`, `ours`/`theirs` flip during rebase, `.gitignore` index check, and CI exit codes) are **technically sound and worth reusing**, the book is **severely under-scoped** for a beginner-to-engineering-level Git curriculum and **non-compliant** with current Engineering Lab standards (`CURRICULUM_STANDARDS.md`).

### Overall Readiness Verdict
- **Technical Accuracy of Existing Prose:** Generally accurate (~85%), with minor gaps/oversimplifications (e.g., no mention of `diff3`/`zdiff3`, no `GITHUB_TOKEN` permissions in Actions, no Windows/WSL2 line-ending config).
- **Completeness for Engineering Work:** **Insufficient.** Missing `git diff`/`log`/`blame`/`bisect`, `git restore`/`revert`/`reset`/`stash`, detached `HEAD`, `git reflog` recovery, remote tracking (`fetch` vs `pull`, `--force-with-lease`, SSH vs HTTPS, fork `upstream`), tagging/releases, and realistic broken-state recovery labs.
- **Compliance with `CURRICULUM_STANDARDS.md`:** **Partial.** Uses legacy flat `explanation.overview[]` strings instead of structured `contentBlocks[]` (`contentSchemaVersion: "1.0.0"`), omits `troubleshooting[]` depth, and uses a generic placeholder SVG (`git-commit-dag.svg`) instead of actual technical diagrams.

---

## 2. File-by-File Audit & Reuse Decisions

### 2.1 Package Metadata & Catalog Alignment

| Artifact | Current State | Issues Found | Action |
|---|---|---|---|
| `content/archive/git-and-github/book.json` | `title: "Course 3 — Git and GitHub"`, `estimatedHours: 2.9`, `prerequisites: ["linux"]`, `lifecycleStatus: "draft"` | Legacy `"Course 3 — "` title prefix; `estimatedHours: 2.9` reflects an incomplete 5-chapter sketch; missing `pedagogicalVerification` alignment. | **Rewrite** for 10-chapter `14.5h` + project scope (`title: "Git & GitHub"`). |
| `content/archive/git-and-github/curriculum-map.json` | `externalPrerequisites: ["linux-02-filesystem-navigation", "pyf-17-testing"]` | **Stale broken prerequisite ID:** `linux-02-filesystem-navigation` belongs to the *archived* Linux book, not `linux-engineering-fundamentals` (`lin-01`..`lin-12`). | **Rewrite** to reference `comp-linux-userspace-fs` / `lin-03-filesystem-inodes-mounts`, `lin-11-ssh-remote-workflows` (optional/builds-on), and `pyf-17-testing`. |
| `content/catalog/books/git.json` | `publicationStatus: "proposed"`, `estimatedHours: 0`, `chapterCount: 0`, `offlineSupported: false` | Placeholder roadmap entry awaiting final authored package. | **Keep untouched** during blueprint/authoring until `git` passes validation & review. |
| `content/archive/git-and-github/glossary.json` | Only 2 terms (`g-dag`, `g-rebase`) | Far too sparse; misses Staging Index, `HEAD`, Detached `HEAD`, Fast-Forward, 3-Way Merge, `reflog`, Remote-Tracking Branch, Squash Merge, `.gitignore`, CI Runner. | **Reuse both terms** and expand to ~18–22 terms. |
| `content/archive/git-and-github/references.json` | Only 2 references (`Pro Git`, `GitHub Actions Workflow Syntax`) | Missing official Git reference manual (`git-scm.com/docs`), GitHub Pull Requests/Branch Protection docs, and GitHub Actions security/permissions docs. | **Reuse both** and expand per chapter. |
| `content/archive/git-and-github/assets/git-commit-dag.svg` | Generic 3-box flowchart (`1. Concept & Model` → `2. Internal State` → `3. Verified Lab Task`) | **Placeholder diagram** — does not actually depict a commit DAG, parent pointers, or branch labels. | **Discard & replace** with real technical SVGs. |

### 2.2 Chapter-by-Chapter Audit

| Archived Chapter | Strengths to Reuse | Outdated / Weak / Missing Elements | Reuse Verdict |
|---|---|---|---|
| `01-git-01-repos-commits-branches.json` (40m) | Strong explanation of snapshots vs diffs, 3 local areas, `blob`/`tree`/`commit`, `git switch -c`, 41-byte branch ref, and `git-sim` `git add`/`commit` Python model. | Jams setup, object model, branching, and `push`/`fetch` into one 40-min chapter; omits `git config` (`user.name/email`, `init.defaultBranch`, `core.autocrlf` for Windows/WSL2), `git clone`, `git diff`, and **detached `HEAD`**. Uses stale `linux-02-filesystem-navigation` prereq. | **Split & Expand** into `git-01` (Setup, Three Areas & Object Model) and `git-03` (Branches, `HEAD` & Detached `HEAD`). |
| `02-git-02-merge-rebase-conflicts.json` (40m) | Excellent `three_way_merge(base, ours, theirs)` simulation, clear Golden Rule of Rebasing, and accurate `deepDiveNote` on `ours`/`theirs` flipping during `git rebase`. | Only 1 conflict example; omits `zdiff3`/`diff3` base marker inspection, multi-hunk conflicts, delete-vs-modify conflicts, and `git rerere` / abort recovery drills. | **Reuse core + Expand** into `git-05` with richer conflict scenarios and recovery drills. |
| `03-git-03-pull-requests-reviews.json` (30m) | Clear explanation of triple-dot diff (`git diff main...HEAD`), appending commits to an open PR instead of closing/reopening, and Merge vs Squash vs Rebase-and-Merge. | Omits **Fork-and-PR** (`origin` vs `upstream` syncing), draft PRs, constructive code-review checklists, and linking Issues (`Closes #N`). Python PR linter simulation is very simplistic. | **Reuse core + Expand** into `git-07` with fork workflow and realistic review scenarios. |
| `04-git-04-gitignore-hygiene.json` (30m) | Very good Python `.gitignore` matcher simulation (`!` negation, directory `/`), `git rm --cached`, `git check-ignore -v`, and warning that `.env` stays in past commits even if deleted later. | Only warns about leaked secrets in 1 misconception sentence—does not teach **incident response** (credential rotation + history rewriting mental model with `git filter-repo` awareness) or `.git/info/exclude` / global ignores. | **Reuse core + Expand** into `git-08` with secret-leak recovery drill. |
| `05-git-05-github-actions.json` (35m) | Clean `.github/workflows/ci.yml` example (`actions/checkout@v4`, `actions/setup-python@v5`, Python `3.14`), accurate ephemeral `ubuntu-latest` runner model, and exit-code short-circuiting simulation. | Omits `permissions:` (least-privilege `GITHUB_TOKEN`), `pip` caching, matrix/linting steps, and **debugging failing CI logs** (e.g., forgotten untracked file, OS path/case-sensitivity mismatch between Windows and `ubuntu-latest`). | **Reuse core + Expand** into `git-10` with CI failure triage labs. |

---

## 3. Critical Curriculum Gaps Identified

1. **No Undoing, Resetting, or Recovery Instruction:** Learners have zero guidance on `git restore`, `git revert`, `git reset` (`--soft`/`--mixed`/`--hard`), `git stash`, detached `HEAD` rescue, or `git reflog`. Without this, learners panic and delete/re-clone repositories whenever something breaks.
2. **No History Inspection or Debugging Tools:** `git diff` vs `git diff --staged`, `git show`, `git log` filtering (`-p`, `--stat`, `-S`), `git blame`, and `git bisect` are completely absent.
3. **No Remotes & Syncing Mental Model:** `origin` vs `upstream`, `refs/remotes/origin/*`, `git fetch` vs `git pull --ff-only` vs `git pull --rebase`, `git push --force-with-lease`, and SSH vs HTTPS authentication are missing.
4. **No Tagging or Release Versioning:** Lightweight vs annotated tags (`git tag -a`) and Semantic Versioning are absent.
5. **No Broken-State Recovery Labs:** None of the archived chapters put the learner into a realistically broken repository state (detached `HEAD`, accidentally `reset --hard` commit, half-finished rebase, tracked `.env`) to diagnose and recover systematically.
6. **Windows + WSL2 Line-Ending & Case-Sensitivity Hazards:** Pack 01 learners work on Windows + WSL2 Ubuntu (`pack.json`), yet CRLF/LF (`core.autocrlf`) and case-insensitive Windows filesystem vs case-sensitive Linux/CI runner bugs are never taught.
