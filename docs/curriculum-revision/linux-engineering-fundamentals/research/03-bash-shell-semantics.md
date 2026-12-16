# 03 — Bash Shell Semantics and Command Execution

## Essential Concepts

- **Quoting Rules (Bash `3.1.2` / POSIX `2.2`):** Escape (`\`, `\newline` line continuation), single quotes (`'...'`, literal, no `'` inside), double quotes (`"..."`, preserves literals except `$`, `` ` ``, `\`, and `!` if history expansion is enabled), ANSI-C quoting (`$'...'`).
- **Expansion Order (Bash `3.5 Shell Expansions`):** After splitting input into tokens, Bash performs expansions as follows:
  1. **Brace expansion**
  2. **Tilde expansion, parameter and variable expansion, arithmetic expansion, command substitution, and (where supported) process substitution** — performed **at the same time in a left-to-right fashion**, rather than as separate strictly ordered passes
  3. **Word splitting** (`$IFS`, on unquoted results of the preceding expansions)
  4. **Filename expansion** (globbing)
  5. **Quote removal** (always performed last)

  *Pedagogical distinction:* Textbooks often list tilde, parameter, command substitution, arithmetic, and process substitution as numbered steps for clarity, but in Bash's actual implementation (`3.5`) they execute in a single left-to-right pass (so order depends on left-to-right position in a word, not a fixed hierarchy among those five).
- **Command Search & Execution Order — POSIX vs. Bash (CRITICAL DISTINCTION):**
  - **POSIX.1-2024 (`2.9.1.4`):** When a command name contains no `/`: (1a) **Special built-in utility** (`2.15`, e.g., `eval`, `exec`, `export`, `set`, `exit`, `trap`), (1b) Unspecified-results table (`declare`, `local`, `source`, `shopt`, etc.), (1c) **Shell function**, (1d) **Intrinsic utility** (`1.7`, e.g., `cd`, `read`, `pwd`), (1e) **`$PATH` search** (including regular built-ins associated with the found directory, or non-built-in execution).
  - **GNU Bash Default Mode (`man bash` `COMMAND EXECUTION`):** (1) **Shell function** (functions override even special built-ins!), (2) **Shell built-in** (special or regular), (3) **`$PATH` search** (via hash table, or `command_not_found_handle`, else exit `127`).
  - **GNU Bash POSIX Mode (`bash --posix` / `set -o posix`):** Restores POSIX rule forbidding functions from overriding special built-ins.
- **Shell Execution Environment & Subshells (POSIX `2.13`):** Subshells inherit a copy of FDs, `pwd`, `umask`, traps, variables, and functions; mutations inside a subshell (including pipeline stages in Bash default mode) do not affect the parent shell.
- **Conditionals & Error Handling:** `[[ ... ]]` (Bash compound command: no word splitting or globbing on operands) vs. `[` / `test` (standard utility: subject to word splitting/globbing); `set -euo pipefail` caveats.

## Authoritative Sources & Versions

- POSIX.1-2024 (Issue 8) Shell Command Language (`V3_chap02.html`, `2.2`, `2.9.1.4`, `2.13`, `2.15`): https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
- GNU Bash Reference Manual (`3.1.2`, `3.5`, `6.4`, `#The-Set-Builtin`): https://www.gnu.org/software/bash/manual/bash.html
- Local `man bash` (`COMMAND EXECUTION`, `bash 5.2.21(1)-release` on Ubuntu 24.04.5).
- Local `dash 0.5.12-6ubuntu5` (`/bin/sh -> /usr/bin/dash` on Ubuntu 24.04.5).

## Portability & Scope Separation

| Behavior / Mechanism | Scope | Notes |
| :--- | :--- | :--- |
| Quoting, parameter/command/arithmetic expansion, `$IFS` splitting, `$PATH` lookup | Portable (POSIX.1-2024) | Core `sh` specification |
| Special built-in precedes shell function in lookup | Portable (POSIX.1-2024 `2.9.1.4`); `dash`; `bash --posix` | **Reversed** in Bash default mode |
| `set -o pipefail` | Standardized in POSIX.1-2024 Issue 8; supported in Bash 5.2 | **NOT supported** in Ubuntu 24.04.5 `dash 0.5.12-6ubuntu5` (`Illegal option -o pipefail`) |
| `[[ ... ]]`, `{1..5}` brace expansion, `<(cmd)` process substitution, arrays, `local` | Bash-specific (or ksh/zsh) | Not valid in POSIX `sh` / `dash` |
| `/bin/sh -> /usr/bin/dash` | Ubuntu / Debian-specific | Scripts using `#!/bin/sh` run under `dash`, not `bash` |

## Research Evidence Register

| ID | Statement | Evidence Class | Primary Source & Section | Version / Environment | Status & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| SH-01 | Bash expands tokens in 5 stages: brace expansion; a simultaneous left-to-right pass for tilde, parameter/variable, arithmetic, command substitution, and process substitution; word splitting; filename expansion; and quote removal last. | **A** | GNU Bash Reference Manual `3.5 Shell Expansions` | Bash 5.2 | Verified verbatim. |
| SH-02 | Inside single quotes, all characters are literal and a single quote cannot appear even if preceded by `\`. | **A** | POSIX.1-2024 `2.2.2`; Bash Manual `3.1.2` | POSIX.1-2024 / Bash 5.2 | Verified. |
| SH-03 | In POSIX.1-2024 (`2.9.1.4`), command search without `/` checks: (1a) special built-in, (1b) unspecified-results table, (1c) shell function, (1d) intrinsic utility, (1e) `PATH`. | **A, B** | POSIX.1-2024 `2.9.1.4`; `bash --posix -c 'eval() { echo func_eval; }; eval echo hi'` -> `` `eval': is a special builtin``; `dash -c` -> `Syntax error: Bad function name` (2026-12-15) | POSIX.1-2024; `bash --posix`; `dash 0.5.12` | **Corrected** from prior draft which inverted functions and special built-ins. |
| SH-04 | In Bash default mode, shell functions are searched *before* all built-ins (including special built-ins), then built-ins, then `PATH`. | **A, B, F** | `man bash` `COMMAND EXECUTION`; `bash -c 'eval() { echo "func_eval"; }; eval echo hi'` -> `func_eval` (2026-12-15) | GNU Bash `5.2.21(1)-release` | Verified locally; differs from POSIX default. |
| SH-05 | Words between `[[` and `]]` do not undergo word splitting or filename expansion; `<` and `>` compare lexicographically by current locale. | **A, F** | Bash Manual `6.4 Bash Conditional Expressions` | Bash 5.2 (not POSIX `sh`) | Verified. |
| SH-06 | `set -o pipefail` is standardized in POSIX.1-2024 Issue 8 and supported in Bash 5.2, but **fails** in Ubuntu 24.04.5 `/bin/sh` (`dash 0.5.12-6ubuntu5`). | **A, B, F** | Bash Manual `#The-Set-Builtin`; `readlink -f /bin/sh` -> `/usr/bin/dash`; `sh -c 'set -o pipefail'` -> `sh: 1: set: Illegal option -o pipefail` (`rc=2`) (2026-12-15) | POSIX.1-2024; Bash 5.2.21; `dash 0.5.12-6ubuntu5` | Verified locally. Do **not** teach `set -o pipefail` as portable to `#!/bin/sh` on Ubuntu 24.04. |
| SH-07 | In Bash default mode, pipeline stages run in subshells, so variable assignments inside `echo after \| read x` do not persist in the parent shell, unlike `read x < <(echo after)`. | **A, B, F** | `man bash` (`lastpipe`); local test `after_pipe_read_x=before` vs `after_procsub_read_x=after` (2026-12-15) | GNU Bash `5.2.21` | Verified locally. |

## Common Technical Misconceptions

1. **Thinking `echo $var` passes one argument:** Unquoted `$var` undergoes word splitting (`$IFS`) and globbing (`*`, `?`), breaking filenames with spaces. Always quote `"$var"`.
2. **Assuming `cmd1 | while read ...` updates parent variables:** Pipeline stages run in subshells in Bash default mode.
3. **Treating `set -e` as a simple try/catch:** `set -e` (`errexit`) is suppressed inside `if`, `while`, `&&`/`||` conditions, and has subtle interactions with functions and subshells.
4. **Assuming POSIX.1-2024 standardization means `#!/bin/sh` supports `pipefail`:** Ubuntu 24.04's `/bin/sh` (`dash 0.5.12`) rejects `set -o pipefail`.

## Conflicting or Version-Sensitive Information

- **POSIX.1-2024 vs. `dash` (`pipefail`):** Standardized in POSIX.1-2024 Issue 8, not yet implemented in Ubuntu 24.04.5's `dash 0.5.12-6ubuntu5`.
- **POSIX vs. Bash command lookup:** POSIX places special built-ins before functions; Bash default mode places functions before all built-ins.

## Topics Requiring Practical Experimentation

- Completed for `dash` `pipefail`, `bash` vs. `bash --posix` lookup, and pipeline subshell scoping (2026-12-15).
