# Pilot Specification — `py-07-file-handling` (Order 15, Week 10)

- **Title:** Files and the Filesystem
- **Module:** `python-real-apps` (M4: Modules & Data Exchange)
- **Position & Prerequisites:** Order 15 (`prerequisites: ["py-09-exceptions-validation", "py-04-strings-comprehensions", "py-19-text-bytes-encodings"]`). Retains legacy `py-07-file-handling` ID for `linux-02-filesystem-navigation` (JSON/CSV split to `py-20-json-csv`).
- **Estimated Effort:** 120 min (`estimatedMinutes: 120`).

## Learning Outcomes
1. `py-07-file-handling-obj-1` (*understand*): Describe Python's layered I/O stack (`TextIOWrapper` → `BufferedWriter`/`BufferedReader` → `FileIO` → OS file descriptor).
2. `py-07-file-handling-obj-2` (*apply*): Read and write text/binary files safely using `pathlib.Path`, `with open(..., encoding="utf-8")`, and modes `'r'`, `'w'`, `'a'`, `'x'`, `'b'`.
3. `py-07-file-handling-obj-3` (*analyze*): Diagnose buffering/flush visibility bugs, CRLF/LF newline issues, `FileNotFoundError`, and Windows vs POSIX path errors.
4. `py-07-file-handling-obj-4` (*apply*): Process large files lazily line-by-line and implement atomic file replacement via temporary file + `os.replace`.

## Conceptual Coverage & Internal Mechanisms
- `io` stack: text encoding/newline translation in `TextIOWrapper`, user-space buffering in `BufferedWriter`, OS syscalls in `FileIO`.
- Mandatory `encoding="utf-8"` (`[VER]` 3.14 locale-dependent default vs 3.15 PEP 686 UTF-8 default).
- `pathlib.Path` (`/`, `read_text`, `write_text`, `iterdir`, `glob`, `PureWindowsPath` vs `PurePosixPath`).
- Atomic write pattern (`tempfile.NamedTemporaryFile` in same directory + `flush()` + `os.replace()`).
- Sandbox honesty: Pyodide writes to Emscripten's virtual in-memory filesystem (ephemeral on reload; host disk untouched).

## Lesson Structure, Worked Examples & Visuals
- **Sections:** `A, B, C, D, E, F, T, G, H`.
- **Visuals:** `visualization.id: "python-files"` + SVG `assets/python-io-layers.svg`.
- **Worked Examples:** (1) `with open(..., encoding="utf-8")` lazy line counter; (2) Buffered write invisible until `flush()`/`close()`; (3) Atomic config replacement with `os.replace()`.
- **Misconceptions:** "`open()` writes to disk immediately on `.write()`"; "Hardcoded `C:\\...` or `/` strings work cross-platform"; "`.read()` is fine for multi-GB logs".

## Practical Experiment & Assessments
- **Experiment (`pyodide`):** Virtual-FS lab observing un-flushed buffer vs `flush()`, `'w'` truncation vs `'x'` exclusive creation, and `os.replace()`.
- **Practice:** `py07-p1` (`mcq`: `with` + `encoding="utf-8"` & modes, `questionVersion: "2.0.0"`), `py07-p2` (`coding`: lazy line filter counting errors, `questionVersion: "2.0.0"`), `py07-p3` (`ordering`: atomic replacement steps).
- **Assessment & Mastery:** `py07-a1` (`mcq`: buffering/encoding failure diagnosis, `questionVersion: "2.0.0"`), `py07-a2` (`debugging`: fix non-atomic write & missing `encoding="utf-8"`), `py07-mastery` (`coding`: tolerant lazy log summarizer writing summary atomically into a `tempfile.TemporaryDirectory()`).
- **Troubleshooting:** `UnicodeDecodeError` from omitted `encoding="utf-8"`; `FileNotFoundError` from CWD assumptions.
- **Adjacent Links:** `py-19-text-bytes-encodings`, `py-20-json-csv`, `linux-02-filesystem-navigation`.
- **Verification:** Pyodide `3.12.7` + Local Python `3.14` (`3.15` `Not verified`).
