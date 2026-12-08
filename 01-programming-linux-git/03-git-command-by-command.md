# Phase 1C — Git: What Does What (In Sequence)

Git becomes effortless once you stop memorizing random commands and understand **the 3 places files live** and **which command moves data between them**.

---

## The Core Mental Model: 3 Areas

```text
[ 1. Working Directory ]  --git add-->  [ 2. Staging Area (Index) ]  --git commit-->  [ 3. Local Repository (.git) ]
   (your edited files)                   (next commit preview)                        (permanent commit history DAG)
```

Every commit is an immutable snapshot pointing to its parent commit(s). A **branch** (`main`, `feature/x`) is just a movable sticky-note pointing to one commit. `HEAD` is a pointer showing which branch (or commit) you currently have checked out.

---

## Step 1: Starting & Inspecting a Repo

| Command | What It Does |
| :--- | :--- |
| `git init -b main` | Creates a hidden `.git/` database in the current folder and names the initial branch `main`. |
| `git clone <url>` | Downloads an entire remote repository (all commits & branches) into a new local folder and sets `origin` to `<url>`. |
| `git status` | Shows which files are: untracked (new), modified in Working Directory, or staged in Staging Area. **Run this constantly.** |
| `git diff` | Shows line-by-line changes in **Working Directory** that are **not staged yet**. |
| `git diff --staged` | Shows line-by-line changes currently in the **Staging Area** (what will be in your next commit). |

---

## Step 2: Staging & Committing (Saving Snapshots)

| Command | What It Does |
| :--- | :--- |
| `git add <file>` | Copies `<file>`'s current state from Working Directory into the Staging Area. |
| `git add -p` | **Interactive patch staging**: walks through each changed chunk and lets you say `y` (stage) or `n` (skip). Keeps unrelated changes out of the same commit. |
| `git restore --staged <file>` | Unstages `<file>` (removes it from Staging Area, **keeps** your edits in Working Directory). |
| `git restore <file>` | **Discards** uncommitted edits to `<file>` in Working Directory, restoring it to the last commit. *(Destructive for unsaved edits!)* |
| `git commit -m "type: message"` | Saves everything currently in the Staging Area as a permanent commit snapshot in `.git/`, and moves the current branch pointer forward to it. |
| `git commit --amend -m "new msg"` | Replaces the **most recent** commit with a new commit (adds any newly staged changes or fixes the commit message). *Never amend commits already pushed to a shared branch.* |

---

## Step 3: Reading History

| Command | What It Does |
| :--- | :--- |
| `git log --oneline` | Lists commits on the current branch, one line per commit (`<short-hash> <message>`). |
| `git log --oneline --graph --all` | Draws an ASCII tree of **all** branches so you can see where branches split and merged. |
| `git show <hash>` | Displays the commit metadata and exact diff introduced by `<hash>`. |
| `git blame <file>` | Shows which commit and author last modified each line of `<file>`. |

---

## Step 4: Branching & Switching

| Command | What It Does |
| :--- | :--- |
| `git branch` | Lists all local branches (`*` marks the current branch). |
| `git switch -c feature/x` | Creates a new branch `feature/x` pointing at your current commit AND switches `HEAD` to it. *(Older equivalent: `git checkout -b feature/x`)* |
| `git switch main` | Moves `HEAD` back to `main` and updates Working Directory files to match `main`'s snapshot. |
| `git branch -d feature/x` | Safely deletes `feature/x` (refuses if unmerged; `-D` force-deletes). |

---

## Step 5: Combining Work (`merge` vs `rebase`) & Conflicts

| Command | What It Does | Result on History |
| :--- | :--- | :--- |
| `git merge feature/x` | Combines `feature/x` into your current branch. Creates a **merge commit** (with 2 parents) if branches diverged, or fast-forwards if `main` didn't move. | Preserves exact branch-and-merge history. |
| `git rebase main` | While on `feature/x`, temporarily lifts your feature commits, moves the base to the tip of `main`, and replays your commits one by one on top. | Clean, linear history (rewrites commit hashes!). |
| `git rebase -i HEAD~4` | **Interactive rebase** on the last 4 commits: lets you `pick`, `reword` (rename message), `squash`/`fixup` (combine messy "wip" commits into one), or `drop`. | Clean commit history before merging/PR. |

### What Happens During a Merge Conflict?
When two branches changed the **same lines** of the same file, Git pauses and writes conflict markers into the file:
```text
<<<<<<< HEAD
APP_PORT=5000
=======
APP_PORT=8080
>>>>>>> feature/port-change
```
**Exact sequence to resolve**:
1. Open the file, decide what the final code should be, and **delete** `<<<<<<<`, `=======`, `>>>>>>>`.
2. `git add <file>` (tells Git "this conflict is resolved").
3. `git commit` (finishes the merge) — OR `git rebase --continue` if you were rebasing.
*(To cancel completely and go back: `git merge --abort` or `git rebase --abort`.)*

---

## Step 6: Temporary Shelving, Undoing & Recovery

| Command | What It Does | Safe for Shared Branches? |
| :--- | :--- | :--- |
| `git stash` | Temporarily shelves uncommitted tracked changes and leaves a clean Working Directory. | Yes (local only). |
| `git stash pop` | Re-applies the latest stash and removes it from the stash list. | Yes (local only). |
| `git revert <hash>` | Creates a **new commit** that applies the exact opposite changes of `<hash>`, undoing it without erasing history. | **Yes — always use this on `main`/shared branches.** |
| `git reset --soft HEAD~1` | Moves branch pointer back 1 commit, keeps changes **staged**. | Only local unpushed commits. |
| `git reset --mixed HEAD~1` | (Default `git reset`) Moves branch pointer back 1 commit, keeps changes in **Working Directory** (unstaged). | Only local unpushed commits. |
| `git reset --hard HEAD~1` | Moves branch pointer back 1 commit AND **wipes** Working Directory + Staging Area to match. | Dangerous — loses uncommitted work! |
| `git reflog` | Shows a log of **everywhere `HEAD` pointed recently** (even after `reset --hard` or bad rebase!). | Rescue tool — nothing committed is truly lost for ~30 days. |
| `git cherry-pick <hash>` | Copies one specific commit `<hash>` from another branch and applies it onto your current branch. | Yes. |

---

## Step 7: Debugging & Remotes

| Command | What It Does |
| :--- | :--- |
| `git bisect start` -> `git bisect bad` -> `git bisect good <hash>` | Binary-searches commit history to find the exact commit that broke something (`O(log N)` steps). `git bisect run <test_cmd>` automates it! Finish with `git bisect reset`. |
| `git remote -v` | Shows configured remote repo URLs (usually named `origin`). |
| `git fetch origin` | Downloads new commits/branches from `origin` into `origin/main` **without** touching your local branches or files. |
| `git pull` | Runs `git fetch` + `git merge` (or `git pull --rebase` = `fetch` + `rebase`). |
| `git push -u origin feature/x` | Uploads your local `feature/x` commits to `origin` and links (`-u`) tracking so future `git push` needs no arguments. |

---

## Step 8: Practice Now

Open [git-katas/README.md](./git-katas/README.md) and run `setup_katas.sh` in WSL to practice merge conflicts, interactive rebase, `git bisect`, and `git reflog` hands-on in isolated sandboxes.
