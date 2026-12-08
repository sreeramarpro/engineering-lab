# Data, Platform & AI Infrastructure Engineering Roadmap

A hands-on, project-driven curriculum taking you from core programming and Linux fundamentals to production AI infrastructure and job readiness.

## How to Learn Effectively (The Rules)

1. **70% Building, 30% Reading**: Never watch a full course without writing code. For every concept, build a small artifact or solve a drill before moving on.
2. **Gate Each Stage**: Do not skip ahead until you pass the stage's **Exit Project** and can explain its trade-offs out loud.
3. **Treat This Repo Like Production**: Commit your solutions, write clean READMEs, use branches for experiments, and write tests for your code.
4. **Use AI as a Reviewer, Not a Crutch**: Attempt every drill and project yourself first; use AI to review your code, quiz you on edge cases, and simulate system design interviews.

---

## Local Environment (Verified Ready)

- **Python**: `3.14.7` (use `python -m venv .venv` per module)
- **Git**: `2.55.0`
- **Linux**: WSL2 (`Ubuntu-24.04`) — open via `wsl` in PowerShell or Windows Terminal
- **Containers**: Docker (`29.8.2`) — used heavily from Stage 2 onward

---

## The 9-Stage Sequence

| Stage | Module | Primary Focus | Exit Deliverable |
| :--- | :--- | :--- | :--- |
| 1 | [01-programming-linux-git](./01-programming-linux-git/README.md) | Python mastery, Bash/Linux internals, Git workflows | CLI Log Analyzer + Git Kata mastery |
| 2 | [02-sql-and-database-engineering](./02-sql-and-database-engineering/README.md) | Relational modeling, window functions, indexing, query plans, transactions | Normalized E-Commerce schema + query tuning report |
| 3 | [03-backend-and-data-ingestion](./03-backend-and-data-ingestion/README.md) | FastAPI, REST/webhooks, Pydantic, async I/O, idempotent ETL ingestion | Resilient API + incremental data ingester |
| 4 | [04-cloud-engineering](./04-cloud-engineering/README.md) | IAM, VPC networking, object storage, compute, serverless, cloud cost & security | Least-privilege multi-tier cloud lab (IaC) |
| 5 | [05-data-engineering-and-distributed-processing](./05-data-engineering-and-distributed-processing/README.md) | Medallion architecture, Parquet/Iceberg, Spark/Polars, DuckDB, dbt | Lakehouse batch pipeline with dbt tests |
| 6 | [06-streaming-and-orchestration](./06-streaming-and-orchestration/README.md) | Kafka/Redpanda, event schemas, exactly-once semantics, Airflow/Dagster/Prefect | Real-time event pipeline + orchestrated DAGs |
| 7 | [07-devops-and-platform-engineering](./07-devops-and-platform-engineering/README.md) | Docker multi-stage builds, CI/CD, Terraform, Kubernetes, Prometheus/Grafana | Automated CI/CD + monitored K8s deployment |
| 8 | [08-ai-infrastructure](./08-ai-infrastructure/README.md) | Vector DBs, RAG pipelines, vLLM/inference serving, GPU scheduling, evals & observability | Production RAG + LLM gateway with eval suite |
| 9 | [09-production-projects-job-prep](./09-production-projects-job-prep/README.md) | 2 flagship end-to-end systems, system design, DSA/SQL drills, resume & mock interviews | Portfolio, GitHub showcase & interview readiness |

---

## Tracking Your Progress

Run the built-in CLI tracker from this directory:

```powershell
python progress.py status
python progress.py complete 1.1
python progress.py reset 1.1
```

## Recommended Weekly Cadence

- **Mon–Thu (60–90 min/day)**: Focused concept study + hands-on lab drills.
- **Fri (60 min)**: Review weak spots, refactor code, write tests, commit clean history.
- **Weekend (2–4 hrs)**: Build toward the current stage's Exit Project.
