# Stage 6: Streaming and Orchestration

**Goal**: Move from manual batch scripts to event-driven streaming pipelines and fault-tolerant, observable workflow orchestration.

---

## Core Topics to Master

### 1. Event Streaming (Kafka / Redpanda)
- Core concepts: Brokers, Topics, Partitions, Offsets, Consumer Groups, Rebalancing
- Ordering guarantees (per-partition, via message key), retention & compaction
- Delivery semantics: At-most-once, At-least-once, Effectively-once (idempotent producers + transactional/idempotent sinks)
- Serialization & Schema Governance: JSON vs Avro/Protobuf + Schema Registry (backward/forward compatibility)
- Change Data Capture (CDC) concepts with Debezium (reading Postgres WAL -> Kafka)

### 2. Stream Processing Concepts
- Event time vs Processing time
- Watermarks & late-arriving data
- Windowing: Tumbling, Sliding/Hopping, Session windows
- Stateful stream processing & Stream-to-Lakehouse sinks

### 3. Workflow Orchestration (Airflow / Dagster)
- DAG design: idempotent tasks, atomic writes, separating compute from orchestration
- Scheduling, retries, exponential backoff, SLAs, alerting
- Backfilling historical partitions safely (`logical_date` / partition keys)
- Asset-based orchestration (Dagster Software-Defined Assets) vs Task-based (Airflow)

---

## Hands-On Labs

1. **Redpanda Streaming Lab (Docker)**: Run Redpanda (Kafka-compatible single binary) locally. Write a Python producer emitting synthetic clickstream/order events partitioned by `user_id`, and 2 competing consumers in a consumer group to observe partition assignment and offset commits.
2. **Dead-Letter & Schema Validation**: Inject malformed events and route failures cleanly to a `*.dlq` topic without stalling the consumer.
3. **Orchestration Lab**: Spin up Airflow or Dagster in Docker; build a daily partitioned pipeline that checks upstream readiness, transforms data, runs quality checks, and supports clean backfills for a date range.

---

## Exit Project: Real-Time Event Stream + Orchestrated Reconciliation

Build a Docker-composed Kappa/Lambda hybrid lab:
- **Real-time path**: Event generator -> Redpanda -> Python/Spark stream consumer -> rolling 1-minute metrics written to Postgres/Parquet
- **Orchestrated batch path**: Airflow/Dagster DAG runs hourly reconciliation, compacts raw files into Iceberg/Parquet, runs dbt checks, and alerts on anomalies
- Demonstrate fault tolerance: kill a consumer mid-stream, restart it, and verify zero lost/duplicated final aggregates.

**Milestones**: `6.1`, `6.2`, `6.3`, `6.4`.

---

## Curated Resources
- *Redpanda University / Kafka Official Docs*
- *Streaming Systems* (Akidau et al.) — Event time, watermarks, windows
- *Dagster University* (`courses.dagster.io`) & *Apache Airflow Docs*
- *Debezium Docs* — CDC architecture
