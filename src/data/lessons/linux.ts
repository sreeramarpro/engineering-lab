import { Lesson } from '@/types/curriculum';

export const LINUX_LESSONS: Lesson[] = [
  {
    id: 'linux-01-wsl2-ubuntu',
    slug: 'install-ubuntu-wsl2',
    courseId: 'linux',
    moduleId: 'linux-core',
    moduleTitle: 'Linux & Shell Engineering',
    order: 1,
    week: 1,
    title: 'Install and Use Ubuntu through WSL2',
    shortDescription:
      'Run a genuine Ubuntu Linux kernel alongside Windows using WSL2, understand the Windows/Linux filesystem boundary, and connect VS Code cleanly.',
    estimatedMinutes: 30,
    prerequisites: [],
    relatedLessons: ['linux-02-filesystem-navigation', 'cs-06-memory-cpu-storage'],
    keywords: ['WSL2', 'Ubuntu', 'Windows', 'kernel', 'ext4', 'mnt/c', 'bash', 'VS Code'],
    commands: ['wsl --install', 'wsl --list --verbose', 'wsl --shutdown', 'uname -a', 'code .'],
    objectives: [
      'Install Ubuntu on WSL2 from Windows PowerShell and verify WSL version 2.',
      'Explain how WSL2 differs from WSL1 and traditional heavy virtual machines.',
      'Know where to store projects (`~/projects` inside Linux ext4 vs `/mnt/c/...`) for fast I/O and proper Linux permissions.',
      'Open WSL2 folders directly inside Windows VS Code via `code .`.',
    ],
    explanation: {
      overview: [
        'Almost all cloud servers, containers, and CI/CD runners run Linux. Instead of dual-booting or fighting Windows-only quirks, WSL2 lets you run a real Linux kernel and full Ubuntu distribution directly inside Windows.',
        'WSL2 runs a lightweight, Microsoft-maintained Linux kernel inside a thin Hyper-V utility VM with a real `ext4` virtual disk (`ext4.vhdx`), giving near-native system call compatibility.',
        'When working in WSL2, always keep Linux codebases inside your Ubuntu home directory (`~/projects/...`), NOT under `/mnt/c/Users/...`. Crossing the 9P filesystem bridge into Windows NTFS slows down `git`, `pytest`, and `npm` dramatically and breaks POSIX file permissions.',
      ],
      whyItExists:
        'Windows developers need authentic POSIX tools (`bash`, `grep`, `systemd`, `ssh`, Docker, Linux permissions) without abandoning their Windows desktop.',
      problemItSolves:
        'Bridges Windows workstations and Linux production servers cleanly on one machine.',
      definitions: [
        {
          term: 'WSL2 (Windows Subsystem for Linux 2)',
          definition:
            'A real Linux kernel running in a lightweight managed VM with full ELF binary support and an `ext4` filesystem.',
        },
        {
          term: '9P Bridge (`/mnt/c`)',
          definition:
            'The mount point exposing your Windows `C:\\` drive inside Ubuntu. Useful for copying files, bad for running heavy builds.',
        },
      ],
      realWorldExamples: [
        'Opening Ubuntu terminal, cloning a repository into `~/src/collector`, and typing `code .` launches Windows VS Code connected via Remote-WSL so integrated terminals, linters, and `pytest` run inside Ubuntu.',
      ],
      codeExamples: [
        {
          title: 'Setup and verification commands (PowerShell -> Ubuntu)',
          language: 'bash',
          code: `# 1. Run in Windows PowerShell (Administrator)
wsl --install -d Ubuntu
wsl --list --verbose

# 2. Inside Ubuntu terminal after creating your Linux username/password:
uname -a
lsb_release -a
mkdir -p ~/projects && cd ~/projects
code .`,
        },
      ],
      commandExamples: [
        {
          command: 'wsl --list --verbose',
          summary: 'Lists installed Linux distros, their current state (Running/Stopped), and WSL version (must be 2).',
          parts: [
            { token: 'wsl', meaning: 'Windows Subsystem for Linux CLI host tool' },
            { token: '--list', meaning: 'Enumerate installed distributions' },
            { token: '--verbose', meaning: 'Show State and VERSION (1 or 2)' },
          ],
          sampleOutput: `  NAME      STATE           VERSION\n* Ubuntu    Running         2`,
        },
      ],
      misconceptions: [
        {
          myth: 'WSL2 is just a Windows terminal skin like Git Bash.',
          reality:
            'Git Bash emulates a subset of POSIX tools on top of Win32. WSL2 runs a real Linux kernel (`uname -r` shows `microsoft-standard-WSL2`) and genuine Ubuntu ELF binaries.',
        },
      ],
    },
    internals: {
      summary:
        'Windows hosts a lightweight Hyper-V VM booting a Linux kernel and mounting an `ext4.vhdx` virtual disk, while sharing localhost ports and launching GUI/VS Code bridges seamlessly.',
      mechanismSteps: [
        { step: 1, title: 'Hyper-V Lightweight VM', detail: 'Boots a tuned Linux kernel in ~1 second using dynamic memory allocation.' },
        { step: 2, title: 'Native `ext4` Rootfs', detail: 'Linux files live in `ext4.vhdx` inside `%LOCALAPPDATA%\\Packages\\...`, supporting real inodes and `chmod`.' },
        { step: 3, title: 'Localhost Forwarding & Interop', detail: 'Listening on `127.0.0.1:8000` inside WSL2 is reachable from Windows Edge/Chrome automatically.' },
      ],
      deepDiveNote:
        'If WSL2 ever consumes too much RAM or needs a clean restart, run `wsl --shutdown` in PowerShell; it shuts down the utility VM cleanly in seconds.',
    },
    visualization: {
      id: 'linux-wsl-bridge',
      title: 'Windows <-> WSL2 Architecture & Path Translator',
      description:
        'Compare storing projects on `/mnt/c/Users/...` (NTFS over 9P bridge) vs `~/projects/...` (native Linux `ext4`), and translate paths between Windows and WSL2.',
      whatYouAreSeeing:
        'System boundary between Win32/NTFS and the WSL2 Linux kernel + `ext4` disk.',
    },
    experiment: {
      title: 'Simulate WSL2 Path Translation & Performance Diagnostics',
      instructions:
        'Note: Browser sandbox cannot access your real Windows/WSL2 OS. Use this simulation to practice converting Windows <-> WSL2 paths and verifying project placement rules, then run the real WSL2 commands in PowerShell.',
      runtime: 'wsl-local',
      starterCode: `# SIMULATION (Browser Python): Practice Windows <-> WSL2 path mapping rules
def windows_to_wsl(win_path: str) -> str:
    cleaned = win_path.strip().replace("\\\\", "/")
    if len(cleaned) >= 2 and cleaned[1] == ":":
        drive = cleaned[0].lower()
        rest = cleaned[2:].lstrip("/")
        return f"/mnt/{drive}/{rest}"
    return cleaned

for p in [r"C:\\Users\\ayith\\Desktop\\learning", r"D:\\data\\events.csv"]:
    wsl_p = windows_to_wsl(p)
    warning = "SLOW 9P BRIDGE (/mnt) - prefer ~/projects for builds!" if wsl_p.startswith("/mnt/") else "FAST ext4"
    print(f"{p}  -->  {wsl_p}  [{warning}]")
`,
      suggestedTweaks: [
        'Add a `wsl_to_windows(wsl_path)` helper that converts `/mnt/c/foo` back to `C:\\foo`.',
      ],
      whyItHappens:
        'Windows drives are mounted under `/mnt/<drive_letter>/`, whereas native Linux directories like `/home/<user>` live directly on the virtual `ext4` disk.',
      localGuide: {
        environmentLabel: 'Windows PowerShell -> Ubuntu WSL2',
        filename: 'wsl_check.sh',
        terminalCommands: [
          'wsl -l -v',
          'wsl -d Ubuntu',
          'uname -a && df -h ~',
        ],
        comparisonNote: 'Execute `wsl -l -v` in your real Windows PowerShell to confirm Ubuntu is on VERSION 2.',
      },
    },
    practice: [
      {
        id: 'lin01-p1',
        kind: 'mcq',
        title: 'Optimal Project Location in WSL2',
        prompt: 'Where should you clone a Python/Git project when working inside Ubuntu WSL2 for fastest `pytest` and `git` performance?',
        options: [
          '/mnt/c/Users/you/Desktop/repo',
          '~/projects/repo (inside Linux ext4)',
          'C:\\Windows\\System32\\repo',
          '/tmp/repo (wiped on reboot)',
        ],
        correctAnswer: 1,
        hints: ['`/mnt/c` crosses the 9P filesystem bridge to NTFS; `/tmp` is temporary.'],
        explanation: '`~/projects/repo` stays on native Linux `ext4`, giving full speed and accurate POSIX permissions.',
      },
      {
        id: 'lin01-p2',
        kind: 'coding',
        title: 'Convert Windows Paths to WSL2 Mount Paths',
        prompt:
          'Write `to_wsl_path(win_path: str) -> str` converting Windows paths like `"C:\\\\Users\\\\dev\\\\app.py"` to `"/mnt/c/Users/dev/app.py"`. Handle lowercase/uppercase drive letters.',
        starterCode: `def to_wsl_path(win_path: str) -> str:
    # TODO: Convert 'X:\\dir\\file' -> '/mnt/x/dir/file'
    pass
`,
        pythonTestHarness: `assert to_wsl_path("C:\\\\Users\\\\dev\\\\app.py") == "/mnt/c/Users/dev/app.py"
assert to_wsl_path("D:\\\\Data") == "/mnt/d/Data"
print("ALL_TESTS_PASSED")`,
        hints: ['Replace `\\` with `/`, extract `drive = path[0].lower()`, and format `/mnt/{drive}/{rest}`.'],
        explanation: 'Understanding `/mnt/<drive>` mapping avoids confusion when sharing files between Windows Explorer and Ubuntu.',
        solutionCode: `def to_wsl_path(win_path: str) -> str:
    norm = win_path.replace("\\\\", "/")
    drive = norm[0].lower()
    rest = norm[2:].lstrip("/")
    return f"/mnt/{drive}/{rest}"`,
      },
    ],
    practicalApplication: {
      summary: 'WSL2 lets Windows engineers build and test software in the exact Linux environment used by cloud servers.',
      useCases: [
        { role: 'Cloud / Backend Engineer', scenario: 'Runs `ubuntu` + `VS Code Remote - WSL` so local Python, bash scripts, and Docker behave identically to AWS/GCP Linux VMs.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify WSL2 fundamentals and complete the path audit helper.',
      questions: [
        {
          id: 'lin01-a1',
          kind: 'mcq',
          title: 'Checking WSL Version',
          prompt: 'Which Windows PowerShell command displays installed Linux distributions along with whether they use WSL 1 or WSL 2?',
          options: ['wsl --help', 'wsl --list --verbose', 'ubuntu --version', 'ls -la /mnt'],
          correctAnswer: 1,
          hints: ['Use `--verbose` (`-v`) alongside `--list` (`-l`).'],
          explanation: '`wsl --list --verbose` (or `wsl -l -v`) prints Name, State, and Version.',
        },
      ],
      masteryChallenge: {
        id: 'lin01-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: WSL2 Workspace Path Auditor',
        prompt:
          'Write `audit_wsl_paths(paths: list[str]) -> dict[str, list[str]]` classifying Linux paths into `"native_ext4"` (starts with `/home/` or `~/`) and `"windows_bridge"` (starts with `/mnt/`). Ignore any other paths.',
        starterCode: `def audit_wsl_paths(paths: list[str]) -> dict[str, list[str]]:
    # TODO: Return {"native_ext4": [...], "windows_bridge": [...]}
    pass
`,
        pythonTestHarness: `out = audit_wsl_paths(["/home/alex/app", "~/notes", "/mnt/c/Users/alex", "/etc/hosts"])
assert out == {"native_ext4": ["/home/alex/app", "~/notes"], "windows_bridge": ["/mnt/c/Users/alex"]}, out
print("MASTERY_PASSED")`,
        hints: ['Check `p.startswith(("/home/", "~/"))` vs `p.startswith("/mnt/")`.'],
        explanation: 'Auditing workspace locations catches slow `/mnt/c` paths early.',
        solutionCode: `def audit_wsl_paths(paths: list[str]) -> dict[str, list[str]]:
    res: dict[str, list[str]] = {"native_ext4": [], "windows_bridge": []}
    for p in paths:
        if p.startswith(("/home/", "~/")):
            res["native_ext4"].append(p)
        elif p.startswith("/mnt/"):
            res["windows_bridge"].append(p)
    return res`,
      },
    },
  },

  {
    id: 'linux-02-filesystem-navigation',
    slug: 'filesystem-navigation-manipulation',
    courseId: 'linux',
    moduleId: 'linux-core',
    moduleTitle: 'Linux & Shell Engineering',
    order: 2,
    week: 2,
    title: 'Filesystem Navigation and File Manipulation',
    shortDescription:
      'Navigate the unified Linux directory tree (`/`), distinguish absolute vs relative paths, inspect files (`ls`, `cat`, `head`, `tail`), and manage files safely (`mkdir`, `cp`, `mv`, `rm`).',
    estimatedMinutes: 35,
    prerequisites: ['linux-01-wsl2-ubuntu'],
    relatedLessons: ['py-07-file-handling', 'linux-03-users-permissions'],
    keywords: ['pwd', 'ls', 'cd', 'mkdir', 'cp', 'mv', 'rm', 'cat', 'head', 'tail', 'inode', 'symlink'],
    commands: ['pwd', 'ls -la', 'cd', 'mkdir -p', 'cp -r', 'mv', 'rm -i', 'ln -s', 'head -n 20', 'tail -f'],
    objectives: [
      'Explain the single-root Linux tree (`/`, `/home`, `/etc`, `/var/log`, `/tmp`, `/usr/bin`) vs Windows drive letters.',
      'Use `pwd`, `cd`, `ls -la`, `.`, `..`, and `~` fluently.',
      'Create, copy, move, rename, and inspect files safely without accidental destructive `rm -rf` mistakes.',
    ],
    explanation: {
      overview: [
        'Unlike Windows (`C:\\`, `D:\\`), Linux presents a **single unified directory tree** rooted at `/`. Everything—disks, USB drives, virtual filesystems, even hardware devices (`/dev/null`)—is mounted somewhere inside `/`.',
        'Key standard directories (FHS): `/home/<user>` (your files), `/etc` (system config files), `/var/log` (application & system logs), `/tmp` (temporary scratch files), `/usr/bin` (user executables).',
        'Master the core navigation & inspection loop: `pwd` (where am I?), `ls -la` (what is here, including dotfiles?), `cd <dir>` (move), `mkdir -p a/b/c` (create nested dirs), `cp`/`mv`/`rm`, and `head`/`tail`/`less` to read large files without dumping 100,000 lines to your terminal.',
      ],
      whyItExists:
        'Servers rarely have a GUI file explorer; SSH sessions give you only a terminal to inspect configs, logs, and deployments.',
      problemItSolves:
        'Enables fast, scriptable inspection and manipulation of thousands of files.',
      definitions: [
        {
          term: 'Absolute vs Relative Path',
          definition:
            'Absolute paths start at `/` (e.g. `/etc/nginx/nginx.conf`); relative paths resolve from your current working directory (`./data/out.csv` or `../shared`).',
        },
        {
          term: 'Symbolic Link (`ln -s target link`)',
          definition:
            'A tiny shortcut file pointing by path string to another file or directory (used heavily by `.venv/bin/python` and nginx configs).',
        },
      ],
      realWorldExamples: [
        'Tailing live logs during deployment with `tail -f /var/log/app.log`.',
        'Creating nested output folders safely in automation scripts with `mkdir -p build/reports`.',
      ],
      codeExamples: [
        {
          title: 'Essential filesystem navigation and file commands',
          language: 'bash',
          code: `pwd                     # Print current working directory
ls -lhA                 # List all files (except . and ..) with human-readable sizes
mkdir -p lab/raw lab/out
cp lab/raw/data.csv lab/out/data_backup.csv
mv lab/out/data_backup.csv lab/out/events.csv
head -n 5 lab/out/events.csv
tail -n 10 /var/log/syslog`,
        },
      ],
      commandExamples: [
        {
          command: 'ls -la /var/log',
          summary: 'Long-listing of `/var/log` showing permissions, link count, owner, group, byte size, timestamp, and hidden dotfiles.',
          parts: [
            { token: 'ls', meaning: 'List directory contents' },
            { token: '-l', meaning: 'Long format (permissions, owner, size, modified date)' },
            { token: '-a', meaning: 'Include hidden entries starting with `.` (like `.gitignore`)' },
            { token: '/var/log', meaning: 'Target absolute path' },
          ],
        },
        {
          command: 'mkdir -p projects/collector/src',
          summary: 'Creates nested directories in one shot without erroring if parent folders already exist.',
          parts: [
            { token: 'mkdir', meaning: 'Make directory' },
            { token: '-p', meaning: 'Create missing parent directories and succeed if already present' },
          ],
        },
      ],
      misconceptions: [
        {
          myth: '`rm file.txt` moves the file to a Trash / Recycle Bin.',
          reality:
            '`rm` unlinks the directory entry immediately and permanently! Always double-check globs (`ls *.log` BEFORE `rm *.log`) and never run `rm -rf` carelessly.',
        },
      ],
    },
    internals: {
      summary:
        'Directories in Linux are special files mapping `filename -> inode number`. `mv` within the same filesystem simply updates the directory entry pointer without copying file data blocks!',
      mechanismSteps: [
        { step: 1, title: 'Directory Lookup', detail: 'Kernel walks `/` -> `home` -> `user` -> `file.txt` using each directory’s name-to-inode table.' },
        { step: 2, title: 'Inode Metadata', detail: 'The inode stores mode/permissions, UID/GID, size, timestamps, and pointers to disk blocks (NOT the filename).' },
      ],
      deepDiveNote:
        'Why are files starting with `.` (like `.env` or `.gitignore`) "hidden" in `ls`? It was originally an accidental convention to skip `.` and `..` in early Unix `ls`, which became the standard for config dotfiles.',
    },
    visualization: {
      id: 'linux-filesystem',
      title: 'Interactive Linux Filesystem Tree & Path Explorer',
      description:
        'Click directories in the simulated Linux tree (`/`, `/home/student`, `/etc`, `/var/log`) and run simulated `cd`, `ls -la`, `mkdir -p`, and `pwd` commands.',
      whatYouAreSeeing:
        'Simulated POSIX directory tree with inodes, dotfile visibility, and current working directory cursor.',
    },
    experiment: {
      title: 'Simulated Shell Navigation & Real WSL2 Practice',
      instructions:
        'Note: This Python snippet simulates POSIX path resolution in the browser. After running it, execute the `localGuide` commands inside your real Ubuntu WSL2 terminal.',
      runtime: 'wsl-local',
      starterCode: `# SIMULATION: POSIX path resolution (posixpath works identically on Windows/Browser)
import posixpath

cwd = "/home/student/projects"
targets = ["..", "../notes/linux.md", "/etc/hosts", "./collector/./main.py"]

for t in targets:
    resolved = posixpath.normpath(posixpath.join(cwd, t))
    print(f"cwd={cwd}  cd/open '{t}'  -->  {resolved}")
`,
      suggestedTweaks: [
        'Test resolving `../../../var/log` from `/home/student/projects`.',
      ],
      whyItHappens:
        'Relative paths join onto `cwd` and collapse `.` (current dir) and `..` (parent dir); leading `/` discards `cwd` and resolves from root `/`.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 Terminal',
        filename: 'filesystem_drill.sh',
        terminalCommands: [
          'mkdir -p ~/lab-fs/raw ~/lab-fs/clean',
          'cd ~/lab-fs && pwd',
          'touch raw/.hidden raw/notes.txt',
          'ls -la raw',
        ],
        comparisonNote: 'Run these commands in your real Ubuntu WSL2 terminal to create and inspect real ext4 files.',
      },
    },
    practice: [
      {
        id: 'lin02-p1',
        kind: 'mcq',
        title: 'Inspecting Large Log Files Safely',
        prompt: 'You want to watch the last 20 lines of `/var/log/app.log` and keep watching new lines as they arrive. Which command should you run?',
        options: ['cat /var/log/app.log', 'tail -n 20 -f /var/log/app.log', 'rm -rf /var/log/app.log', 'mkdir -p /var/log/app.log'],
        correctAnswer: 1,
        hints: ['`-n 20` sets line count; `-f` follows appended lines.'],
        explanation: '`tail -n 20 -f` prints the final 20 lines and streams new lines live.',
      },
      {
        id: 'lin02-p2',
        kind: 'coding',
        title: 'Resolve POSIX Relative Paths',
        prompt:
          'Write `resolve_cd(cwd: str, target: str) -> str` using `posixpath` so `resolve_cd("/home/user/app", "../data")` returns `"/home/user/data"` and `resolve_cd("/home/user", "/etc")` returns `"/etc"`.',
        starterCode: `import posixpath

def resolve_cd(cwd: str, target: str) -> str:
    # TODO: Handle empty target -> cwd, else join + normpath
    pass
`,
        pythonTestHarness: `assert resolve_cd("/home/user/app", "../data") == "/home/user/data"
assert resolve_cd("/home/user", "/etc/nginx") == "/etc/nginx"
assert resolve_cd("/home/user", ".") == "/home/user"
print("ALL_TESTS_PASSED")`,
        hints: ['`posixpath.normpath(posixpath.join(cwd, target))` handles both absolute and relative targets.'],
        explanation: '`posixpath.join` resets to root automatically whenever `target` begins with `/`.',
        solutionCode: `import posixpath

def resolve_cd(cwd: str, target: str) -> str:
    if not target:
        return cwd
    return posixpath.normpath(posixpath.join(cwd, target))`,
      },
    ],
    practicalApplication: {
      summary: 'Navigating Linux servers fluently lets you debug deployments and inspect logs in seconds.',
      useCases: [
        { role: 'Backend / SRE Engineer', scenario: 'Inspects `/etc/` configs and tails `/var/log/` files during production incidents.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify filesystem command knowledge and implement the hidden-file filter.',
      questions: [
        {
          id: 'lin02-a1',
          kind: 'mcq',
          title: 'Seeing Dotfiles',
          prompt: 'Which flag makes `ls` include hidden files like `.gitignore` and `.env`?',
          options: ['ls -l', 'ls -a', 'ls -h', 'ls -r'],
          correctAnswer: 1,
          hints: ['`-a` stands for all.'],
          explanation: '`ls -a` (or `ls -la`) shows dot-prefixed entries.',
        },
      ],
      masteryChallenge: {
        id: 'lin02-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Simulated `ls` Formatter',
        prompt:
          'Write `sim_ls(entries: list[str], show_all: bool = False) -> list[str]` that takes filenames in a directory, excludes names starting with `"."` unless `show_all=True`, and returns them sorted alphabetically.',
        starterCode: `def sim_ls(entries: list[str], show_all: bool = False) -> list[str]:
    # TODO: Filter dotfiles when show_all is False, then return sorted list
    pass
`,
        pythonTestHarness: `files = [".env", "README.md", ".gitignore", "app.py"]
assert sim_ls(files) == ["README.md", "app.py"]
assert sim_ls(files, show_all=True) == [".env", ".gitignore", "README.md", "app.py"]
print("MASTERY_PASSED")`,
        hints: ['Filter `[e for e in entries if show_all or not e.startswith(".")]` and pass to `sorted(...)`.'],
        explanation: 'Understanding dotfile filtering clarifies why `.env` or `.git` stay hidden from plain `ls` output.',
        solutionCode: `def sim_ls(entries: list[str], show_all: bool = False) -> list[str]:
    visible = [e for e in entries if show_all or not e.startswith(".")]
    return sorted(visible)`,
      },
    },
  },

  {
    id: 'linux-03-users-permissions',
    slug: 'users-groups-permissions-ownership',
    courseId: 'linux',
    moduleId: 'linux-core',
    moduleTitle: 'Linux & Shell Engineering',
    order: 3,
    week: 3,
    title: 'Users, Groups, Permissions and Ownership',
    shortDescription:
      'Decode `drwxr-xr-x`, read/write/execute bits for files vs directories, `chmod` octal/symbolic modes, `chown`, and `sudo` least privilege.',
    estimatedMinutes: 40,
    prerequisites: ['linux-02-filesystem-navigation'],
    relatedLessons: ['linux-04-processes-systemd', 'git-04-gitignore-hygiene'],
    keywords: ['chmod', 'chown', 'sudo', 'rwx', 'octal', '755', '644', '600', 'UID', 'GID'],
    commands: ['id', 'whoami', 'chmod 755', 'chmod +x', 'chown user:group', 'sudo'],
    objectives: [
      'Read any 10-character permission string (`-rw-r--r--`, `drwxr-x---`) effortlessly.',
      'Convert between symbolic (`rwxr-xr--`) and octal (`754`) permission modes.',
      'Explain why execute (`x`) means "run as program" on a file, but "enter/traverse (`cd`)" on a directory.',
      'Apply least privilege (e.g., `chmod 600 ~/.ssh/id_ed25519` rather than `chmod 777`).',
    ],
    explanation: {
      overview: [
        'Linux is a multi-user operating system from the ground up. Every file has an **owner user** and an **owner group**, and every process runs as a user ID (UID).',
        'Permissions are split into three triads: **User/Owner (u)**, **Group (g)**, and **Others (o)**. Each triad has three bits: **Read (r=4)**, **Write (w=2)**, and **Execute (x=1)**.',
        'Summing those weights produces familiar octal numbers: `7` (`4+2+1 = rwx`), `6` (`4+2 = rw-`), `5` (`4+1 = r-x`), `4` (`r--`), `0` (`---`). Thus `chmod 755 script.sh` gives owner `rwx`, group `r-x`, others `r-x`.',
      ],
      whyItExists:
        'Isolates users, web servers (`www-data`), and databases (`postgres`) so compromising one service cannot read SSH keys or overwrite system binaries.',
      problemItSolves:
        'Prevents accidental privilege escalation and unauthorized file modification.',
      definitions: [
        {
          term: '`chmod 600` (Owner Read/Write Only)',
          definition:
            'Mandatory permission for private SSH keys and `.env` secret files (`-rw-------`). SSH literally refuses to use a key if Group or Others can read it!',
        },
        {
          term: '`sudo`',
          definition:
            'Temporarily executes a single command as `root` (UID 0) after authentication, avoiding staying logged in as `root` permanently.',
        },
      ],
      realWorldExamples: [
        'Writing a bash automation script and getting `Permission denied` until you add execute permission with `chmod +x deploy.sh`.',
      ],
      codeExamples: [
        {
          title: 'Common permission commands in Linux',
          language: 'bash',
          code: `id                         # Show current uid, gid, and groups
chmod +x run_collector.sh  # Allow executing the script
chmod 600 ~/.ssh/id_ed25519 # Protect private SSH key
sudo chown www-data:www-data /var/www/app`,
        },
      ],
      commandExamples: [
        {
          command: 'chmod 750 deploy.sh',
          summary: 'Sets `rwxr-x---`: owner can read/write/run, group can read/run, others have zero access.',
          parts: [
            { token: 'chmod', meaning: 'Change mode bits' },
            { token: '7', meaning: 'Owner: 4(r)+2(w)+1(x) = rwx' },
            { token: '5', meaning: 'Group: 4(r)+0(w)+1(x) = r-x' },
            { token: '0', meaning: 'Others: 0 = ---' },
          ],
        },
      ],
      misconceptions: [
        {
          myth: 'Whenever you get `Permission denied`, run `chmod 777` to fix it.',
          reality:
            '`chmod 777` lets every user and compromised daemon on the machine modify or execute the file. Always grant the minimum required permissions (`644` for data, `755` for scripts, `600` for secrets).',
        },
      ],
    },
    internals: {
      summary:
        'The kernel stores permissions as a 12-bit mode field inside the inode (`st_mode`). On `open()` or `execve()`, the kernel compares process EUID/EGID against the inode’s UID, GID, and matching triad.',
      mechanismSteps: [
        { step: 1, title: 'Root Bypass', detail: 'UID 0 (`root`) bypasses standard `rwx` checks (except `x` requires at least one execute bit).' },
        { step: 2, title: 'Owner -> Group -> Other Match', detail: 'If process UID == file UID, ONLY the Owner triad applies (even if Group has more rights!).' },
      ],
      deepDiveNote:
        'If a file is owned by `alice` with permissions `070` (`----rwx---`) and `alice` belongs to that group, `alice` is STILL denied access because Owner triad (`---`) takes precedence over Group triad!',
    },
    visualization: {
      id: 'linux-permissions',
      title: 'Interactive `rwx` & Octal Permission Calculator',
      description:
        'Toggle Read/Write/Execute checkboxes for Owner, Group, and Others to compute exact octal (`755`), symbolic (`-rwxr-xr-x`), and `chmod` commands live.',
      whatYouAreSeeing:
        'Live binary bitmask (`4-2-1`), octal digits, and real-world security warnings (e.g., flagging `777` or exposed SSH keys).',
    },
    experiment: {
      title: 'Decode Symbolic Modes to Octal & Audit Security',
      instructions:
        'Run the Python permission parser simulation, then create a dummy file in WSL2 and test `chmod 644` vs `chmod +x`.',
      runtime: 'wsl-local',
      starterCode: `# SIMULATION: Parse 'rwxr-xr--' -> '754'
def symbolic_to_octal(perm_9: str) -> str:
    weights = {"r": 4, "w": 2, "x": 1, "-": 0}
    digits = []
    for i in range(0, 9, 3):
        triad = perm_9[i:i+3]
        digits.append(str(sum(weights[ch] for ch in triad)))
    return "".join(digits)

for sample in ["rwxr-xr-x", "rw-r--r--", "rw-------", "rwxrwxrwx"]:
    octal = symbolic_to_octal(sample)
    print(f"-{sample}  ==  chmod {octal}")
`,
      suggestedTweaks: ['Write the reverse function `octal_to_symbolic("750")` -> `"rwxr-x---"`.'],
      whyItHappens:
        'Each 3-character triad encodes a single base-8 digit from 0 (`---`) to 7 (`rwx`).',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 Terminal',
        filename: 'perm_test.sh',
        terminalCommands: [
          'touch ~/secret.key && chmod 600 ~/secret.key && ls -l ~/secret.key',
          'echo "#!/usr/bin/env bash\necho ok" > ~/hello.sh && chmod +x ~/hello.sh && ~/hello.sh',
        ],
        comparisonNote: 'Notice that `chmod +x` only works reliably on native Linux `ext4` (`~/`), not on `/mnt/c`!',
      },
    },
    practice: [
      {
        id: 'lin03-p1',
        kind: 'mcq',
        title: 'Decoding Octal 640',
        prompt: 'What permissions does `chmod 640 config.env` grant?',
        options: [
          '-rw-r----- (Owner read/write, Group read, Others none)',
          '-rwxr----- (Owner all, Group read, Others none)',
          '-rw-rw-r-- (Owner & Group rw, Others read)',
          '-r--r----- (Read-only for everyone)',
        ],
        correctAnswer: 0,
        hints: ['6 = 4+2 (`rw-`), 4 = 4 (`r--`), 0 = `---`.'],
        explanation: '6 is `rw-`, 4 is `r--`, and 0 is `---`.',
      },
      {
        id: 'lin03-p2',
        kind: 'coding',
        title: 'Convert Octal Mode to Symbolic `rwx`',
        prompt:
          'Write `octal_to_rwx(mode: str) -> str` converting a 3-digit octal string like `"750"` into `"rwxr-x---"`.',
        starterCode: `def octal_to_rwx(mode: str) -> str:
    # TODO: Convert 3 octal digits ('0'-'7') to 9-char rwx string
    pass
`,
        pythonTestHarness: `assert octal_to_rwx("755") == "rwxr-xr-x"
assert octal_to_rwx("600") == "rw-------"
assert octal_to_rwx("640") == "rw-r-----"
print("ALL_TESTS_PASSED")`,
        hints: ['For each digit `d = int(ch)`, check `d & 4`, `d & 2`, `d & 1`.'],
        explanation: 'Bitmask checks (`& 4`, `& 2`, `& 1`) map directly to kernel inode bit flags.',
        solutionCode: `def octal_to_rwx(mode: str) -> str:
    out = []
    for ch in mode.strip():
        val = int(ch)
        out.append("r" if val & 4 else "-")
        out.append("w" if val & 2 else "-")
        out.append("x" if val & 1 else "-")
    return "".join(out)`,
      },
    ],
    practicalApplication: {
      summary: 'Least-privilege permissions protect credentials, SSH keys, and production scripts.',
      useCases: [
        { role: 'Security / DevOps Engineer', scenario: 'Locks down `.ssh/id_ed25519` to `600` and API service accounts to read-only config access.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify directory execute semantics and complete the permission auditor.',
      questions: [
        {
          id: 'lin03-a1',
          kind: 'mcq',
          title: 'Directory Execute Bit',
          prompt: 'What does removing the execute (`x`) permission from a directory (`chmod -x mydir`) prevent?',
          options: [
            'Listing filenames with plain `ls`',
            'Entering the directory (`cd mydir`) or accessing files inside it by path',
            'Deleting the directory as root',
            'Nothing; `x` only applies to scripts',
          ],
          correctAnswer: 1,
          hints: ['On directories, `r` allows reading filenames, while `x` allows traversing/entering.'],
          explanation: 'Directory `x` (search/traverse bit) is required to `cd` into or access inodes inside that folder.',
        },
      ],
      masteryChallenge: {
        id: 'lin03-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Private Key Permission Auditor',
        prompt:
          'Write `flag_insecure_keys(files: dict[str, str]) -> list[str]` taking `{filepath: 3_digit_octal_mode}` and returning a sorted list of files whose Group or Others digit is non-zero (i.e. anything looser than `600`/`400`/`700`).',
        starterCode: `def flag_insecure_keys(files: dict[str, str]) -> list[str]:
    # TODO: Return sorted filepaths where group or others permission != '0'
    pass
`,
        pythonTestHarness: `res = flag_insecure_keys({
    "/home/a/.ssh/id_ed25519": "600",
    "/home/b/.ssh/id_rsa": "644",
    "/home/c/.ssh/backup": "400",
    "/home/d/.ssh/shared": "660",
})
assert res == ["/home/b/.ssh/id_rsa", "/home/d/.ssh/shared"], res
print("MASTERY_PASSED")`,
        hints: ['Check `mode[1] != "0" or mode[2] != "0"`.'],
        explanation: 'SSH clients reject private keys whenever Group or Others bits are non-zero.',
        solutionCode: `def flag_insecure_keys(files: dict[str, str]) -> list[str]:
    return sorted(
        path for path, mode in files.items()
        if len(mode) == 3 and (mode[1] != "0" or mode[2] != "0")
    )`,
      },
    },
  },

  {
    id: 'linux-04-processes-systemd',
    slug: 'processes-services-systemd',
    courseId: 'linux',
    moduleId: 'linux-core',
    moduleTitle: 'Linux & Shell Engineering',
    order: 4,
    week: 6,
    title: 'Processes, Services and systemd',
    shortDescription:
      'Inspect running processes (`ps`, `top`, `pgrep`), send POSIX signals (`SIGTERM` vs `SIGKILL`), and manage background daemons with `systemd` and `journalctl`.',
    estimatedMinutes: 35,
    prerequisites: ['linux-02-filesystem-navigation', 'linux-03-users-permissions'],
    relatedLessons: ['cs-07-processes-threads-concurrency', 'py-10-logging-debugging'],
    keywords: ['process', 'PID', 'PPID', 'ps', 'kill', 'SIGTERM', 'SIGKILL', 'systemd', 'systemctl', 'journalctl'],
    commands: ['ps aux', 'pgrep -a python', 'kill -15 <pid>', 'kill -9 <pid>', 'systemctl status', 'journalctl -u'],
    objectives: [
      'Inspect process hierarchies (PID, PPID, CPU, memory) with `ps aux` and `htop`.',
      'Distinguish graceful shutdown (`SIGTERM` / `-15`) from forced termination (`SIGKILL` / `-9`).',
      'Start, stop, enable, and check logs of background services using `systemctl` and `journalctl`.',
    ],
    explanation: {
      overview: [
        'Every running program in Linux is a **process** identified by a unique Process ID (**PID**) and spawned by a parent process (**PPID**). At boot, the kernel starts PID 1 (`systemd` on Ubuntu), which spawns and supervises every other service.',
        'When a process hangs or needs stopping, `kill <PID>` sends `SIGTERM` (signal 15), politely asking the program to flush buffers, close DB connections, and exit cleanly. Only if it ignores `SIGTERM` do you escalate to `kill -9 <PID>` (`SIGKILL`), which the kernel enforces immediately without cleanup.',
        'Long-running backends (APIs, PostgreSQL, Nginx) are managed by **systemd unit files** (`/etc/systemd/system/collector.service`), letting you restart crashed services automatically and query logs via `journalctl`.',
      ],
      whyItExists:
        'Production scripts and web servers must run headless after you close your SSH session and restart automatically if they crash.',
      problemItSolves:
        'Gives operators lifecycle control, crash recovery, and centralized log inspection.',
      definitions: [
        {
          term: '`SIGTERM` (15) vs `SIGKILL` (9)',
          definition:
            '`SIGTERM` can be caught by the application to run cleanup handlers; `SIGKILL` cannot be caught or ignored and terminates the process instantly.',
        },
        {
          term: '`systemd` Unit File',
          definition:
            'Declarative `.service` INI file telling PID 1 what command (`ExecStart`), user (`User`), working directory, and restart policy (`Restart=on-failure`) to enforce.',
        },
      ],
      realWorldExamples: [
        'When a Python worker freezes, checking `ps aux | grep python`, trying `kill <PID>`, and inspecting `journalctl -u collector -n 50` for the crash reason.',
      ],
      codeExamples: [
        {
          title: 'Minimal systemd service unit (/etc/systemd/system/collector.service)',
          language: 'ini',
          code: `[Unit]
Description=Personal Data Collector
After=network-online.target

[Service]
User=collector
WorkingDirectory=/opt/collector
ExecStart=/opt/collector/.venv/bin/python -m collector
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target`,
        },
      ],
      commandExamples: [
        {
          command: 'systemctl status nginx',
          summary: 'Shows whether the `nginx` service is active/running, its main PID, memory usage, and latest log lines.',
          parts: [
            { token: 'systemctl', meaning: 'CLI controller for systemd services' },
            { token: 'status', meaning: 'Inspect live runtime state and recent journal lines' },
            { token: 'nginx', meaning: 'Service unit name (`nginx.service`)' },
          ],
        },
      ],
      misconceptions: [
        {
          myth: 'Always use `kill -9` first because it’s faster.',
          reality:
            '`kill -9` prevents Python/databases from flushing buffered writes or releasing locks, risking corrupted files. Always try `kill <PID>` (`SIGTERM`) first.',
        },
      ],
    },
    internals: {
      summary:
        'New Linux processes are created via `fork()`/`clone()` + `execve()`, forming a tree rooted at PID 1 (`systemd`).',
      mechanismSteps: [
        { step: 1, title: 'PID 1 (`systemd`)', detail: 'Reaps orphaned child processes and supervises declared `.service` units.' },
        { step: 2, title: 'Signal Delivery', detail: 'Kernel sets a pending signal bit on the target process; `SIGTERM` runs the process’s signal handler, whereas `SIGKILL` tears down the process immediately in kernel space.' },
      ],
      deepDiveNote:
        'Note for Windows 11 WSL2: enable systemd inside `/etc/wsl.conf` (`[boot]\\nsystemd=true`) and run `wsl --shutdown` if you want `systemctl` active inside Ubuntu.',
    },
    visualization: {
      id: 'linux-processes',
      title: 'Process Tree (PID/PPID) & Signal Lifecycle Explorer',
      description:
        'Inspect a simulated Linux process tree rooted at `systemd` (PID 1), send `SIGTERM` vs `SIGKILL`, and watch graceful shutdown vs crash auto-restart.',
      whatYouAreSeeing:
        'Parent-child PID hierarchy, service status, and signal handling state transitions.',
    },
    experiment: {
      title: 'Inspect `ps` Output & Parse Process Memory Usage',
      instructions:
        'Run the Python parser on simulated `ps aux` output, then run real `ps aux` inside Ubuntu WSL2.',
      runtime: 'wsl-local',
      starterCode: `# SIMULATION: Parse sample 'ps aux' rows to find high-memory processes
ps_lines = [
    "root         1  0.0  0.1  systemd",
    "student    412  1.4  2.8  python3 -m collector",
    "postgres   518  0.5  6.2  postgres: main",
    "student    890  0.0  0.2  bash",
]

for line in ps_lines:
    parts = line.split(maxsplit=4)
    user, pid, cpu, mem, cmd = parts[0], int(parts[1]), float(parts[2]), float(parts[3]), parts[4]
    if mem >= 2.0:
        print(f"HIGH MEM PID={pid} user={user} mem={mem}% cmd={cmd}")
`,
      suggestedTweaks: ['Filter processes with `user == "student"` and sort by `%CPU` descending.'],
      whyItHappens:
        'Every line in `ps aux` exposes user, PID, CPU%, MEM%, and the exact command line (`ExecStart`), making CLI diagnostics scriptable.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 Terminal',
        filename: 'proc_check.sh',
        terminalCommands: [
          'ps -ef | head -n 15',
          'ps aux --sort=-%mem | head -n 6',
        ],
        comparisonNote: 'In WSL2 with systemd disabled, PID 1 is `/init`; with `systemd=true` in `/etc/wsl.conf`, PID 1 is `/sbin/init` (systemd).',
      },
    },
    practice: [
      {
        id: 'lin04-p1',
        kind: 'mcq',
        title: 'Graceful Shutdown Signal',
        prompt: 'Which signal should you send first to let a Python worker finish its current record and close files before exiting?',
        options: ['SIGKILL (9)', 'SIGTERM (15)', 'SIGSEGV (11)', 'SIGSTOP (19)'],
        correctAnswer: 1,
        hints: ['Default `kill <pid>` sends signal 15.'],
        explanation: '`SIGTERM` (15) lets applications run shutdown cleanup; `SIGKILL` (9) kills without cleanup.',
      },
      {
        id: 'lin04-p2',
        kind: 'coding',
        title: 'Build a Process Tree Ancestor Finder',
        prompt:
          'Write `trace_ancestors(procs: dict[int, int], pid: int) -> list[int]` where `procs` maps `{pid: ppid}`. Return the chain from `pid` up to root PID `1` (stop if `pid == 1` or parent missing).',
        starterCode: `def trace_ancestors(procs: dict[int, int], pid: int) -> list[int]:
    # TODO: Walk up ppid links from pid to 1
    pass
`,
        pythonTestHarness: `tree = {1: 0, 100: 1, 205: 100, 310: 205}
assert trace_ancestors(tree, 310) == [310, 205, 100, 1]
assert trace_ancestors(tree, 1) == [1]
print("ALL_TESTS_PASSED")`,
        hints: ['Loop `while cur in procs and cur != 0:` appending `cur` and updating `cur = procs[cur]`, stopping after `1` (or break on cycle).'],
        explanation: 'Tracing PPID chains shows which supervisor (like `systemd`, `sshd`, or `bash`) spawned any process.',
        solutionCode: `def trace_ancestors(procs: dict[int, int], pid: int) -> list[int]:
    chain: list[int] = []
    seen: set[int] = set()
    cur = pid
    while cur in procs and cur != 0 and cur not in seen:
        seen.add(cur)
        chain.append(cur)
        if cur == 1:
            break
        cur = procs[cur]
    return chain`,
      },
    ],
    practicalApplication: {
      summary: 'Process management and systemd units turn one-off scripts into reliable background services.',
      useCases: [
        { role: 'Platform / Backend Engineer', scenario: 'Runs APIs under `systemd` with `Restart=on-failure` and inspects crashes via `journalctl`.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify systemd unit behavior and implement the unit parser.',
      questions: [
        {
          id: 'lin04-a1',
          kind: 'mcq',
          title: 'Inspecting Service Logs',
          prompt: 'Which command displays logs specifically for the `collector.service` systemd unit?',
          options: [
            'cat /etc/systemd/collector.log',
            'journalctl -u collector.service',
            'ps aux collector',
            'chmod +r collector',
          ],
          correctAnswer: 1,
          hints: ['`journalctl` queries systemd’s structured binary journal; `-u` filters by unit.'],
          explanation: '`journalctl -u collector.service` retrieves logs scoped to that service.',
        },
      ],
      masteryChallenge: {
        id: 'lin04-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Validate systemd Service Unit',
        prompt:
          'Write `validate_service_unit(lines: list[str]) -> list[str]` that parses INI lines (`[Section]` and `Key=Value`) and returns a list of missing required fields from `{"Description", "ExecStart", "Restart"}`. Return `[]` if all 3 are present with non-empty values.',
        starterCode: `def validate_service_unit(lines: list[str]) -> list[str]:
    # TODO: Parse Key=Value lines and return sorted missing keys from ['Description', 'ExecStart', 'Restart']
    pass
`,
        pythonTestHarness: `good = ["[Unit]", "Description=Worker", "[Service]", "ExecStart=/usr/bin/python3 app.py", "Restart=always"]
assert validate_service_unit(good) == []
bad = ["[Unit]", "Description=", "[Service]", "ExecStart=/bin/true"]
assert validate_service_unit(bad) == ["Description", "Restart"]
print("MASTERY_PASSED")`,
        hints: ['Ignore `[...]` headers and `#` comments; split on `"="`, check non-empty values.'],
        explanation: 'Validating unit files before `systemctl daemon-reload` catches missing `ExecStart` or `Restart` directives early.',
        solutionCode: `def validate_service_unit(lines: list[str]) -> list[str]:
    present: set[str] = set()
    for raw in lines:
        s = raw.strip()
        if not s or s.startswith(("#", "[")) or "=" not in s:
            continue
        k, v = s.split("=", 1)
        if v.strip():
            present.add(k.strip())
    required = ["Description", "ExecStart", "Restart"]
    return sorted(req for req in required if req not in present)`,
      },
    },
  },

  {
    id: 'linux-05-env-packages',
    slug: 'environment-variables-package-management',
    courseId: 'linux',
    moduleId: 'linux-core',
    moduleTitle: 'Linux & Shell Engineering',
    order: 5,
    week: 7,
    title: 'Environment Variables and Package Management',
    shortDescription:
      'Configure runtime behavior cleanly with `export`, `PATH`, `.bashrc`, and `.env` patterns, and install OS packages safely with `apt`.',
    estimatedMinutes: 30,
    prerequisites: ['linux-02-filesystem-navigation', 'py-11-venv-dependencies'],
    relatedLessons: ['py-11-venv-dependencies', 'git-04-gitignore-hygiene'],
    keywords: ['env', 'export', 'PATH', 'which', 'apt', 'dpkg', 'PYTHONPATH', '.bashrc'],
    commands: ['env', 'echo $PATH', 'which python3', 'export API_ENV=prod', 'sudo apt update && sudo apt install -y jq'],
    objectives: [
      'Explain how `PATH` resolves command names like `python3` or `git` without full file paths.',
      'Set temporary vs persistent environment variables (`export` vs `~/.bashrc`).',
      'Distinguish OS package managers (`apt`) from language package managers (`pip`/`uv`).',
    ],
    explanation: {
      overview: [
        'Environment variables are key-value strings inherited by every child process spawned by your shell. Engineers use them to inject configuration (`PORT=8080`, `LOG_LEVEL=INFO`) and secrets (`API_KEY`) without hardcoding them in Git.',
        'The single most important environment variable is `PATH`—a colon-separated list of directories (`/usr/local/bin:/usr/bin:/bin`). When you type `python3`, bash searches each directory in `PATH` left to right until it finds an executable named `python3`.',
        'On Ubuntu, `apt` manages OS-level software and C libraries (`sudo apt update && sudo apt install -y git jq curl python3-venv`), while `pip` inside a `.venv` manages project-level Python packages.',
      ],
      whyItExists:
        'Hardcoding secrets or absolute paths breaks deployments across developer laptops and cloud containers.',
      problemItSolves:
        'Decouples code from environment-specific settings and standardizes software installation.',
      definitions: [
        {
          term: '`export VAR=val`',
          definition:
            'Marks a shell variable for inheritance by child processes (`python`, `git`). Without `export`, `VAR=val` stays private to the current bash shell.',
        },
        {
          term: '`apt update` vs `apt upgrade`',
          definition:
            '`apt update` refreshes the local index of available package versions; `apt upgrade` actually downloads and installs newer versions.',
        },
      ],
      realWorldExamples: [
        'Debugging "command not found" by inspecting `echo $PATH` and `which python3`.',
      ],
      codeExamples: [
        {
          title: 'Inspecting PATH and updating Ubuntu packages',
          language: 'bash',
          code: `echo "$PATH"
which python3
export LOG_LEVEL=DEBUG
python3 -c 'import os; print(os.environ.get("LOG_LEVEL"))'

sudo apt update && sudo apt install -y jq ripgrep python3-venv`,
        },
      ],
      commandExamples: [
        {
          command: 'sudo apt update && sudo apt install -y jq',
          summary: 'Refreshes Ubuntu package index and non-interactively installs `jq`.',
          parts: [
            { token: 'sudo apt update', meaning: 'Fetch latest package metadata lists as root' },
            { token: '&&', meaning: 'Run the second command ONLY if the first succeeded (exit code 0)' },
            { token: '-y', meaning: 'Auto-confirm installation prompts' },
          ],
        },
      ],
      misconceptions: [
        {
          myth: 'Setting `FOO=bar` in bash automatically makes `os.environ["FOO"]` visible inside Python.',
          reality:
            'Without `export FOO=bar` (or prefixing `FOO=bar python3 app.py`), `FOO` is only a local shell variable and is NOT exported to child processes!',
        },
      ],
    },
    internals: {
      summary:
        'Each process receives a copy of its parent’s `environ` array at `execve()`. Modifying an env var inside a child process never propagates backward to the parent shell.',
      mechanismSteps: [
        { step: 1, title: 'Shell Export Table', detail: '`export` marks variables to be copied into `envp[]` on fork/exec.' },
        { step: 2, title: 'Left-to-Right `PATH` Scan', detail: 'First directory in `PATH` containing a matching executable wins (that’s why `.venv/bin` is prepended!).' },
      ],
      deepDiveNote:
        'On Ubuntu 24.04+, running `pip install` globally triggers `error: externally-managed-environment` (PEP 668) specifically to stop you from colliding with `apt`-managed system Python packages. Use `.venv`!',
    },
    visualization: {
      id: 'linux-env-packages',
      title: 'Shell `PATH` Resolution & Env Inheritance Simulator',
      description:
        'Reorder `PATH` entries (e.g., `.venv/bin` vs `/usr/bin`) and toggle `export` to see which binary runs and which env vars child processes inherit.',
      whatYouAreSeeing:
        'Left-to-right `PATH` lookup order and parent-to-child `environ` copy.',
    },
    experiment: {
      title: 'Simulate `which` Lookup Over `PATH` & Env Inheritance',
      instructions:
        'Run the `PATH` resolver simulation in Pyodide, then check `echo $PATH` and `which python3` in Ubuntu WSL2.',
      runtime: 'wsl-local',
      starterCode: `# SIMULATION: Implement how bash 'which' resolves a command across PATH
fs_bins = {
    "/home/student/app/.venv/bin": {"python3", "pytest"},
    "/usr/local/bin": {"uv"},
    "/usr/bin": {"python3", "git", "curl", "grep"},
}
path_env = "/home/student/app/.venv/bin:/usr/local/bin:/usr/bin"

def sim_which(cmd: str, path_str: str) -> str | None:
    for directory in path_str.split(":"):
        if cmd in fs_bins.get(directory, set()):
            return f"{directory}/{cmd}"
    return None

for tool in ["python3", "pytest", "git", "missing_tool"]:
    print(f"which {tool:14} -> {sim_which(tool, path_env)}")
`,
      suggestedTweaks: [
        'Remove `/home/student/app/.venv/bin` from `path_env` and observe `which python3` switch to `/usr/bin/python3` and `pytest` become `None`.',
      ],
      whyItHappens:
        'Activating a `.venv` works simply by prepending `.venv/bin:` to the front of `PATH`.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 Terminal',
        filename: 'env_check.sh',
        terminalCommands: [
          'echo "$PATH" | tr ":" "\\n"',
          'which python3 git curl',
          'MY_VAR=hello python3 -c "import os; print(os.getenv(\'MY_VAR\'))"',
        ],
        comparisonNote: 'Execute in your real Ubuntu WSL2 shell to see your exact system `PATH` order.',
      },
    },
    practice: [
      {
        id: 'lin05-p1',
        kind: 'mcq',
        title: 'Child Process Environment Inheritance',
        prompt: 'You run `API_KEY=secret` (without `export`) on one line, then `python3 app.py` on the next line. What does `os.environ.get("API_KEY")` return?',
        options: ['"secret"', 'None', 'Raises KeyError', '"API_KEY"'],
        correctAnswer: 1,
        hints: ['Shell variables without `export` stay local to bash.'],
        explanation: 'Without `export` (or putting `API_KEY=secret` directly in front of `python3 app.py`), child processes do not inherit it.',
      },
      {
        id: 'lin05-p2',
        kind: 'coding',
        title: 'Build a `PATH` Binary Resolver',
        prompt:
          'Write `resolve_executable(cmd: str, path_var: str, dir_contents: dict[str, set[str]]) -> str | None` returning the full path of the first directory in colon-separated `path_var` that contains `cmd`, or `None`.',
        starterCode: `def resolve_executable(cmd: str, path_var: str, dir_contents: dict[str, set[str]]) -> str | None:
    # TODO: Scan path_var left-to-right
    pass
`,
        pythonTestHarness: `dirs = {"/venv/bin": {"python"}, "/usr/bin": {"python", "ls"}}
assert resolve_executable("python", "/venv/bin:/usr/bin", dirs) == "/venv/bin/python"
assert resolve_executable("ls", "/venv/bin:/usr/bin", dirs) == "/usr/bin/ls"
assert resolve_executable("nope", "/venv/bin:/usr/bin", dirs) is None
print("ALL_TESTS_PASSED")`,
        hints: ['Split `path_var` on `":"` and check `cmd in dir_contents.get(d, set())`.'],
        explanation: 'First match wins—this is the exact mechanism behind `venv` activation and `PATH` shadowing bugs.',
        solutionCode: `def resolve_executable(cmd: str, path_var: str, dir_contents: dict[str, set[str]]) -> str | None:
    for d in path_var.split(":"):
        if cmd in dir_contents.get(d, set()):
            return f"{d}/{cmd}"
    return None`,
      },
    ],
    practicalApplication: {
      summary: 'Understanding `PATH` and `export` eliminates 90% of "command not found" and missing-config issues.',
      useCases: [
        { role: 'Backend / DevOps Engineer', scenario: 'Injects `DATABASE_URL` via environment variables rather than committing passwords.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify `apt` + `PATH` mechanics and solve the `.env` parser.',
      questions: [
        {
          id: 'lin05-a1',
          kind: 'mcq',
          title: 'Two-Step apt Install',
          prompt: 'Why should you run `sudo apt update` before `sudo apt install <pkg>`?',
          options: [
            'It deletes old versions of Ubuntu.',
            'It refreshes the local package index so `apt` fetches current package URLs and security patches.',
            'It activates Python virtual environments.',
            'It reboots systemd.',
          ],
          correctAnswer: 1,
          hints: ['Without updating the index, `apt` may try downloading stale 404 URLs.'],
          explanation: '`apt update` refreshes the local repository index cache.',
        },
      ],
      masteryChallenge: {
        id: 'lin05-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Safe `.env` File Parser',
        prompt:
          'Write `parse_dotenv(text: str) -> dict[str, str]` parsing `.env` lines (`KEY=VALUE`), stripping optional matching single/double quotes around values, ignoring blank lines and `#` comments, and supporting `export KEY=VALUE` prefixes.',
        starterCode: `def parse_dotenv(text: str) -> dict[str, str]:
    # TODO: Handle comments, optional 'export ', and quoted values
    pass
`,
        pythonTestHarness: `sample = '''
# local config
export PORT=8080
API_URL="https://api.example.com"
TAG='dev'
'''
assert parse_dotenv(sample) == {"PORT": "8080", "API_URL": "https://api.example.com", "TAG": "dev"}
print("MASTERY_PASSED")`,
        hints: ['Strip `export ` prefix if present, split on `=`, and strip matching surrounding quotes.'],
        explanation: '`.env` files mirror shell `export` syntax cleanly for local development while staying ignored by `.gitignore`.',
        solutionCode: `def parse_dotenv(text: str) -> dict[str, str]:
    env: dict[str, str] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export "):].strip()
        if "=" not in line:
            continue
        k, v = line.split("=", 1)
        val = v.strip()
        if len(val) >= 2 and val[0] == val[-1] and val[0] in ("'", '"'):
            val = val[1:-1]
        env[k.strip()] = val
    return env`,
      },
    },
  },

  {
    id: 'linux-06-cli-tools-ssh',
    slug: 'grep-find-curl-jq-ssh',
    courseId: 'linux',
    moduleId: 'linux-core',
    moduleTitle: 'Linux & Shell Engineering',
    order: 6,
    week: 7,
    title: 'grep, find, curl, jq and SSH',
    shortDescription:
      'Compose Unix pipelines with `stdin`/`stdout`/pipes (`|`), search files & text (`find`, `grep`), inspect REST APIs (`curl`, `jq`), and connect securely with SSH keys.',
    estimatedMinutes: 45,
    prerequisites: ['linux-02-filesystem-navigation', 'linux-03-users-permissions'],
    relatedLessons: ['py-08-http-rest-apis', 'net-05-https-tls-certs'],
    keywords: ['grep', 'find', 'curl', 'jq', 'ssh', 'pipe', 'stdin', 'stdout', 'stderr', 'Ed25519'],
    commands: ['grep -rn', 'find . -name "*.py"', 'curl -sS', 'jq .', 'ssh-keygen -t ed25519', 'ssh user@host'],
    objectives: [
      'Chain Unix tools via pipes (`|`) and redirection (`>`, `2>&1`).',
      'Locate files by name/type/mtime with `find` and search log contents with `grep`.',
      'Inspect live HTTP headers and JSON APIs directly from terminal using `curl` + `jq`.',
      'Generate Ed25519 SSH keypairs (`~/.ssh/id_ed25519`) for passwordless GitHub and server authentication.',
    ],
    explanation: {
      overview: [
        'The Unix philosophy builds small, sharp tools that read text from `stdin` and write text to `stdout`, letting you snap them together with pipes (`|`).',
        '`find` locates files in directory trees; `grep` searches inside text streams; `curl` makes HTTP requests; `jq` filters and formats JSON streams; and `ssh` opens encrypted remote shell sessions (and secures Git pushes!).',
      ],
      whyItExists:
        'Writing a 40-line Python script just to count `502` errors in a 500MB log or inspect one JSON field wastes time when a 1-line pipeline answers it in 0.2 seconds.',
      problemItSolves:
        'Turns everyday log triage, API inspection, and remote server administration into fast, composable one-liners.',
      definitions: [
        {
          term: 'Pipe (`cmd1 | cmd2`)',
          definition:
            'Connects `cmd1`’s standard output (FD 1) directly into `cmd2`’s standard input (FD 0) in memory without creating temporary files.',
        },
        {
          term: 'SSH Public-Key Authentication',
          definition:
            'You keep the private key (`id_ed25519`, permissions `600`) secret on your machine and copy the public key (`id_ed25519.pub`) to servers or GitHub.',
        },
      ],
      realWorldExamples: [
        'Fetching an API and extracting only error fields: `curl -sS https://api.example.com/status | jq \'.services[] | select(.ok == false)\'`.',
      ],
      codeExamples: [
        {
          title: 'Composable CLI pipeline & SSH setup',
          language: 'bash',
          code: `# Find Python files and search for TODO comments with line numbers
find ./src -type f -name "*.py" -exec grep -n "TODO" {} +

# Fetch JSON and extract city + temperature cleanly with jq
curl -sS "https://api.open-meteo.com/v1/forecast?latitude=51.5&longitude=-0.12&current_weather=true" \\
  | jq '{temp: .current_weather.temperature, wind: .current_weather.windspeed}'

# Generate modern Ed25519 SSH key for GitHub / Linux servers
ssh-keygen -t ed25519 -C "engineer@example.com"`,
        },
      ],
      commandExamples: [
        {
          command: 'grep -rnE "ERROR|CRITICAL" /var/log/app',
          summary: 'Recursively searches `/var/log/app` printing matching lines and line numbers for regex `ERROR|CRITICAL`.',
          parts: [
            { token: '-r', meaning: 'Recursive directory search' },
            { token: '-n', meaning: 'Print 1-based line number' },
            { token: '-E', meaning: 'Extended regular expressions (`|` alternation)' },
          ],
        },
      ],
      misconceptions: [
        {
          myth: 'In `cmd1 | cmd2`, `cmd1` must completely finish before `cmd2` starts.',
          reality:
            'Unix pipes stream concurrently via kernel ring buffers—`cmd2` processes lines as `cmd1` writes them!',
        },
      ],
    },
    internals: {
      summary:
        'The shell sets up an OS `pipe()` buffer, forks `cmd1` and `cmd2`, maps `cmd1`’s FD 1 (`stdout`) to the pipe write end and `cmd2`’s FD 0 (`stdin`) to the pipe read end, while leaving FD 2 (`stderr`) connected to the terminal.',
      mechanismSteps: [
        { step: 1, title: 'FD 0 / 1 / 2 Wiring', detail: '`stdin` (0), `stdout` (1), `stderr` (2) allow errors to stay visible even when `stdout` is piped.' },
        { step: 2, title: 'SSH Challenge-Response', detail: 'Server signs a challenge that only your private key proves ownership of—private key never leaves your laptop!' },
      ],
      deepDiveNote:
        'Always use `curl -sS` instead of bare `curl -s`: `-s` hides the progress meter, while `-S` keeps error messages visible on `stderr` if DNS or TLS fails!',
    },
    visualization: {
      id: 'linux-cli-pipeline',
      title: 'Interactive Unix Pipe (`curl | grep | jq`) Simulator',
      description:
        'Toggle `grep` patterns and `jq` selectors on sample JSON/log streams to observe each pipeline stage filtering data between `stdin` and `stdout`.',
      whatYouAreSeeing:
        'Step-by-step data flow through simulated `curl`, `grep`, and `jq` stages.',
    },
    experiment: {
      title: 'Simulate `grep` + `jq` Pipeline Filtering on JSON Events',
      instructions:
        'Run the Python pipeline simulation in-browser, then run real `curl | jq` and `grep` commands in Ubuntu WSL2.',
      runtime: 'wsl-local',
      starterCode: `import json

raw_stream = [
    '{"service": "auth", "status": 200, "msg": "ok"}',
    '{"service": "billing", "status": 503, "msg": "ERROR: db timeout"}',
    '{"service": "ingest", "status": 500, "msg": "ERROR: bad json"}',
]

# Equivalent of: grep "ERROR" | jq -r '.service + ": " + .msg'
grep_out = [line for line in raw_stream if "ERROR" in line]
jq_out = [f"{obj['service']}: {obj['msg']}" for obj in map(json.loads, grep_out)]

for row in jq_out:
    print(row)
`,
      suggestedTweaks: ['Filter only lines where `status >= 500` and extract `service`.'],
      whyItHappens:
        'Each stage in a Unix pipeline narrows or reshapes the stream without mutating source files.',
      localGuide: {
        environmentLabel: 'Ubuntu WSL2 Terminal',
        filename: 'cli_pipeline.sh',
        terminalCommands: [
          'curl -sS "https://api.github.com/repos/python/cpython" | jq "{stars: .stargazers_count, branch: .default_branch}"',
          'ls -la ~/.ssh',
        ],
        comparisonNote: 'Install `jq` in Ubuntu if missing via `sudo apt update && sudo apt install -y jq`.',
      },
    },
    practice: [
      {
        id: 'lin06-p1',
        kind: 'mcq',
        title: 'SSH Key Safety',
        prompt: 'When setting up SSH authentication with GitHub or a remote Linux server, which file do you upload to GitHub?',
        options: [
          '~/.ssh/id_ed25519 (private key)',
          '~/.ssh/id_ed25519.pub (public key)',
          '/etc/passwd',
          'Both private and public keys',
        ],
        correctAnswer: 1,
        hints: ['Never share your private key with anyone—not even GitHub!'],
        explanation: 'Only the `.pub` public key is uploaded; your private key never leaves your machine.',
      },
      {
        id: 'lin06-p2',
        kind: 'coding',
        title: 'Implement Mini `grep -n` Filter',
        prompt:
          'Write `mini_grep(lines: list[str], pattern: str, ignore_case: bool = False) -> list[tuple[int, str]]` returning 1-based `(line_num, line)` pairs containing `pattern`.',
        starterCode: `def mini_grep(lines: list[str], pattern: str, ignore_case: bool = False) -> list[tuple[int, str]]:
    # TODO: Return [(line_no, line), ...] matching pattern
    pass
`,
        pythonTestHarness: `logs = ["INFO ok", "error: disk", "WARN slow", "ERROR: net"]
assert mini_grep(logs, "ERROR") == [(4, "ERROR: net")]
assert mini_grep(logs, "error", ignore_case=True) == [(2, "error: disk"), (4, "ERROR: net")]
print("ALL_TESTS_PASSED")`,
        hints: ['Use `enumerate(lines, start=1)` and compare `.lower()` when `ignore_case` is `True`.'],
        explanation: 'Re-implementing `grep -n` / `grep -in` builds exact intuition for line-oriented text filtering.',
        solutionCode: `def mini_grep(lines: list[str], pattern: str, ignore_case: bool = False) -> list[tuple[int, str]]:
    needle = pattern.lower() if ignore_case else pattern
    out: list[tuple[int, str]] = []
    for idx, line in enumerate(lines, start=1):
        haystack = line.lower() if ignore_case else line
        if needle in haystack:
            out.append((idx, line))
    return out`,
      },
    ],
    practicalApplication: {
      summary: 'CLI fluency lets you diagnose APIs, logs, and remote servers directly from any SSH terminal.',
      useCases: [
        { role: 'Every Engineer', scenario: 'Uses `curl | jq` to verify live API schemas before writing Python ingestion code.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify `curl`/pipe semantics and build a JSON stream extractor.',
      questions: [
        {
          id: 'lin06-a1',
          kind: 'mcq',
          title: 'Why `curl -sS` Beats `curl -s`',
          prompt: 'What does adding `-S` to `curl -s` do?',
          options: [
            'Saves output to disk',
            'Suppresses the progress bar (`-s`) while still showing errors (`-S`) on stderr',
            'Skips TLS verification (unsafe!)',
            'Follows HTTP redirects',
          ],
          correctAnswer: 1,
          hints: ['Silent progress, Show errors.'],
          explanation: '`curl -sS` keeps stdout clean for `jq` pipes while surfacing network/TLS failures.',
        },
      ],
      masteryChallenge: {
        id: 'lin06-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Simulated `find` + `grep` Searcher',
        prompt:
          'Write `find_and_grep(files: dict[str, list[str]], suffix: str, needle: str) -> list[str]` where `files` maps `{filepath: lines}`. For every file ending with `suffix`, collect `"filepath:line_no:line"` for lines containing `needle`, sorted by filepath then line_no.',
        starterCode: `def find_and_grep(files: dict[str, list[str]], suffix: str, needle: str) -> list[str]:
    # TODO: Filter filenames by suffix, search lines for needle, format 'path:lineno:text'
    pass
`,
        pythonTestHarness: `repo = {
    "src/b.py": ["x = 1", "# TODO fix"],
    "src/a.py": ["# TODO start", "y = 2"],
    "README.md": ["# TODO docs"],
}
assert find_and_grep(repo, ".py", "TODO") == [
    "src/a.py:1:# TODO start",
    "src/b.py:2:# TODO fix",
]
print("MASTERY_PASSED")`,
        hints: ['Iterate `for path in sorted(files):` when `path.endswith(suffix)`.'],
        explanation: 'This mirrors `find . -name "*.py" -exec grep -n "TODO" {} +`.',
        solutionCode: `def find_and_grep(files: dict[str, list[str]], suffix: str, needle: str) -> list[str]:
    matches: list[str] = []
    for path in sorted(files):
        if not path.endswith(suffix):
            continue
        for idx, line in enumerate(files[path], start=1):
            if needle in line:
                matches.append(f"{path}:{idx}:{line}")
    return matches`,
      },
    },
  },
];
