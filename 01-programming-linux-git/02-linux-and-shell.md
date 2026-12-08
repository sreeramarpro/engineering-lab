# Phase 1B — Linux & Shell: What Does What (In Sequence)

Open your WSL Ubuntu terminal in the workspace whenever practicing these:
```powershell
wsl --cd "c:\Users\ayith\OneDrive\Desktop\learning\01-programming-linux-git\linux-labs"
```

---

## Step 1: Where Am I & What Is Here? (Navigation)

| Command | What It Does | Example |
| :--- | :--- | :--- |
| `pwd` | **P**rint **W**orking **D**irectory — shows your current full folder path. | `pwd` |
| `ls` | Lists files and folders in the current directory. | `ls` |
| `ls -la` | `-l` = long format (permissions, owner, size, date); `-a` = include hidden files (starting with `.`). | `ls -la` |
| `cd <dir>` | **C**hange **D**irectory. `cd ..` goes up one level; `cd ~` goes to your home folder; `cd -` jumps to the previous folder. | `cd ..` |
| `which <cmd>` | Shows the exact file path of the executable that runs when you type `<cmd>`. | `which python3` |
| `man <cmd>` | Opens the built-in **man**ual page for `<cmd>` (press `q` to quit). | `man grep` |

---

## Step 2: Inspecting Files (Without Opening an Editor)

| Command | What It Does | When To Use |
| :--- | :--- | :--- |
| `cat file` | Prints the entire file to the terminal at once. | Small files only (config files, short logs). |
| `less file` | Opens a scrollable viewer (`Space` = page down, `/word` = search, `q` = quit). | Large files so your terminal doesn't flood. |
| `head -n 5 file` | Prints only the **first** 5 lines. | Checking CSV/log headers and format. |
| `tail -n 5 file` | Prints only the **last** 5 lines. | Seeing the most recent log entries. |
| `tail -f file` | **F**ollows the file live, printing new lines as they are appended. | Watching live server/pipeline logs. |
| `wc -l file` | **W**ord **C**ount with `-l` = counts **lines** in the file. | Quick row/event count. |

---

## Step 3: Creating, Moving, Deleting & Permissions

| Command | What It Does | Notes |
| :--- | :--- | :--- |
| `mkdir -p a/b/c` | Creates directory `a/b/c`; `-p` creates missing parent folders and doesn't fail if it already exists. | Safe for scripts. |
| `touch file` | Creates an empty file (or updates its modified timestamp if it exists). | Quick file creation. |
| `cp src dst` | Copies `src` to `dst`. Add `-r` for folders (`cp -r dir1 dir2`). | Keeps original intact. |
| `mv src dst` | Moves or renames `src` to `dst`. | Used for both moving and renaming. |
| `rm file` | Permanently deletes `file` (no Recycle Bin!). `rm -rf dir` force-deletes a folder recursively. | **Double-check path before `rm -rf`!** |
| `chmod +x script.sh` | Adds e**x**ecute permission so `./script.sh` can be run as a program. | Required for Bash scripts. |

### Understanding `ls -l` Permissions (e.g. `-rwxr-xr--`)
- Position 1: `-` (file) or `d` (directory)
- Next 3 (`rwx`): **Owner** can Read (`r`), Write (`w`), Execute (`x`)
- Next 3 (`r-x`): **Group** can Read, Execute (not Write)
- Last 3 (`r--`): **Others** can Read only
- Numeric shorthand: `r=4, w=2, x=1` -> `chmod 755` = `rwxr-xr-x`, `chmod 600` = `rw-------` (private SSH keys).

---

## Step 4: Streams, Redirection & Pipes (The Shell Superpower)

Every Linux command has **3 standard streams**:
- `stdin` (`0`): Input coming into the command
- `stdout` (`1`): Normal output going out
- `stderr` (`2`): Error messages going out

| Operator | What It Does | Example |
| :--- | :--- | :--- |
| `cmd > file` | Sends `stdout` to `file`, **overwriting** `file`. | `head -n 3 sample_app.log > top3.log` |
| `cmd >> file` | Sends `stdout` to `file`, **appending** to the end. | `echo "done" >> run.log` |
| `cmd 2> err.log` | Sends **errors** (`stderr`) to `err.log`. | `ls /nope 2> err.log` |
| `cmd > out.log 2>&1` | Sends `stdout` to `out.log`, and redirects `stderr` (`2`) to the same place as `stdout` (`&1`). | Capturing full logs of a job. |
| `cmd1 \| cmd2` | **Pipe**: sends `stdout` of `cmd1` directly into `stdin` of `cmd2` (streaming, no temp files). | `grep "ERROR" sample_app.log \| wc -l` |

---

## Step 5: Text & Log Processing Tools (Data Wrangling in Shell)

| Command | What It Does | Example & Breakdown |
| :--- | :--- | :--- |
| `grep "PAT" file` | Prints lines matching `"PAT"`. Useful flags: `-i` (ignore case), `-v` (invert/exclude), `-c` (count), `-E` (regex). | `grep -c "ERROR" sample_app.log` -> counts lines containing `ERROR`. |
| `cut -d' ' -f3` | Splits each line on delimiter (`-d' '`) and prints field 3 (`-f3`). | `cut -d' ' -f1 sample_app.log` -> prints column 1 (timestamps). |
| `sort` | Sorts lines alphabetically (`-n` = numeric, `-r` = reverse, `-k2` = by column 2). | `sort -nr` -> largest numbers first. |
| `uniq -c` | Collapses **adjacent** identical lines and prefixes each with its count (`-c`). **Always `sort` before `uniq`!** | `... \| sort \| uniq -c \| sort -nr` -> frequency table! |
| `sed 's/old/new/g'` | **S**tream **Ed**itor: replaces `old` with `new` on every line (`g` = all matches on line, not just first). | `sed 's/T/ /; s/Z//' sample_app.log` -> cleans ISO timestamps. |
| `awk '{print $1, $3}'` | Splits each line into fields `$1, $2, ...` automatically (by whitespace), runs condition/math, prints formatted output. | `awk '$4 == "status=500" {print $1, $3}' sample_app.log` |
| `jq '.field'` | Parses JSON / JSONL and extracts/filters structured fields cleanly. | `jq -r 'select(.status=="failed") \| .event_id' sample_events.jsonl` |

---

## Step 6: Processes, Ports & Environment

| Command | What It Does |
| :--- | :--- |
| `env` | Lists all environment variables (`PATH`, `HOME`, etc.) in the current shell. |
| `export MY_VAR="hello"` | Sets `MY_VAR` and exports it so child commands/scripts can read it. |
| `echo "$MY_VAR"` | Prints the value of `MY_VAR` (always double-quote `"$VAR"` so spaces don't break commands). |
| `ps aux` | Lists all currently running processes with their PID (Process ID). |
| `kill <PID>` | Asks process `<PID>` to stop cleanly (`SIGTERM`). `kill -9 <PID>` force-kills immediately (`SIGKILL`). |
| `ss -tulnp` | Shows which processes are listening on which TCP/UDP network ports. |
| `curl -i URL` | Makes an HTTP request from the terminal; `-i` includes response HTTP headers & status code. |

---

## Step 7: Writing Safe Bash Scripts

Every Bash script you write should start with these 2 lines:

```bash
#!/usr/bin/env bash
set -euo pipefail
```

| Part | What It Does |
| :--- | :--- |
| `#!/usr/bin/env bash` | **Shebang**: tells Linux to run this file using `bash` when executed as `./script.sh`. |
| `set -e` | Exit immediately if any command returns a non-zero (failure) exit code. |
| `set -u` | Treat unset variables as an error instead of silently expanding to empty string `""`. |
| `set -o pipefail` | In `a \| b`, fail if `a` fails (by default Bash only checks the exit code of `b`). |
| `$#` / `$1` | `$#` = number of arguments passed; `$1` = first argument. |
| `echo "err" >&2` | Writes an error message to `stderr` instead of `stdout`. |
| `exit 0` / `exit 1` | Exits the script: `0` always means success; any non-zero (`1`, `2`, ...) means failure. |

---

## Step 8: Practice Now

Open [linux-labs/README.md](./linux-labs/README.md) and run Drills 1–4 inside WSL against `sample_app.log` and `sample_events.jsonl`.
