"""Stage 1.1 Python Engineering Drills.

Implement each function below so that all tests in `test_exercises.py` pass.
Focus on clean, readable, well-typed Python using the standard library.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Iterator
from dataclasses import dataclass
from typing import TypeVar

T = TypeVar("T")


@dataclass(frozen=True)
class LogRecord:
    timestamp: str
    level: str
    service: str
    status: int
    latency_ms: float
    endpoint: str


def parse_log_lines(lines: Iterable[str]) -> Iterator[LogRecord]:
    """Stream-parse space-separated key=value log lines into LogRecord objects.

    Example input line:
        "2026-01-15T10:00:01Z level=INFO service=auth status=200 latency_ms=14.5 endpoint=/login"

    Requirements:
    - Yield LogRecord objects lazily (generator), skipping blank/whitespace-only lines.
    - Raise ValueError if a non-empty line is malformed (missing required fields or invalid types).
    """
    raise NotImplementedError("Implement parse_log_lines")


def summarize_by_service(records: Iterable[LogRecord]) -> dict[str, dict[str, float | int]]:
    """Aggregate request count, error count (status >= 500), and average latency per service.

    Returns a dict mapping service -> {
        "total": int,
        "errors": int,
        "avg_latency_ms": float,  # rounded to 2 decimal places
    }
    """
    raise NotImplementedError("Implement summarize_by_service")


def percentile(values: Iterable[float], p: float) -> float:
    """Compute the p-th percentile (0 <= p <= 100) using linear interpolation.

    Requirements:
    - Raise ValueError if `p` is outside [0, 100] or if `values` is empty.
    - Do not mutate the caller's input if a list is passed.
    - Example: percentile([10, 20, 30, 40], 50) == 25.0
    """
    raise NotImplementedError("Implement percentile")


def deduplicate_preserve_order(
    items: Iterable[dict[str, object]], key: str
) -> list[dict[str, object]]:
    """Deduplicate dicts by `item[key]`, keeping the FIRST occurrence and preserving order.

    Requirements:
    - Raise KeyError if any item is missing `key`.
    """
    raise NotImplementedError("Implement deduplicate_preserve_order")


def flatten_dict(
    data: dict[str, object], parent_key: str = "", sep: str = "."
) -> dict[str, object]:
    """Flatten a nested dictionary using `sep` between keys.

    Example:
        {"user": {"id": 1, "geo": {"city": "BLR"}}, "ok": True}
        -> {"user.id": 1, "user.geo.city": "BLR", "ok": True}

    Lists or primitive values should be kept as leaf values (not expanded).
    """
    raise NotImplementedError("Implement flatten_dict")


def retry_call(
    fn: Callable[[], T],
    max_attempts: int = 3,
    retry_exceptions: tuple[type[BaseException], ...] = (Exception,),
    on_retry: Callable[[int, BaseException], None] | None = None,
) -> T:
    """Invoke `fn()` up to `max_attempts` times when `retry_exceptions` are raised.

    Requirements:
    - Raise ValueError if `max_attempts < 1`.
    - If `fn()` succeeds, return its result immediately.
    - On a caught retryable exception when attempts remain, call `on_retry(attempt_number, exc)`
      (where `attempt_number` is 1-based for the failed attempt) if provided, then retry.
    - If the final attempt fails, re-raise the last exception.
    - Non-matching exceptions must propagate immediately without retrying.
    """
    raise NotImplementedError("Implement retry_call")
