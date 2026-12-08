# Stage 9: Production Projects and Job Preparation

**Goal**: Synthesize Stages 1–8 into two undeniable, production-grade portfolio systems and pass technical interviews (coding, SQL, system design, and behavioral).

---

## Part 1: Two Flagship Capstone Systems

Avoid toy tutorials ("Iris classifier", "basic CRUD todo app"). Build two deep, end-to-end systems with architecture diagrams, benchmarks, tests, CI/CD, and observability:

### Capstone A — Real-Time Data & Analytics Lakehouse
- **Flow**: Event producer -> Redpanda/Kafka -> Stream processor + DLQ -> S3/MinIO (Bronze Parquet/Iceberg) -> Spark/Polars + dbt (Silver/Gold) -> DuckDB/Postgres serving API
- **Platform**: Orchestrated with Dagster/Airflow, containerized, CI/CD via GitHub Actions, Terraform IaC, Prometheus/Grafana dashboards
- **Proof**: Include load test numbers (events/sec), data quality test results, and failure recovery test (e.g., killing consumer mid-batch).

### Capstone B — Production AI Infrastructure & RAG Serving Platform
- **Flow**: Document ingestion pipeline -> Hybrid Vector DB (Qdrant/pgvector) -> FastAPI AI Gateway (streaming SSE, Redis semantic/exact cache, token rate limiting, fallback routing) -> Local/API LLM serving
- **Platform**: Kubernetes (`kind` or cloud) deployment, OpenTelemetry tracing, Prometheus/Grafana latency & token-cost dashboards, automated `eval.py` CI gate
- **Proof**: Include benchmark report (TTFT, p95 latency, cache hit rate, Recall@5 before/after hybrid search + reranking).

---

## Part 2: Interview Preparation Matrix

| Track | What to Practice | Target Bar |
| :--- | :--- | :--- |
| **Python / DSA** | Arrays, hashmaps, sliding window, heaps, trees/graphs, BFS/DFS, concurrency basics | 60–80 curated Medium problems (NeetCode 150 core) + clean, testable Python |
| **SQL** | Window functions, self-joins, gaps-and-islands, retention cohorts, query tuning | Solve Medium/Hard SQL problems in <20 min without hints |
| **System Design** | Data pipelines, ingestion at scale, CDC, rate limiters, distributed queues, RAG/LLM serving | Explain trade-offs clearly (throughput, latency, consistency, cost, failure modes) |
| **Behavioral** | 6–8 STAR stories (debugging outages, scaling bottlenecks, ambiguous requirements, trade-offs) | Concise 2-min structured answers backed by real project metrics |

---

## Part 3: Job Search Execution Checklist

1. **GitHub Polish**: Clean pinned repos, architecture diagrams (Mermaid/Excalidraw), one-command `docker compose up`, screenshots of Grafana/tests/benchmarks.
2. **Resume Engineering**: Every bullet follows `Action + System/Scale + Measurable Outcome` (no vague buzzword lists).
3. **Target Roles**: Map your narrative to Data Engineer, Platform/Infrastructure Engineer, Backend/Data Systems Engineer, or AI Infrastructure Engineer depending on openings.
4. **Mock Interviews**: Run timed 45-min coding, SQL, and system design mocks before real loops.

**Milestones**: `9.1`, `9.2`, `9.3`, `9.4`.
