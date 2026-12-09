import { CapstoneMilestone, Course, GlossaryTerm } from '@/types/curriculum';

export const COURSES: Course[] = [
  {
    id: 'python',
    title: 'Course 1 — Python Programming',
    shortTitle: 'Python',
    description:
      'Build rock-solid programming fluency with Python 3.14: object model internals, control flow, data structures, OOP, file I/O, HTTP APIs, validation, logging, virtual environments, and pytest.',
    accentLabel: 'PY 3.14',
    modules: [
      {
        id: 'python-fundamentals',
        title: 'Module 1: Python Fundamentals',
        description: 'Variables, object references, control flow, collections, strings, modules, and OOP.',
        lessonIds: [
          'py-01-variables-types',
          'py-02-control-flow-functions',
          'py-03-collections',
          'py-04-strings-comprehensions',
          'py-05-modules-packages',
          'py-06-oop-basics',
        ],
      },
      {
        id: 'python-real-apps',
        title: 'Module 2: Python for Real Applications',
        description: 'CSV/JSON I/O, REST APIs, exceptions, logging, virtual environments, type hints, and pytest.',
        lessonIds: [
          'py-07-file-handling',
          'py-08-http-rest-apis',
          'py-09-exceptions-validation',
          'py-10-logging-debugging',
          'py-11-venv-dependencies',
          'py-12-typing-pytest',
        ],
      },
    ],
  },
  {
    id: 'linux',
    title: 'Course 2 — Linux Fundamentals',
    shortTitle: 'Linux',
    description:
      'Transition from Windows to professional Linux workflows via Ubuntu on WSL2: filesystem hierarchy, permissions, systemd services, environment variables, and CLI data pipelines.',
    accentLabel: 'WSL2 / BASH',
    modules: [
      {
        id: 'linux-core',
        title: 'Linux & Shell Engineering',
        description: 'WSL2 Ubuntu, filesystem, permissions, processes, env vars, and core CLI tools.',
        lessonIds: [
          'linux-01-wsl2-ubuntu',
          'linux-02-filesystem-navigation',
          'linux-03-users-permissions',
          'linux-04-processes-systemd',
          'linux-05-env-packages',
          'linux-06-cli-tools-ssh',
        ],
      },
    ],
  },
  {
    id: 'git',
    title: 'Course 3 — Git and GitHub',
    shortTitle: 'Git & GitHub',
    description:
      'Master snapshot DAGs, branching, merge vs rebase, conflict resolution, clean PR reviews, repository hygiene, and GitHub Actions CI workflows.',
    accentLabel: 'GIT DAG',
    modules: [
      {
        id: 'git-core',
        title: 'Version Control & Collaboration',
        description: 'Local DAG mechanics, remote collaboration, conflict resolution, and CI automation.',
        lessonIds: [
          'git-01-repos-commits-branches',
          'git-02-merge-rebase-conflicts',
          'git-03-pull-requests-reviews',
          'git-04-gitignore-hygiene',
          'git-05-github-actions',
        ],
      },
    ],
  },
  {
    id: 'networking',
    title: 'Course 4 — Networking Fundamentals',
    shortTitle: 'Networking',
    description:
      'Understand how bytes cross the wire: IPv4/CIDR subnetting, TCP handshakes vs UDP datagrams, DNS resolution, HTTP semantics, TLS encryption, and reverse proxies.',
    accentLabel: 'TCP / HTTP',
    modules: [
      {
        id: 'networking-core',
        title: 'Network Protocols & Infrastructure',
        description: 'Packet routing, transport protocols, name resolution, web transport, and traffic control.',
        lessonIds: [
          'net-01-ip-ports-subnetting',
          'net-02-tcp-vs-udp',
          'net-03-dns-resolution',
          'net-04-http-methods-status',
          'net-05-https-tls-certs',
          'net-06-firewalls-proxies-lb',
        ],
      },
    ],
  },
  {
    id: 'cs',
    title: 'Course 5 — Computer Science Fundamentals',
    shortTitle: 'Computer Science',
    description:
      'Integrated alongside every week of Phase 1: memory layouts, hash tables, stacks/queues, recursion, Big-O analysis, CPU/RAM/storage hierarchy, and concurrency vs parallelism.',
    accentLabel: 'CS CORE',
    modules: [
      {
        id: 'cs-core',
        title: 'Data Structures, Algorithms & Systems',
        description: 'Mental models of memory, complexity, algorithms, and OS concurrency.',
        lessonIds: [
          'cs-01-arrays-lists',
          'cs-02-hash-maps-sets',
          'cs-03-stacks-queues',
          'cs-04-algorithms-search-sort-recursion',
          'cs-05-big-o-complexity',
          'cs-06-memory-cpu-storage',
          'cs-07-processes-threads-concurrency',
        ],
      },
    ],
  },
];

export interface LearningWeek {
  week: number;
  title: string;
  focus: string;
  lessonIds: string[];
  csTopicNote: string;
}

export const LEARNING_PATH_WEEKS: LearningWeek[] = [
  {
    week: 1,
    title: 'Week 1: Memory, Values & Shell Foundations',
    focus: 'Python object model, control flow, Ubuntu WSL2 setup, and how RAM/CPU execute instructions.',
    lessonIds: [
      'py-01-variables-types',
      'py-02-control-flow-functions',
      'linux-01-wsl2-ubuntu',
      'cs-06-memory-cpu-storage',
    ],
    csTopicNote: 'Pair Python variables with RAM addressing and stack vs heap concepts.',
  },
  {
    week: 2,
    title: 'Week 2: Collections, Strings & Filesystems',
    focus: 'Python data structures paired with contiguous arrays, hash tables, and Linux filesystem trees.',
    lessonIds: [
      'py-03-collections',
      'py-04-strings-comprehensions',
      'linux-02-filesystem-navigation',
      'cs-01-arrays-lists',
      'cs-02-hash-maps-sets',
    ],
    csTopicNote: 'Understand why list indexing is O(1) and dict/set lookup uses hashing.',
  },
  {
    week: 3,
    title: 'Week 3: Modularity, Permissions & Git Snapshots',
    focus: 'Organizing Python code, OOP, Linux permissions, and Git DAG fundamentals.',
    lessonIds: [
      'py-05-modules-packages',
      'py-06-oop-basics',
      'linux-03-users-permissions',
      'git-01-repos-commits-branches',
      'cs-03-stacks-queues',
    ],
    csTopicNote: 'Connect Python call stacks and Git commit graphs with stack/DAG structures.',
  },
  {
    week: 4,
    title: 'Week 4: Algorithms, Complexity & Git Workflows',
    focus: 'File I/O, searching/sorting, Big-O growth analysis, and merge/rebase conflict resolution.',
    lessonIds: [
      'py-07-file-handling',
      'git-02-merge-rebase-conflicts',
      'cs-04-algorithms-search-sort-recursion',
      'cs-05-big-o-complexity',
    ],
    csTopicNote: 'Analyze algorithmic trade-offs before writing data processing scripts.',
  },
  {
    week: 5,
    title: 'Week 5: Networking & Talking to REST APIs',
    focus: 'IP addressing, TCP/UDP, DNS, HTTP semantics, and Python HTTP clients.',
    lessonIds: [
      'net-01-ip-ports-subnetting',
      'net-02-tcp-vs-udp',
      'net-03-dns-resolution',
      'net-04-http-methods-status',
      'py-08-http-rest-apis',
    ],
    csTopicNote: 'Trace every byte of an API request from Python down to TCP sockets.',
  },
  {
    week: 6,
    title: 'Week 6: Reliability, TLS, Processes & Validation',
    focus: 'Defensive Python validation, logging, Linux systemd processes, HTTPS/TLS, and OS concurrency.',
    lessonIds: [
      'py-09-exceptions-validation',
      'py-10-logging-debugging',
      'linux-04-processes-systemd',
      'net-05-https-tls-certs',
      'cs-07-processes-threads-concurrency',
    ],
    csTopicNote: 'Contrast OS processes and threads with Python execution and systemd services.',
  },
  {
    week: 7,
    title: 'Week 7: Environments, CLI Pipelines & CI/CD',
    focus: 'venv/uv, type hints & pytest, Linux grep/jq/SSH, proxies, and GitHub Actions.',
    lessonIds: [
      'py-11-venv-dependencies',
      'py-12-typing-pytest',
      'linux-05-env-packages',
      'linux-06-cli-tools-ssh',
      'git-03-pull-requests-reviews',
      'git-04-gitignore-hygiene',
      'git-05-github-actions',
      'net-06-firewalls-proxies-lb',
    ],
    csTopicNote: 'Automate quality gates with pytest and GitHub Actions.',
  },
  {
    week: 8,
    title: 'Week 8: Phase 1 Capstone — Personal Data Collector',
    focus: 'Synthesize Python, HTTP, validation, logging, pytest, Linux, and GitHub into a shippable project.',
    lessonIds: [],
    csTopicNote: 'Complete all 8 capstone milestones and publish a clean repository on GitHub.',
  },
];

export const CAPSTONE_MILESTONES: CapstoneMilestone[] = [
  {
    id: 'm1',
    number: 1,
    title: 'Milestone 1: Understand APIs and HTTP',
    summary: 'Inspect a live public REST endpoint, document its schema, headers, rate limits, and status codes.',
    instructions: [
      'Choose a public, no-auth JSON REST API (for example: Open-Meteo weather API `https://api.open-meteo.com/v1/forecast` or GitHub Public Repos API `https://api.github.com/repos/python/cpython`).',
      'Inspect the response headers (`content-type`, `cache-control`, rate-limit headers) and raw JSON payload using `curl -i` in WSL2 or PowerShell.',
      'Document the exact fields you plan to extract and their expected types in a schema note.',
    ],
    acceptanceCriteria: [
      'Chosen a deterministic public REST API returning JSON over HTTPS.',
      'Identified required query parameters, response status codes (200, 4xx, 5xx), and rate-limit behavior.',
      'Written a field-level target schema (field name, source path, Python type).',
    ],
    practicalTask: {
      prompt:
        'Define a Python schema specification dictionary `TARGET_SCHEMA` describing 4 fields from an API response (name, expected_type, required) and write a function `describe_endpoint(url, params)` that builds the full query string cleanly.',
      runtime: 'pyodide',
      filename: 'm1_api_spec.py',
      starterCode: `from urllib.parse import urlencode

TARGET_SCHEMA = {
    "city": {"type": "str", "required": True},
    "temperature_c": {"type": "float", "required": True},
    "windspeed_kmh": {"type": "float", "required": False},
    "observed_at": {"type": "str", "required": True},
}

def build_request_url(base_url: str, params: dict[str, object]) -> str:
    # TODO: Return base_url + '?' + urlencoded params sorted by key for deterministic URLs
    pass

url = build_request_url(
    "https://api.open-meteo.com/v1/forecast",
    {"latitude": 51.5, "longitude": -0.12, "current_weather": "true"},
)
print(url)
`,
      testHarness: `res = build_request_url("https://api.example.com/v1/items", {"b": 2, "a": "hello world"})
assert res == "https://api.example.com/v1/items?a=hello+world&b=2" or res == "https://api.example.com/v1/items?a=hello%20world&b=2", f"Unexpected URL: {res}"
assert len(TARGET_SCHEMA) >= 4
print("MILESTONE_1_PASSED")`,
      localCommands: [
        'curl -i "https://api.open-meteo.com/v1/forecast?latitude=51.5&longitude=-0.12&current_weather=true"',
        'python -m venv .venv && source .venv/bin/activate  # (or .venv\\Scripts\\Activate.ps1 on Windows)',
        'python m1_api_spec.py',
      ],
    },
  },
  {
    id: 'm2',
    number: 2,
    title: 'Milestone 2: Fetch Data',
    summary: 'Implement an HTTP client function with explicit timeouts, User-Agent header, and status checking.',
    instructions: [
      'Never call HTTP endpoints without a `timeout` — hung TCP connections freeze pipelines indefinitely.',
      'Use `urllib.request` (stdlib) or `httpx` / `requests` in your local environment with explicit `timeout=10` and a descriptive `User-Agent`.',
      'Verify status code `200` and `Content-Type` header contains `application/json`.',
    ],
    acceptanceCriteria: [
      'HTTP request specifies an explicit timeout (never infinite).',
      'Custom User-Agent header is attached to outgoing requests.',
      'Non-2xx HTTP status codes raise a clear exception rather than silently returning HTML error pages.',
    ],
    practicalTask: {
      prompt:
        'Implement `fetch_with_guard(fetcher, url, timeout=10)` using dependency injection (`fetcher` simulates `urllib.request` in browser sandbox) so it checks `timeout > 0`, verifies status 200, and validates `application/json`.',
      runtime: 'pyodide',
      filename: 'm2_fetcher.py',
      starterCode: `class FetchError(Exception):
    pass

def fetch_with_guard(fetcher, url: str, timeout: float = 10.0) -> str:
    if timeout <= 0:
        raise ValueError("timeout must be positive")
    status, headers, body = fetcher(url, timeout=timeout, headers={"User-Agent": "EngineeringLabCollector/1.0"})
    if status != 200:
        raise FetchError(f"HTTP {status} for {url}")
    content_type = headers.get("content-type", "").lower()
    if "application/json" not in content_type:
        raise FetchError(f"Expected JSON, got {content_type!r}")
    return body

# Simulated transport check in browser sandbox
def mock_ok(url, timeout, headers):
    return (200, {"content-type": "application/json; charset=utf-8"}, '{"ok": true}')

print(fetch_with_guard(mock_ok, "https://api.example.com/data"))
`,
      testHarness: `assert fetch_with_guard(lambda u, timeout, headers: (200, {"content-type": "application/json"}, "{}"), "https://x.test") == "{}"
try:
    fetch_with_guard(lambda u, timeout, headers: (503, {"content-type": "text/html"}, "down"), "https://x.test")
    assert False, "Should reject 503"
except FetchError:
    pass
print("MILESTONE_2_PASSED")`,
      localCommands: [
        'pip install httpx',
        'python m2_fetcher.py',
      ],
    },
  },
  {
    id: 'm3',
    number: 3,
    title: 'Milestone 3: Parse JSON',
    summary: 'Safely decode JSON text into Python dictionaries and extract nested fields without KeyError crashes.',
    instructions: [
      'Decode raw response text using `json.loads()` inside a `try/except json.JSONDecodeError` block.',
      'Navigate nested structures defensively using `.get()` and type checks (`isinstance(payload, dict)`).',
      'Normalize the extracted structure into a flat list of raw record dicts.',
    ],
    acceptanceCriteria: [
      'Malformed JSON triggers a controlled error message rather than an unhandled traceback.',
      'Nested API fields are flattened into consistent Python dictionaries.',
      'Missing optional keys fall back to `None` cleanly.',
    ],
    practicalTask: {
      prompt:
        'Write `parse_weather_payload(raw_json: str) -> list[dict]` that parses a JSON string containing `"observations": [...]`, handles invalid JSON by raising `ValueError`, and extracts `city`, `temp_c`, and optional `humidity`.',
      runtime: 'pyodide',
      filename: 'm3_parse_json.py',
      starterCode: `import json

def parse_weather_payload(raw_json: str) -> list[dict]:
    # TODO: Parse raw_json, validate dict & 'observations' list, extract normalized dicts
    pass

sample = '{"observations": [{"location": {"city": "Berlin"}, "metrics": {"temp_c": 14.2, "humidity": 68}}]}'
print(parse_weather_payload(sample))
`,
      testHarness: `out = parse_weather_payload('{"observations": [{"location": {"city": "Tokyo"}, "metrics": {"temp_c": 21.5}}]}')
assert isinstance(out, list) and len(out) == 1
assert out[0]["city"] == "Tokyo" and out[0]["temp_c"] == 21.5 and out[0].get("humidity") is None
try:
    parse_weather_payload("{bad json")
    assert False, "Expected ValueError on invalid JSON"
except ValueError:
    pass
print("MILESTONE_3_PASSED")`,
      localCommands: ['python m3_parse_json.py'],
    },
  },
  {
    id: 'm4',
    number: 4,
    title: 'Milestone 4: Clean and Validate Records',
    summary: 'Filter out corrupted rows, coerce types, trim whitespace, and enforce domain invariants.',
    instructions: [
      'Real APIs occasionally return empty strings, `null`, out-of-range numbers, or inconsistent whitespace.',
      'Separate valid records from rejected records, keeping a count and reason for every rejected record.',
      'Enforce explicit rules (e.g., non-empty string IDs, numeric bounds like `-90 <= temp_c <= 60`).',
    ],
    acceptanceCriteria: [
      'Type coercion handles string-encoded numbers (e.g. `"18.5"` -> `18.5`) safely.',
      'Invalid records are quarantined with reasons rather than crashing the batch.',
      'Whitespace around string fields is stripped and normalized.',
    ],
    practicalTask: {
      prompt:
        'Implement `clean_records(rows: list[dict]) -> tuple[list[dict], list[dict]]` returning `(valid, rejected)`. Valid rows must have non-empty stripped `city` and float `temp_c` between `-90.0` and `60.0`.',
      runtime: 'pyodide',
      filename: 'm4_validate.py',
      starterCode: `def clean_records(rows: list[dict]) -> tuple[list[dict], list[dict]]:
    valid: list[dict] = []
    rejected: list[dict] = []
    # TODO: Validate and normalize each row
    return valid, rejected

raw = [
    {"city": "  London ", "temp_c": "12.5"},
    {"city": "", "temp_c": 15.0},
    {"city": "Mars", "temp_c": 999},
]
print(clean_records(raw))
`,
      testHarness: `v, r = clean_records([
    {"city": "  Osaka ", "temp_c": "19.5"},
    {"city": "   ", "temp_c": 10},
    {"city": "BadTemp", "temp_c": "not-a-number"},
    {"city": "TooHot", "temp_c": 120},
])
assert len(v) == 1 and v[0]["city"] == "Osaka" and v[0]["temp_c"] == 19.5
assert len(r) == 3
print("MILESTONE_4_PASSED")`,
      localCommands: ['python m4_validate.py'],
    },
  },
  {
    id: 'm5',
    number: 5,
    title: 'Milestone 5: Save CSV and JSON',
    summary: 'Persist cleaned datasets reproducibly to UTF-8 CSV (with `newline=""`) and indented JSON.',
    instructions: [
      'Always pass `encoding="utf-8"` when opening text files on Windows (Windows defaults to `cp1252` otherwise!).',
      'Always pass `newline=""` to `open()` when using `csv.DictWriter` on Windows to avoid blank rows between records.',
      'Write JSON with `indent=2` and `ensure_ascii=False` for human-inspectable outputs.',
    ],
    acceptanceCriteria: [
      'CSV output includes a deterministic header row and properly escaped fields.',
      'JSON output is valid UTF-8 with readable indentation.',
      'Both writers handle empty record lists gracefully without crashing.',
    ],
    practicalTask: {
      prompt:
        'Write `serialize_to_csv(records, fieldnames)` and `serialize_to_json(records)` using `io.StringIO` + `csv.DictWriter` and `json.dumps` so you can verify exact CSV/JSON formatting in-browser.',
      runtime: 'pyodide',
      filename: 'm5_export.py',
      starterCode: `import csv
import io
import json

def serialize_to_csv(records: list[dict], fieldnames: list[str]) -> str:
    buf = io.StringIO()
    # TODO: Use csv.DictWriter with lineterminator='\\n'
    return buf.getvalue()

def serialize_to_json(records: list[dict]) -> str:
    # TODO: Return indented JSON string
    return ""

sample = [{"city": "Seoul", "temp_c": 16.4}]
print(serialize_to_csv(sample, ["city", "temp_c"]))
print(serialize_to_json(sample))
`,
      testHarness: `csv_out = serialize_to_csv([{"city": "Paris", "temp_c": 18.0}], ["city", "temp_c"])
assert "city,temp_c" in csv_out and "Paris,18.0" in csv_out
json_out = serialize_to_json([{"city": "Paris", "temp_c": 18.0}])
assert json.loads(json_out) == [{"city": "Paris", "temp_c": 18.0}]
print("MILESTONE_5_PASSED")`,
      localCommands: ['python m5_export.py'],
    },
  },
  {
    id: 'm6',
    number: 6,
    title: 'Milestone 6: Handle Errors',
    summary: 'Build resilient retry/backoff and graceful failure handling for network timeouts, 429/5xx, and malformed payloads.',
    instructions: [
      'Distinguish transient failures (network timeout, HTTP 429, HTTP 503) from permanent failures (HTTP 400, HTTP 404).',
      'Retry transient failures with bounded attempts and exponential backoff; never retry forever.',
      'Exit with a non-zero exit code (`sys.exit(1)`) in CLI scripts when a fatal unrecoverable error occurs.',
    ],
    acceptanceCriteria: [
      'Transient errors retry up to `max_attempts` before raising.',
      'Permanent 4xx errors (except 429) fail fast without wasting retries.',
      'Pipeline logs a clear summary of fetched, valid, and rejected counts even on partial errors.',
    ],
    practicalTask: {
      prompt:
        'Implement `fetch_with_retries(fn, max_attempts=3)` that retries on `TransientError` and immediately re-raises `PermanentError`.',
      runtime: 'pyodide',
      filename: 'm6_retries.py',
      starterCode: `class TransientError(Exception):
    pass

class PermanentError(Exception):
    pass

def fetch_with_retries(fn, max_attempts: int = 3):
    # TODO: Attempt fn() up to max_attempts times on TransientError
    pass

calls = 0
def flaky():
    global calls
    calls += 1
    if calls < 3:
        raise TransientError("503 Service Unavailable")
    return "OK"

print(fetch_with_retries(flaky, max_attempts=3), "in", calls, "calls")
`,
      testHarness: `n = 0
def succeeds_on_second():
    global n
    n += 1
    if n == 1:
        raise TransientError("timeout")
    return "done"
assert fetch_with_retries(succeeds_on_second, 3) == "done" and n == 2

p_calls = 0
def always_404():
    global p_calls
    p_calls += 1
    raise PermanentError("404")
try:
    fetch_with_retries(always_404, 3)
    assert False
except PermanentError:
    assert p_calls == 1, "PermanentError must not retry"
print("MILESTONE_6_PASSED")`,
      localCommands: ['python m6_retries.py'],
    },
  },
  {
    id: 'm7',
    number: 7,
    title: 'Milestone 7: Add Logging and Tests',
    summary: 'Replace ad-hoc print() calls with Python structured `logging` and write automated `pytest` unit tests.',
    instructions: [
      'Configure `logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")`.',
      'Use `INFO` for milestone progress, `WARNING` for quarantined/malformed records, and `ERROR` for failed requests.',
      'Write unit tests under `tests/` verifying parser, cleaner, and serializer functions without hitting the live network.',
    ],
    acceptanceCriteria: [
      'Zero raw debug `print()` statements in library modules; `logging.getLogger(__name__)` used throughout.',
      'At least 5 `pytest` tests covering happy path, malformed JSON, out-of-range records, and empty datasets.',
      '`pytest -v` passes locally with 0 failures.',
    ],
    practicalTask: {
      prompt:
        'Configure a logger that writes to a `StringIO` stream handler and verify that cleaning invalid records emits a `WARNING` log message while valid processing emits `INFO`.',
      runtime: 'pyodide',
      filename: 'm7_logging_tests.py',
      starterCode: `import io
import logging

def run_with_logging(records: list[dict]) -> tuple[int, str]:
    stream = io.StringIO()
    logger = logging.getLogger("collector.test")
    logger.handlers.clear()
    logger.setLevel(logging.INFO)
    handler = logging.StreamHandler(stream)
    handler.setFormatter(logging.Formatter("%(levelname)s:%(message)s"))
    logger.addHandler(handler)
    logger.propagate = False

    valid_count = 0
    for rec in records:
        if not rec.get("city"):
            logger.warning("Skipping record with missing city")
        else:
            valid_count += 1
    logger.info("Processed %d valid records", valid_count)
    return valid_count, stream.getvalue()

count, logs = run_with_logging([{"city": "Austin"}, {"city": ""}])
print("Valid:", count)
print(logs)
`,
      testHarness: `c, log_text = run_with_logging([{"city": "NYC"}, {"city": ""}])
assert c == 1
assert "WARNING:" in log_text and "INFO:" in log_text
print("MILESTONE_7_PASSED")`,
      localCommands: [
        'pip install pytest',
        'pytest -v',
      ],
    },
  },
  {
    id: 'm8',
    number: 8,
    title: 'Milestone 8: Publish on GitHub',
    summary: 'Add `.gitignore`, `requirements.txt`/`pyproject.toml`, a clear `README.md`, GitHub Actions CI, and push to GitHub.',
    instructions: [
      'Ensure `.venv/`, `__pycache__/`, `.pytest_cache/`, and any `.env` or secret files are ignored in `.gitignore`.',
      'Write a `README.md` documenting: problem statement, architecture, local setup (`python -m venv .venv`), how to run tests (`pytest`), and sample output.',
      'Add `.github/workflows/ci.yml` to run `pytest` automatically on every push and pull request.',
      'Commit cleanly on a feature branch, open a Pull Request on GitHub, verify CI passes, and merge to `main`.',
    ],
    acceptanceCriteria: [
      '`.gitignore` excludes `.venv/`, `__pycache__/`, and local output artifacts.',
      '`README.md` lets another engineer clone and run the project in under 3 minutes.',
      'GitHub Actions workflow runs `pytest` cleanly on push/PR.',
      'Repository is pushed to GitHub with clean commit history.',
    ],
    practicalTask: {
      prompt:
        'Check off your local Git & GitHub publishing steps below and generate a clean `README.md` + `.gitignore` template in the workspace.',
      runtime: 'local-cli',
      filename: 'README.md',
      starterCode: `# Personal Data Collector

A resilient Python 3.14 CLI pipeline that fetches public REST API records, validates schemas, quarantines malformed entries, logs structured telemetry, and exports clean CSV + JSON datasets.

## Setup (Windows PowerShell / Ubuntu WSL2)

\`\`\`bash
python -m venv .venv
# Windows: .venv\\Scripts\\Activate.ps1
# Linux/WSL2: source .venv/bin/activate
pip install -r requirements.txt
\`\`\`

## Run Collector & Tests

\`\`\`bash
python -m collector --output-dir ./data
pytest -v
\`\`\`
`,
      localCommands: [
        'git init',
        'git checkout -b feat/initial-collector',
        'git add .gitignore README.md pyproject.toml src/ tests/',
        'git status',
        'git commit -m "feat: add personal data collector pipeline with tests and CI"',
        'git remote add origin https://github.com/<your-username>/personal-data-collector.git',
        'git push -u origin feat/initial-collector',
      ],
    },
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'g-object-ref',
    term: 'Object Reference',
    courseId: 'python',
    shortDef: 'A binding between a variable name in a namespace and a PyObject in memory.',
    engineeringContext: 'Assignment (`a = b`) copies the reference, not the object. Mutating a shared mutable object (`list`, `dict`) affects every name pointing to it.',
    relatedLessonId: 'py-01-variables-types',
  },
  {
    id: 'g-mutable',
    term: 'Mutability',
    courseId: 'python',
    shortDef: 'Whether an object’s internal state can be modified in-place after creation (`list`, `dict`, `set`) vs immutable (`int`, `str`, `tuple`).',
    engineeringContext: 'Only hashable (typically immutable) objects can serve as dictionary keys or set elements because their hash must stay constant.',
    relatedLessonId: 'py-03-collections',
  },
  {
    id: 'g-comprehension',
    term: 'Comprehension',
    courseId: 'python',
    shortDef: 'Concise syntax for constructing a list, dict, or set from an iterable with optional filtering.',
    engineeringContext: 'Often faster and clearer than manual `.append()` loops because iteration and allocation execute inside CPython’s loop bytecode.',
    relatedLessonId: 'py-04-strings-comprehensions',
  },
  {
    id: 'g-venv',
    term: 'Virtual Environment (venv)',
    courseId: 'python',
    shortDef: 'An isolated directory containing its own Python binary symlink and `site-packages` folder.',
    engineeringContext: 'Prevents dependency version conflicts across projects and protects the OS system Python from accidental package upgrades.',
    relatedLessonId: 'py-11-venv-dependencies',
  },
  {
    id: 'g-wsl2',
    term: 'WSL2',
    courseId: 'linux',
    shortDef: 'Windows Subsystem for Linux v2 — runs a genuine Linux kernel inside a lightweight Hyper-V VM on Windows.',
    engineeringContext: 'Gives Windows engineers native POSIX paths, bash, systemd, Docker compatibility, and real Linux permissions.',
    relatedLessonId: 'linux-01-wsl2-ubuntu',
  },
  {
    id: 'g-inode',
    term: 'inode',
    courseId: 'linux',
    shortDef: 'A filesystem metadata structure storing file permissions, owner, size, timestamps, and disk block pointers (everything except the filename).',
    engineeringContext: 'Directory entries map filenames to inode numbers; hard links point two filenames at the same inode.',
    relatedLessonId: 'linux-02-filesystem-navigation',
  },
  {
    id: 'g-chmod',
    term: 'POSIX Permissions (rwx / octal)',
    courseId: 'linux',
    shortDef: 'Bitmask controlling read (4), write (2), and execute (1) rights for Owner, Group, and Others.',
    engineeringContext: '`chmod 750 script.sh` grants owner rwx (7), group r-x (5), and others --- (0). Execute bit on directories controls traversal (`cd`).',
    relatedLessonId: 'linux-03-users-permissions',
  },
  {
    id: 'g-systemd',
    term: 'systemd',
    courseId: 'linux',
    shortDef: 'Linux init system (PID 1) and service manager controlling background daemons, restarts, and logs (`journalctl`).',
    engineeringContext: 'Used in production servers to keep APIs, databases, and background workers running reliably across crashes and reboots.',
    relatedLessonId: 'linux-04-processes-systemd',
  },
  {
    id: 'g-dag',
    term: 'Commit DAG',
    courseId: 'git',
    shortDef: 'Directed Acyclic Graph where each Git commit points backward to one or more parent commit SHA hashes.',
    engineeringContext: 'Branches are merely 41-byte mutable text files containing a commit hash; moving or deleting a branch never destroys reachable history.',
    relatedLessonId: 'git-01-repos-commits-branches',
  },
  {
    id: 'g-rebase',
    term: 'Rebase vs Merge',
    courseId: 'git',
    shortDef: 'Merge creates a two-parent commit preserving branch topology; rebase replays commits onto a new base commit.',
    engineeringContext: 'Never rebase commits already pushed to a shared branch because rewriting commit hashes forces history divergence for teammates.',
    relatedLessonId: 'git-02-merge-rebase-conflicts',
  },
  {
    id: 'g-cidr',
    term: 'CIDR Subnet Mask',
    courseId: 'networking',
    shortDef: 'Classless Inter-Domain Routing notation (`192.168.1.0/24`) specifying how many leading bits form the network prefix.',
    engineeringContext: 'A `/24` network reserves 24 bits for the network and 8 bits for hosts (256 total addresses, 254 usable host IPs).',
    relatedLessonId: 'net-01-ip-ports-subnetting',
  },
  {
    id: 'g-tcp-handshake',
    term: 'TCP Three-Way Handshake',
    courseId: 'networking',
    shortDef: 'The SYN -> SYN-ACK -> ACK packet exchange establishing sequence numbers before reliable byte streaming begins.',
    engineeringContext: 'Adds 1 round-trip time (RTT) of latency before the first application byte can even be sent (plus TLS RTT if HTTPS).',
    relatedLessonId: 'net-02-tcp-vs-udp',
  },
  {
    id: 'g-dns',
    term: 'DNS Resolution',
    courseId: 'networking',
    shortDef: 'Hierarchical translation from human domain names (`api.github.com`) to IP addresses via recursive and authoritative servers.',
    engineeringContext: 'TTL (Time To Live) controls caching duration; stale DNS or NXDOMAIN failures are among the most common production outages.',
    relatedLessonId: 'net-03-dns-resolution',
  },
  {
    id: 'g-tls',
    term: 'TLS (Transport Layer Security)',
    courseId: 'networking',
    shortDef: 'Cryptographic protocol layered over TCP providing confidentiality, integrity, and server identity verification via X.509 certificates.',
    engineeringContext: 'Uses asymmetric cryptography during handshake to agree on a fast symmetric session key for payload encryption.',
    relatedLessonId: 'net-05-https-tls-certs',
  },
  {
    id: 'g-big-o',
    term: 'Big-O Notation',
    courseId: 'cs',
    shortDef: 'Asymptotic upper bound describing how runtime or memory grows as input size `n` increases.',
    engineeringContext: 'Distinguishes algorithms that stay fast at 10 million records (`O(n log n)` or `O(1)`) from ones that collapse (`O(n^2)`).',
    relatedLessonId: 'cs-05-big-o-complexity',
  },
  {
    id: 'g-hash-collision',
    term: 'Hash Collision',
    courseId: 'cs',
    shortDef: 'When two distinct keys map to the same bucket index in a hash table array.',
    engineeringContext: 'Resolved via open addressing (Python `dict`) or chaining; good hash functions keep average lookup at `O(1)`.',
    relatedLessonId: 'cs-02-hash-maps-sets',
  },
  {
    id: 'g-concurrency',
    term: 'Concurrency vs Parallelism',
    courseId: 'cs',
    shortDef: 'Concurrency is structuring tasks to make interleaved progress; parallelism is executing multiple instructions simultaneously on separate CPU cores.',
    engineeringContext: 'I/O-bound workloads benefit from concurrency (async/threads), while CPU-bound workloads require true parallelism (multiprocessing).',
    relatedLessonId: 'cs-07-processes-threads-concurrency',
  },
];
