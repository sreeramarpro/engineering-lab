#!/usr/bin/env python3
"""Simple CLI progress tracker for the 9-stage engineering curriculum."""

from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

STATE_FILE = Path(__file__).parent / "progress.json"

CURRICULUM: list[dict[str, object]] = [
    {
        "stage": 1,
        "title": "Programming, Linux and Git",
        "milestones": [
            ("1.1", "Complete Python drills (test_exercises.py all passing)"),
            ("1.2", "Complete WSL Linux shell & log-wrangling labs"),
            ("1.3", "Complete Git katas (branch, rebase, conflict, bisect, reflog)"),
            ("1.4", "Exit Project: CLI Log Analyzer with unit tests & clean Git history"),
        ],
    },
    {
        "stage": 2,
        "title": "SQL and Database Engineering",
        "milestones": [
            ("2.1", "PostgreSQL setup via Docker + normalized 3NF schema design"),
            ("2.2", "Master CTEs, window functions, and analytical SQL queries"),
            ("2.3", "EXPLAIN ANALYZE indexing lab (B-Tree, composite, partial, GIN)"),
            ("2.4", "Exit Project: E-Commerce DB + transactions & query tuning report"),
        ],
    },
    {
        "stage": 3,
        "title": "Backend and Data Ingestion",
        "milestones": [
            ("3.1", "FastAPI service with Pydantic validation and async I/O"),
            ("3.2", "API pagination, rate-limit retries (backoff), and schema validation"),
            ("3.3", "Idempotent incremental ingestion with watermarks & dead-letter queue"),
            ("3.4", "Exit Project: Resilient API + incremental ETL ingester into Postgres"),
        ],
    },
    {
        "stage": 4,
        "title": "Cloud Engineering",
        "milestones": [
            ("4.1", "IAM roles, policies, least-privilege & CLI auth setup"),
            ("4.2", "VPC networking: subnets, NAT, security groups, DNS"),
            ("4.3", "Object storage lifecycle, compute (VM/containers) & serverless"),
            ("4.4", "Exit Project: Multi-tier cloud environment with budget & security audit"),
        ],
    },
    {
        "stage": 5,
        "title": "Data Engineering and Distributed Processing",
        "milestones": [
            ("5.1", "Columnar formats (Parquet) & DuckDB/Polars local analytics"),
            ("5.2", "PySpark distributed transformations, partitioning & skew handling"),
            ("5.3", "Medallion architecture (Bronze/Silver/Gold) + dbt models & tests"),
            ("5.4", "Exit Project: End-to-end Lakehouse batch pipeline with data quality gates"),
        ],
    },
    {
        "stage": 6,
        "title": "Streaming and Orchestration",
        "milestones": [
            ("6.1", "Kafka/Redpanda producers, consumers, partitions & consumer groups"),
            ("6.2", "Schema evolution, watermarks, windowing & late-arriving data"),
            ("6.3", "Orchestration DAGs (Airflow or Dagster) with retries & backfills"),
            ("6.4", "Exit Project: Real-time event stream + orchestrated batch reconciliation"),
        ],
    },
    {
        "stage": 7,
        "title": "DevOps and Platform Engineering",
        "milestones": [
            ("7.1", "Hardened multi-stage Dockerfiles & Compose networking"),
            ("7.2", "GitHub Actions CI/CD (lint, test, security scan, container build)"),
            ("7.3", "Terraform IaC modules & remote state management"),
            ("7.4", "Exit Project: K8s deployment + Prometheus/Grafana observability"),
        ],
    },
    {
        "stage": 8,
        "title": "AI Infrastructure",
        "milestones": [
            ("8.1", "Embeddings, chunking strategies & vector DB indexing (pgvector/Qdrant)"),
            ("8.2", "LLM serving (vLLM/Ollama), batching, quantization & KV-cache basics"),
            ("8.3", "AI gateway: caching, rate limiting, fallback routing & tracing"),
            ("8.4", "Exit Project: Evaluated RAG/inference platform with latency & quality metrics"),
        ],
    },
    {
        "stage": 9,
        "title": "Production Projects and Job Preparation",
        "milestones": [
            ("9.1", "Capstone 1: Real-time Data + Analytics Platform deployed end-to-end"),
            ("9.2", "Capstone 2: Production AI Infrastructure / RAG Serving Platform"),
            ("9.3", "System design & SQL/Python coding interview drills"),
            ("9.4", "Resume, GitHub polish, architecture write-ups & mock interviews"),
        ],
    },
]


def load_state() -> dict[str, str]:
    if not STATE_FILE.exists():
        return {}
    return json.loads(STATE_FILE.read_text(encoding="utf-8"))


def save_state(state: dict[str, str]) -> None:
    STATE_FILE.write_text(json.dumps(state, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def valid_ids() -> set[str]:
    return {mid for stage in CURRICULUM for mid, _ in stage["milestones"]}  # type: ignore[attr-defined]


def cmd_status() -> None:
    state = load_state()
    total = len(valid_ids())
    done_count = sum(1 for mid in valid_ids() if mid in state)
    pct = (done_count / total * 100) if total else 0.0
    print(f"\nCurriculum Progress: {done_count}/{total} milestones ({pct:.1f}%)\n" + "=" * 60)
    for stage in CURRICULUM:
        milestones: list[tuple[str, str]] = stage["milestones"]  # type: ignore[assignment]
        stage_done = sum(1 for mid, _ in milestones if mid in state)
        print(f"\nStage {stage['stage']}: {stage['title']} [{stage_done}/{len(milestones)}]")
        for mid, desc in milestones:
            mark = "x" if mid in state else " "
            completed_on = f" (done {state[mid]})" if mid in state else ""
            print(f"  [{mark}] {mid} - {desc}{completed_on}")
    print()


def cmd_complete(milestone_id: str) -> None:
    if milestone_id not in valid_ids():
        raise SystemExit(f"Unknown milestone '{milestone_id}'. Run `python progress.py status` to see valid IDs.")
    state = load_state()
    state[milestone_id] = date.today().isoformat()
    save_state(state)
    print(f"Marked {milestone_id} complete ({state[milestone_id]}).")


def cmd_reset(milestone_id: str) -> None:
    state = load_state()
    if milestone_id in state:
        del state[milestone_id]
        save_state(state)
        print(f"Reset {milestone_id}.")
    else:
        print(f"Milestone {milestone_id} was not marked complete.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Track progress across the 9-stage roadmap.")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("status", help="Show overall curriculum progress")

    p_done = sub.add_parser("complete", help="Mark a milestone complete (e.g. 1.1)")
    p_done.add_argument("milestone_id")

    p_reset = sub.add_parser("reset", help="Unmark a milestone (e.g. 1.1)")
    p_reset.add_argument("milestone_id")

    args = parser.parse_args()
    if args.command == "status":
        cmd_status()
    elif args.command == "complete":
        cmd_complete(args.milestone_id)
    elif args.command == "reset":
        cmd_reset(args.milestone_id)


if __name__ == "__main__":
    main()
