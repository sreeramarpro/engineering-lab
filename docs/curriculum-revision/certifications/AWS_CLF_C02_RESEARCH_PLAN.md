# AWS Certified Cloud Practitioner (`CLF-C02`) — Academic Research Plan

**Track ID:** `aws-clf-c02`  
**Exam Code:** `CLF-C02`  
**Provider:** Amazon Web Services (AWS)  
**Level:** Foundational  
**Lifecycle Status:** `proposed` (`Coming Soon`)  
**Scope:** Pre-authoring research methodology only. No lessons or question banks are authored in this document.

---

## 1. Verified Official Examination Baseline

Verified against official AWS certification documentation (`aws.amazon.com/certification/certified-cloud-practitioner/` and the official `CLF-C02` Exam Guide PDF hosted on `d1.awsstatic.com`):

| Attribute | Official CLF-C02 Value | Notes |
|---|---|---|
| **Duration** | 90 minutes | Official AWS exam timing |
| **Question Count** | 65 questions | 50 scored + 15 unscored experimental questions |
| **Question Formats** | Multiple choice (1 correct, 3 distractors) & Multiple response (2+ correct of 5+ options) | No lab simulation on the official CLF-C02 exam |
| **Scoring & Passing Score** | Scaled score **700** on a **100–1,000** scale | Compensatory scoring model; no penalty for guessing |
| **Target Candidate** | Early-career / foundational learners building broad AWS Cloud fluency | Up to ~6 months of cloud/IT exposure recommended by AWS, **no mandatory technical prerequisites** |

### Official Exam Domain Weightings
1. **Domain 1: Cloud Concepts** — **24%**
2. **Domain 2: Security and Compliance** — **30%**
3. **Domain 3: Cloud Technology and Services** — **34%**
4. **Domain 4: Billing, Pricing, and Support** — **12%**

---

## 2. Planned Research Workflow (Phase Before Authoring)

Using Engineering Lab's `academic-research` discipline, the future research phase will execute five sequential stages before any lesson or question is authored:

### Stage 1: Official Exam-Guide Analysis
- Parse every Domain (`1`–`4`) and Task Statement (`1.1`–`4.x`) from the current `CLF-C02` Exam Guide PDF (`AWS-Certified-Cloud-Practitioner_Exam-Guide.pdf`).
- Capture the exact in-scope AWS services and tools appendix listed in the guide, as well as explicit out-of-scope boundaries (e.g., deep VPC subnet CIDR engineering or writing IAM policy JSON from scratch belong to Associate-level tracks, not `CLF-C02`).

### Stage 2: Objective Extraction & Register Construction
- Decompose each Task Statement into atomic, verifiable learning objectives (`clf-d1-t1-o1`, etc.) paired with authoritative primary documentation citations (AWS Whitepapers, AWS Documentation, AWS Pricing/Support docs).
- Distinguish immutable AWS architectural concepts (e.g., Shared Responsibility Model) from volatile vendor details (e.g., Free Tier limits, current AWS Support plan SLAs/naming) so volatile facts carry verification timestamps.

### Stage 3: Objective-to-Module & Lesson Mapping
- Organize the track into domain-aligned instructional modules proportional to official exam weights (prioritizing Domain 3 `34%` and Domain 2 `30%`, which together account for `64%` of scored coverage):
  - **Module 1:** Cloud Computing Foundations & AWS Value Proposition (Domain 1 — 24%)
  - **Module 2:** AWS Shared Responsibility, IAM, Security & Compliance (Domain 2 — 30%)
  - **Module 3:** Core Infrastructure, Compute, Storage, Database & Networking Services (Domain 3 — 34%)
  - **Module 4:** Cloud Economics, Pricing Models, Billing & AWS Support (Domain 4 — 12%)
- Verify 100% Task Statement coverage with zero orphan lessons.

### Stage 4: AWS Service Coverage & Comparison Matrix
- For every service listed in the official `CLF-C02` appendix, document:
  1. Primary purpose & mental model (what problem it solves),
  2. Distinction vs. sibling services (e.g., S3 vs. EBS vs. EFS; EC2 vs. Lambda vs. ECS/Fargate; RDS vs. DynamoDB vs. Redshift; Security Groups vs. Network ACLs; Trusted Advisor vs. Inspector vs. GuardDuty vs. CloudTrail vs. CloudWatch),
  3. Typical exam decision clues (cost sensitivity, managed vs. unmanaged, durability, latency, compliance scope).

### Stage 5: Original Assessment & Mock-Exam Strategy
- **Zero Dumps Policy:** Author 100% original scenario-based multiple-choice and multiple-response items derived directly from verified AWS service behaviors and architectural principles.
- **Rationale Completeness:** Every item must explain both *why the correct option satisfies all scenario constraints* and *why each distractor fails* (confusing service boundaries, wrong pricing model, wrong responsibility owner).
- **Mock Exam Calibration:** Build 65-question timed simulations (90-minute countdown) matching the `24% / 30% / 34% / 12%` domain distribution, clearly disclosing Engineering Lab's local simulation scoring vs. official AWS scaled scoring (`100–1,000`, passing `700`).

---

## 3. Authoritative References (To Pin During Research Phase)
1. **AWS Certified Cloud Practitioner (CLF-C02) Official Exam Guide:** `https://d1.awsstatic.com/onedam/marketing-channels/website/aws/en_US/certification/approved/pdfs/docs-cloud-practitioner/AWS-Certified-Cloud-Practitioner_Exam-Guide.pdf`
2. **AWS Certified Cloud Practitioner Official Overview Page:** `https://aws.amazon.com/certification/certified-cloud-practitioner/`
3. **Overview of Amazon Web Services (AWS Whitepaper)**
4. **AWS Cloud Adoption Framework (AWS CAF) & AWS Well-Architected Framework**
5. **AWS Shared Responsibility Model & AWS Support Plans Documentation**
6. **How AWS Pricing Works (AWS Whitepaper)**
