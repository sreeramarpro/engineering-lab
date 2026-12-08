# Stage 4: Cloud Engineering

**Goal**: Understand cloud primitives deeply (pick **AWS** as primary—largest job market—or GCP/Azure; concepts map 1:1) so you can design secure, networked, cost-aware infrastructure.

---

## Core Topics to Master

### 1. Identity & Security (First Priority)
- IAM Users, Groups, Roles, Policies, Instance Profiles / OIDC
- Principle of least privilege, MFA, avoiding long-lived root/access keys
- Secrets management (AWS Secrets Manager / Parameter Store), KMS encryption at rest & TLS in transit

### 2. Cloud Networking
- CIDR blocks, VPCs, Public vs Private Subnets, Route Tables, Internet Gateways, NAT Gateways
- Security Groups (stateful) vs NACLs (stateless)
- Private endpoints (S3 Gateway Endpoint, PrivateLink), DNS (Route 53)

### 3. Core Compute, Storage & Serverless
- Object Storage (S3): buckets, prefixes, storage classes, lifecycle policies, bucket policies, versioning
- Compute: EC2 (AMIs, user data), ECS/Fargate (serverless containers)
- Serverless & Event-driven: Lambda, EventBridge, SQS/SNS
- Managed Databases: RDS (Postgres), Multi-AZ vs Read Replicas

### 4. Cloud FinOps & Observability
- Billing alarms, budget caps (CRITICAL: always set a \$5–\$10 billing alert!)
- CloudWatch / CloudTrail logs & audit trails

---

## Hands-On Labs (Low/Zero Cost + LocalStack)

> Use **LocalStack** (Docker) for unlimited free local AWS experimentation, AND do targeted free-tier exercises in a real cloud account with strict billing alerts configured.

1. **IAM & Security Lab**: Create a least-privilege IAM role that can read/write only one specific S3 bucket prefix; test access denied on everything else.
2. **VPC Architecture Lab**: Build a VPC with 2 public + 2 private subnets across 2 Availability Zones, a NAT Gateway, and an RDS Postgres instance reachable ONLY from an EC2/ECS app security group (never `0.0.0.0/0`!).
3. **Event-Driven S3 Pipeline**: Upload a CSV to an S3 `raw/` prefix -> trigger Lambda -> validate & write Parquet/JSON to `processed/` prefix.

---

## Exit Project: Least-Privilege Multi-Tier Cloud Lab

Deploy (or emulate + document with exact AWS CLI / IaC scripts):
- A containerized FastAPI ingestion service in a private subnet behind an Application Load Balancer
- RDS PostgreSQL in an isolated private subnet
- S3 raw/processed data bucket with lifecycle rule + least-privilege IAM role
- Architecture diagram + security checklist + monthly cost estimate breakdown

**Milestones**: `4.1`, `4.2`, `4.3`, `4.4`.

---

## Curated Resources
- *AWS Skill Builder / Cloud Practitioner + Solutions Architect Associate blueprints*
- *LocalStack Docs* (`docs.localstack.cloud`) — Local AWS in Docker
- *Adrian Cantrill / AWS Well-Architected Framework* (Security & Reliability pillars)
