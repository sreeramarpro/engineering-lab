"""Unit tests for Stage 1.1 Python Engineering Drills."""

from __future__ import annotations

import types
import unittest

from exercises import (
    LogRecord,
    deduplicate_preserve_order,
    flatten_dict,
    parse_log_lines,
    percentile,
    retry_call,
    summarize_by_service,
)


class TestParseLogLines(unittest.TestCase):
    def test_streams_valid_and_skips_blank_lines(self) -> None:
        lines = [
            "",
            "2026-01-15T10:00:01Z level=INFO service=auth status=200 latency_ms=12.5 endpoint=/login",
            "   ",
            "2026-01-15T10:00:02Z level=ERROR service=billing status=502 latency_ms=120.0 endpoint=/charge",
        ]
        result = parse_log_lines(lines)
        self.assertIsInstance(result, types.GeneratorType)
        parsed = list(result)
        self.assertEqual(len(parsed), 2)
        self.assertEqual(
            parsed[0],
            LogRecord(
                timestamp="2026-01-15T10:00:01Z",
                level="INFO",
                service="auth",
                status=200,
                latency_ms=12.5,
                endpoint="/login",
            ),
        )
        self.assertEqual(parsed[1].status, 502)

    def test_malformed_line_raises_value_error(self) -> None:
        bad_lines = ["2026-01-15T10:00:01Z level=INFO service=auth"]
        with self.assertRaises(ValueError):
            list(parse_log_lines(bad_lines))


class TestSummarizeByService(unittest.TestCase):
    def test_aggregates_counts_errors_and_avg_latency(self) -> None:
        records = [
            LogRecord("t1", "INFO", "auth", 200, 10.0, "/login"),
            LogRecord("t2", "WARN", "auth", 401, 20.0, "/login"),
            LogRecord("t3", "ERROR", "auth", 500, 30.0, "/token"),
            LogRecord("t4", "ERROR", "billing", 503, 100.0, "/pay"),
        ]
        summary = summarize_by_service(records)
        self.assertEqual(summary["auth"], {"total": 3, "errors": 1, "avg_latency_ms": 20.0})
        self.assertEqual(summary["billing"], {"total": 1, "errors": 1, "avg_latency_ms": 100.0})


class TestPercentile(unittest.TestCase):
    def test_interpolated_percentiles(self) -> None:
        data = [40.0, 10.0, 30.0, 20.0]
        self.assertEqual(percentile(data, 0), 10.0)
        self.assertEqual(percentile(data, 50), 25.0)
        self.assertEqual(percentile(data, 100), 40.0)
        self.assertAlmostEqual(percentile(data, 95), 38.5)
        self.assertEqual(data, [40.0, 10.0, 30.0, 20.0])  # did not mutate input

    def test_invalid_inputs(self) -> None:
        with self.assertRaises(ValueError):
            percentile([], 50)
        with self.assertRaises(ValueError):
            percentile([1.0, 2.0], -1)
        with self.assertRaises(ValueError):
            percentile([1.0, 2.0], 101)


class TestDeduplicatePreserveOrder(unittest.TestCase):
    def test_keeps_first_occurrence(self) -> None:
        rows = [
            {"id": "a", "val": 1},
            {"id": "b", "val": 2},
            {"id": "a", "val": 99},
            {"id": "c", "val": 3},
        ]
        self.assertEqual(
            deduplicate_preserve_order(rows, "id"),
            [{"id": "a", "val": 1}, {"id": "b", "val": 2}, {"id": "c", "val": 3}],
        )

    def test_missing_key_raises(self) -> None:
        with self.assertRaises(KeyError):
            deduplicate_preserve_order([{"other": 1}], "id")


class TestFlattenDict(unittest.TestCase):
    def test_flattens_nested_dicts_only(self) -> None:
        nested = {
            "user": {"id": 42, "geo": {"city": "BLR", "country": "IN"}},
            "tags": ["data", "infra"],
            "active": True,
        }
        self.assertEqual(
            flatten_dict(nested),
            {
                "user.id": 42,
                "user.geo.city": "BLR",
                "user.geo.country": "IN",
                "tags": ["data", "infra"],
                "active": True,
            },
        )


class TestRetryCall(unittest.TestCase):
    def test_succeeds_after_transient_failures(self) -> None:
        attempts = 0
        retry_log: list[tuple[int, str]] = []

        def flaky() -> str:
            nonlocal attempts
            attempts += 1
            if attempts < 3:
                raise TimeoutError(f"boom {attempts}")
            return "ok"

        res = retry_call(
            flaky,
            max_attempts=3,
            retry_exceptions=(TimeoutError,),
            on_retry=lambda n, exc: retry_log.append((n, str(exc))),
        )
        self.assertEqual(res, "ok")
        self.assertEqual(retry_log, [(1, "boom 1"), (2, "boom 2")])

    def test_non_retryable_exception_not_retried(self) -> None:
        calls = 0

        def bad() -> None:
            nonlocal calls
            calls += 1
            raise KeyError("bad key")

        with self.assertRaises(KeyError):
            retry_call(bad, max_attempts=3, retry_exceptions=(TimeoutError,))
        self.assertEqual(calls, 1)

    def test_exhausted_retries_raises_last(self) -> None:
        def always_fail() -> None:
            raise ConnectionError("down")

        with self.assertRaises(ConnectionError):
            retry_call(always_fail, max_attempts=2, retry_exceptions=(ConnectionError,))


if __name__ == "__main__":
    unittest.main()
