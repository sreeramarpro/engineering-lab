# Stage 7: DevOps and Platform Engineering

**Goal**: Package, automate, provision, deploy, and observe systems reliably so infrastructure is reproducible code—not manual clicks.

---

## Core Topics to Master

### 1. Containerization Mastery (Docker)
- Layers, caching, `.dockerignore`, multi-stage builds (slim/distroless images)
- Non-root container users, healthchecks, resource limits, container networking & volumes
- Image vulnerability scanning (`trivy` / `docker scout`)

### 2. CI/CD Pipelines (GitHub Actions)
- Automated PR gates: linting (`ruff`), type checking (`mypy`), unit & integration tests
- Automated Docker image build, tag (`git sha`), push to registry (GHCR/ECR)
- Environment promotion (dev -> staging -> prod), OIDC auth to cloud (zero static secrets)

### 3. Infrastructure as Code (Terraform / OpenTofu)
- Providers, resources, data sources, variables, outputs
- Remote state & locking, workspace/module design, `plan` vs `apply` discipline
- Drift detection and secret-free `.tfvars` practices

### 4. Kubernetes & Observability
- K8s core objects: `Pod`, `Deployment`, `ReplicaSet`, `Service`, `Ingress`, `ConfigMap`, `Secret`, `Job`/`CronJob`
- Readiness/Liveness probes, resource `requests` vs `limits`, HPA autoscaling
- Local K8s via `kind` or `k3d` + `Helm` / `Kustomize`
- **Observability (Three Pillars)**: Structured Logs (Loki/JSON), Metrics (**Prometheus + Grafana** — RED/USE methods), Distributed Tracing (**OpenTelemetry**)

---

## Hands-On Labs

1. **Container Hardening**: Shrink a Python FastAPI Docker image from ~1GB to <150MB using multi-stage builds and a non-root user; scan with Trivy.
2. **CI/CD Workflow**: Write `.github/workflows/ci.yml` that runs tests, lints, builds Docker image, and validates Terraform (`fmt`, `validate`).
3. **Terraform Lab**: Write reusable Terraform modules (target LocalStack or cloud sandbox) for VPC + S3 + IAM.
4. **Local Kubernetes + Observability**: Spin up a local `kind` cluster in Docker; deploy your FastAPI app + Postgres + Prometheus + Grafana dashboard showing request rate, error rate, and p95 latency.

---

## Exit Project: Automated CI/CD + Observed Kubernetes Platform

Deliver a production-ready platform repo containing:
- Multi-stage hardened Dockerfiles
- Modular Terraform configuration
- Kubernetes manifests or Helm chart with liveness/readiness probes and resource limits
- GitHub Actions CI pipeline
- Live Grafana dashboard screenshot/JSON + alert rule (e.g., high 5xx rate or pod crashloop)

**Milestones**: `7.1`, `7.2`, `7.3`, `7.4`.

---

## Curated Resources
- *Docker Docs* — Multi-stage builds & security best practices
- *HashiCorp Terraform Tutorials* (`developer.hashicorp.com/terraform/tutorials`)
- *Kubernetes Official Tutorials* & *TechWorld with Nana* (K8s fundamentals)
- *OpenTelemetry & Prometheus Docs* — Instrumentation and PromQL
