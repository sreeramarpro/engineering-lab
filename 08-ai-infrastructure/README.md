# Stage 8: AI Infrastructure

**Goal**: Engineer the systems that power modern AI applications in production—data pipelines for unstructured text, retrieval systems, high-throughput model serving, AI gateways, and rigorous evaluation/observability.

---

## Core Topics to Master

### 1. Retrieval & Vector Infrastructure
- Document ingestion pipelines: parsing (PDF/HTML/Markdown), semantic/recursive chunking, metadata extraction
- Embeddings: dense vs sparse (BM25) vs **hybrid search** + Reciprocal Rank Fusion (RRF) + cross-encoder reranking
- Vector databases: HNSW vs IVF indexing trade-offs (recall vs latency vs RAM), filtering, quantization (`pgvector`, `Qdrant`)

### 2. LLM Serving & Inference Systems
- Inference anatomy: Prefill (compute-bound) vs Decode (memory-bandwidth-bound), TTFT (Time To First Token), TPOT / tokens-per-sec
- **KV Cache**, Continuous Batching, PagedAttention (**vLLM**)
- Model quantization basics (FP16, BF16, INT8, AWQ/GGUF) & local serving (`Ollama` / `vLLM` / `llama.cpp`)
- GPU fundamentals: VRAM sizing math (`weights + KV cache + activations`), tensor parallelism basics, multi-GPU scheduling on K8s

### 3. AI Gateway, Agents & Production Guardrails
- Unified LLM proxy/gateway: rate limiting (token-based), semantic/exact caching (Redis), model routing & fallbacks, cost tracking per tenant
- Structured outputs (JSON schema enforcement) & tool/function calling reliability
- Guardrails: prompt injection defense, PII redaction, output validation

### 4. Evaluation & AI Observability (Non-Negotiable)
- Tracing multi-step LLM/RAG calls (OpenTelemetry / Langfuse / Phoenix)
- Automated evals: retrieval metrics (Recall@K, MRR, NDCG) & generation metrics (groundedness/faithfulness, answer relevance, regression suites)

---

## Hands-On Labs

1. **Hybrid RAG Engine**: Build an ingestion + retrieval pipeline over technical docs using `pgvector` or `Qdrant`, combining dense embeddings + BM25 + metadata filtering.
2. **Local Inference Benchmarking**: Run an open-weight model locally (via Ollama or vLLM in Docker) and benchmark TTFT, throughput (tok/s), and latency under concurrent requests (`locust` or async Python benchmark).
3. **AI Gateway Service**: Wrap model endpoints in a FastAPI AI gateway with Redis caching, per-key token budgets, fallback provider routing, and OpenTelemetry/Langfuse tracing.
4. **Eval Harness**: Create a 30-question golden dataset and measure how chunk size & hybrid search affect Recall@5 and answer faithfulness.

---

## Exit Project: Production RAG + LLM Gateway with Evaluation Suite

Build a containerized AI platform featuring:
- Document ingestion worker -> Vector DB (`Qdrant` or `pgvector`)
- FastAPI AI Gateway with streaming SSE responses, Redis caching, rate limits, and fallback routing
- Full trace observability + Prometheus metrics (TTFT, tokens/sec, cost/request, cache hit rate)
- Automated evaluation script (`eval.py`) that fails CI if retrieval Recall@K drops below threshold

**Milestones**: `8.1`, `8.2`, `8.3`, `8.4`.

---

## Curated Resources
- *vLLM Blog & Docs* (PagedAttention, Continuous Batching)
- *Chip Huyen — AI Engineering* (Systems, RAG, Evals, Inference optimization)
- *Qdrant / pgvector Docs* (HNSW tuning & hybrid search)
- *OpenTelemetry GenAI Semantic Conventions & Langfuse Docs*
