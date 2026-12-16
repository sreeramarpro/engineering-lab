# Batch 4 Independent Pedagogical Review — Linux Engineering Fundamentals

**Scope:** Chapters 10–12 (`lin-10-networking-diagnostics`, `lin-11-ssh-remote-workflows`, `lin-12-wsl2-troubleshooting-workflows`), 3 Batch 4 SVG diagrams, `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, and `quality-report.json`.  
**Reviewer:** Independent Pedagogical Reviewer (`self` subagent, `36dc7d90-9198-47f2-9609-7744c7b22c58`)  
**Verdict:** `CHANGES REQUIRED` (0 P0, 2 P1, 2 P2, 1 P3)

---

## Verification Summary

- **Python Harnesses & Starter Code:** Executed all 3 `experiment.starterCode` scripts and all 3 `assessment.masteryChallenge` (`solutionCode` + `pythonTestHarness`) via `py` — all 3 passed (`lin10-mastery`, `lin11-mastery`, `lin12-mastery`).
- **Leaked Internal IDs:** Scanned `10-lin-10-networking-diagnostics.json`, `11-lin-11-ssh-remote-workflows.json`, `12-lin-12-wsl2-troubleshooting-workflows.json`, and all 3 SVGs (`linux-network-wsl2-dns.svg`, `ssh-handshake-tunnel.svg`, `wsl2-config-triage.svg`) for `EXP-\d+` and claim IDs (`NET-`, `WSL-`, `SYS-`, `SEC-`, `SH-`, `FS-`, `KRN-`, `PRC-`, `PKG-`) — `0` matches found.
- **Technical Accuracy & Safety:** Networking (`ip`, `ss -tulnp` unprivileged PID limits, ICMP `ping` vs TCP/443, `getent` vs `dig`, WSL2 empty `/etc/netplan` + `/mnt/wsl/resolv.conf` `foreign` mode vs bare-metal `127.0.0.53`), SSH (`known_hosts` vs `authorized_keys`, `StrictModes` `700`/`600`, `/mnt/c` `0777` failure, `ssh-agent` scope, no routine `StrictHostKeyChecking=no`), and WSL2 (`.wslconfig` vs `/etc/wsl.conf`, `wsl --shutdown` vs destructive `wsl --unregister`, `ext4.vhdx` dynamic growth, `CurrentBuild 26300` / `26H2` vs `10.0`/`ProductName`, 4-layer reversible triage) all align with the evidence register and research docs.
- **Environment Honesty & Metadata:** `network-sim` (Ch 10) and `wsl-local` (Ch 11–12) are honestly labeled as browser simulations alongside safe local commands (disposable `/tmp` keygen in Ch 11, split Windows PowerShell vs Linux guest in Ch 12). `book.json`, `curriculum-map.json`, `glossary.json`, `references.json`, and `quality-report.json` (`lifecycleStatus: "draft"`, `pedagogicalVerification: "pending_human_review"`) are consistent.

---

## Findings Register

### P1-1 — Unspecified remote username in `lin11-p3`
- **Location:** `content/samples/linux-engineering-fundamentals/chapters/11-lin-11-ssh-remote-workflows.json` (`practice[2]` / `lin11-p3`)
- **Issue:** The `fill-code` prompt (`"Forward local port 15432 to 127.0.0.1:5432 on bastion.example (without opening a remote shell, -N)."`) never specifies a remote username, yet `BLANK_2` (`__BLANK_2__@bastion.example`) only accepts `["deploy", "ubuntu", "ops", "user"]`. Valid usernames such as `admin`, `alice`, or `ec2-user` are graded incorrect.
- **Why it harms learning:** Learners who correctly understand `ssh -N -L` port-forwarding syntax can fail the exercise due to guessing an unspecified username, undermining confidence in automated feedback.
- **Concrete correction:** Specify the username explicitly in `prompt` (e.g., `... on bastion.example as user deploy (without opening a remote shell, -N).`) and set `acceptedAnswers` to `["deploy"]`.

### P1-2 — `lin12-q2` does not assess `lin12-obj-2` (`ext4` vs `/mnt/c` and `ext4.vhdx` behavior)
- **Location:** `content/samples/linux-engineering-fundamentals/chapters/12-lin-12-wsl2-troubleshooting-workflows.json` (`learningObjectives[1]` / `lin12-obj-2` and `assessment.questions[1]` / `lin12-q2`)
- **Issue:** `lin12-obj-2` (*"Choose ext4 ($HOME) over /mnt/c (DrvFs/9p) for small-file developer workloads based on observed measurements and ext4.vhdx behavior"*) maps to `["lin12-p2", "lin12-q2"]` and is not covered by `lin12-mastery`. However, `lin12-q2` asks *"Which WSL command is DESTRUCTIVE and permanently deletes a distribution's ext4.vhdx virtual disk?"* (`wsl --unregister <distro>`), which assesses WSL2 command safety rather than `ext4` vs `/mnt/c` small-file performance or `ext4.vhdx` dynamic growth/non-shrinking behavior.
- **Why it harms learning:** The only summative assessment item mapped to `lin12-obj-2` does not verify whether the learner can evaluate `ext4` vs `/mnt/c` for small-file workloads or `ext4.vhdx` disk growth behavior.
- **Concrete correction:** Replace `lin12-q2` with a question that directly assesses `ext4` vs `/mnt/c` small-file metadata performance and `ext4.vhdx` dynamic growth/non-shrinking, and preserve the `wsl --unregister` safety check under `lin12-obj-1` as `lin12-q4`.

### P2-1 — `lin10-mastery` overclaims coverage of `lin10-obj-3`
- **Location:** `content/samples/linux-engineering-fundamentals/chapters/10-lin-10-networking-diagnostics.json` (`assessment.masteryChallenge.objectiveIds` / `lin10-mastery` and `learningObjectives[2]` / `lin10-obj-3`)
- **Issue:** `lin10-mastery` (`diagnose_network`) checks interface state, default route, DNS presence, `127.0.0.1` bind isolation, and unprivileged `ss -p` PID visibility (`lin10-obj-1`, `lin10-obj-2`), but does not test bare-metal Ubuntu Netplan/`127.0.0.53` vs. WSL2 `/mnt/wsl/resolv.conf` or NAT vs. `mirrored` networking (`lin10-obj-3`).
- **Why it harms learning:** Objective coverage metadata overstates what the coding challenge actually assesses.
- **Concrete correction:** Remove `"lin10-obj-3"` from `lin10-mastery.objectiveIds` and `"lin10-mastery"` from `lin10-obj-3.assessedBy` (since `lin10-q3`, `lin10-q4`, `lin10-p3`, and `lin10-ts2` already assess `lin10-obj-3`).

### P2-2 — Monospace triage line in `wsl2-config-triage.svg` risks border contact/clipping
- **Location:** `content/samples/linux-engineering-fundamentals/assets/diagrams/wsl2-config-triage.svg` (line 17)
- **Issue:** The monospace line `1. Disk/Mounts (df, findmnt) -> 2. Perms/Creds (stat, id) -> 3. Proc/systemd (ps, journalctl) -> 4. Net/DNS (ip, ss)` (108 characters at `font-size="11"`, ~713 px) is wider than its `704` px container (`<rect x="28" width="704">`), risking border contact or clipping depending on the system monospace font.
- **Why it harms learning:** Clipped or border-overlapping text reduces diagram legibility.
- **Concrete correction:** Reduce `font-size` on that `<text>` element from `11` to `9.5` (or wrap onto two lines) so it fits comfortably inside the `704` px box.

### P3-1 — Minor `rsync` omission in `lin-11` vs `CHAPTER_SPECIFICATIONS_PART2.md`
- **Location:** `content/samples/linux-engineering-fundamentals/chapters/11-lin-11-ssh-remote-workflows.json` (`lin11-obj-3`, `explanation`)
- **Issue:** `CHAPTER_SPECIFICATIONS_PART2.md` specifies `scp/rsync` for `lin11-obj-3`, whereas the authored chapter uses `scp/sftp` and omits `rsync`.
- **Why it harms learning:** Minor spec drift; `rsync` over SSH is a common engineering sync tool mentioned in the specification.
- **Concrete correction:** Mention `rsync -avz` alongside `scp`/`sftp` in `lin-11` (`lin11-obj-3` and `explanation`).
