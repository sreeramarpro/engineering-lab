# Stage 5: Data Engineering and Distributed Processing

**Goal**: Design analytical data platforms (Data Lakes / Lakehouses) and process large datasets efficiently using columnar formats, single-node engines (Polars/DuckDB), distributed engines (PySpark), and SQL transformation frameworks (dbt).

---

## Core Topics to Master

### 1. Analytical Storage & Data Modeling
- Row-oriented (Postgres/CSV) vs Columnar formats (Parquet, ORC) — compression, predicate pushdown, column pruning
- Open Table Formats: **Apache Iceberg** / Delta Lake (ACID transactions on object storage, time travel, schema evolution)
- Dimensional Modeling (Kimball): Fact tables, Dimension tables, Star Schema, Slowly Changing Dimensions (SCD Type 1 & Type 2)
- **Medallion Architecture**: Bronze (raw immutable) -> Silver (cleaned, deduplicated, typed) -> Gold (business aggregates/marts)

### 2. High-Performance Single-Node & Distributed Processing
- Modern Python data stack: **Polars** (lazy evaluation, Arrow memory) & **DuckDB** (in-process OLAP SQL over Parquet/S3)
- **Apache Spark (PySpark)**: Driver vs Executors, Transformations (lazy) vs Actions, DAG & Stages, Narrow vs Wide dependencies (shuffles!), Broadcast joins, Partitioning, handling Data Skew & OOMs

### 3. Analytics Engineering with dbt
- `dbt` models (`ref()`, `source()`), materializations (`view`, `table`, `incremental`), snapshots (SCD Type 2)
- Data quality tests (`unique`, `not_null`, `accepted_values`, `relationships`, custom assertions) & auto-generated lineage docs

---

## Hands-On Labs

1. **Format Benchmark**: Convert 5M+ NYC Taxi (or synthetic) rows from CSV to Parquet; compare file size and query speed in DuckDB & Polars.
2. **PySpark Optimization Lab**: Run a PySpark job locally in Docker; trigger a wide shuffle join, inspect the Spark UI (`localhost:4040`), then optimize using broadcast joins and proper partitioning.
3. **dbt Transformation Lab**: Build a `dbt-duckdb` or `dbt-postgres` project transforming raw Bronze tables into Silver/Gold Star Schema models with full data quality tests.

---

## Exit Project: Lakehouse Batch Pipeline (Bronze -> Silver -> Gold)

Build an end-to-end local Lakehouse pipeline:
- **Ingest**: Raw JSON/CSV -> partitioned Parquet in Bronze layer (MinIO/S3 or local)
- **Transform**: PySpark or Polars job cleans, deduplicates, and writes Silver Parquet/Iceberg tables
- **Serve & Test**: dbt + DuckDB builds Gold dimensional marts (`fct_orders`, `dim_customers`) with passing `dbt test` quality gates
- Include a benchmark note explaining why each tool/layer was chosen.

**Milestones**: `5.1`, `5.2`, `5.3`, `5.4`.

---

## Curated Resources
- *Fundamentals of Data Engineering* (Joe Reis & Matt Housley)
- *The Data Warehouse Toolkit* (Kimball — Ch. 1–3 for dimensional modeling)
- *DuckDB Docs* (`duckdb.org/docs`) & *Polars User Guide* (`docs.pola.rs`)
- *dbt Learn* (`courses.getdbt.com`) — dbt Fundamentals (free)
- *Spark: The Definitive Guide* / official Spark SQL Performance Tuning docs
