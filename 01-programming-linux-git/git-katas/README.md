# Module 1.3 — Git Katas (Interactive Local Scenarios)

Practice real-world Git recovery and collaboration workflows inside isolated sandbox repositories (so you never risk breaking your main repo).

## Setup Sandbox (Run inside WSL or Git Bash)

```bash
cd 01-programming-linux-git/git-katas
bash setup_katas.sh
```

This creates 4 independent practice repos inside `sandbox/` (which is gitignored):

---

## Kata 1: Resolve a Real Merge Conflict (`sandbox/kata-conflict`)
1. `cd sandbox/kata-conflict`
2. Inspect branches with `git log --oneline --graph --all`.
3. Merge `feature/port-change` into `main` (`git merge feature/port-change`).
4. Open `config.env`, resolve the conflict cleanly (keep port `8080` and add `LOG_LEVEL=info`), stage, and commit.

## Kata 2: Interactive Rebase & Squash (`sandbox/kata-rebase`)
1. `cd sandbox/kata-rebase`
2. Check `git log --oneline` — notice messy `"wip"`, `"fix typo"`, `"oops"` commits.
3. Run `git rebase -i HEAD~4` and squash the messy commits into one clean commit with message: `feat: add healthcheck endpoint`.

## Kata 3: Hunt Down a Bug with `git bisect` (`sandbox/kata-bisect`)
1. `cd sandbox/kata-bisect`
2. `python3 app.py` fails today, but worked at the initial commit!
3. Run:
   ```bash
   git bisect start
   git bisect bad HEAD
   git bisect good $(git rev-list --max-parents=0 HEAD)
   git bisect run python3 app.py
   ```
4. Inspect the culprit commit Git finds, then run `git bisect reset`.

## Kata 4: Rescue a "Deleted" Commit with `git reflog` (`sandbox/kata-reflog`)
1. `cd sandbox/kata-reflog`
2. Simulate a disaster: `git reset --hard HEAD~2` (the `important_feature.txt` commit seems gone!).
3. Use `git reflog` to find the lost commit hash and restore it (`git reset --hard <hash>` or `git cherry-pick <hash>`).

---

When all 4 katas are done, mark milestone `1.3`:

```powershell
python ../../progress.py complete 1.3
```
