# Technical Roadmap: AWS Three-Tier Web Application

Future improvements organized by phase, priority, and effort.

---

## Recently completed

The following items were delivered as part of the production-readiness work
(branch `improve/production-ready`); they are retained in the phases below for
context but are no longer open.

| Area | Delivered |
|------|-----------|
| **Security** | Removed `POST /api/exec` (arbitrary RCE) → allowlisted read-only `/api/terminal`; helmet + CSP; strict CORS allowlist; `zod` input validation; rate limiting; security headers in `vercel.json`; `.env.example`; AWS SDK v3; removed unused `pg` |
| **Backend** | pino/pino-http logging; `/api/health` (liveness) + `/api/ready` (DB); graceful shutdown; DB pool with retry/backoff; centralized error handler; SSE `/api/events`; `/api/metrics`, `/api/topology`, `/api/modules`, `/api/environments`, `/api/cost-estimate`; Vitest + supertest (>70% route coverage) |
| **Frontend** | Consolidated 5 HTML portals into one Vite + React 18 + TS + Tailwind SPA; design tokens; dark/light themes; responsive + mobile nav; React Flow topology; failure-simulation playground; cost calculator; API sandbox; allowlisted terminal; docs hub; command palette; notifications; PWA basics; Playwright E2E + Lighthouse budgets |
| **Terraform** | `bootstrap/` state module; aliased `us-east-1` provider for CloudFront ACM; `waf` module; CloudFront-only ALB (origin-verify header); VPC endpoints option; configurable NAT count; pinned provider/Terraform versions; tflint + checkov + terraform-docs configs; S3 artifacts bucket for EC2 bootstrap |
| **CI/CD** | `app.yml` (lint/test/build/Trivy), `terraform.yml` (fmt/validate/tflint/checkov/plan/apply via OIDC), `web.yml` (build/Lighthouse/Playwright); Dependabot; CODEOWNERS |
| **Deploy** | Single Vercel project (`vercel.json`: SPA rewrites, `/api`, security headers, asset caching) |

---

## Phase 1: Security Hardening (Month 1–2)

| Item | Description | Benefit | Effort | Priority | Status |
|------|-------------|---------|--------|----------|--------|
| **AWS WAF** | Deploy WAF WebACL on CloudFront and ALB with managed rule groups (OWASP, SQLi, bot control) | Blocks OWASP Top 10, DDoS L7, bots | Medium | P0 | ✅ Done (`modules/waf`, CloudFront scope) |
| **AWS GuardDuty** | Enable intelligent threat detection for EC2, S3, IAM anomalies | Detects compromised instances, credential exfiltration | Low | P0 | Todo |
| **AWS CloudTrail** | Enable multi-region trail with S3 log delivery and CloudWatch Logs integration | Full API audit trail for compliance and incident response | Low | P0 | Todo |
| **VPC Flow Logs** | Enable flow logs on VPC/subnets with CloudWatch Logs delivery | Network traffic analysis, detect unusual connections | Low | P1 | Todo |
| **AWS Config** | Enable Config rules for security compliance (encrypted volumes, public access, SG rules) | Continuous compliance monitoring | Medium | P1 | Todo |
| **Secrets Rotation** | Enable automatic rotation for Secrets Manager DB credentials via Lambda | Reduces credential exposure window | Medium | P1 | Todo |
| **ALB prefix list** | Attach the regional CloudFront managed prefix list to the ALB security group | Network-layer restriction of the origin | Low | P1 | ⚙️ Implemented, enable per env via `alb_ingress_prefix_list_ids` |

---

## Phase 2: Observability & Reliability (Month 2–3)

| Item | Description | Benefit | Effort | Priority |
|------|-------------|---------|--------|----------|
| **AWS X-Ray** | Instrument Node.js app with X-Ray SDK for distributed tracing | End-to-end request tracing, latency analysis | Medium | P1 |
| **Enhanced Dashboards** | Add custom CloudWatch metrics (request latency p99, error rates by endpoint) | Deeper operational visibility | Low | P1 |
| **Synthetic Canaries** | CloudWatch Synthetics canaries for /api/health and /api/db-status | Proactive uptime monitoring from external perspective | Low | P1 |
| **Cost Anomaly Detection** | Enable AWS Cost Anomaly Detection with SNS alerts | Early warning for unexpected cost spikes | Low | P2 |
| **SLA/SLO Framework** | Define SLIs (availability, latency p99) and SLOs (99.9% uptime) with error budgets | Data-driven reliability decisions | Low | P2 |
| **Centralized Logging** | Aggregate logs with CloudWatch Logs Insights or OpenSearch | Cross-service log correlation | Medium | P2 |

---

## Phase 3: Compute Modernization (Month 3–6)

| Item | Description | Benefit | Effort | Priority |
|------|-------------|---------|--------|----------|
| **ECS Fargate** | Containerize Node.js app, deploy on ECS Fargate behind same ALB | Faster scaling (seconds), no instance management, better resource utilization | High | P1 |
| **ECR + CI/CD** | Build Docker images in CI, push to ECR, deploy via ECS service update | Immutable deployments, faster rollbacks | Medium | P1 |
| **EKS Migration** | Kubernetes on EKS for microservices decomposition | Multi-cloud portability, ecosystem tooling | High | P2 |
| **Service Mesh** | AWS App Mesh or Istio for service-to-service communication | mTLS, traffic management, observability | High | P3 |

---

## Phase 4: Data Tier Evolution (Month 4–6)

| Item | Description | Benefit | Effort | Priority |
|------|-------------|---------|--------|----------|
| **Aurora Serverless v2** | Migrate from RDS MySQL to Aurora Serverless v2 | Auto-scaling compute, pay-per-ACU, faster failover | Medium | P1 |
| **ElastiCache Redis** | Add Redis cluster for session management and query caching | Reduce RDS load, improve response times | Medium | P1 |
| **Read Replicas** | Add RDS/Aurora read replicas for read-heavy workloads | Horizontal read scaling | Low | P2 |
| **DynamoDB** | Use DynamoDB for session storage or high-throughput key-value access patterns | Single-digit millisecond latency, serverless | Medium | P2 |

---

## Phase 5: Advanced Deployment (Month 6–12)

| Item | Description | Benefit | Effort | Priority |
|------|-------------|---------|--------|----------|
| **Blue/Green Deploys** | AWS CodeDeploy with ALB weighted target groups | Zero-downtime deployments with instant rollback | Medium | P1 |
| **Multi-Region DR** | Active-passive DR in second region with Route53 failover | RPO <5 min, RTO <15 min for regional outage | High | P1 |
| **Terraform Cloud** | Migrate from GitHub Actions to Terraform Cloud/Atlantis | Centralized state, policy-as-code (Sentinel), cost estimation | Medium | P2 |
| **GitOps (ArgoCD)** | If EKS adopted, implement GitOps with ArgoCD | Declarative deployments, drift detection | Medium | P3 |
| **Feature Flags** | Integrate LaunchDarkly or AWS AppConfig for feature flags | Decouple deployment from release, progressive rollout | Low | P3 |

---

## Phase 6: Cost Optimization (Ongoing)

| Item | Description | Benefit | Effort | Priority |
|------|-------------|---------|--------|----------|
| **Savings Plans** | Commit to 1-year Compute Savings Plans for EC2 and Fargate | 30-40% compute cost reduction | Low | P0 |
| **Reserved Instances** | Reserve RDS instances for production (1-year, partial upfront) | 30-45% database cost reduction | Low | P0 |
| **Spot Instances** | Mixed instance policy in ASG (On-Demand base + Spot capacity) | 60-90% savings on burst capacity | Medium | P1 |
| **S3 Intelligent Tiering** | Enable on static assets bucket | Automatic storage cost optimization | Low | P2 |
| **Compute Optimizer** | Enable and review right-sizing recommendations quarterly | Identify over-provisioned instances | Low | P2 |
| **Scheduled Scaling** | Scale dev/staging ASG to 0 outside business hours | Eliminate non-production compute costs overnight/weekends | Low | P2 |

---

## Priority Legend

| Priority | Meaning | Timeline |
|----------|---------|----------|
| **P0** | Critical — implement immediately | Within 2 weeks |
| **P1** | High — implement this quarter | Within 3 months |
| **P2** | Medium — plan for next quarter | 3-6 months |
| **P3** | Low — backlog item | 6-12 months |
