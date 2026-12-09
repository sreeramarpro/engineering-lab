import { Lesson } from '@/types/curriculum';

export const GIT_LESSONS: Lesson[] = [
  {
    id: 'git-01-repos-commits-branches',
    slug: 'repositories-commits-and-branches',
    courseId: 'git',
    moduleId: 'git-core',
    moduleTitle: 'Version Control & Collaboration',
    order: 1,
    week: 3,
    title: 'Repositories, Commits and Branches',
    shortDescription:
      'Understand Git’s three areas (working tree, staging index, repository), commit snapshots as a DAG, cheap branches, and `git push`/`fetch`.',
    estimatedMinutes: 40,
    prerequisites: ['linux-02-filesystem-navigation'],
    relatedLessons: ['git-02-merge-rebase-conflicts', 'cs-03-stacks-queues'],
    keywords: ['git init', 'git status', 'git add', 'git commit', 'git switch', 'HEAD', 'branch', 'DAG', 'remote', 'origin'],
    commands: ['git status', 'git add -p', 'git commit -m', 'git switch -c', 'git log --oneline --graph', 'git push -u origin'],
    objectives: [
      'Explain the three local Git areas: Working Directory, Staging Area (Index), and `.git` Commit History.',
      'Explain why commits are immutable snapshots (not diffs) forming a Directed Acyclic Graph (DAG).',
      'Create and switch branches cleanly with `git switch -c` and understand `HEAD`.',
      'Sync local branches with remote `origin` using `git fetch` and `git push -u origin <branch>`.',
    ],
    explanation: {
      overview: [
        'Git does NOT store "file diffs" as its primary database. Instead, every **commit** records a complete snapshot of your staged project tree, author metadata, a message, and pointers to its parent commit(s), identified by a content hash (SHA).',
        'Before a commit is created, changes pass through three zones: your **Working Tree** (files you edit in VS Code), the **Staging Area / Index** (`git add` — choosing exactly what belongs in the next logical commit), and the **Local Repository** (`.git/`).',
        'A **branch** in Git is literally a tiny movable label pointing to one commit hash. `HEAD` is a pointer telling Git which branch you currently have checked out.',
      ],
      whyItExists:
        'Without version control, collaborating or experimenting safely degrades into `final_v2_REAL_final.py` folders.',
      problemItSolves:
        'Gives instant time-travel, isolated feature branches, and distributed syncing with GitHub remotes.',
      definitions: [
        {
          term: 'Staging Area (Index)',
          definition:
            'A draft snapshot allowing you to commit only completed files/hunks (`git add -p`) while leaving half-finished experiments unstaged.',
        },
        {
          term: '`HEAD`',
          definition:
            'Symbolic pointer (`ref: refs/heads/main`) identifying your currently active branch or commit.',
        },
      ],
      realWorldExamples: [
        'Creating `git switch -c feat/api-retry` before touching code, making small atomic commits, and pushing to `origin` with `git push -u origin feat/api-retry`.',
      ],
      codeExamples: [
        {
          title: 'Daily local -> remote Git workflow',
          language: 'bash',
          code: `git status
git switch -c feat/csv-export
# ... edit collector/exporter.py in VS Code ...
git diff
git add collector/exporter.py
git commit -m "feat: export validated records to UTF-8 CSV"
git push -u origin feat/csv-export`,
        },
      ],
      commandExamples: [
        {
          command: 'git switch -c feat/csv-export',
          summary: 'Creates a new branch pointer at the current commit and switches `HEAD` to it.',
          parts: [
            { token: 'git switch', meaning: 'Modern Git command to switch branches (clearer than overloaded `checkout`)' },
            { token: '-c', meaning: 'Create the new branch before switching' },
          ],
        },
      ],
      misconceptions: [
        {
          myth: 'Deleting or switching branches copies your entire repository folder.',
          reality:
            'Creating a branch writes a 41-byte file in `.git/refs/heads/`. Switching branches updates files in place in milliseconds.',
        },
      ],
    },
    internals: {
      summary:
        'Inside `.git/objects/`, Git stores a content-addressable object database: `blob` (file bytes), `tree` (directory snapshot), and `commit` (pointing to root `tree` + parent commit hashes).',
      mechanismSteps: [
        { step: 1, title: '`git add` -> Blob + Index', detail: 'Hashes file contents into a `blob` object and records it in `.git/index`.' },
        { step: 2, title: '`git commit` -> Tree + Commit', detail: 'Builds `tree` snapshots, creates a `commit` pointing to previous `HEAD` as parent, and advances the current branch pointer.' },
        { step: 3, title: '`git push` -> Remote Refs', detail: 'Transfers missing commit/tree/blob objects to GitHub (`origin`) and updates `refs/heads/<branch>` on the server.' },
      ],
      deepDiveNote:
        'Always prefer `git fetch` + inspect before merging rather than blindly running `git pull` when unsure what changed on `origin`.',
    },
    visualization: {
      id: 'git-commit-graph',
      title: 'Interactive Git Commit DAG & Branch/HEAD Simulator',
      description:
        'Click `git commit`, `git switch -c`, `git switch`, and `git push` in a simulated repository to watch commits, branch pointers, `HEAD`, and `origin/main` move.',
      whatYouAreSeeing:
        'Simulated commit DAG nodes, parent arrows, local branch pointers, `HEAD`, and remote-tracking refs (`origin/*`).',
    },
    experiment: {
      title: 'Simulate Git Snapshot DAG & Practice Real Repo Commands',
      instructions:
        'Note: Browser execution simulates a Git DAG in Python memory and NEVER touches your real `.git` repository. Use the `localGuide` commands in your terminal to practice on a real local sandbox repo.',
      runtime: 'git-sim',
      starterCode: `# SIMULATION: Minimal content-addressed commit DAG
import hashlib

commits = {}
branches = {"main": None}
head = "main"

def git_commit(msg: str, files: dict[str, str]) -> str:
    parent = branches[head]
    raw = f"{parent}|{msg}|{sorted(files.items())}"
    sha = hashlib.sha1(raw.encode()).hexdigest()[:7]
    commits[sha] = {"parent": parent, "msg": msg, "files": dict(files)}
    branches[head] = sha
    return sha

c1 = git_commit("init project", {"README.md": "# Collector"})
branches["feat/fetch"] = c1
head = "feat/fetch"
c2 = git_commit("add fetcher", {"README.md": "# Collector", "fetch.py": "def fetch(): pass"})

print("Branches:", branches, "| HEAD:", head)
for sha, data in commits.items():
    print(f"commit {sha} (parent={data['parent']}) -> {data['msg']}")
`,
      suggestedTweaks: [
        'Switch `head = "main"` and commit a hotfix—notice both branches now share `c1` as common ancestor!',
      ],
      whyItHappens:
        'Every commit hashes its tree + parent SHA + message. Changing history alters every descendant SHA automatically.',
      localGuide: {
        environmentLabel: 'Windows PowerShell or Ubuntu WSL2',
        filename: 'git_sandbox.sh',
        terminalCommands: [
          'mkdir -p ~/git-practice && cd ~/git-practice && git init',
          'echo "print(1)" > app.py && git add app.py && git commit -m "init"',
          'git switch -c feat/test && git log --oneline --graph --all',
        ],
        comparisonNote: 'Run these in a fresh `~/git-practice` folder so you observe real `.git/HEAD` and `git log --graph` behavior safely.',
      },
    },
    practice: [
      {
        id: 'git01-p1',
        kind: 'mcq',
        title: 'Understanding Git Commits & Branches',
        prompt: 'What actually happens inside `.git/` when you run `git branch feat/ui`?',
        options: [
          'Git copies your entire workspace folder into `.git/branches/feat/ui`.',
          'Git writes a tiny file containing the 40-char SHA of the current commit.',
          'Git immediately pushes a new repository to GitHub.',
          'Git deletes unstaged changes.',
        ],
        correctAnswer: 1,
        hints: ['Branches in Git are just lightweight movable pointers to commits.'],
        explanation: 'A Git branch is simply a reference file holding one commit SHA.',
      },
      {
        id: 'git01-p2',
        kind: 'coding',
        title: 'Walk Commit Ancestors (`git log`)',
        prompt:
          'Write `git_log_chain(commits: dict[str, str | None], start_sha: str | None) -> list[str]` returning commit SHAs from `start_sha` backward to the root commit.',
        starterCode: `def git_log_chain(commits: dict[str, str | None], start_sha: str | None) -> list[str]:
    # TODO: Follow parent pointers until None
    pass
`,
        pythonTestHarness: `dag = {"c1": None, "c2": "c1", "c3": "c2", "c4": "c1"}
assert git_log_chain(dag, "c3") == ["c3", "c2", "c1"]
assert git_log_chain(dag, "c4") == ["c4", "c1"]
assert git_log_chain(dag, None) == []
print("ALL_TESTS_PASSED")`,
        hints: ['Loop `while cur is not None:` appending `cur` and setting `cur = commits.get(cur)`.'],
        explanation: '`git log` walks parent pointers backward through the commit DAG starting from `HEAD`.',
        solutionCode: `def git_log_chain(commits: dict[str, str | None], start_sha: str | None) -> list[str]:
    history: list[str] = []
    cur = start_sha
    while cur is not None and cur in commits:
        history.append(cur)
        cur = commits[cur]
    return history`,
      },
    ],
    practicalApplication: {
      summary: 'Small atomic commits on feature branches make debugging (`git bisect`) and code review effortless.',
      useCases: [
        { role: 'Software Engineer', scenario: 'Uses `git add -p` to stage only bug-fix lines while keeping unrelated debug edits out of the commit.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify staging vs remote tracking concepts and solve the common-ancestor finder.',
      questions: [
        {
          id: 'git01-a1',
          kind: 'mcq',
          title: 'What `git fetch` Does vs `git pull`',
          prompt: 'How does `git fetch origin` differ from `git pull origin main`?',
          options: [
            '`git fetch` downloads remote commits into `origin/main` without modifying your local branch or working files; `git pull` fetches AND merges/rebases.',
            '`git fetch` uploads your local commits to GitHub.',
            'They are identical aliases.',
            '`git pull` deletes untracked files.',
          ],
          correctAnswer: 0,
          hints: ['`fetch` is read-only toward your working directory.'],
          explanation: '`git fetch` safely updates remote-tracking refs (`origin/*`) without touching your checked-out branch.',
        },
      ],
      masteryChallenge: {
        id: 'git01-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Find Merge Base (Common Ancestor)',
        prompt:
          'Write `find_merge_base(parents: dict[str, str | None], sha_a: str, sha_b: str) -> str | None` returning the most recent common ancestor commit reachable from both `sha_a` and `sha_b` (just like `git merge-base`).',
        starterCode: `def find_merge_base(parents: dict[str, str | None], sha_a: str, sha_b: str) -> str | None:
    # TODO: Collect ancestors of sha_a, then walk sha_b backward until intersection
    pass
`,
        pythonTestHarness: `dag = {"c1": None, "c2": "c1", "c3": "c2", "c4": "c2", "c5": "c4"}
assert find_merge_base(dag, "c3", "c5") == "c2"
assert find_merge_base(dag, "c2", "c5") == "c2"
print("MASTERY_PASSED")`,
        hints: ['Walk `sha_a`’s parents into a `set`, then walk `sha_b` backward until a SHA is in that set.'],
        explanation: 'Git’s 3-way merge needs the merge base (`c2`) to compare both branches against what they originally diverged from.',
        solutionCode: `def find_merge_base(parents: dict[str, str | None], sha_a: str, sha_b: str) -> str | None:
    ancestors_a: set[str] = set()
    cur: str | None = sha_a
    while cur is not None:
        ancestors_a.add(cur)
        cur = parents.get(cur)
    cur = sha_b
    while cur is not None:
        if cur in ancestors_a:
            return cur
        cur = parents.get(cur)
    return None`,
      },
    },
  },

  {
    id: 'git-02-merge-rebase-conflicts',
    slug: 'merge-rebase-resolving-conflicts',
    courseId: 'git',
    moduleId: 'git-core',
    moduleTitle: 'Version Control & Collaboration',
    order: 2,
    week: 4,
    title: 'Merge, Rebase and Resolving Conflicts',
    shortDescription:
      'Compare fast-forward merge, 3-way merge, and rebase; read `<<<<<<< HEAD` conflict markers calmly; and follow the golden rule of rebasing.',
    estimatedMinutes: 40,
    prerequisites: ['git-01-repos-commits-branches'],
    relatedLessons: ['git-03-pull-requests-reviews'],
    keywords: ['merge', 'fast-forward', '3-way merge', 'rebase', 'conflict', '<<<<<<<', '=======', '>>>>>>>', 'abort'],
    commands: ['git merge main', 'git rebase main', 'git merge --abort', 'git rebase --continue', 'git status'],
    objectives: [
      'Contrast fast-forward merges, 3-way merge commits, and `git rebase`.',
      'Resolve `<<<<<<<` / `=======` / `>>>>>>>` conflict markers accurately and stage the resolution.',
      'Apply the Golden Rule: NEVER rebase commits already pushed to a shared branch.',
    ],
    explanation: {
      overview: [
        'When your feature branch diverges from `main` (someone else merged commits to `main` while you worked), Git offers two ways to reconcile history: **merge** and **rebase**.',
        '**Merge** (`git merge main`) creates a new merge commit with two parents, preserving the exact branching history. If `main` did not diverge, Git performs a **fast-forward** by simply sliding the pointer forward.',
        '**Rebase** (`git rebase main`) replays your branch’s commits one by one on top of the latest `main`, producing a clean linear history—with brand-new commit SHAs.',
        'Conflicts happen whenever both branches edited the exact same lines differently (or one deleted a file the other modified). Git pauses and inserts conflict markers (`<<<<<<< HEAD`, `=======`, `>>>>>>>`) so YOU decide the correct combined code.',
      ],
      whyItExists:
        'Automated tools cannot safely guess human intent when two engineers edit the same function simultaneously.',
      problemItSolves:
        'Preserves code correctness across parallel team work without silently overwriting teammates’ edits.',
      definitions: [
        {
          term: '3-Way Merge',
          definition:
            'Compares three snapshots: the common ancestor (merge base), `HEAD` (ours), and incoming branch (theirs) to auto-merge non-overlapping edits and flag overlaps.',
        },
        {
          term: 'Golden Rule of Rebasing',
          definition:
            'Never rebase commits on a public/shared branch (like `main`) that teammates already pulled, because rewriting SHAs forces history divergence.',
        },
      ],
      realWorldExamples: [
        'Updating your private feature branch with `git fetch origin && git rebase origin/main` before opening a Pull Request, keeping PR diffs crisp.',
      ],
      codeExamples: [
        {
          title: 'Anatomy of a Git merge conflict',
          language: 'python',
          code: `<<<<<<< HEAD (Your current branch)
TIMEOUT_SECONDS = 10
=======
TIMEOUT_SECONDS = 15
>>>>>>> origin/main (Incoming changes)`,
        },
      ],
      misconceptions: [
        {
          myth: 'Merge conflicts mean you broke Git or lost your work.',
          reality:
            'Conflicts are normal and safe—Git has paused and preserved both versions in the file. And you can always cancel completely with `git merge --abort` or `git rebase --abort`!',
        },
      ],
    },
    internals: {
      summary:
        'Git compares `(base, ours, theirs)` line-by-line per file. If `ours == base` and `theirs` changed, Git takes `theirs` cleanly; if both changed differently, Git writes conflict markers and marks the path "unmerged" in `.git/index`.',
      mechanismSteps: [
        { step: 1, title: 'Find Merge Base', detail: 'Computes common ancestor commit.' },
        { step: 2, title: '3-Way Diff & Apply', detail: 'Non-overlapping hunks merge automatically; overlapping hunks pause with conflict markers.' },
        { step: 3, title: 'Stage & Complete', detail: 'Edit file to remove ALL markers, `git add <file>`, then `git commit` (merge) or `git rebase --continue`.' },
      ],
      deepDiveNote:
        'During `git rebase`, `HEAD` points to the target branch (`main`) while your commits are replayed—so `ours` (`HEAD`) and `theirs` feel flipped compared to `git merge`! Always read the code inside the markers carefully rather than blindly clicking "Accept Current".',
    },
    visualization: {
      id: 'git-merge-rebase',
      title: 'Merge vs Rebase & Conflict Resolution Simulator',
      description:
        'Toggle between `git merge main` and `git rebase main` on a diverged graph, then resolve a simulated conflict interactively.',
      whatYouAreSeeing:
        'Commit DAG before/after merge commit vs linear rebased commits, plus interactive 3-way conflict resolution.',
    },
    experiment: {
      title: 'Simulate a 3-Way Merge Engine in Python',
      instructions:
        'Run the 3-way line merger simulation to see exactly when Git auto-merges vs emits `<<<<<<<` conflict markers.',
      runtime: 'git-sim',
      starterCode: `# SIMULATION: 3-way merge logic for a single config value
def three_way_merge(base: str, ours: str, theirs: str) -> str:
    if ours == theirs:
        return ours
    if ours == base:
        return theirs  # only theirs changed
    if theirs == base:
        return ours    # only ours changed
    return f"<<<<<<< HEAD\\n{ours}\\n=======\\n{theirs}\\n>>>>>>> incoming"

print("Case 1 (only theirs changed):", three_way_merge("v1", "v1", "v2"))
print("Case 2 (both changed identically):", three_way_merge("v1", "v2", "v2"))
print("Case 3 (CONFLICT):\\n" + three_way_merge("timeout=5", "timeout=10", "timeout=30"))
`,
      suggestedTweaks: ['Test when `theirs == base` and `ours` changed.'],
      whyItHappens:
        'A 3-way merge needs the common `base`! Without `base`, seeing `"v1"` vs `"v2"` wouldn’t tell you which branch actually made the edit.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 / PowerShell (inside ~/git-practice)',
        filename: 'git_conflict_drill.sh',
        terminalCommands: [
          'git status',
          'git merge --abort   # safe escape hatch during any paused merge',
        ],
        comparisonNote: 'Simulated only in browser; practice real conflict markers in `~/git-practice`.',
      },
    },
    practice: [
      {
        id: 'git02-p1',
        kind: 'mcq',
        title: 'Safe Escape Hatch During a Messy Merge',
        prompt: 'You started `git merge main`, ran into 12 unexpected conflicts, and want to return cleanly to your state right before running the merge. Which command do you run?',
        options: ['git reset --hard origin/main', 'git merge --abort', 'rm -rf .git', 'git push --force'],
        correctAnswer: 1,
        hints: ['Git provides a built-in `--abort` flag for paused merges and rebases.'],
        explanation: '`git merge --abort` (or `git rebase --abort`) safely restores your branch to its pre-operation state.',
      },
      {
        id: 'git02-p2',
        kind: 'coding',
        title: 'Detect Unresolved Conflict Markers',
        prompt:
          'Write `has_conflict_markers(lines: list[str]) -> bool` returning `True` if any line starts with `"<<<<<<<"`, `"======="`, or `">>>>>>>"`.',
        starterCode: `def has_conflict_markers(lines: list[str]) -> bool:
    # TODO: Return True if any Git conflict marker prefix exists
    pass
`,
        pythonTestHarness: `assert has_conflict_markers(["x = 1", "<<<<<<< HEAD", "x = 2", "=======", "x = 3", ">>>>>>> main"]) is True
assert has_conflict_markers(["x = 2", "print('clean')"]) is False
print("ALL_TESTS_PASSED")`,
        hints: ['Check `line.startswith(("<<<<<<<", "=======", ">>>>>>>"))`.'],
        explanation: 'CI pre-commit hooks run checks like this so accidental conflict markers never get committed.',
        solutionCode: `def has_conflict_markers(lines: list[str]) -> bool:
    return any(line.startswith(("<<<<<<<", "=======", ">>>>>>>")) for line in lines)`,
      },
    ],
    practicalApplication: {
      summary: 'Calmly resolving merge conflicts without dropping teammate changes is an essential daily skill.',
      useCases: [
        { role: 'Team Developer', scenario: 'Updates feature branch against `main`, resolves conflicts carefully, and re-runs `pytest` before pushing.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify rebase safety rules and implement a 3-way dict merger.',
      questions: [
        {
          id: 'git02-a1',
          kind: 'mcq',
          title: 'Golden Rule of Rebasing',
          prompt: 'Why should you NEVER run `git rebase` on commits already pushed to a shared `main` branch?',
          options: [
            'Git deletes the `main` branch automatically.',
            'Rebase creates new commit SHAs, rewriting history and forcing teammates’ local branches out of sync.',
            'Rebase only works on Python files.',
            'Merge commits are prohibited on GitHub.',
          ],
          correctAnswer: 1,
          hints: ['Replaying commits changes their parent SHAs and timestamps, producing new commit hashes.'],
          explanation: 'Rewriting shared history forces `--force` pushes and breaks teammates’ branches.',
        },
      ],
      masteryChallenge: {
        id: 'git02-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: 3-Way Key-Value Merger',
        prompt:
          'Write `merge_configs(base: dict[str, str], ours: dict[str, str], theirs: dict[str, str]) -> tuple[dict[str, str], list[str]]` returning `(merged, conflict_keys)`. For every key in `base | ours | theirs`: if `ours.get(k) == theirs.get(k)` take it; if `ours.get(k) == base.get(k)` take `theirs`; if `theirs.get(k) == base.get(k)` take `ours`; else record `k` in sorted `conflict_keys` (and omit from `merged`). Skip keys whose resolved value is `None` (deleted cleanly).',
        starterCode: `def merge_configs(base: dict[str, str], ours: dict[str, str], theirs: dict[str, str]) -> tuple[dict[str, str], list[str]]:
    # TODO: Implement 3-way merge across all keys
    pass
`,
        pythonTestHarness: `m, c = merge_configs(
    {"a": "1", "b": "2", "c": "3"},
    {"a": "1", "b": "20", "c": "30"},
    {"a": "10", "b": "2", "c": "31"},
)
assert m == {"a": "10", "b": "20"} and c == ["c"], (m, c)
print("MASTERY_PASSED")`,
        hints: ['Use `.get(k)` on all three dicts so missing/deleted keys compare uniformly as `None`.'],
        explanation: 'This models Git’s exact 3-way merge algorithm across files or config dictionaries.',
        solutionCode: `def merge_configs(base: dict[str, str], ours: dict[str, str], theirs: dict[str, str]) -> tuple[dict[str, str], list[str]]:
    merged: dict[str, str] = {}
    conflicts: list[str] = []
    all_keys = sorted(set(base) | set(ours) | set(theirs))
    for k in all_keys:
        b, o, t = base.get(k), ours.get(k), theirs.get(k)
        if o == t:
            val = o
        elif o == b:
            val = t
        elif t == b:
            val = o
        else:
            conflicts.append(k)
            continue
        if val is not None:
            merged[k] = val
    return merged, conflicts`,
      },
    },
  },

  {
    id: 'git-03-pull-requests-reviews',
    slug: 'pull-requests-and-code-reviews',
    courseId: 'git',
    moduleId: 'git-core',
    moduleTitle: 'Version Control & Collaboration',
    order: 3,
    week: 7,
    title: 'Pull Requests and Code Reviews',
    shortDescription:
      'Structure small, reviewable Pull Requests, write clear descriptions, respond constructively to review feedback, and choose merge vs squash.',
    estimatedMinutes: 30,
    prerequisites: ['git-02-merge-rebase-conflicts'],
    relatedLessons: ['git-05-github-actions', 'py-12-typing-pytest'],
    keywords: ['Pull Request', 'PR', 'code review', 'squash', 'fork', 'branch protection'],
    commands: ['git push -u origin feat/x', 'git diff main...HEAD'],
    objectives: [
      'Prepare a clean PR: focused scope, passing tests, self-reviewed `git diff`, and clear context ("Why" + "How tested").',
      'Update an open PR by pushing additional commits to the same branch.',
      'Compare Merge Commit vs Squash and Merge vs Rebase and Merge on GitHub.',
    ],
    explanation: {
      overview: [
        'A **Pull Request (PR)** is not just a Git merge button—it is a structured engineering conversation proposing to merge commits from your branch (or fork) into a protected target branch like `main`.',
        'Great PRs are small and single-purpose. A 150-line PR changing one feature + tests gets thoughtful review in 10 minutes; a 2,500-line PR mixing formatting changes, refactors, and 4 features gets rubber-stamped or stalled.',
      ],
      whyItExists:
        'Peer code review catches subtle logic bugs, security gaps, and unclear naming before code ships to production.',
      problemItSolves:
        'Shares codebase knowledge across the team and protects `main` via automated CI checks and human approval.',
      definitions: [
        {
          term: 'Squash and Merge',
          definition:
            'Combines all WIP commits on a feature branch (`"wip"`, `"fix typo"`) into a single clean commit on `main`.',
        },
        {
          term: 'Branch Protection Rules',
          definition:
            'GitHub rules blocking direct pushes to `main` and requiring passing status checks (`pytest`) + >=1 approval before merging.',
        },
      ],
      realWorldExamples: [
        'Reviewer asks you to extract a duplicated helper: you edit locally, run `pytest`, commit `"refactor: extract validate_row"`, and `git push` — the open PR updates automatically.',
      ],
      codeExamples: [
        {
          title: 'Inspecting your PR diff before opening on GitHub',
          language: 'bash',
          code: `# Review every line your PR will change relative to main
git diff main...HEAD --stat
git diff main...HEAD
pytest -v
git push -u origin feat/csv-export`,
        },
      ],
      misconceptions: [
        {
          myth: 'If a reviewer requests changes, you have to close the PR and open a new one.',
          reality:
            'Never close and reopen! Simply commit fixes to the same branch and run `git push`—GitHub automatically appends them to the existing PR.',
        },
      ],
    },
    internals: {
      summary:
        'GitHub computes PR diffs using triple-dot `git diff base...head` (changes on `head` since its merge-base with `base`), avoiding noise from unrelated commits landed on `main`.',
      mechanismSteps: [
        { step: 1, title: 'Create Branch & Push', detail: '`origin/feat/x` is published.' },
        { step: 2, title: 'Triple-Dot Diff & CI Trigger', detail: 'GitHub computes `merge-base(main, feat/x)..feat/x` and triggers `pull_request` workflows.' },
      ],
      deepDiveNote:
        'Self-reviewing your own PR diff on GitHub before requesting reviewers catches leftover `print()` lines, unused imports, and formatting noise immediately.',
    },
    visualization: {
      id: 'git-pr-review',
      title: 'Pull Request Lifecycle & Merge Strategy Explorer',
      description:
        'Compare Merge Commit, Squash & Merge, and Rebase & Merge on a 3-commit feature branch and simulate CI + Review approval gates.',
      whatYouAreSeeing:
        'How `main` commit topology differs across GitHub’s three merge strategies.',
    },
    experiment: {
      title: 'Simulate PR Readiness & Diff Scope Linter',
      instructions:
        'Run the Python PR readiness checker to verify commit hygiene, test inclusion, and diff size thresholds.',
      runtime: 'git-sim',
      starterCode: `# SIMULATION: Automated PR checklist evaluator
pr = {
    "title": "feat: add CSV exporter with tests",
    "files_changed": ["src/exporter.py", "tests/test_exporter.py"],
    "lines_added": 95,
    "ci_passed": True,
    "has_conflict_markers": False,
}

checks = {
    "includes_tests": any("test" in f for f in pr["files_changed"]),
    "focused_size": pr["lines_added"] <= 400,
    "ci_green": pr["ci_passed"],
    "clean_merge": not pr["has_conflict_markers"],
}
print("PR Checks:", checks, "| Ready to merge?", all(checks.values()))
`,
      suggestedTweaks: ['Set `lines_added = 1200` or remove the test file to see why reviewers reject oversized/untested PRs.'],
      whyItHappens: 'Small, tested PRs keep CI green and reviews fast.',
      localGuide: {
        environmentLabel: 'Git CLI + GitHub Web UI',
        filename: 'pr_checklist.sh',
        terminalCommands: [
          'git diff main...HEAD --stat',
          'git push -u origin feat/your-branch',
        ],
        comparisonNote: 'PR creation and reviews happen on GitHub after pushing your local branch.',
      },
    },
    practice: [
      {
        id: 'git03-p1',
        kind: 'mcq',
        title: 'Updating an Open Pull Request',
        prompt: 'A teammate leaves a review comment asking for a test on your open PR. What should you do?',
        options: [
          'Delete the PR and open a brand new PR.',
          'Add the test locally, commit, and `git push` to the same branch.',
          'Edit code directly on `main` without a PR.',
          'Run `git init` again.',
        ],
        correctAnswer: 1,
        hints: ['PRs track branches dynamically.'],
        explanation: 'Pushing new commits to the PR’s branch updates the open PR and re-runs CI automatically.',
      },
      {
        id: 'git03-p2',
        kind: 'coding',
        title: 'Evaluate PR Merge Readiness',
        prompt:
          'Write `can_merge_pr(approvals: int, required_approvals: int, ci_passed: bool, has_conflicts: bool) -> bool` returning `True` only when all merge gates pass.',
        starterCode: `def can_merge_pr(approvals: int, required_approvals: int, ci_passed: bool, has_conflicts: bool) -> bool:
    # TODO: Return True iff approvals >= required, ci_passed, and not has_conflicts
    pass
`,
        pythonTestHarness: `assert can_merge_pr(1, 1, True, False) is True
assert can_merge_pr(0, 1, True, False) is False
assert can_merge_pr(2, 1, False, False) is False
assert can_merge_pr(2, 1, True, True) is False
print("ALL_TESTS_PASSED")`,
        hints: ['Combine conditions with `and`.'],
        explanation: 'Branch protection rules enforce these exact invariants before enabling the Merge button.',
        solutionCode: `def can_merge_pr(approvals: int, required_approvals: int, ci_passed: bool, has_conflicts: bool) -> bool:
    return approvals >= required_approvals and ci_passed and not has_conflicts`,
      },
    ],
    practicalApplication: {
      summary: 'Clean PRs accelerate team velocity and build engineering trust.',
      useCases: [
        { role: 'Software Engineer', scenario: 'Splits large features into reviewable PRs with clear descriptions and passing CI checks.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify PR diff mechanics and implement a PR review summary builder.',
      questions: [
        {
          id: 'git03-a1',
          kind: 'mcq',
          title: 'Squash and Merge Benefit',
          prompt: 'When is "Squash and Merge" especially useful?',
          options: [
            'When a feature branch has 12 messy WIP commits (`"fix typo"`, `"oops"`) and you want 1 clean commit on `main`.',
            'When you want to preserve every WIP commit separately on `main`.',
            'When you need to bypass `.gitignore`.',
            'When deleting a repository.',
          ],
          correctAnswer: 0,
          hints: ['Squashing collapses branch history into one clean commit on `main`.'],
          explanation: 'Squash and Merge keeps `main` clean and bisect-friendly.',
        },
      ],
      masteryChallenge: {
        id: 'git03-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: PR Scope & Risk Classifier',
        prompt:
          'Write `classify_pr(files: list[str], lines_changed: int) -> str` returning `"small"` if `lines_changed <= 150`, `"medium"` if `<= 500`, and `"split_recommended"` if `> 500`—UNLESS any file ends with `".lock"` (exclude lockfiles? No, assume `lines_changed` already excludes lockfiles, just classify cleanly AND return `"needs_tests"` if `any(f.endswith(".py") and "test" not in f for f in files)` and no file contains `"test"`). Wait: let’s keep rule crisp: if `any(f.endswith(".py") for f in files)` and NO file has `"test"` in its name, return `"needs_tests"`; otherwise classify `"small"` (`<=150`), `"medium"` (`<=500`), or `"split_recommended"`.',
        starterCode: `def classify_pr(files: list[str], lines_changed: int) -> str:
    # TODO: Return 'needs_tests' if .py files exist without any test file; else small/medium/split_recommended
    pass
`,
        pythonTestHarness: `assert classify_pr(["src/app.py"], 40) == "needs_tests"
assert classify_pr(["src/app.py", "tests/test_app.py"], 80) == "small"
assert classify_pr(["src/app.py", "tests/test_app.py"], 300) == "medium"
assert classify_pr(["src/app.py", "tests/test_app.py"], 800) == "split_recommended"
assert classify_pr(["README.md"], 20) == "small"
print("MASTERY_PASSED")`,
        hints: ['Check `has_py = any(f.endswith(".py") for f in files)` and `has_test = any("test" in f for f in files)`.'],
        explanation: 'Automated PR bots flag missing tests and oversized diffs before human reviewers spend time.',
        solutionCode: `def classify_pr(files: list[str], lines_changed: int) -> str:
    has_py = any(f.endswith(".py") for f in files)
    has_test = any("test" in f for f in files)
    if has_py and not has_test:
        return "needs_tests"
    if lines_changed <= 150:
        return "small"
    if lines_changed <= 500:
        return "medium"
    return "split_recommended"`,
      },
    },
  },

  {
    id: 'git-04-gitignore-hygiene',
    slug: 'gitignore-rules-repository-hygiene',
    courseId: 'git',
    moduleId: 'git-core',
    moduleTitle: 'Version Control & Collaboration',
    order: 4,
    week: 7,
    title: 'Git Ignore Rules and Repository Hygiene',
    shortDescription:
      'Write accurate `.gitignore` patterns, keep secrets (`.env`), build artifacts, and `.venv/` out of history, and untrack accidentally staged files.',
    estimatedMinutes: 30,
    prerequisites: ['git-01-repos-commits-branches'],
    relatedLessons: ['py-11-venv-dependencies', 'linux-05-env-packages'],
    keywords: ['.gitignore', 'git rm --cached', '.env', '__pycache__', '.venv', 'secrets', 'hygiene'],
    commands: ['git rm --cached', 'git check-ignore -v', 'git status --ignored'],
    objectives: [
      'Write `.gitignore` patterns for Python (`.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/`, `.env`).',
      'Explain why `.gitignore` only prevents UNTRACKED files from being staged (and how `git rm --cached` fixes tracked files).',
      'Keep API keys, tokens, and large binary outputs out of Git history.',
    ],
    explanation: {
      overview: [
        'Repository hygiene separates clean professional projects from cluttered repos full of `.venv/`, `__pycache__/`, `Thumbs.db`, and leaked `.env` API keys.',
        '`.gitignore` tells Git which untracked paths to ignore during `git status` and `git add .`. Common patterns: `*.pyc` (extension glob), `__pycache__/` (directory anywhere), `/.venv/` (root-only folder), `!.env.example` (negation exception!).',
        'Crucial gotcha: `.gitignore` does NOT automatically untrack a file that was ALREADY committed! To stop tracking a committed file while keeping it on disk, run `git rm --cached <file>`.',
      ],
      whyItExists:
        'Committed secrets stay in `.git` history forever (even if deleted in a later commit!), and build artifacts cause endless binary merge conflicts.',
      problemItSolves:
        'Keeps repos lightweight, cross-platform, and free of leaked credentials.',
      definitions: [
        {
          term: '`git rm --cached <file>`',
          definition:
            'Removes `<file>` from Git’s staging index (so the next commit stops tracking it) WITHOUT deleting the actual file from your disk.',
        },
        {
          term: '`git check-ignore -v <path>`',
          definition:
            'Diagnoses exactly which `.gitignore` file and line number caused `<path>` to be ignored.',
        },
      ],
      realWorldExamples: [
        'Committing `.env.example` (with placeholder `API_KEY=your_key_here`) while keeping `.env` listed in `.gitignore`.',
      ],
      codeExamples: [
        {
          title: 'Standard Python .gitignore',
          language: 'ini',
          code: `# Environments & secrets
.venv/
.env
*.pem

# Python bytecode & caches
__pycache__/
*.py[cod]
.pytest_cache/

# OS & editor clutter
.DS_Store
Thumbs.db`,
        },
      ],
      misconceptions: [
        {
          myth: 'Adding `.env` to `.gitignore` removes an already-committed `.env` from GitHub.',
          reality:
            'It stays tracked AND stays in past commits! You must run `git rm --cached .env`, commit, and **rotate/revoke the leaked secret** immediately.',
        },
      ],
    },
    internals: {
      summary:
        'Git evaluates `.gitignore` patterns bottom-up (last matching rule wins, allowing `!` negation overrides) only against untracked paths not present in `.git/index`.',
      mechanismSteps: [
        { step: 1, title: 'Index Check First', detail: 'If a path is already in `.git/index`, `.gitignore` rules are skipped for it.' },
        { step: 2, title: 'Pattern Globbing', detail: 'Matches basename or slash-anchored patterns, with `!pattern` re-including matches.' },
      ],
      deepDiveNote:
        'Never use `git add -A` blindly without running `git status` first—five seconds of inspection prevents committing gigabytes of data files or secrets.',
    },
    visualization: {
      id: 'git-hygiene',
      title: '`.gitignore` Pattern Matcher & Tracked-Index Tester',
      description:
        'Test file paths (`.venv/bin/python`, `.env`, `.env.example`, `src/__pycache__/a.pyc`) against `.gitignore` rules and toggle whether a file is already tracked in `.git/index`.',
      whatYouAreSeeing:
        'Matching rule line, negation (`!`) overrides, and why already-tracked files bypass `.gitignore`.',
    },
    experiment: {
      title: 'Simulate `.gitignore` Rule Evaluation & Secret Scanner',
      instructions:
        'Run the Python `.gitignore` matcher simulation to test wildcard rules and `!` exceptions.',
      runtime: 'git-sim',
      starterCode: `import fnmatch

def is_ignored(path: str, rules: list[str], already_tracked: bool = False) -> bool:
    if already_tracked:
        return False  # .gitignore never ignores already-tracked files!
    ignored = False
    name = path.rsplit("/", 1)[-1]
    for raw in rules:
        rule = raw.strip()
        if not rule or rule.startswith("#"):
            continue
        negate = rule.startswith("!")
        pat = rule[1:] if negate else rule
        dir_only = pat.endswith("/")
        clean_pat = pat.rstrip("/")
        matched = (
            any(part == clean_pat for part in path.split("/")[:-1]) if dir_only
            else (fnmatch.fnmatch(path, clean_pat) or fnmatch.fnmatch(name, clean_pat))
        )
        if matched:
            ignored = not negate
    return ignored

rules = [".env*", "!.env.example", "*.pyc", "__pycache__/"]
for p in [".env", ".env.example", "src/__pycache__/x.pyc", "src/main.py"]:
    print(f"{p:26} ignored={is_ignored(p, rules)}")
print(".env if already tracked -> ignored=", is_ignored(".env", rules, already_tracked=True))
`,
      suggestedTweaks: ['Add `data/*.csv` and `!data/sample.csv` and test both paths.'],
      whyItHappens:
        'Last matching rule wins (`!` overrides earlier ignores), while `already_tracked=True` bypasses ignore rules completely.',
      localGuide: {
        environmentLabel: 'Windows PowerShell or Ubuntu WSL2',
        filename: 'hygiene_check.sh',
        terminalCommands: [
          'git check-ignore -v .env __pycache__/main.cpython-314.pyc',
          'git status --ignored',
        ],
        comparisonNote: 'Simulated locally in Python; run `git check-ignore -v` in a real repo to verify.',
      },
    },
    practice: [
      {
        id: 'git04-p1',
        kind: 'mcq',
        title: 'Untracking an Accidentally Committed File',
        prompt: 'You accidentally ran `git add .env && git commit -m "wip"`. You want `.env` removed from Git tracking while keeping the file on your disk. What command should you run?',
        options: [
          'rm .env',
          'git rm --cached .env',
          'Just add `.env` to `.gitignore` and nothing else',
          'git init --force',
        ],
        correctAnswer: 1,
        hints: ['`--cached` removes from `.git/index` without deleting the working tree file.'],
        explanation: '`git rm --cached .env` untracks it without deleting your local `.env` file (and remember to rotate any exposed secret!).',
      },
      {
        id: 'git04-p2',
        kind: 'coding',
        title: 'Build a Pre-Commit Secret & Artifact Blocker',
        prompt:
          'Write `audit_staged_paths(paths: list[str]) -> list[str]` returning sorted paths that should NEVER be committed: anything matching `.env`, `.venv/`, `__pycache__/`, or ending with `.pem` or `.pyc` (allow `.env.example`).',
        starterCode: `def audit_staged_paths(paths: list[str]) -> list[str]:
    # TODO: Flag dangerous staged paths while allowing .env.example
    pass
`,
        pythonTestHarness: `staged = ["src/app.py", ".env", ".env.example", ".venv/lib/site.py", "keys/prod.pem", "src/__pycache__/a.pyc"]
assert audit_staged_paths(staged) == [".env", ".venv/lib/site.py", "keys/prod.pem", "src/__pycache__/a.pyc"]
print("ALL_TESTS_PASSED")`,
        hints: ['Skip `.env.example`, then check segment/suffix membership.'],
        explanation: 'Pre-commit hygiene checks stop accidental `.venv` or `.env` commits before they reach GitHub.',
        solutionCode: `def audit_staged_paths(paths: list[str]) -> list[str]:
    bad: list[str] = []
    for p in paths:
        name = p.rsplit("/", 1)[-1]
        if name == ".env.example":
            continue
        if (
            name == ".env"
            or ".venv/" in p
            or "__pycache__/" in p
            or p.endswith((".pem", ".pyc"))
        ):
            bad.append(p)
    return sorted(bad)`,
      },
    ],
    practicalApplication: {
      summary: 'Clean repositories clone fast, protect credentials, and stay portable across Windows and Linux.',
      useCases: [
        { role: 'Every Engineer', scenario: 'Sets up `.gitignore` as the very first commit in every new repository.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify `.gitignore` precedence rules and implement a pattern validator.',
      questions: [
        {
          id: 'git04-a1',
          kind: 'mcq',
          title: 'Negation Pattern in `.gitignore`',
          prompt: 'How do you ignore all `.csv` files in `data/` EXCEPT `data/sample.csv`?',
          options: [
            '`data/*.csv` followed by `!data/sample.csv`',
            '`!data/sample.csv` followed by `data/*.csv`',
            'Only `data/*.csv`',
            'Delete `data/sample.csv`',
          ],
          correctAnswer: 0,
          hints: ['Remember: last matching pattern wins!'],
          explanation: 'Ignore broadly first (`data/*.csv`), then add the negation exception (`!data/sample.csv`) afterward.',
        },
      ],
      masteryChallenge: {
        id: 'git04-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Repository Hygiene Checker',
        prompt:
          'Write `check_gitignore_completeness(gitignore_text: str) -> list[str]` checking that a Python repo’s `.gitignore` contains all 4 essentials: `".venv/"`, `"__pycache__/"`, `".env"`, and `".pytest_cache/"` (ignoring `#` comment lines). Return sorted list of missing rules.',
        starterCode: `def check_gitignore_completeness(gitignore_text: str) -> list[str]:
    # TODO: Return sorted list of missing essential Python .gitignore entries
    pass
`,
        pythonTestHarness: `assert check_gitignore_completeness(".venv/\\n__pycache__/\\n.env\\n.pytest_cache/\\n") == []
assert check_gitignore_completeness("# .venv/\\n.env\\n") == [".pytest_cache/", ".venv/", "__pycache__/"]
print("MASTERY_PASSED")`,
        hints: ['Collect non-empty, non-comment stripped lines into a `set`.'],
        explanation: 'Validating `.gitignore` templates ensures every new project starts with clean defaults.',
        solutionCode: `def check_gitignore_completeness(gitignore_text: str) -> list[str]:
    entries = {
        line.strip()
        for line in gitignore_text.splitlines()
        if line.strip() and not line.strip().startswith("#")
    }
    required = [".venv/", "__pycache__/", ".env", ".pytest_cache/"]
    return sorted(req for req in required if req not in entries)`,
      },
    },
  },

  {
    id: 'git-05-github-actions',
    slug: 'github-actions-basics',
    courseId: 'git',
    moduleId: 'git-core',
    moduleTitle: 'Version Control & Collaboration',
    order: 5,
    week: 7,
    title: 'GitHub Actions Basics',
    shortDescription:
      'Automate `pytest` and linting on every push and Pull Request using `.github/workflows/ci.yml`, triggers, runners, and steps.',
    estimatedMinutes: 35,
    prerequisites: ['git-03-pull-requests-reviews', 'py-12-typing-pytest'],
    relatedLessons: ['py-12-typing-pytest', 'linux-05-env-packages'],
    keywords: ['GitHub Actions', 'CI', 'workflow', 'YAML', 'on: push', 'pull_request', 'runs-on', 'steps'],
    commands: ['actions/checkout@v4', 'actions/setup-python@v5', 'pytest -v'],
    objectives: [
      'Read and author a `.github/workflows/ci.yml` file with `on`, `jobs`, `runs-on`, and `steps`.',
      'Explain what happens on an ephemeral `ubuntu-latest` runner when a PR opens.',
      'Fail builds automatically on non-zero exit codes from `pytest` or linters.',
    ],
    explanation: {
      overview: [
        'Continuous Integration (CI) runs your automated tests on a clean, fresh cloud machine every time code is pushed or a Pull Request is opened—catching "worked on my laptop because I forgot to commit a file" bugs instantly.',
        'GitHub Actions looks for YAML files in `.github/workflows/`. Each workflow defines **triggers** (`on: [push, pull_request]`), **jobs** running on fresh VMs (`runs-on: ubuntu-latest`), and sequential **steps** (`actions/checkout`, `actions/setup-python`, `pip install`, `pytest`).',
        'If any shell command in a step exits with a non-zero exit code (like a failing `pytest` assertion), the job stops and marks the PR check red (`X`).',
      ],
      whyItExists:
        'Humans forget to run tests before pushing; CI enforces a consistent, clean-room verification gate.',
      problemItSolves:
        'Prevents broken code from silently landing on `main`.',
      definitions: [
        {
          term: 'Runner (`ubuntu-latest`)',
          definition:
            'An ephemeral virtual machine spun up freshly for each job and destroyed afterward—guaranteeing no leftover local state.',
        },
        {
          term: 'Exit Code (`0` vs non-zero)',
          definition:
            'Unix convention where `0` means success and any non-zero code (`1`, `2`) signals failure to GitHub Actions.',
        },
      ],
      realWorldExamples: [
        'Milestone 8 of your Personal Data Collector uses a workflow running `pytest -v` on `ubuntu-latest` with Python 3.14.',
      ],
      codeExamples: [
        {
          title: '.github/workflows/ci.yml for a Python 3.14 project',
          language: 'yaml',
          code: `name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.14"
      - run: python -m pip install -r requirements.txt
      - run: pytest -v`,
        },
      ],
      misconceptions: [
        {
          myth: 'GitHub Actions runners already have your repository files and packages pre-installed.',
          reality:
            'Runners start completely empty! You MUST include `actions/checkout@v4` to clone your repo and `pip install` to install dependencies.',
        },
      ],
    },
    internals: {
      summary:
        'GitHub dispatches each job to a fresh VM, clones only the commit SHA being tested, executes steps sequentially via bash, and halts on the first non-zero exit code.',
      mechanismSteps: [
        { step: 1, title: 'Webhook Trigger', detail: 'Push or PR event matches `.github/workflows/*.yml`.' },
        { step: 2, title: 'VM Provision & Checkout', detail: 'Fresh `ubuntu-latest` VM boots and `actions/checkout` fetches the commit.' },
        { step: 3, title: 'Step Exit Code Evaluation', detail: 'Each `run:` step runs; exit code != 0 aborts remaining steps and reports failure back to the PR.' },
      ],
      deepDiveNote:
        'Always test YAML indentation carefully—YAML uses spaces (never tabs), and a 2-space indentation typo changes step hierarchy.',
    },
    visualization: {
      id: 'git-actions',
      title: 'GitHub Actions CI Pipeline Simulator',
      description:
        'Trigger a simulated push/PR event and watch an `ubuntu-latest` runner step through `checkout -> setup-python -> pip install -> pytest`, toggling failures to see exit-code short-circuiting.',
      whatYouAreSeeing:
        'Step-by-step CI runner execution timeline, exit codes, and PR status check badge.',
    },
    experiment: {
      title: 'Simulate a CI Runner Step Executor in Python',
      instructions:
        'Run the simulated CI runner to observe how a non-zero exit code halts subsequent steps.',
      runtime: 'git-sim',
      starterCode: `# SIMULATION: GitHub Actions job step runner
steps = [
    {"name": "actions/checkout@v4", "exit_code": 0},
    {"name": "setup-python 3.14", "exit_code": 0},
    {"name": "pip install -r requirements.txt", "exit_code": 0},
    {"name": "pytest -v", "exit_code": 1},  # simulate a failing unit test!
    {"name": "build release artifact", "exit_code": 0},
]

job_status = "success"
for step in steps:
    if job_status != "success":
        print(f"SKIPPED: {step['name']}")
        continue
    print(f"RUN: {step['name']} -> exit {step['exit_code']}")
    if step["exit_code"] != 0:
        job_status = "failure"

print("Final CI status:", job_status)
`,
      suggestedTweaks: ['Change `pytest -v` `exit_code` to `0` and observe `build release artifact` execute.'],
      whyItHappens:
        'CI stops immediately when a test step returns non-zero (`1`) so broken artifacts are never published.',
      localGuide: {
        environmentLabel: 'Local Repo + GitHub',
        filename: '.github/workflows/ci.yml',
        terminalCommands: [
          'mkdir -p .github/workflows',
          'pytest -v   # always verify locally before pushing!',
        ],
        comparisonNote: 'Workflows execute on GitHub-hosted runners once pushed to `.github/workflows/`.',
      },
    },
    practice: [
      {
        id: 'git05-p1',
        kind: 'mcq',
        title: 'First Step in Any GitHub Actions Job',
        prompt: 'Why does almost every GitHub Actions job start with `- uses: actions/checkout@v4`?',
        options: [
          'It installs Python 3.14.',
          'Fresh runners start empty—`checkout` clones your repository files onto the runner.',
          'It pushes changes back to `main`.',
          'It deletes `.gitignore`.',
        ],
        correctAnswer: 1,
        hints: ['Without `checkout`, `pytest` cannot find your code!'],
        explanation: 'Runners start empty; `actions/checkout` downloads the tested commit.',
      },
      {
        id: 'git05-p2',
        kind: 'coding',
        title: 'Simulate Job Step Runner with Exit Codes',
        prompt:
          'Write `run_ci_steps(steps: list[tuple[str, int]]) -> tuple[str, list[str]]` where each tuple is `(step_name, exit_code)`. Execute in order, stop immediately after the first step with `exit_code != 0`, and return `("passed" | "failed", executed_step_names)`.',
        starterCode: `def run_ci_steps(steps: list[tuple[str, int]]) -> tuple[str, list[str]]:
    # TODO: Execute until first non-zero exit_code
    pass
`,
        pythonTestHarness: `assert run_ci_steps([("checkout", 0), ("pytest", 0)]) == ("passed", ["checkout", "pytest"])
assert run_ci_steps([("checkout", 0), ("pytest", 1), ("deploy", 0)]) == ("failed", ["checkout", "pytest"])
print("ALL_TESTS_PASSED")`,
        hints: ['Append `name` before checking `if code != 0: return "failed", ran`.'],
        explanation: 'Fail-fast step execution saves runner minutes and prevents deploying untested builds.',
        solutionCode: `def run_ci_steps(steps: list[tuple[str, int]]) -> tuple[str, list[str]]:
    ran: list[str] = []
    for name, code in steps:
        ran.append(name)
        if code != 0:
            return "failed", ran
    return "passed", ran`,
      },
    ],
    practicalApplication: {
      summary: 'CI workflows turn every Pull Request into an automatically verified release candidate.',
      useCases: [
        { role: 'Software / Platform Engineer', scenario: 'Configures `ci.yml` to run `pytest` and linters on every PR before merging.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify CI runner isolation and implement a workflow validator.',
      questions: [
        {
          id: 'git05-a1',
          kind: 'mcq',
          title: 'How CI Detects Test Failure',
          prompt: 'How does GitHub Actions know whether `pytest` passed or failed?',
          options: [
            'It parses English words from stdout.',
            'It inspects the process exit code (`0` = pass, non-zero = fail).',
            'It checks `.gitignore`.',
            'It emails the author to ask.',
          ],
          correctAnswer: 1,
          hints: ['Every Unix command returns an integer exit code to its parent process.'],
          explanation: 'Exit code `0` signals success; any non-zero exit code fails the step.',
        },
      ],
      masteryChallenge: {
        id: 'git05-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Workflow Trigger & Checkout Linter',
        prompt:
          'Write `audit_workflow(workflow: dict) -> list[str]` given a parsed workflow dict `{"on": [...], "jobs": {name: {"runs-on": str, "steps": [{"uses": ..., "run": ...}]}}}`. Return sorted warning strings if: `"on"` is missing/empty (`"missing_trigger"`), any job lacks `"runs-on"` (`"missing_runner"`), or any job’s steps lack an `"actions/checkout"` `uses` entry (`"missing_checkout"`).',
        starterCode: `def audit_workflow(workflow: dict) -> list[str]:
    # TODO: Validate triggers, runs-on, and actions/checkout presence
    pass
`,
        pythonTestHarness: `good = {"on": ["push"], "jobs": {"test": {"runs-on": "ubuntu-latest", "steps": [{"uses": "actions/checkout@v4"}, {"run": "pytest"}]}}}
assert audit_workflow(good) == []
bad = {"on": [], "jobs": {"test": {"steps": [{"run": "pytest"}]}}}
assert audit_workflow(bad) == ["missing_checkout", "missing_runner", "missing_trigger"]
print("MASTERY_PASSED")`,
        hints: ['Collect warnings in a `set[str]` and return `sorted(warnings)`.'],
        explanation: 'Static workflow audits catch forgotten checkouts or missing runners before pushing broken YAML.',
        solutionCode: `def audit_workflow(workflow: dict) -> list[str]:
    warnings: set[str] = set()
    if not workflow.get("on"):
        warnings.add("missing_trigger")
    jobs = workflow.get("jobs", {})
    for job in jobs.values():
        if not job.get("runs-on"):
            warnings.add("missing_runner")
        steps = job.get("steps", [])
        if not any(str(s.get("uses", "")).startswith("actions/checkout") for s in steps):
            warnings.add("missing_checkout")
    return sorted(warnings)`,
      },
    },
  },
];
