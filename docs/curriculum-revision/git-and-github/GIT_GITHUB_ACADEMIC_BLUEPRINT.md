# Engineering Lab — Book Blueprint: Git & GitHub (`git`)

**Document Status:** Academic Blueprint & Chapter Plan (Design-Only — Do Not Author Chapters Yet)  
**Target Pack:** Pack 01 — `programming-foundations` (Book 03)  
**Lifecycle Target:** Author as `lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`

---

## 1. Book Identity & Purpose

- **Book ID (`id`):** `git`
- **Slug (`slug`):** `git-and-github`
- **Full Title (`title`):** `Git & GitHub` *(removes legacy `"Course 3 — "` prefix)*
- **Short Title (`shortTitle`):** `Git & GitHub`
- **Subject Category (`subject`):** `Version Control & Collaboration`
- **Accent Tag (`accentLabel`):** `GIT DAG`
- **Difficulty Tier:** `foundational`
- **Target `contentVersion` / `schemaVersion`:** `1.0.0` / `1.0.0`
- **Core Purpose:** Teach learners to reason about Git as a content-addressable snapshot Directed Acyclic Graph (DAG) with mutable branch pointers, rather than memorizing fragile command recipes. Equips learners to collaborate via GitHub Pull Requests and Actions CI, maintain clean repository hygiene, and calmly diagnose and recover from broken repository states.

---

## 2. Target Learner & Prerequisites

- **Target Learner Profile:** Engineering students and early-career developers in Pack 01 who have basic Python and Linux CLI familiarity and need to manage real multi-file projects, collaborate in teams, and ship Milestone 8 of the *Personal Data Collector* capstone.
- **Operating Environment Assumptions:** Windows 11 + VS Code + Ubuntu 24.04 on WSL2 (or standard Unix/macOS terminal), Git 2.40+, Python 3.12+/3.14, free GitHub account (no paid GitHub plans or cloud services required).
- **Required Prior Book IDs (`manifest.prerequisites`):** `["linux"]` (or equivalent CLI competency; `python` recommended for CI/testing chapters).
- **External Chapter / Competency Prerequisites:**
  - `comp-linux-userspace-fs` (specifically `lin-03-filesystem-inodes-mounts` for paths, files, and working directories)
  - `pyf-17-testing` (for `git-10-github-actions-ci`, running `pytest` in CI)
  - *Builds on (optional):* `lin-11-ssh-remote-workflows` (for SSH key auth to GitHub in `git-06`)
- **Assumed Concepts Not Re-taught From Scratch:** Files, directories, exit codes (`0` vs non-zero), environment variables, basic `pytest` execution.

---

## 3. Book Learning Outcomes (`manifest.learningOutcomes`)

| Outcome ID | Bloom Level | Statement (Measurable) | `assessedBy` |
|---|---|---|---|
| `git-outcome-1` | `understand` | Explain Git's three local areas (Working Tree, Staging Index, `.git` object database), snapshot DAG model, and symbolic `HEAD` / branch pointers. | `git01-mastery`, `git03-mastery` |
| `git-outcome-2` | `analyze` | Inspect repository history, diffs, authorship, and regressions using `git diff`, `git log`, `git blame`, and `git bisect`. | `git02-mastery` |
| `git-outcome-3` | `apply` | Recover safely from broken local states—detached `HEAD`, unwanted working/staged edits, bad commits (`revert` vs `reset`), and lost commits via `git reflog`. | `git04-mastery` |
| `git-outcome-4` | `analyze` | Contrast fast-forward merges, 3-way merge commits, and `git rebase`, resolve conflict markers accurately, and apply the Golden Rule of Rebasing. | `git05-mastery` |
| `git-outcome-5` | `apply` | Synchronize local branches with remotes (`origin`, `upstream`) via `fetch`, `pull --ff-only`/`--rebase`, and `--force-with-lease` over SSH/HTTPS. | `git06-mastery` |
| `git-outcome-6` | `create` | Execute a clean GitHub Pull Request and code-review workflow, enforce `.gitignore` & secret-leak hygiene, tag releases, and author a `.github/workflows/ci.yml` pipeline. | `git07-mastery`, `git08-mastery`, `git09-mastery`, `git10-mastery` |

---

## 4. Required Practical Competencies (`curriculumMap.practicalCompetencies`)

1. Initialize or clone a repository, configure author identity and line endings cleanly across Windows/WSL2, and craft atomic commits using `git add -p`.
2. Diagnose when a bug was introduced using `git log`, `git diff`, and `git bisect`.
3. Rescue commits from detached `HEAD` or an accidental `git reset --hard` using `git reflog`, and safely undo a pushed commit with `git revert`.
4. Rebase or merge a diverged feature branch, resolve multi-hunk conflict markers, and abort cleanly if needed.
5. Open a focused, self-reviewed GitHub Pull Request (branch or fork workflow), respond to review comments, keep secrets/artifacts out of history, and validate changes with GitHub Actions `pytest` CI.

---

## 5. Module & Chapter Sequence (10 Chapters, ~14.5 Hours)

### Module 1: Local Git Internals & Snapshot History (`git-internals-history`)
- **Module Description:** Master Git's object database, history inspection, branch pointers, and local recovery tools so repository state is never a mystery.
- **Chapters:**
  1. `order: 1`, `week: 3`, `id: "git-01-setup-three-areas-objects"` — **Setup, Three Local Areas & Git's Object Database** (`85m`, prereq: `lin-03-filesystem-inodes-mounts`). *Reuses & expands archived `git-01`.* Covers `git config` (`user.name`, `user.email`, `init.defaultBranch`, `core.autocrlf` & `core.ignorecase` Windows/WSL2 hazards, plus `git mv` two-step case renames), `git init` vs `git clone`, Working Tree vs Staging Index vs `.git/objects` (`blob`, `tree`, `commit`), `git add -p`, and atomic commits.
  2. `order: 2`, `week: 3`, `id: "git-02-diffs-history-and-inspection"` — **Diffs, Commit History & Diagnostic Inspection** (`80m`, prereq: `git-01-setup-three-areas-objects`). *New.* Covers `git diff` vs `git diff --staged` vs `git diff <sha1> <sha2>` (`A..B` on linear history; triple-dot `A...B` is deferred to `git-07` after branching), `git show`, `git log --oneline --graph --stat -p -S`, `git blame`, and `git bisect` binary search for regressions.
  3. `order: 3`, `week: 4`, `id: "git-03-branches-head-and-detachment"` — **Branches, `HEAD` & Detached `HEAD` Mechanics** (`85m`, prereq: `git-01-setup-three-areas-objects`). *Expands `git-01` + new.* Covers 41-byte branch refs in `.git/refs/heads/`, symbolic `HEAD`, `git switch -c`, what detached `HEAD` is, why checking out a commit/tag triggers it, and rescuing commits made in detached `HEAD`.
  4. `order: 4`, `week: 4`, `id: "git-04-undoing-reset-revert-reflog"` — **Undoing Changes, `reset` vs `revert`, Stashing & `reflog` Recovery** (`100m`, prereq: `git-02-diffs-history-and-inspection`, `git-03-branches-head-and-detachment`). *New dedicated recovery chapter.* Covers `git restore` (`--staged`), `git commit --amend`, `git revert` vs `git reset` (`--soft`/`--mixed`/`--hard`), `git stash`, and **`git reflog`** recovery after accidental `reset --hard` or botched rewrites.

### Module 2: Branch Integration, Remotes & Conflict Resolution (`git-collaboration-remotes`)
- **Module Description:** Reconcile diverged histories, resolve conflicts methodically, and synchronize safely with remote repositories.
- **Chapters:**
  5. `order: 5`, `week: 5`, `id: "git-05-merge-rebase-and-conflicts"` — **Merging, Rebasing & Resolving Conflicts** (`100m`, prereq: `git-03-branches-head-and-detachment`, `git-04-undoing-reset-revert-reflog`). *Reuses & expands archived `git-02`.* Covers fast-forward vs 3-way merge (`--no-ff`), `git rebase` replay & new SHAs, `ours`/`theirs` flip during rebase, `zdiff3` conflict markers, multi-hunk/delete-modify conflicts, `--abort`, and the Golden Rule of Rebasing.
  6. `order: 6`, `week: 5`, `id: "git-06-remotes-tracking-and-sync"` — **Remotes, Tracking Branches, SSH Auth & Safe Syncing** (`95m`, prereq: `git-05-merge-rebase-and-conflicts`). *New.* Covers `origin` vs `upstream`, `refs/remotes/origin/*`, `git fetch` vs `git pull` (`--ff-only` vs `--rebase`), `git push -u`, non-fast-forward rejections, `--force-with-lease` vs `--force`, and SSH vs HTTPS auth (`ssh -T git@github.com`, connecting to `lin-11`).

### Module 3: GitHub Workflows, Repository Hygiene & CI (`git-github-workflows-ci`)
- **Module Description:** Collaborate cleanly through Pull Requests, keep repositories free of secrets and clutter, release versions, and automate checks with GitHub Actions.
- **Chapters:**
  7. `order: 7`, `week: 6`, `id: "git-07-pull-requests-and-code-reviews"` — **Pull Requests, Fork Workflows & Code Review** (`85m`, prereq: `git-06-remotes-tracking-and-sync`). *Reuses & expands archived `git-03`.* Covers Branch-and-PR vs Fork-and-PR (`upstream` sync), triple-dot PR diff, focused PR anatomy, updating open PRs, Merge vs Squash vs Rebase-and-Merge, branch protection, and Issue linking (`Closes #N`).
  8. `order: 8`, `week: 6`, `id: "git-08-gitignore-hygiene-and-secrets"` — **`.gitignore` Rules, Repository Hygiene & Secret Leak Recovery** (`85m`, prereq: `git-01-setup-three-areas-objects`, `git-04-undoing-reset-revert-reflog`). *Reuses & expands archived `git-04`.* Covers `.gitignore` precedence (`!`, `/`), `.git/info/exclude`, `git check-ignore -v`, `git rm --cached`, `.env` vs `.env.example`, and **secret-leak incident recovery** (why a new commit deleting `.env` leaves it in history, credential rotation, and history-rewrite awareness).
  9. `order: 9`, `week: 7`, `id: "git-09-tags-releases-and-team-workflows"` — **Tags, Releases & Team Branching Workflows** (`70m`, prereq: `git-07-pull-requests-and-code-reviews`). *New.* Covers lightweight vs annotated tags (`git tag -a`), pushing tags, Semantic Versioning, GitHub Releases, and comparing GitHub Flow / Trunk-Based Development vs GitFlow.
  10. `order: 10`, `week: 7`, `id: "git-10-github-actions-ci"` — **GitHub Actions CI & Automated Quality Gates** (`85m`, prereq: `git-07-pull-requests-and-code-reviews`, `pyf-17-testing`). *Reuses & expands archived `git-05`.* Covers `ubuntu-latest` ephemeral runners, `.github/workflows/ci.yml`, `actions/checkout@v4`, `actions/setup-python@v5`, exit-code gating, `pip` caching, least-privilege `permissions:` on `GITHUB_TOKEN`, and diagnosing failing CI logs (untracked files, case sensitivity).

---

## 6. Practical Learning & Broken-State Recovery Labs

Every chapter uses `experiment.runtime: "git-sim"` (interactive Python DAG/state model clearly labeled as a simulation) **paired** with authentic local `git` CLI commands (`localGuide`) learners execute in disposable `/tmp/git-lab-*` repositories in WSL2/terminal:
- **Lab 1 (`git-02`):** Run `git bisect` on a 12-commit disposable Python repo to pinpoint the exact commit that broke a unit test.
- **Lab 2 (`git-03`):** Intentionally enter detached `HEAD`, create a commit, switch back to `main`, and rescue the orphaned commit onto a new branch.
- **Lab 3 (`git-04`):** Execute `git reset --hard HEAD~2` on a disposable branch, then recover the "lost" commits using `git reflog` and `git switch -c`.
- **Lab 4 (`git-05`):** Resolve a 3-way rebase conflict where `ours` and `theirs` feel flipped, verify with `pytest`, and finish `git rebase --continue`.
- **Lab 5 (`git-06`):** Simulate a diverged `origin/main` using a local bare remote (`/tmp/remote.git`), observe a rejected `git push`, and reconcile cleanly with `git fetch` + `git rebase`.
- **Lab 6 (`git-08`):** Stage and commit a fake `.env` secret, discover it remains in `git log -p`, untrack it with `git rm --cached`, add `.gitignore`, and walk through rotation + `amend`/`filter-repo` recovery concepts.
- **Lab 7 (`git-10`):** Diagnose a failing CI run caused by an uncommitted module and Windows/Linux filename case mismatch (`Utils.py` vs `utils.py`).

---

## 7. Capstone & Pack 01 Alignment

1. **Pack 01 Competency Alignment:** Produces two new Pack 01 competencies (aligned with `pack.json`'s naming convention):
   - `comp-git-dag-recovery`: Reason about Git's 3 areas, snapshot DAG, diffs, branching, merging/rebasing, and recover from broken states (`reflog`, `revert`, `reset`, detached `HEAD`).
   - `comp-git-github-collaboration-ci`: Manage remotes, PR reviews, `.gitignore`/secret hygiene, tags, and GitHub Actions `pytest` CI.
2. **Direct Support for *Personal Data Collector* Milestone 8 (`Publish on GitHub`):** Chapters `git-01`, `git-03`, `git-06`, `git-07`, `git-08`, and `git-10` directly teach every requirement of Milestone 8 (`git init`, feature branch via `git switch -c`, `.gitignore` for `.venv/`/`.env`, `.github/workflows/ci.yml` running `pytest`, pushing to `origin`, opening a PR, and merging on green CI).
3. **Dedicated Book Project (`projects/git-recovery-and-pr-lab.json`, ~2.5h):** A 4-milestone local-only + GitHub-ready simulation/CLI project (*Repository Recovery & Collaboration Drill*) using a local bare remote (`git init --bare`) so learners practice full branch-merge-conflict-reflog-PR-CI workflows without needing paid services.
4. **Total Estimated Time:** `870 minutes` (**14.5 hours** across 10 chapters) + **2.5 hours** Book Project = **17.0 hours** total.

---

## 8. Visuals, Assessment Strategy & Standards Compliance

- **Diagrams (`assets/`):** Replace the generic archived `git-commit-dag.svg` with 4 real, high-clarity technical SVGs:
  1. `git-three-areas-dag.svg` (Working Tree ↔ Index ↔ `.git/objects` + branch/HEAD pointers)
  2. `git-reset-revert-reflog.svg` (`--soft`/`--mixed`/`--hard` pointer moves + `reflog` safety net)
  3. `git-merge-vs-rebase.svg` (3-way merge commit vs linear rebase replay + `ours`/`theirs` flip)
  4. `git-remotes-pr-ci.svg` (`local` ↔ `origin` ↔ `upstream` + PR triple-dot diff + Actions runner)
- **Rich Schema (`CURRICULUM_STANDARDS.md`):** Author all 10 chapters using `contentSchemaVersion: "1.0.0"` (`contentBlocks[]`), plain fallback strings, `troubleshooting[]` (3+ entries per chapter), varied `practice[]` (`mcq`, `predict-output`, `debug`, `fill-code`, `coding`), and deterministic `masteryChallenge` harnesses.
- **Lifecycle:** Keep `lifecycleStatus: "draft"` and `pedagogicalVerification: "pending_human_review"` until authored and independently reviewed.

---

## 9. Recommended Next Authoring Steps

1. **Batch 1 (Module 1: `git-01` through `git-04`):** Author local internals, inspection/bisect, detached `HEAD`, and `reset`/`revert`/`reflog` recovery first, plus `git-three-areas-dag.svg` and `git-reset-revert-reflog.svg`.
2. **Batch 2 (Module 2: `git-05` and `git-06`):** Author merge/rebase/conflicts and remotes/sync/SSH auth, plus `git-merge-vs-rebase.svg`.
3. **Batch 3 (Module 3: `git-07` through `git-10` + Project):** Author PRs/reviews, `.gitignore`/secret hygiene, tags/releases, GitHub Actions CI, `git-remotes-pr-ci.svg`, `projects/git-recovery-and-pr-lab.json`, and full `glossary.json`/`references.json`.
4. **Independent Review & Validation:** Run `pedagogical-reviewer` + `npm run validate:curriculum` + `npm test` after each batch, keeping `content/catalog/books/git.json` untouched until final human sign-off.
