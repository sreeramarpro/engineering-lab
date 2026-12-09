import { Lesson } from '@/types/curriculum';

export const PYTHON_REAL_APPS_LESSONS: Lesson[] = [
  {
    id: 'py-07-file-handling',
    slug: 'file-handling-csv-json-text',
    courseId: 'python',
    moduleId: 'python-real-apps',
    moduleTitle: 'Module 2: Python for Real Applications',
    order: 7,
    week: 4,
    title: 'File Handling: CSV, JSON and Text Files',
    shortDescription:
      'Read and write text, CSV, and JSON files safely using `pathlib.Path`, `with` context managers, UTF-8 encoding, and `newline=""`.',
    estimatedMinutes: 40,
    prerequisites: ['py-03-collections', 'py-04-strings-comprehensions'],
    relatedLessons: ['linux-02-filesystem-navigation', 'cs-06-memory-cpu-storage'],
    keywords: ['pathlib', 'open', 'with', 'utf-8', 'csv.DictReader', 'csv.DictWriter', 'json.loads', 'json.dumps'],
    objectives: [
      'Use `pathlib.Path` instead of string concatenation for cross-platform Windows/Linux paths.',
      'Explain why `with open(...)` guarantees file descriptors close even when exceptions occur.',
      'Avoid Windows `cp1252` encoding crashes and CSV blank-line bugs using `encoding="utf-8"` and `newline=""`.',
      'Serialize and deserialize structured data with `csv` and `json`.',
    ],
    explanation: {
      overview: [
        'Programs lose all in-memory state when they exit. Persistent engineering workflows read inputs from disk and write clean outputs to `.txt`, `.csv`, and `.json` files.',
        'In modern Python, `pathlib.Path` replaces fragile string paths (`"data\\\\users.csv"` on Windows vs `"data/users.csv"` on Linux) with clean objects: `Path("data") / "users.csv"`.',
        'Always open files with `with open(path, mode, encoding="utf-8") as f:`. The `with` block is a context manager that guarantees the OS file handle flushes and closes automatically, even if an error happens halfway through.',
      ],
      whyItExists:
        'Operating systems limit how many file descriptors a process can keep open and buffer writes in RAM until flushed; leaking handles causes data loss and `OSError: Too many open files`.',
      problemItSolves:
        'Standardizes cross-platform paths, deterministic UTF-8 encoding across Windows/Linux, and reliable resource cleanup.',
      definitions: [
        {
          term: 'Context Manager (`with`)',
          definition:
            'Protocol (`__enter__` / `__exit__`) guaranteeing cleanup code runs whenever execution exits the indented block, normally or via exception.',
        },
        {
          term: 'JSON vs CSV',
          definition:
            'CSV stores flat tabular rows (strings only — numbers must be parsed back!); JSON preserves nested objects, arrays, numbers, booleans, and `null`.',
        },
      ],
      realWorldExamples: [
        'Your Personal Data Collector capstone reads raw API JSON responses, validates records, and exports both `.csv` (for spreadsheets/SQL) and `.json` (preserving nested metadata).',
      ],
      codeExamples: [
        {
          title: 'Cross-platform Path + CSV + JSON writing',
          language: 'python',
          code: `import csv, json
from pathlib import Path

out_dir = Path("output")
out_dir.mkdir(parents=True, exist_ok=True)

rows = [{"city": "Tokyo", "temp_c": 21.5}]

# Windows-safe CSV writing: ALWAYS pass encoding="utf-8" and newline=""
with (out_dir / "weather.csv").open("w", encoding="utf-8", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=["city", "temp_c"])
    writer.writeheader()
    writer.writerows(rows)

(out_dir / "weather.json").write_text(
    json.dumps(rows, indent=2, ensure_ascii=False), encoding="utf-8"
)`,
        },
      ],
      misconceptions: [
        {
          myth: 'Omitting `encoding="utf-8"` in `open()` is fine because Python defaults to UTF-8 everywhere.',
          reality:
            'On Windows (including Python 3.14 without UTF-8 mode enabled), `open()` can default to `cp1252` (ANSI), which crashes with `UnicodeEncodeError` or `UnicodeDecodeError` on emoji or accented characters! Always specify `encoding="utf-8"`.',
        },
      ],
    },
    internals: {
      summary:
        '`open()` requests a file descriptor from the OS kernel and wraps it in buffered Python `TextIOWrapper` that encodes/decodes UTF-8 bytes to Python `str`.',
      mechanismSteps: [
        {
          step: 1,
          title: 'OS File Descriptor',
          detail: 'Kernel opens the inode and returns an integer FD; Python buffers writes in an 8KB user-space buffer to minimize syscalls.',
        },
        {
          step: 2,
          title: 'UTF-8 Codec Layer',
          detail: 'Converts Python `str` code points into UTF-8 bytes on write and decodes bytes back to `str` on read.',
        },
        {
          step: 3,
          title: 'Deterministic `__exit__` Flush & Close',
          detail: 'Exiting `with` flushes the 8KB buffer to the OS and closes the FD, preventing truncated files.',
        },
      ],
      deepDiveNote:
        'Why `newline=""` for `csv`? Python’s `csv` module writes `\\r\\n` line endings itself; without `newline=""`, Python’s text wrapper translates `\\n` to `\\r\\n` again on Windows, producing `\\r\\r\\n` and blank lines in Excel!',
    },
    visualization: {
      id: 'python-files',
      title: 'File Buffer, Encoding & CSV/JSON Transform Explorer',
      description:
        'Toggle encoding (`utf-8` vs `cp1252`) and CSV `newline` settings to observe byte-level outputs and Windows double-newline pitfalls.',
      whatYouAreSeeing:
        'How Python text buffers encode characters into bytes and why `csv.DictWriter` needs `newline=""`.',
    },
    experiment: {
      title: 'Parse CSV & JSON Using Virtual Filesystem in Browser',
      instructions:
        'Run the experiment writing and reading real files inside Pyodide’s in-memory MemFS (`/tmp`), then inspect how CSV turns numbers into strings while JSON preserves types.',
      runtime: 'pyodide',
      starterCode: `import csv
import json
from pathlib import Path

work = Path("/tmp/lab_files")
work.mkdir(parents=True, exist_ok=True)

records = [
    {"id": 101, "service": "auth", "ok": True, "latency_ms": 14.2},
    {"id": 102, "service": "billing", "ok": False, "latency_ms": 210.5},
]

csv_path = work / "events.csv"
with csv_path.open("w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["id", "service", "ok", "latency_ms"])
    w.writeheader()
    w.writerows(records)

json_path = work / "events.json"
json_path.write_text(json.dumps(records, indent=2), encoding="utf-8")

with csv_path.open("r", encoding="utf-8", newline="") as f:
    csv_rows = list(csv.DictReader(f))

json_rows = json.loads(json_path.read_text(encoding="utf-8"))

print("CSV row 0 types:", {k: type(v).__name__ for k, v in csv_rows[0].items()})
print("JSON row 0 types:", {k: type(v).__name__ for k, v in json_rows[0].items()})
`,
      suggestedTweaks: [
        'Add an accented name like `"São Paulo"` and verify `ensure_ascii=False` preserves the character in JSON.',
        'Read `csv_path.read_text(encoding="utf-8")` to inspect raw comma-separated lines.',
      ],
      whyItHappens:
        'CSV is a plain-text tabular format with no type tags, so `csv.DictReader` yields every cell as `str`. JSON encodes `int`, `float`, `bool`, and `null` directly in syntax.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_07_files.py',
        terminalCommands: ['python exp_07_files.py'],
        comparisonNote: 'In Pyodide, `/tmp` is an in-memory Emscripten filesystem wiped on worker reset. Locally, replace `/tmp/lab_files` with `Path("./lab_files")` to inspect real files in VS Code.',
      },
    },
    practice: [
      {
        id: 'py07-p1',
        kind: 'mcq',
        title: 'Preventing Blank Rows in Windows CSVs',
        prompt: 'Why must you pass `newline=""` when opening a file for `csv.writer` or `csv.DictWriter`?',
        options: [
          'It strips all spaces from cells.',
          'It prevents double line-ending translation on Windows (`\\r\\r\\n` blank rows).',
          'It deletes existing file contents.',
          'It converts JSON to CSV automatically.',
        ],
        correctAnswer: 1,
        hints: ['Python’s `csv` module handles `\\r\\n` internally.'],
        explanation: 'Without `newline=""`, Python translates `\\n` again on Windows, creating blank rows between records.',
      },
      {
        id: 'py07-p2',
        kind: 'coding',
        title: 'Convert CSV Text to Typed JSON Summary',
        prompt:
          'Write `csv_to_active_json(csv_text: str) -> str` that parses CSV text (columns `name,active,score`) using `io.StringIO` + `csv.DictReader`, keeps only rows where `active.lower() == "true"`, converts `score` to `int`, and returns a JSON string of `[{"name": ..., "score": ...}, ...]`.',
        starterCode: `import csv, io, json

def csv_to_active_json(csv_text: str) -> str:
    # TODO: Parse csv_text, filter active == 'true', convert score to int, return json.dumps(...)
    pass
`,
        pythonTestHarness: `raw = "name,active,score\\nAlice,true,92\\nBob,false,40\\nCara,TRUE,88\\n"
parsed = json.loads(csv_to_active_json(raw))
assert parsed == [{"name": "Alice", "score": 92}, {"name": "Cara", "score": 88}], parsed
print("ALL_TESTS_PASSED")`,
        hints: [
          'Wrap `csv_text` in `io.StringIO(csv_text)` and pass it to `csv.DictReader(...)`.',
          'Remember `row["score"]` from `DictReader` is a `str`—convert with `int(row["score"])`.',
        ],
        explanation: 'Combining `csv.DictReader` with explicit type conversion bridges untyped CSV cells into typed JSON objects.',
        solutionCode: `import csv, io, json

def csv_to_active_json(csv_text: str) -> str:
    reader = csv.DictReader(io.StringIO(csv_text))
    result = [
        {"name": row["name"], "score": int(row["score"])}
        for row in reader
        if row["active"].strip().lower() == "true"
    ]
    return json.dumps(result)`,
      },
    ],
    practicalApplication: {
      summary: 'Every data ingestion pipeline bridges raw CSV/JSON inputs into clean validated artifacts.',
      useCases: [
        { role: 'Data Engineer', scenario: 'Exports cleaned REST API extracts to UTF-8 CSV and JSON using `pathlib.Path`.' },
      ],
    },
    assessment: {
      passingDescription: 'Answer the encoding question and build the `summarize_jsonl` file processor.',
      questions: [
        {
          id: 'py07-a1',
          kind: 'mcq',
          title: 'Context Manager Guarantees',
          prompt: 'What happens if an exception is raised inside a `with open("out.txt", "w", encoding="utf-8") as f:` block?',
          options: [
            'The file stays open until the OS reboots.',
            'Python automatically calls `f.__exit__()`, closing the file handle before propagating the exception.',
            'The exception is silently ignored.',
            'Python deletes the file automatically.',
          ],
          correctAnswer: 1,
          hints: ['`with` guarantees `__exit__` runs even on errors.'],
          explanation: 'Context managers close resources deterministically while still allowing exceptions to propagate cleanly.',
        },
      ],
      masteryChallenge: {
        id: 'py07-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Safe JSON-Lines (JSONL) Reader',
        prompt:
          'Write `load_valid_jsonl(path: Path) -> tuple[list[dict], int]` that reads a `.jsonl` file (one JSON object per line) using UTF-8, skips blank lines, parses valid JSON `dict` lines into a list, and counts malformed/non-dict lines in the second tuple element.',
        starterCode: `import json
from pathlib import Path

def load_valid_jsonl(path: Path) -> tuple[list[dict], int]:
    # TODO: Read lines safely, parse JSON, count bad lines
    pass
`,
        pythonTestHarness: `p = Path("/tmp/test_events.jsonl")
p.write_text('{"id": 1}\\n\\n{bad json\\n[1, 2]\\n{"id": 2}\\n', encoding="utf-8")
items, bad = load_valid_jsonl(p)
assert items == [{"id": 1}, {"id": 2}], items
assert bad == 2, bad
print("MASTERY_PASSED")`,
        hints: [
          'Use `with path.open("r", encoding="utf-8") as f:` and strip each line.',
          'Catch `json.JSONDecodeError` and check `isinstance(obj, dict)`.',
        ],
        explanation: 'JSONL is widely used for server logs and streaming data because each line can be parsed and validated independently.',
        solutionCode: `import json
from pathlib import Path

def load_valid_jsonl(path: Path) -> tuple[list[dict], int]:
    valid: list[dict] = []
    bad_count = 0
    with path.open("r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
                if isinstance(obj, dict):
                    valid.append(obj)
                else:
                    bad_count += 1
            except json.JSONDecodeError:
                bad_count += 1
    return valid, bad_count`,
      },
    },
  },

  {
    id: 'py-08-http-rest-apis',
    slug: 'http-requests-rest-apis',
    courseId: 'python',
    moduleId: 'python-real-apps',
    moduleTitle: 'Module 2: Python for Real Applications',
    order: 8,
    week: 5,
    title: 'HTTP Requests and REST API Consumption',
    shortDescription:
      'Consume REST APIs cleanly with query parameters, headers, timeouts, status code handling, and pagination.',
    estimatedMinutes: 40,
    prerequisites: ['py-07-file-handling', 'net-04-http-methods-status'],
    relatedLessons: ['net-04-http-methods-status', 'py-09-exceptions-validation'],
    keywords: ['HTTP', 'REST', 'API', 'urllib', 'httpx', 'requests', 'timeout', 'headers', 'pagination'],
    objectives: [
      'Construct safe URLs with encoded query parameters (`urllib.parse.urlencode`).',
      'Always set explicit `timeout` values and descriptive `User-Agent` headers.',
      'Handle HTTP 2xx, 4xx (client/auth/rate-limit), and 5xx (transient server) responses differently.',
      'Implement cursor or page-based pagination loops without infinite loops.',
    ],
    explanation: {
      overview: [
        'Most modern software communicates over HTTP APIs. In Python, the standard library ships `urllib.request` + `urllib.parse`, while real production codebases typically install `httpx` or `requests` inside a virtual environment.',
        'Calling an external API across the internet is unreliable compared to calling a local function: packets drop, servers rate-limit (`429`), servers crash (`503`), and payloads change.',
        'Every production HTTP client follows four rules: (1) always pass an explicit `timeout`, (2) encode query parameters with a library rather than string f-strings, (3) check status codes and `Content-Type` before parsing JSON, and (4) respect rate limits.',
      ],
      whyItExists:
        'Manual string URL building breaks on spaces or `&` characters, and calls without timeouts hang worker processes forever if a remote server stalls.',
      problemItSolves:
        'Gives Python applications a reliable, predictable way to pull live data from third-party services and internal microservices.',
      definitions: [
        {
          term: 'Query String Encoding',
          definition:
            'Converting key-value parameters (`{"q": "c++ & python"}`) into percent-encoded URL form (`?q=c%2B%2B+%26+python`) so reserved characters do not corrupt the URL.',
        },
        {
          term: 'Idempotency',
          definition:
            'An operation (`GET`, `PUT`, `DELETE`) that produces the same server state if executed once or retried multiple times—safe to retry on network timeout; `POST` usually is NOT idempotent.',
        },
      ],
      realWorldExamples: [
        'Fetching paginated GitHub issues (`?page=1&per_page=100`) until the returned list is empty or `Link: rel="next"` disappears.',
      ],
      codeExamples: [
        {
          title: 'Stdlib urllib.request (works zero-dependency) vs httpx',
          language: 'python',
          code: `import json
from urllib.parse import urlencode
from urllib.request import Request, urlopen

params = urlencode({"latitude": 51.5, "longitude": -0.12, "current_weather": "true"})
url = f"https://api.open-meteo.com/v1/forecast?{params}"

req = Request(url, headers={"User-Agent": "EngineeringLab/1.0", "Accept": "application/json"})
# In local Python 3.14:
# with urlopen(req, timeout=10.0) as resp:
#     data = json.loads(resp.read().decode("utf-8"))`,
        },
      ],
      misconceptions: [
        {
          myth: 'If `requests.get(url)` returns without throwing an exception, the API succeeded.',
          reality:
            'HTTP `404 Not Found` or `500 Internal Server Error` are valid HTTP responses, so `requests`/`httpx` do NOT raise an exception automatically unless you check `resp.status_code` or call `resp.raise_for_status()`!',
        },
      ],
    },
    internals: {
      summary:
        'An HTTP client resolves the hostname via DNS, opens a TCP socket (plus TLS handshake for HTTPS), writes an ASCII HTTP request header block, and streams back status line + headers + body bytes.',
      mechanismSteps: [
        { step: 1, title: 'URL Parse & Encode', detail: 'Splits scheme (`https`), host, path, and encodes query parameters.' },
        { step: 2, title: 'TCP + TLS Socket Connect', detail: 'Connects to port 443 with a socket connect timeout.' },
        { step: 3, title: 'HTTP Frame Write & Read', detail: 'Sends `GET /path?query HTTP/1.1` + `Host` + `User-Agent`, then parses status code and `Content-Type`.' },
      ],
      deepDiveNote:
        'Why do browser Pyodide sandboxes block arbitrary `urllib.request.urlopen()` calls? WebAssembly inside a browser cannot open raw OS TCP sockets directly; network requests must go through the browser’s `fetch()` API subject to CORS headers. Always test live CLI HTTP fetching locally in Python 3.14.7!',
    },
    visualization: {
      id: 'python-http-api',
      title: 'Python API Client Request/Response Simulator',
      description:
        'Configure endpoint, query parameters, timeout, and simulated server response (200, 429 Rate Limit, 503, or timeout) to trace client handling.',
      whatYouAreSeeing:
        'Exact serialized HTTP request wire text, status code branching, and retry/backoff decisions.',
    },
    experiment: {
      title: 'Test URL Building, Status Classification & Mocked API Pagination',
      instructions:
        'Run the simulated paginated API consumer in Pyodide (using a deterministic local mock transport so no external network/CORS blocks occur), then test live `curl` or `python` locally.',
      runtime: 'pyodide',
      starterCode: `import json
from urllib.parse import urlencode

def mock_api_server(url: str) -> tuple[int, dict[str, str], str]:
    # Simulates a paginated 2-page REST API
    if "page=1" in url:
        return 200, {"content-type": "application/json"}, json.dumps({
            "items": [{"id": 1, "name": "alpha"}, {"id": 2, "name": "beta"}],
            "next_page": 2,
        })
    return 200, {"content-type": "application/json"}, json.dumps({
        "items": [{"id": 3, "name": "gamma"}],
        "next_page": None,
    })

def fetch_all_pages(base_url: str, max_pages: int = 10) -> list[dict]:
    all_items: list[dict] = []
    page = 1
    while page is not None and page <= max_pages:
        url = f"{base_url}?{urlencode({'page': page})}"
        status, headers, body = mock_api_server(url)
        if status != 200:
            raise RuntimeError(f"HTTP {status}")
        payload = json.loads(body)
        all_items.extend(payload["items"])
        page = payload.get("next_page")
    return all_items

print("Fetched items:", fetch_all_pages("https://api.example.test/v1/items"))
`,
      suggestedTweaks: [
        'Change `max_pages = 1` and observe how the loop guard prevents runaway pagination.',
        'Modify `mock_api_server` to return `429` and handle `Retry-After` logic.',
      ],
      whyItHappens:
        'Every pagination loop needs both a termination condition (`next_page is None`) and a safety cap (`max_pages`) in case a buggy API repeats the last cursor forever.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / WSL2 (Python 3.14.7)',
        filename: 'exp_08_http_live.py',
        terminalCommands: [
          'python -c "import urllib.request, json; print(json.loads(urllib.request.urlopen(\'https://api.open-meteo.com/v1/forecast?latitude=51.5&longitude=-0.12&current_weather=true\', timeout=10).read())[\'current_weather\'])"',
        ],
        comparisonNote: 'Live `urllib.request` / `httpx` runs natively on your local Python 3.14.7 machine, while Pyodide runs in-browser with mock transports.',
      },
    },
    practice: [
      {
        id: 'py08-p1',
        kind: 'mcq',
        title: 'Handling HTTP 429 Rate Limits',
        prompt: 'An API responds with status `429 Too Many Requests` and header `Retry-After: 5`. What should a well-behaved client do?',
        options: [
          'Immediately loop 1,000 times per second until it succeeds.',
          'Wait at least 5 seconds (respecting `Retry-After`) before retrying, up to a bounded retry limit.',
          'Parse the error page as valid user records.',
          'Switch from HTTPS to HTTP.',
        ],
        correctAnswer: 1,
        hints: ['Hammering a 429 endpoint makes the rate limit ban longer.'],
        explanation: 'Respecting `Retry-After` and bounding retries prevents cascading outages and IP bans.',
      },
      {
        id: 'py08-p2',
        kind: 'coding',
        title: 'Classify HTTP Status Codes',
        prompt:
          'Write `classify_status(status: int) -> str` returning `"ok"` for `200 <= status < 300`, `"retry"` for `status == 429 or 500 <= status < 600`, `"client_error"` for other `400 <= status < 500`, and `"other"` otherwise.',
        starterCode: `def classify_status(status: int) -> str:
    # TODO: Return 'ok', 'retry', 'client_error', or 'other'
    pass
`,
        pythonTestHarness: `assert classify_status(200) == "ok"
assert classify_status(201) == "ok"
assert classify_status(404) == "client_error"
assert classify_status(429) == "retry"
assert classify_status(503) == "retry"
assert classify_status(302) == "other"
print("ALL_TESTS_PASSED")`,
        hints: ['Check `429` before general `400 <= status < 500`!'],
        explanation: '429 is technically a 4xx status code, but unlike 400 or 404 it is transient and safe to retry after waiting.',
        solutionCode: `def classify_status(status: int) -> str:
    if 200 <= status < 300:
        return "ok"
    if status == 429 or 500 <= status < 600:
        return "retry"
    if 400 <= status < 500:
        return "client_error"
    return "other"`,
      },
    ],
    practicalApplication: {
      summary: 'Reliable API clients decouple URL building, transport retries, and JSON schema extraction.',
      useCases: [
        { role: 'Integration Engineer', scenario: 'Consumes third-party webhooks and REST APIs with strict timeouts and bounded retries.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify HTTP client practices and implement the paginated collector challenge.',
      questions: [
        {
          id: 'py08-a1',
          kind: 'mcq',
          title: 'Safe Query Parameter Encoding',
          prompt: 'Why should you use `urllib.parse.urlencode(params)` (or `httpx` `params=...`) instead of `f"{url}?q={user_input}"`?',
          options: [
            'It encrypts the URL with TLS.',
            'It escapes special characters like `&`, `=`, and spaces so user input cannot inject extra parameters.',
            'It compresses the HTTP body.',
            'It caches the DNS lookup.',
          ],
          correctAnswer: 1,
          hints: ['Think what happens if `user_input` contains `&admin=true`.'],
          explanation: 'URL encoding escapes `&`, `=`, `?`, and spaces so parameter boundaries remain intact.',
        },
      ],
      masteryChallenge: {
        id: 'py08-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Resilient API Paginator',
        prompt:
          'Write `collect_pages(fetch_fn, start_url: str, max_pages: int = 5) -> list[dict]` where `fetch_fn(url)` returns `(status, json_dict)`. If `status == 200`, append `json_dict["results"]` and follow `json_dict.get("next")` until `None` or `max_pages` reached. If `status >= 400`, raise `RuntimeError(f"Failed with {status}")`.',
        starterCode: `def collect_pages(fetch_fn, start_url: str, max_pages: int = 5) -> list[dict]:
    # TODO: Iterate pages up to max_pages, guard status >= 400
    pass
`,
        pythonTestHarness: `pages = {
    "u1": (200, {"results": [{"id": 1}], "next": "u2"}),
    "u2": (200, {"results": [{"id": 2}], "next": "u3"}),
    "u3": (200, {"results": [{"id": 3}], "next": None}),
}
assert collect_pages(lambda u: pages[u], "u1", max_pages=5) == [{"id": 1}, {"id": 2}, {"id": 3}]
assert len(collect_pages(lambda u: pages[u], "u1", max_pages=2)) == 2
try:
    collect_pages(lambda u: (500, {}), "u1")
    assert False
except RuntimeError:
    pass
print("MASTERY_PASSED")`,
        hints: ['Track `pages_fetched = 0` and loop `while url and pages_fetched < max_pages:`.'],
        explanation: 'Injecting `fetch_fn` lets you test pagination, error paths, and page caps deterministically without touching the internet.',
        solutionCode: `def collect_pages(fetch_fn, start_url: str, max_pages: int = 5) -> list[dict]:
    items: list[dict] = []
    url: str | None = start_url
    fetched = 0
    while url and fetched < max_pages:
        status, payload = fetch_fn(url)
        if status >= 400:
            raise RuntimeError(f"Failed with {status}")
        items.extend(payload.get("results", []))
        url = payload.get("next")
        fetched += 1
    return items`,
      },
    },
  },

  {
    id: 'py-09-exceptions-validation',
    slug: 'exception-handling-input-validation',
    courseId: 'python',
    moduleId: 'python-real-apps',
    moduleTitle: 'Module 2: Python for Real Applications',
    order: 9,
    week: 6,
    title: 'Exception Handling and Input Validation',
    shortDescription:
      'Write defensive Python with specific `try/except/else/finally`, custom exceptions, EAFP vs LBYL, and strict boundary validation.',
    estimatedMinutes: 35,
    prerequisites: ['py-06-oop-basics', 'py-07-file-handling'],
    relatedLessons: ['py-10-logging-debugging', 'py-08-http-rest-apis'],
    keywords: ['try', 'except', 'raise', 'finally', 'ValueError', 'KeyError', 'validation', 'EAFP'],
    objectives: [
      'Catch specific exception types (`ValueError`, `KeyError`) instead of bare `except:`.',
      'Use `try / except / else / finally` cleanly to keep `try` blocks narrow.',
      'Define domain-specific custom exception classes inheriting from `Exception`.',
      'Validate untrusted inputs at system boundaries (CLI args, JSON payloads, CSV rows).',
    ],
    explanation: {
      overview: [
        'Programs fail in two ways: **bugs** (mistakes in your logic, like `IndexError` from an off-by-one loop) and **expected runtime errors** (bad user input, missing file, network timeout).',
        'Never swallow errors silently with `except Exception: pass`—that hides bugs and corrupts downstream data silently. Catch the narrowest exception type you actually know how to recover from, or raise a clearer contextual error (`raise ValidationError(...) from err`).',
      ],
      whyItExists:
        'Validating untrusted external inputs early prevents cryptic crashes deep inside business logic or database writes.',
      problemItSolves:
        'Separates normal control flow from error recovery and gives callers structured signals they can handle or log.',
      definitions: [
        {
          term: 'Narrow `try` Block',
          definition:
            'Wrap ONLY the exact line(s) expected to raise the target exception, using `else:` for code that should run only if no exception occurred.',
        },
        {
          term: 'Exception Chaining (`from err`)',
          definition:
            '`raise DomainError("bad config") from err` preserves the original traceback while presenting a clean domain exception to callers.',
        },
      ],
      realWorldExamples: [
        'A data pipeline validates every incoming JSON record into a clean schema and quarantines invalid rows with explicit reasons instead of aborting a 10,000-row batch on row #42.',
      ],
      codeExamples: [
        {
          title: 'Specific exception handling with else and custom exceptions',
          language: 'python',
          code: `class ConfigError(Exception):
    pass

def parse_port(raw: str) -> int:
    try:
        port = int(raw.strip())
    except ValueError as err:
        raise ConfigError(f"Port must be an integer, got {raw!r}") from err
    if not (1 <= port <= 65535):
        raise ConfigError(f"Port out of range: {port}")
    return port`,
        },
      ],
      misconceptions: [
        {
          myth: 'Wrapping an entire 80-line function in `try: ... except Exception: return None` makes code "robust".',
          reality:
            'Broad `except` masks typos (`NameError`), broken imports, and `KeyboardInterrupt`, turning fast-failing bugs into mysterious `None` errors later.',
        },
      ],
    },
    internals: {
      summary:
        'In Python 3.11+ (including 3.14), zero-cost exception handling adds virtually zero runtime overhead to `try` blocks when no exception is raised; jump tables map bytecode offsets to `except` handlers.',
      mechanismSteps: [
        { step: 1, title: 'Normal Path', detail: 'Zero setup cost on entering `try`.' },
        { step: 2, title: 'Unwind Stack on `raise`', detail: 'CPython checks the exception table for matching `except` types, running `finally` blocks on the way out.' },
      ],
      deepDiveNote:
        'Never catch `BaseException` unless re-raising; `KeyboardInterrupt` (Ctrl+C) and `SystemExit` inherit from `BaseException`, not `Exception`.',
    },
    visualization: {
      id: 'python-exceptions',
      title: 'Exception Unwinding & Validation Boundary Flow',
      description:
        'Trigger different inputs (valid, bad type, out-of-range, unexpected KeyError) and watch execution jump across `try`, `except`, `else`, and `finally`.',
      whatYouAreSeeing:
        'Exact branch execution path and stack unwinding across `try/except/else/finally`.',
    },
    experiment: {
      title: 'Compare Broad vs Specific `try/except` and Exception Chaining',
      instructions:
        'Run the validation experiment and inspect how `raise ... from err` preserves root cause while giving callers clean `ValidationError` messages.',
      runtime: 'pyodide',
      starterCode: `class ValidationError(Exception):
    pass

def parse_user_age(payload: dict) -> int:
    if "age" not in payload:
        raise ValidationError("Missing required field: 'age'")
    raw = payload["age"]
    if isinstance(raw, bool):  # remember: bool is a subclass of int!
        raise ValidationError("age cannot be a boolean")
    try:
        age = int(raw)
    except (TypeError, ValueError) as err:
        raise ValidationError(f"Invalid age value: {raw!r}") from err
    if not (0 <= age <= 130):
        raise ValidationError(f"Age out of bounds: {age}")
    return age

for sample in [{"age": "24"}, {"age": True}, {"age": "abc"}, {"age": -3}, {}]:
    try:
        print("OK:", parse_user_age(sample))
    except ValidationError as exc:
        print("REJECTED:", exc, "| cause:", repr(exc.__cause__))
`,
      suggestedTweaks: [
        'Remove the `isinstance(raw, bool)` check and see what `int(True)` silently returns (`1`!).',
      ],
      whyItHappens:
        'Because `bool` inherits from `int`, `int(True)` evaluates to `1` without raising `ValueError`. Explicit boundary checks catch semantic bugs that type conversion alone misses.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_09_validation.py',
        terminalCommands: ['python exp_09_validation.py'],
        comparisonNote: 'Identical behavior in Pyodide and Python 3.14.7.',
      },
    },
    practice: [
      {
        id: 'py09-p1',
        kind: 'mcq',
        title: 'Why Bare `except:` Is Dangerous',
        prompt: 'What is the primary problem with writing `except:` with no exception class?',
        options: [
          'It is a syntax error in Python 3.14.',
          'It catches `KeyboardInterrupt` (Ctrl+C), `SystemExit`, and `NameError` typos, making bugs invisible and programs hard to stop.',
          'It runs slower than `if/else` by 1000x.',
          'It closes all open files twice.',
        ],
        correctAnswer: 1,
        hints: ['Bare `except:` catches `BaseException` including Ctrl+C.'],
        explanation: 'Always catch the specific exception class you expect, e.g., `except ValueError:`.',
      },
      {
        id: 'py09-p2',
        kind: 'coding',
        title: 'Safe Record Validator',
        prompt:
          'Write `validate_reading(rec: dict) -> dict` that requires non-empty string `"sensor_id"` (stripped) and float `"celsius"` (not bool!) between `-50.0` and `100.0`. Raise `ValueError` on invalid input; return `{"sensor_id": ..., "celsius": ...}` on valid input.',
        starterCode: `def validate_reading(rec: dict) -> dict:
    # TODO: Validate sensor_id and celsius strictly
    pass
`,
        pythonTestHarness: `assert validate_reading({"sensor_id": " s1 ", "celsius": "22.5"}) == {"sensor_id": "s1", "celsius": 22.5}
for bad in [{}, {"sensor_id": "  ", "celsius": 10}, {"sensor_id": "s1", "celsius": True}, {"sensor_id": "s1", "celsius": 150}]:
    try:
        validate_reading(bad)
        assert False, f"Should have rejected {bad}"
    except ValueError:
        pass
print("ALL_TESTS_PASSED")`,
        hints: ['Check `isinstance(rec.get("sensor_id"), str)` and `not isinstance(raw_c, bool)`.'],
        explanation: 'Validating type, emptiness, and numeric bounds at ingestion guarantees clean downstream data.',
        solutionCode: `def validate_reading(rec: dict) -> dict:
    sid = rec.get("sensor_id")
    if not isinstance(sid, str) or not sid.strip():
        raise ValueError("Invalid sensor_id")
    raw_c = rec.get("celsius")
    if isinstance(raw_c, bool) or raw_c is None:
        raise ValueError("Invalid celsius")
    try:
        celsius = float(raw_c)
    except (TypeError, ValueError) as err:
        raise ValueError("celsius must be numeric") from err
    if not (-50.0 <= celsius <= 100.0):
        raise ValueError("celsius out of range")
    return {"sensor_id": sid.strip(), "celsius": celsius}`,
      },
    ],
    practicalApplication: {
      summary: 'Boundary validation turns noisy external inputs into trustworthy internal domain data.',
      useCases: [
        { role: 'Backend / API Engineer', scenario: 'Validates JSON request bodies at the HTTP handler boundary and returns clear HTTP 422 errors.' },
      ],
    },
    assessment: {
      passingDescription: 'Pass the exception semantics check and implement `parse_env_int`.',
      questions: [
        {
          id: 'py09-a1',
          kind: 'predict-output',
          title: 'try / except / else / finally Order',
          prompt: 'If `x = int("42")` succeeds inside `try:`, which blocks execute?',
          options: [
            'try -> except -> finally',
            'try -> else -> finally',
            'try -> finally only',
            'try -> else only',
          ],
          correctAnswer: 1,
          hints: ['`else` runs only when `try` raises NO exception; `finally` ALWAYS runs.'],
          explanation: '`else` executes on success; `finally` executes unconditionally.',
        },
      ],
      masteryChallenge: {
        id: 'py09-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: `parse_env_int` with Bounds',
        prompt:
          'Write `parse_env_int(env: dict[str, str], key: str, default: int, min_val: int, max_val: int) -> int`. If `key` is missing or empty/whitespace, return `default`. If present, parse as `int` and ensure `min_val <= val <= max_val`, otherwise raise `ValueError`.',
        starterCode: `def parse_env_int(env: dict[str, str], key: str, default: int, min_val: int, max_val: int) -> int:
    # TODO: Implement safe integer config parser
    pass
`,
        pythonTestHarness: `assert parse_env_int({}, "PORT", 8000, 1, 65535) == 8000
assert parse_env_int({"PORT": "  "}, "PORT", 8000, 1, 65535) == 8000
assert parse_env_int({"PORT": "8080"}, "PORT", 8000, 1, 65535) == 8080
for bad in [{"PORT": "abc"}, {"PORT": "70000"}]:
    try:
        parse_env_int(bad, "PORT", 8000, 1, 65535)
        assert False
    except ValueError:
        pass
print("MASTERY_PASSED")`,
        hints: ['Check `raw = env.get(key)` and `if raw is None or not raw.strip(): return default`.'],
        explanation: 'Production services use helpers like this to fail fast on startup misconfiguration instead of crashing hours later.',
        solutionCode: `def parse_env_int(env: dict[str, str], key: str, default: int, min_val: int, max_val: int) -> int:
    raw = env.get(key)
    if raw is None or not raw.strip():
        return default
    val = int(raw.strip())
    if not (min_val <= val <= max_val):
        raise ValueError(f"{key} out of range [{min_val}, {max_val}]")
    return val`,
      },
    },
  },

  {
    id: 'py-10-logging-debugging',
    slug: 'logging-and-debugging',
    courseId: 'python',
    moduleId: 'python-real-apps',
    moduleTitle: 'Module 2: Python for Real Applications',
    order: 10,
    week: 6,
    title: 'Logging and Debugging',
    shortDescription:
      'Replace `print()` debugging with structured `logging` levels, formatters, handlers, and systematic debugging with VS Code & `pdb`/`breakpoint()`.',
    estimatedMinutes: 35,
    prerequisites: ['py-05-modules-packages', 'py-09-exceptions-validation'],
    relatedLessons: ['linux-04-processes-systemd', 'linux-06-cli-tools-ssh'],
    keywords: ['logging', 'DEBUG', 'INFO', 'WARNING', 'ERROR', 'logger.exception', 'breakpoint', 'pdb'],
    objectives: [
      'Explain why `logging` outperforms `print()` (levels, timestamps, module names, output routing).',
      'Use `DEBUG`, `INFO`, `WARNING`, `ERROR`, and `logger.exception()` appropriately.',
      'Follow a disciplined debugging workflow: reproduce -> hypothesize -> inspect state (`breakpoint()` / VS Code debugger) -> verify fix.',
    ],
    explanation: {
      overview: [
        'When a script fails at 3:00 AM on a server or inside a cron job, nobody is watching `print()` output—and deleting 30 `print("here 2")` lines later wastes time.',
        'Python’s built-in `logging` module lets every module create a named logger (`logger = logging.getLogger(__name__)`), emit severity-tagged events (`DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL`), and route them to stdout, files, or log aggregators without touching application code.',
        'For interactive debugging during development, VS Code’s Python debugger (or built-in `breakpoint()`) pauses execution at a line so you can inspect live variables, step line-by-line, and view the full call stack.',
      ],
      whyItExists:
        'Production observability requires filtering noise (`DEBUG` off in prod, `INFO`/`WARNING`/`ERROR` on) and capturing stack traces (`logger.exception`) cleanly.',
      problemItSolves:
        'Eliminates blind guessing and print-statement clutter while giving post-mortem visibility into failures.',
      definitions: [
        {
          term: 'Log Levels',
          definition:
            'Ordered severity thresholds: `DEBUG` (10) < `INFO` (20) < `WARNING` (30) < `ERROR` (40) < `CRITICAL` (50). Setting level to `INFO` emits `INFO` and above while suppressing `DEBUG`.',
        },
        {
          term: '`logger.exception(...)`',
          definition:
            'Logs at `ERROR` level AND automatically attaches the active exception’s full traceback when called inside an `except` block.',
        },
      ],
      realWorldExamples: [
        'Your Personal Data Collector logs `INFO` for fetch counts, `WARNING` for skipped malformed records, and `ERROR` / `exception` if the upstream API fails.',
      ],
      codeExamples: [
        {
          title: 'Standard logger setup in a Python module',
          language: 'python',
          code: `import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

logger.debug("Detailed cache state: %s", {"hits": 4})  # skipped at INFO
logger.info("Fetched %d records", 25)
logger.warning("Skipped record id=%s: missing timestamp", 99)`,
        },
      ],
      misconceptions: [
        {
          myth: 'Use f-strings inside logger calls like `logger.debug(f"Payload: {expensive(x)}")`.',
          reality:
            'F-strings evaluate eagerly EVEN when `DEBUG` is disabled! Using `%`-style lazy formatting `logger.debug("Payload: %s", x)` avoids formatting costs when the level is suppressed.',
        },
      ],
    },
    internals: {
      summary:
        'Loggers form a dot-separated hierarchy (`app` -> `app.api`) inheriting handlers from the root logger unless `propagate = False`.',
      mechanismSteps: [
        { step: 1, title: 'Threshold Check', detail: 'If `record.level < logger.effectiveLevel`, the call returns immediately with minimal overhead.' },
        { step: 2, title: 'LogRecord Creation & Formatter', detail: 'Attaches timestamp, `levelname`, `name`, line number, and formats message.' },
        { step: 3, title: 'Handler Dispatch', detail: '`StreamHandler` writes to stderr/stdout; `FileHandler` or `RotatingFileHandler` persists to disk.' },
      ],
      deepDiveNote:
        'Remember that `logging.basicConfig()` does nothing if the root logger already has handlers configured (for example inside notebooks or `pytest`). Explicitly attach handlers when building custom tools.',
    },
    visualization: {
      id: 'python-logging-debug',
      title: 'Log Level Filter & Handler Pipeline Visualizer',
      description:
        'Toggle the logger’s minimum threshold (`DEBUG` -> `ERROR`) and emit events to see which log records pass through formatters to stdout vs file handlers.',
      whatYouAreSeeing:
        'Live filtering of `LogRecord` objects through threshold gates and formatters.',
    },
    experiment: {
      title: 'Test Log Level Filtering & Traceback Capture in Memory',
      instructions:
        'Run the script and change `logger.setLevel(logging.WARNING)` to `logging.DEBUG` to watch how threshold filtering controls output.',
      runtime: 'pyodide',
      starterCode: `import io
import logging

buf = io.StringIO()
logger = logging.getLogger("lab.demo")
logger.handlers.clear()
logger.propagate = False
logger.setLevel(logging.INFO)

handler = logging.StreamHandler(buf)
handler.setFormatter(logging.Formatter("%(levelname)s | %(name)s | %(message)s"))
logger.addHandler(handler)

logger.debug("Internal variable x=%d", 42)
logger.info("Pipeline started")
logger.warning("Record #3 had empty email")
try:
    1 / 0
except ZeroDivisionError:
    logger.exception("Calculation failed")

print(buf.getvalue())
`,
      suggestedTweaks: [
        'Change `logging.INFO` to `logging.DEBUG` and observe `Internal variable x=42` appear.',
        'Change `logging.INFO` to `logging.ERROR` and notice `INFO` and `WARNING` vanish.',
      ],
      whyItHappens:
        'Each `StreamHandler` formats and emits only records whose numeric level meets or exceeds the logger’s effective threshold.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'exp_10_logging.py',
        terminalCommands: ['python exp_10_logging.py'],
        comparisonNote: 'In VS Code, click the left margin gutter to set a red breakpoint dot and press F5 to step through code interactively.',
      },
    },
    practice: [
      {
        id: 'py10-p1',
        kind: 'mcq',
        title: 'Choosing the Right Log Level',
        prompt: 'A batch script skips 2 corrupted rows out of 500 and continues processing the rest. Which log level fits best?',
        options: ['DEBUG', 'INFO', 'WARNING', 'CRITICAL'],
        correctAnswer: 2,
        hints: ['The app recovered and kept running, but something unexpected happened worth investigating.'],
        explanation: '`WARNING` signals unexpected conditions that did not halt the program.',
      },
      {
        id: 'py10-p2',
        kind: 'coding',
        title: 'Build a Memory-Backed Logger Helper',
        prompt:
          'Write `setup_stream_logger(name: str, level: int) -> tuple[logging.Logger, io.StringIO]` that creates an isolated logger (`propagate = False`, cleared handlers) writing `"%(levelname)s:%(message)s"` to a returned `io.StringIO`.',
        starterCode: `import io, logging

def setup_stream_logger(name: str, level: int) -> tuple[logging.Logger, io.StringIO]:
    # TODO: Configure isolated logger with StringIO StreamHandler
    pass
`,
        pythonTestHarness: `log, stream = setup_stream_logger("test.app", logging.WARNING)
log.info("hidden")
log.warning("visible")
log.error("boom")
out = stream.getvalue()
assert "hidden" not in out
assert "WARNING:visible" in out and "ERROR:boom" in out
print("ALL_TESTS_PASSED")`,
        hints: [
          'Call `logger.handlers.clear()`, `logger.propagate = False`, `logger.setLevel(level)`.',
        ],
        explanation: 'Returning an isolated logger + stream makes log assertions trivial in automated tests.',
        solutionCode: `import io, logging

def setup_stream_logger(name: str, level: int) -> tuple[logging.Logger, io.StringIO]:
    stream = io.StringIO()
    logger = logging.getLogger(name)
    logger.handlers.clear()
    logger.propagate = False
    logger.setLevel(level)
    handler = logging.StreamHandler(stream)
    handler.setFormatter(logging.Formatter("%(levelname)s:%(message)s"))
    logger.addHandler(handler)
    return logger, stream`,
      },
    ],
    practicalApplication: {
      summary: 'Structured logging turns opaque crashes into actionable timelines.',
      useCases: [
        { role: 'DevOps / Backend Engineer', scenario: 'Inspects `WARNING` and `ERROR` logs with timestamps to pinpoint API outages.' },
      ],
    },
    assessment: {
      passingDescription: 'Answer the logging question and complete the batch telemetry challenge.',
      questions: [
        {
          id: 'py10-a1',
          kind: 'mcq',
          title: 'Logging Exceptions',
          prompt: 'Inside an `except ValueError:` block, which method logs both your message and the full traceback automatically?',
          options: ['logger.info()', 'logger.warning()', 'logger.exception()', 'print()'],
          correctAnswer: 2,
          hints: ['It includes `exc_info=True` by default.'],
          explanation: '`logger.exception("...")` logs at ERROR level with the active stack trace attached.',
        },
      ],
      masteryChallenge: {
        id: 'py10-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Batch Processor with Structured Logging',
        prompt:
          'Write `process_items(items: list[dict], logger: logging.Logger) -> list[int]` that reads `int(item["id"])` for each item. Log `logger.warning("bad item")` and skip on `(KeyError, TypeError, ValueError)`. At the end, log `logger.info("processed=%d", len(valid))` and return `valid`.',
        starterCode: `import logging

def process_items(items: list[dict], logger: logging.Logger) -> list[int]:
    # TODO: Parse item['id'], log warnings on invalid items, log info summary
    pass
`,
        pythonTestHarness: `import io
buf = io.StringIO()
lg = logging.getLogger("mastery.log")
lg.handlers.clear(); lg.propagate = False; lg.setLevel(logging.INFO)
h = logging.StreamHandler(buf); h.setFormatter(logging.Formatter("%(levelname)s:%(message)s"))
lg.addHandler(h)

res = process_items([{"id": "10"}, {"id": "bad"}, {}, {"id": 20}], lg)
assert res == [10, 20], res
logs = buf.getvalue()
assert logs.count("WARNING:") == 2 and "INFO:processed=2" in logs, logs
print("MASTERY_PASSED")`,
        hints: ['Wrap `int(item["id"])` in `try/except (KeyError, TypeError, ValueError):`.'],
        explanation: 'Counting successes and logging warnings per rejected record makes batch pipelines observable.',
        solutionCode: `import logging

def process_items(items: list[dict], logger: logging.Logger) -> list[int]:
    valid: list[int] = []
    for item in items:
        try:
            valid.append(int(item["id"]))
        except (KeyError, TypeError, ValueError):
            logger.warning("bad item")
    logger.info("processed=%d", len(valid))
    return valid`,
      },
    },
  },

  {
    id: 'py-11-venv-dependencies',
    slug: 'virtual-environments-dependency-management',
    courseId: 'python',
    moduleId: 'python-real-apps',
    moduleTitle: 'Module 2: Python for Real Applications',
    order: 11,
    week: 7,
    title: 'Virtual Environments and Dependency Management',
    shortDescription:
      'Isolate project packages with `venv`, `pip`, `requirements.txt`, `pyproject.toml`, and `uv` across Windows and WSL2.',
    estimatedMinutes: 30,
    prerequisites: ['py-05-modules-packages'],
    relatedLessons: ['linux-05-env-packages', 'git-04-gitignore-hygiene'],
    keywords: ['venv', 'pip', 'requirements.txt', 'pyproject.toml', 'uv', 'site-packages', 'isolation'],
    objectives: [
      'Explain why installing packages globally breaks multiple projects over time.',
      'Create, activate, and verify a `.venv` on both Windows PowerShell and Ubuntu WSL2.',
      'Pin reproducible dependencies with `requirements.txt` or `pyproject.toml`.',
      'Always exclude `.venv/` from Git commits.',
    ],
    explanation: {
      overview: [
        'Suppose Project A requires `httpx==0.24.0` and Project B requires `httpx==0.28.0`. If you run `pip install` into your single global Python installation, installing one breaks the other.',
        'A **virtual environment** (`.venv/`) is just a self-contained folder inside your project containing a Python symlink/launcher and its own isolated `site-packages` directory.',
        'Python ships `python -m venv .venv` in the standard library. Modern Python teams also increasingly use `uv` (`uv venv`, `uv pip install`) for dramatically faster environment creation and lockfiles.',
      ],
      whyItExists:
        'Software must be reproducible across your laptop, a teammate’s Linux machine, and GitHub Actions CI.',
      problemItSolves:
        'Eliminates "works on my machine" dependency conflicts and protects OS system Python (especially on Ubuntu where breaking system Python breaks `apt`!).',
      definitions: [
        {
          term: 'Activation (`Activate.ps1` / `activate`)',
          definition:
            'Modifies your current shell’s `PATH` and `VIRTUAL_ENV` environment variables so typing `python` or `pip` resolves inside `.venv/` first instead of global Python.',
        },
        {
          term: 'Locking / Pinning',
          definition:
            'Recording exact tested versions (`pytest==8.3.4`) in `requirements.txt` or `uv.lock` so CI builds match local builds.',
        },
      ],
      realWorldExamples: [
        'Before running any code in a cloned repo, engineers run `python -m venv .venv`, activate it, and run `pip install -r requirements.txt`.',
      ],
      codeExamples: [
        {
          title: 'Windows PowerShell vs Ubuntu WSL2 commands',
          language: 'bash',
          code: `# Windows PowerShell
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
python -m pip install --upgrade pip
pip install httpx pytest
pip freeze > requirements.txt

# Ubuntu WSL2 / Linux
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt`,
        },
      ],
      commandExamples: [
        {
          command: 'python -m venv .venv',
          summary: 'Creates an isolated virtual environment folder named `.venv` using your current Python interpreter.',
          parts: [
            { token: 'python -m venv', meaning: 'Runs the built-in stdlib `venv` module' },
            { token: '.venv', meaning: 'Target folder name (dot-prefixed so it stays tidy and matches `.gitignore`)' },
          ],
        },
      ],
      misconceptions: [
        {
          myth: 'You should commit `.venv/` to GitHub so teammates don’t have to install packages.',
          reality:
            'Never commit `.venv/`! It contains hundreds of MB of OS-specific binaries (Windows `.exe` files fail on Linux CI!). Commit `requirements.txt` or `pyproject.toml` instead and ignore `.venv/` in `.gitignore`.',
        },
      ],
    },
    internals: {
      summary:
        '`.venv/pyvenv.cfg` tells the Python executable to redirect `sys.prefix` and `site-packages` lookups into `.venv` rather than the global installation.',
      mechanismSteps: [
        { step: 1, title: '`PATH` Prepend', detail: 'Activating prepends `.venv/Scripts` (Windows) or `.venv/bin` (Linux) to `PATH`.' },
        { step: 2, title: '`pyvenv.cfg` Redirect', detail: 'Python detects `pyvenv.cfg` next to the binary and isolates `sys.path` to `.venv`’s `site-packages`.' },
      ],
      deepDiveNote:
        'Using `python -m pip install ...` instead of bare `pip install ...` ensures you always install into the exact Python interpreter you are running.',
    },
    visualization: {
      id: 'python-venv',
      title: 'Virtual Environment `PATH` & `sys.prefix` Isolation Explorer',
      description:
        'Switch between Global Python, Project A `.venv`, and Project B `.venv` to observe how `PATH`, `sys.prefix`, and `site-packages` resolve packages.',
      whatYouAreSeeing:
        'How shell activation redirects `python` and `import` lookups to isolated `.venv` directories.',
    },
    experiment: {
      title: 'Verify Runtime Prefix & Package Version Parsing',
      instructions:
        'Inspect `sys.prefix` and `sys.base_prefix` in the sandbox, then write a `requirements.txt` parser to detect unpinned dependencies.',
      runtime: 'pyodide',
      starterCode: `import sys

print("sys.prefix:", sys.prefix)
print("sys.base_prefix:", sys.base_prefix)
print("Inside venv?", sys.prefix != sys.base_prefix)

reqs = [
    "httpx==0.28.1",
    "pytest>=8.0",
    "requests",  # unpinned!
    "# comment",
]

for line in reqs:
    s = line.strip()
    if not s or s.startswith("#"):
        continue
    pinned = "==" in s
    print(f"{s:20} -> strictly pinned? {pinned}")
`,
      suggestedTweaks: [
        'Run `python -c "import sys; print(sys.prefix != sys.base_prefix)"` locally in Windows PowerShell before and after activating `.venv`!',
      ],
      whyItHappens:
        'Inside an activated virtual environment, `sys.prefix` points to `.venv` while `sys.base_prefix` points to the underlying system Python installation.',
      localGuide: {
        environmentLabel: 'Windows PowerShell & Ubuntu WSL2 (Python 3.14.7)',
        filename: 'check_venv.py',
        terminalCommands: [
          'python -m venv .venv',
          '.\\.venv\\Scripts\\Activate.ps1',
          'python -c "import sys; print(sys.prefix, sys.prefix != sys.base_prefix)"',
        ],
        comparisonNote: 'Pyodide runs in a prebuilt browser WebAssembly prefix; virtual environments are a local OS workflow.',
      },
    },
    practice: [
      {
        id: 'py11-p1',
        kind: 'mcq',
        title: 'Cross-Platform Dependency Sharing',
        prompt: 'You built a Python project on Windows and want your Linux teammate (and GitHub Actions) to install the exact same libraries. What do you commit to Git?',
        options: [
          'The entire `.venv/` directory',
          '`requirements.txt` or `pyproject.toml` (while `.venv/` is in `.gitignore`)',
          'Only `.py` files with no dependency metadata',
          'Your `C:\\Python314` folder',
        ],
        correctAnswer: 1,
        hints: ['Windows `.exe` binaries inside `.venv/Scripts` will not run on Linux.'],
        explanation: 'Commit declarative manifests (`requirements.txt` / `pyproject.toml`), never `.venv/`.',
      },
      {
        id: 'py11-p2',
        kind: 'coding',
        title: 'Audit `requirements.txt` for Missing Pins',
        prompt:
          'Write `find_unpinned(lines: list[str]) -> list[str]` that ignores blank lines and `#` comments, and returns package lines that do NOT contain `"=="` (preserving stripped line text).',
        starterCode: `def find_unpinned(lines: list[str]) -> list[str]:
    # TODO: Return stripped dependency specs lacking '=='
    pass
`,
        pythonTestHarness: `res = find_unpinned(["# deps", "", "httpx==0.28.1", "pytest", "pydantic>=2.0 "])
assert res == ["pytest", "pydantic>=2.0"], res
print("ALL_TESTS_PASSED")`,
        hints: ['Strip each line first, skip if empty or starts with `"#"`, then check `"==" not in s`.'],
        explanation: 'CI linters often flag unpinned dependencies so builds cannot silently break when an upstream package releases a breaking update.',
        solutionCode: `def find_unpinned(lines: list[str]) -> list[str]:
    out: list[str] = []
    for raw in lines:
        s = raw.strip()
        if not s or s.startswith("#"):
            continue
        if "==" not in s:
            out.append(s)
    return out`,
      },
    ],
    practicalApplication: {
      summary: 'Every professional Python repo starts with `.venv` isolation and pinned manifests.',
      useCases: [
        { role: 'Every Python Engineer', scenario: 'Creates one `.venv` per repository so projects never break each other.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify venv detection knowledge and build a `pyproject` dependency parser.',
      questions: [
        {
          id: 'py11-a1',
          kind: 'mcq',
          title: 'Detecting an Active Virtual Environment in Python',
          prompt: 'Which expression reliably evaluates to `True` inside an active `venv`?',
          options: [
            'sys.prefix != sys.base_prefix',
            'sys.version == "venv"',
            'os.name == "venv"',
            '"pip" in sys.modules',
          ],
          correctAnswer: 0,
          hints: ['Compare `sys.prefix` against `sys.base_prefix`.'],
          explanation: 'In a venv, `sys.prefix` points to the `.venv` folder while `sys.base_prefix` points to the base Python install.',
        },
      ],
      masteryChallenge: {
        id: 'py11-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Dependency Conflict Checker',
        prompt:
          'Write `merge_requirements(reqs_a: list[str], reqs_b: list[str]) -> tuple[dict[str, str], list[str]]` parsing `"pkg==ver"` lines from both lists. Return `(pinned_map, conflicts)` where `conflicts` is a sorted list of package names pinned to DIFFERENT versions in `reqs_a` vs `reqs_b`.',
        starterCode: `def merge_requirements(reqs_a: list[str], reqs_b: list[str]) -> tuple[dict[str, str], list[str]]:
    # TODO: Parse 'pkg==ver' lines, detect version mismatches across a and b
    pass
`,
        pythonTestHarness: `merged, conflicts = merge_requirements(
    ["httpx==0.27.0", "pytest==8.3.0"],
    ["pytest==8.3.0", "httpx==0.28.0", "rich==13.9.0"],
)
assert conflicts == ["httpx"], conflicts
assert merged["pytest"] == "8.3.0" and merged["rich"] == "13.9.0"
print("MASTERY_PASSED")`,
        hints: ['Normalize package names with `.strip().lower()`, split on `"=="`, and compare overlapping keys.'],
        explanation: 'Dependency resolvers inspect overlapping package constraints across modules to catch incompatible pins early.',
        solutionCode: `def merge_requirements(reqs_a: list[str], reqs_b: list[str]) -> tuple[dict[str, str], list[str]]:
    def parse(lines: list[str]) -> dict[str, str]:
        out: dict[str, str] = {}
        for line in lines:
            if "==" in line:
                name, ver = line.split("==", 1)
                out[name.strip().lower()] = ver.strip()
        return out

    map_a = parse(reqs_a)
    map_b = parse(reqs_b)
    conflicts = sorted(k for k in map_a if k in map_b and map_a[k] != map_b[k])
    merged = {**map_a, **map_b}
    return merged, conflicts`,
      },
    },
  },

  {
    id: 'py-12-typing-pytest',
    slug: 'type-hints-and-pytest',
    courseId: 'python',
    moduleId: 'python-real-apps',
    moduleTitle: 'Module 2: Python for Real Applications',
    order: 12,
    week: 7,
    title: 'Type Hints and Testing with pytest',
    shortDescription:
      'Use modern Python 3.14 type annotations (`list[str]`, `X | None`), understand static vs runtime checking, and write automated `pytest` suites.',
    estimatedMinutes: 40,
    prerequisites: ['py-06-oop-basics', 'py-09-exceptions-validation'],
    relatedLessons: ['git-05-github-actions', 'py-10-logging-debugging'],
    keywords: ['type hints', 'typing', 'pytest', 'assert', 'raises', 'fixture', 'mypy', 'pyright'],
    objectives: [
      'Write clean Python 3.10–3.14 type hints using built-in generics (`list[int]`, `dict[str, float]`, `str | None`).',
      'Explain why Python does NOT enforce type hints at runtime (and what tools like `mypy` / `pyright` / VS Code Pylance do).',
      'Structure Arrange-Act-Assert unit tests with `pytest`, including `pytest.raises` for failure paths.',
    ],
    explanation: {
      overview: [
        'Type hints (`def clean(rows: list[dict]) -> list[str]:`) document expected inputs and outputs directly in function signatures. Your editor (VS Code) and static type checkers (`pyright`, `mypy`) catch mismatched types before you even run the script.',
        'Important: Python remains dynamically typed at runtime—CPython stores annotations in `__annotations__` without blocking bad calls unless you validate explicitly.',
        'Automated tests with `pytest` replace tedious manual re-testing. You write `test_*.py` functions using plain `assert` statements and run `pytest` after every change.',
      ],
      whyItExists:
        'Manual clicking and re-running print statements breaks down quickly; automated `pytest` tests + type hints make refactoring safe.',
      problemItSolves:
        'Catches regressions immediately, documents function contracts, and enables automated CI checks on every GitHub Pull Request.',
      definitions: [
        {
          term: 'Arrange – Act – Assert',
          definition:
            'Standard unit test structure: prepare inputs (Arrange), call the function under test (Act), and verify outputs or exceptions (Assert).',
        },
        {
          term: 'Static Type Checker',
          definition:
            'A tool (`pyright` / Pylance / `mypy`) that analyzes your source code without executing it to detect type incompatibilities.',
        },
      ],
      realWorldExamples: [
        'Every milestone of your Personal Data Collector should have `pytest` tests checking valid rows, malformed JSON, and error handling.',
      ],
      codeExamples: [
        {
          title: 'Modern Python 3.14 type hints and pytest unit tests',
          language: 'python',
          code: `# calculator.py
def safe_divide(a: float, b: float) -> float:
    if b == 0:
        raise ValueError("Cannot divide by zero")
    return a / b

# test_calculator.py
import pytest
from calculator import safe_divide

def test_safe_divide_normal() -> None:
    assert safe_divide(10, 2) == 5.0

def test_safe_divide_zero_raises() -> None:
    with pytest.raises(ValueError, match="zero"):
        safe_divide(10, 0)`,
        },
      ],
      misconceptions: [
        {
          myth: 'Adding `x: int` makes Python throw `TypeError` automatically if someone passes `"hello"`.',
          reality:
            'CPython ignores type hints at runtime when calling functions! Type hints are checked by static tools (`pyright`, `mypy`) or runtime validation libraries (like `pydantic`).',
        },
      ],
    },
    internals: {
      summary:
        'Python 3.14 implements PEP 649 deferred evaluation of annotations (`__annotate__`), meaning annotations are evaluated lazily only when inspected rather than slowing down module imports.',
      mechanismSteps: [
        { step: 1, title: 'Annotation Storage', detail: 'Hints attach to `fn.__annotations__` (or lazy `__annotate__` in 3.14) without wrapping calls.' },
        { step: 2, title: '`pytest` Discovery & Assertion Rewriting', detail: '`pytest` scans `test_*.py`, rewrites `assert` AST nodes to print detailed diffs on failure, and isolates test runs.' },
      ],
      deepDiveNote:
        'Python 3.10+ lets you write `int | None` and `list[str]` directly—you no longer need `from typing import Optional, List, Dict`.',
    },
    visualization: {
      id: 'python-typing-pytest',
      title: 'Static Type Check vs Runtime Execution & Pytest Runner Flow',
      description:
        'Toggle between static type checking (`pyright`) and runtime execution (`python`) to see what errors are caught before running vs during `pytest` assertions.',
      whatYouAreSeeing:
        'Two-layer safety net: static annotation inspection followed by runtime behavioral assertions.',
    },
    experiment: {
      title: 'Inspect `__annotations__` and Write Mini Assertion Tests',
      instructions:
        'Run the script to see Python store annotations without enforcing them at runtime, then run a mini test suite testing both happy paths and raised exceptions.',
      runtime: 'pyodide',
      starterCode: `def greet(name: str, retries: int = 1) -> str:
    return f"Hello {name} (try {retries})"

print("Annotations:", greet.__annotations__)
# Runtime does NOT enforce hints automatically!
print("Dynamic call still runs:", greet(123, "two"))

# Mini pytest-style runner in browser
def safe_mean(nums: list[float]) -> float:
    if not nums:
        raise ValueError("empty input")
    return sum(nums) / len(nums)

def test_safe_mean_ok():
    assert safe_mean([2.0, 4.0]) == 3.0

def test_safe_mean_empty():
    try:
        safe_mean([])
        assert False, "Expected ValueError"
    except ValueError:
        pass

for fn in [test_safe_mean_ok, test_safe_mean_empty]:
    fn()
    print("PASS:", fn.__name__)
`,
      suggestedTweaks: [
        'Add a `test_safe_mean_negative()` case verifying `safe_mean([-5.0, 5.0]) == 0.0`.',
      ],
      whyItHappens:
        'Type hints stay metadata for editors/linters, whereas unit tests actually execute behavior and verify invariants.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'test_sample.py',
        terminalCommands: [
          'pip install pytest',
          'pytest -v',
        ],
        comparisonNote: 'Locally, `pytest -v` automatically discovers `test_*.py` functions and prints rich assertion diffs.',
      },
    },
    practice: [
      {
        id: 'py12-p1',
        kind: 'mcq',
        title: 'Runtime Behavior of Type Hints',
        prompt: 'What happens if you define `def add(a: int, b: int) -> int: return a + b` and call `add("hi ", "there")` in Python 3.14?',
        options: [
          'Python raises `TypeError` before entering the function.',
          'It returns `"hi there"` because Python does not enforce type hints at runtime.',
          'It converts `"hi "` to an integer.',
          'SyntaxError on `-> int`.',
        ],
        correctAnswer: 1,
        hints: ['Type hints are static metadata, not runtime casts or guards.'],
        explanation: 'Static checkers like `pyright` warn about `add("hi ", "there")`, while Python runtime executes `a + b` dynamically.',
      },
      {
        id: 'py12-p2',
        kind: 'coding',
        title: 'Write Typed Function + Test Cases',
        prompt:
          'Write a typed function `clamp(value: float, low: float, high: float) -> float` (raises `ValueError` if `low > high`), plus a `run_clamp_tests()` function asserting normal, below-min, above-max, and invalid-range behavior.',
        starterCode: `def clamp(value: float, low: float, high: float) -> float:
    # TODO: Raise ValueError if low > high, else clamp value within [low, high]
    pass

def run_clamp_tests() -> None:
    # TODO: Write at least 3 assertions testing clamp
    pass
`,
        pythonTestHarness: `assert clamp(5, 0, 10) == 5
assert clamp(-3, 0, 10) == 0
assert clamp(99, 0, 10) == 10
try:
    clamp(5, 10, 0)
    assert False
except ValueError:
    pass
run_clamp_tests()
print("ALL_TESTS_PASSED")`,
        hints: ['Use `max(low, min(high, value))` after checking `if low > high: raise ValueError(...)`.'],
        explanation: 'Writing edge-case tests (`low > high`, boundary values) ensures `clamp` never silently returns nonsense.',
        solutionCode: `def clamp(value: float, low: float, high: float) -> float:
    if low > high:
        raise ValueError("low must be <= high")
    return max(low, min(high, value))

def run_clamp_tests() -> None:
    assert clamp(5, 0, 10) == 5
    assert clamp(-1, 0, 10) == 0
    assert clamp(20, 0, 10) == 10`,
      },
    ],
    practicalApplication: {
      summary: 'Type hints + `pytest` form the quality gate for modern Python repositories and CI pipelines.',
      useCases: [
        { role: 'Software Engineer', scenario: 'Runs `pytest` locally and in GitHub Actions before merging any pull request.' },
      ],
    },
    assessment: {
      passingDescription: 'Answer the pytest check and build a typed deduplicator with self-tests.',
      questions: [
        {
          id: 'py12-a1',
          kind: 'mcq',
          title: 'Modern Python 3.14 Type Syntax',
          prompt: 'Which signature uses modern Python 3.10–3.14 built-in type annotation syntax cleanly?',
          options: [
            'def find(ids: list[int]) -> str | None:',
            'def find(ids: [int]) -> str or None:',
            'def find(int[] ids) -> ?str:',
            'def find(ids: list<int>) -> Optional<str>:',
          ],
          correctAnswer: 0,
          hints: ['Built-in `list[...]` and union `|` syntax were standardized in Python 3.9–3.10.'],
          explanation: '`list[int]` and `str | None` require no imports and work natively in Python 3.14.',
        },
      ],
      masteryChallenge: {
        id: 'py12-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Typed Order-Preserving Deduplicator',
        prompt:
          'Implement `dedupe_preserve_order(items: list[str]) -> list[str]` with full type hints, removing duplicates (case-sensitive) while preserving the first occurrence order. Must run in O(n) time using a `set` for seen items.',
        starterCode: `def dedupe_preserve_order(items: list[str]) -> list[str]:
    # TODO: Preserve first-seen order in O(n) using a set
    pass
`,
        pythonTestHarness: `assert dedupe_preserve_order(["b", "a", "b", "c", "a"]) == ["b", "a", "c"]
assert dedupe_preserve_order([]) == []
assert "items" in dedupe_preserve_order.__annotations__ and "return" in dedupe_preserve_order.__annotations__
print("MASTERY_PASSED")`,
        hints: ['Keep `seen: set[str] = set()` and `out: list[str] = []`.'],
        explanation: 'Combining a `list` for order with a `set` for O(1) membership gives O(n) deduplication with deterministic output.',
        solutionCode: `def dedupe_preserve_order(items: list[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        if item not in seen:
            seen.add(item)
            out.append(item)
    return out`,
      },
    },
  },
];
