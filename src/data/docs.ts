/**
 * Documentation content, ported from the five legacy HTML portals into a single
 * typed module. The guides are rendered with a lightweight Markdown renderer
 * (see components/docs/Markdown.tsx) so the app keeps zero runtime Markdown deps.
 */

export interface Doc {
  id: string;
  title: string;
  description: string;
  markdown: string;
}

export const DOCS: Doc[] = [
  {
    id: 'ARCHITECTURE',
    title: 'Architecture Deep Dive',
    description: 'Edge, compute, Multi-AZ RDS & network topology',
    markdown: `# Architecture Deep Dive: AWS Three-Tier Infrastructure

This guide breaks down the production-ready AWS three-tier web application deployed with Terraform.

## High-level tiered request flow

1. **User client** resolves DNS via a **Route 53** alias pointing at **CloudFront edge locations**.
2. **CloudFront** terminates TLS with an ACM certificate, serves cached static assets from an **S3 bucket protected by Origin Access Control (OAC)**, and forwards dynamic \`/api/*\` requests to the **Application Load Balancer**.
3. **ALB** spans multiple public subnets, performs HTTP-to-HTTPS redirect, health-checks \`/api/health\`, and forwards to the **Auto Scaling Group**.
4. **EC2 application fleet** runs in private application subnets. Instances bootstrap Node.js via systemd, fetch DB credentials from **Secrets Manager**, and connect to RDS on port 3306.
5. **RDS MySQL Multi-AZ** lives in isolated private data subnets with no internet route, synchronously replicating to a standby in another AZ.

## Least-privilege security group matrix

| Source | Destination | Port | Purpose |
| --- | --- | --- | --- |
| Internet (0.0.0.0/0) | alb-sg | 443 | Public HTTPS |
| alb-sg | app-sg | 8080 | ALB to app |
| app-sg | rds-sg | 3306 | App to MySQL |
| app-sg | Internet via NAT | 443 | AWS API calls |

> No instance has a public IP. Port 22 is never opened — administration happens through SSM Session Manager.`,
  },
  {
    id: 'DEPLOYMENT',
    title: 'Deployment Guide',
    description: 'Step-by-step Terraform provisioning guide',
    markdown: `# Deployment Guide

Step-by-step guide to provisioning the three-tier architecture with Terraform.

## Prerequisites

- **AWS CLI v2** configured with administrator credentials
- **Terraform v1.9.0+**
- **Git**

## Step 1: Bootstrap remote state

\`\`\`bash
# Create the S3 state bucket and DynamoDB lock table (see modules/bootstrap)
terraform -chdir=modules/bootstrap init
terraform -chdir=modules/bootstrap apply
\`\`\`

## Step 2: Initialize and deploy

\`\`\`bash
cd environments/prod
terraform init
terraform plan -var-file="terraform.tfvars" -out=tfplan
terraform apply tfplan
\`\`\`

## Step 3: Verify

\`\`\`bash
curl -k https://<alb-dns-name>/api/health
\`\`\`

The application itself is a single Vite + React SPA with a Node/Express API — it deploys to Vercel with \`vercel deploy --prod\`.`,
  },
  {
    id: 'TROUBLESHOOTING',
    title: 'Troubleshooting & Diagnostics',
    description: 'Failure scenarios and resolution playbooks',
    markdown: `# Troubleshooting & Diagnostics Playbook

Common failure scenarios and the diagnostic commands to run first.

## Scenario 1: Target group instances unhealthy (502 Bad Gateway)

- **Root cause**: the Node app is not running or port 8080 is blocked.
- **Diagnose**:

\`\`\`bash
aws ssm start-session --target <instance-id>
systemctl status app.service
journalctl -u app.service -n 50 --no-pager
\`\`\`

## Scenario 2: App cannot connect to RDS MySQL

- **Root cause**: security group misconfiguration or a Secrets Manager permission error.

\`\`\`bash
nc -zv <rds-endpoint> 3306
aws secretsmanager get-secret-value --secret-id <secret-arn>
\`\`\`

## Scenario 3: CloudFront returns 403 on static assets

- **Root cause**: the S3 bucket policy is missing the CloudFront distribution ARN for OAC.
- **Fix**: grant \`s3:GetObject\` to \`cloudfront.amazonaws.com\` with a \`SourceArn\` condition.`,
  },
  {
    id: 'SECURITY',
    title: 'Security & Compliance',
    description: 'Zero-trust IAM, KMS encryption, IMDSv2 controls',
    markdown: `# Security Controls & Compliance Matrix

Enterprise security standards applied across every layer.

## Key highlights

1. **No SSH keys / port 22 closed** — management is exclusively via SSM Session Manager with audit logging.
2. **IMDSv2 enforced** — the launch template sets \`http_tokens = "required"\` to block SSRF credential theft.
3. **Encryption** — TLS 1.3 at CloudFront, TLS 1.2 at the ALB, and AES-256 KMS keys for RDS, EBS and S3 at rest.
4. **Secrets Manager** — zero hardcoded credentials in the repository; the app reads them at boot.

## Application-layer controls

- Input validation with \`zod\` on every route.
- Rate limiting and a strict CORS allowlist.
- Security headers (CSP, HSTS, X-Frame-Options) via Helmet and \`vercel.json\`.
- The former arbitrary-command endpoint was replaced with a strict read-only allowlist.`,
  },
  {
    id: 'COST_ESTIMATION',
    title: 'Cost Estimation & FinOps',
    description: 'Cost breakdowns across dev, staging and prod',
    markdown: `# Cost Estimation & FinOps Breakdown

Estimated monthly spend across each tier. Figures are illustrative list prices.

| Environment | Compute | Database | Network | Total / month |
| --- | --- | --- | --- | --- |
| Development | ~$15 | ~$18 | ~$64 | **~$97** |
| Staging | ~$35 | ~$65 | ~$130 | **~$230** |
| Production | ~$280 | ~$650 | ~$214 | **~$1,144** |

Use the interactive **cost calculator** on the Environments page to model your own sizing.`,
  },
  {
    id: 'INTERVIEW_QUESTIONS',
    title: 'DevOps & Cloud Q&A',
    description: 'Interview questions with architectural model answers',
    markdown: `# DevOps & Cloud Architecture Interview Q&A

Architectural interview questions based on this three-tier design. Self-test with the flashcards below.

### Q1: Why use a three-tier architecture with separate subnets?
**Answer**: Isolation and defence-in-depth. Public subnets hold only internet-facing load balancers; application servers have no public IPs and egress via NAT; databases are isolated with zero internet access, reachable only from the application security group on port 3306.

### Q2: How does CloudFront Origin Access Control (OAC) differ from OAI?
**Answer**: OAC supports all S3 buckets in all regions, SSE-KMS encryption, dynamic requests (PUT/DELETE) and fine-grained resource-based policies with SigV4.

### Q3: How do you achieve zero-downtime database failovers with RDS Multi-AZ?
**Answer**: RDS Multi-AZ uses synchronous block-level replication between primary and standby. On failure, RDS switches the DNS CNAME to the standby, typically within 60 seconds, with no data loss.

### Q4: Why enforce IMDSv2?
**Answer**: IMDSv2 requires a session token, which blocks SSRF attacks that try to steal instance-role credentials by hitting the metadata endpoint.

### Q5: What does target-tracking scaling actually do?
**Answer**: It adjusts ASG capacity to keep a chosen metric (here CPU utilisation and ALB request count per target) at a target value, reacting to load without fixed thresholds.`,
  },
  {
    id: 'ROLLBACK',
    title: 'Rollback & Disaster Recovery',
    description: 'Rollback strategies for compute and data',
    markdown: `# Rollback & Disaster Recovery

Playbooks for rolling back compute, database and infrastructure changes.

## 1. Application rollback via ASG instance refresh

\`\`\`bash
aws autoscaling rollback-instance-refresh --auto-scaling-group-name prod-asg-app-tier
\`\`\`

## 2. Database point-in-time recovery

\`\`\`bash
aws rds restore-db-instance-to-point-in-time \\
  --source-db-instance-identifier prod-rds-mysql \\
  --target-db-instance-identifier prod-rds-mysql-recovered \\
  --restore-time "2026-07-25T12:00:00Z"
\`\`\``,
  },
  {
    id: 'ROADMAP',
    title: 'Engineering Roadmap',
    description: 'Future architectural enhancements',
    markdown: `# Architecture Roadmap & Future Enhancements

What is done and what is next.

- [x] Multi-AZ VPC segmentation and route tables
- [x] Auto Scaling compute with CloudWatch alarms
- [x] Secrets Manager credential automation
- [x] CloudFront CDN with Origin Access Control
- [ ] AWS WAF v2 with managed rule sets
- [ ] Migration of the application fleet to ECS Fargate
- [ ] Multi-region active-active DR with Aurora Global Database`,
  },
];

export interface QA {
  id: number;
  topic: string;
  question: string;
  answer: string;
}

/** Flashcards used by the Docs page self-test mode. */
export const INTERVIEW_QA: QA[] = [
  {
    id: 1,
    topic: 'Networking',
    question: 'Why use a three-tier architecture with separate subnets?',
    answer:
      'Isolation and defence-in-depth. Public subnets hold only internet-facing load balancers; app servers have no public IPs; databases are reachable only from the app security group on port 3306.',
  },
  {
    id: 2,
    topic: 'CDN',
    question: 'How does CloudFront Origin Access Control (OAC) differ from OAI?',
    answer:
      'OAC supports all S3 buckets in all regions, SSE-KMS encryption, dynamic requests, and fine-grained resource-based policies with SigV4.',
  },
  {
    id: 3,
    topic: 'Database',
    question: 'How does RDS Multi-AZ achieve zero-downtime failover?',
    answer:
      'Synchronous block-level replication to a standby. On failure RDS flips the DNS CNAME to the standby, typically within 60 seconds, with no data loss.',
  },
  {
    id: 4,
    topic: 'Security',
    question: 'Why enforce IMDSv2 on EC2 instances?',
    answer:
      'It requires a session token, blocking SSRF attacks that try to steal instance-role credentials from the metadata endpoint.',
  },
  {
    id: 5,
    topic: 'Compute',
    question: 'What does target-tracking scaling do?',
    answer:
      'It adjusts ASG capacity to hold a metric at a target value (CPU utilisation, ALB requests per target), reacting to load without fixed thresholds.',
  },
  {
    id: 6,
    topic: 'Security',
    question: 'How are database credentials managed?',
    answer:
      'They are generated into AWS Secrets Manager with rotation. Instances read them at boot via an IAM role; nothing is committed to source control.',
  },
  {
    id: 7,
    topic: 'Networking',
    question: 'Why isolate database subnets from NAT?',
    answer:
      'Data subnets have no route to the internet, so a compromised database cannot exfiltrate data or fetch payloads outbound.',
  },
  {
    id: 8,
    topic: 'Reliability',
    question: 'How is high availability provided for the load balancer?',
    answer:
      'The ALB is deployed across at least two public subnets in different AZs; AWS manages its redundancy and only healthy targets receive traffic.',
  },
  {
    id: 9,
    topic: 'Observability',
    question: 'What alarms should a production three-tier stack have?',
    answer:
      'CPU/ASG capacity, ALB 5xx and target health, RDS storage and connection count, and NAT/egress errors — all wired to an SNS topic.',
  },
  {
    id: 10,
    topic: 'FinOps',
    question: 'Where can you cut cost in a non-production environment?',
    answer:
      'Collapse NAT gateways to one, disable Multi-AZ RDS, use burstable instances, and apply short log/backup retention.',
  },
  {
    id: 11,
    topic: 'Delivery',
    question: 'How do you roll out a new app version safely?',
    answer:
      'Use an ASG instance refresh or rolling update with health checks, shifting traffic only once new instances pass the target-group health check.',
  },
  {
    id: 12,
    topic: 'Security',
    question: 'Why restrict the ALB to CloudFront only?',
    answer:
      'A secret header plus a managed prefix list means clients cannot bypass WAF, caching and TLS termination by hitting the ALB origin directly.',
  },
];
