/**
 * Read-only AWS integration.
 *
 * The customer grants the app access by creating a cross-account IAM role that
 * trusts our account and requires an `sts:ExternalId` condition. We assume that
 * role with short-lived credentials (15 min) from the standard AWS provider
 * chain — we never accept, store or transmit long-lived access keys.
 *
 * Nothing here mutates AWS. Every call is a Describe/Get/List operation. When
 * the account is not connected the callers return an honest empty payload
 * (`source: 'unconnected'`) — never fabricated data (see routes/aws.js).
 */
import { createHmac } from 'node:crypto';
import { STSClient, AssumeRoleCommand, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { CloudWatchClient, GetMetricDataCommand } from '@aws-sdk/client-cloudwatch';
import { EC2Client, DescribeInstancesCommand } from '@aws-sdk/client-ec2';
import { AutoScalingClient, DescribeAutoScalingGroupsCommand } from '@aws-sdk/client-auto-scaling';
import {
  ElasticLoadBalancingV2Client,
  DescribeLoadBalancersCommand,
} from '@aws-sdk/client-elastic-load-balancing-v2';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import { CostExplorerClient, GetCostAndUsageCommand } from '@aws-sdk/client-cost-explorer';
import { config } from './config.js';
import { ApiError } from './errors.js';

/** IAM role ARN, e.g. arn:aws:iam::123456789012:role/ThreeTierConsoleReadOnly */
export const ROLE_ARN_REGEX = /^arn:aws[a-z-]*:iam::\d{12}:role\/[A-Za-z0-9+=,.@_/-]{1,512}$/;
/** AWS region, e.g. us-east-1, ap-southeast-2, us-gov-west-1. */
export const REGION_REGEX = /^[a-z]{2}(-[a-z]+)+-\d$/;

/** A stable, unique, non-guessable External ID derived from the user id. */
export function externalIdFor(userId) {
  const digest = createHmac('sha256', config.rateLimitSecret).update(`external-id:${userId}`).digest('hex');
  return `t3-${digest.slice(0, 32)}`;
}

export function awsAppIdentity() {
  return {
    appAccountId: config.aws.appAccountId || null,
    appRoleArn: config.aws.roleAssumerArn || null,
    region: config.aws.region,
    cfnTemplateUrl: config.aws.cfnTemplateUrl || null,
  };
}

/** Map raw SDK errors to a friendly, non-leaking code + message. */
export function friendlyAwsError(err) {
  const name = err?.name || 'AwsError';
  const raw = String(err?.message || 'AWS request failed');
  const common = {
    BAD_ARN: 'That role ARN is not valid. Copy it exactly from the IAM console.',
    MISSING_PERMISSION:
      'The app could not read this resource. Confirm the role policy grants read access to EC2, Auto Scaling, ELB, RDS and CloudWatch.',
    WRONG_EXTERNAL_ID:
      'The role rejected the connection because the External ID does not match the trust policy condition.',
    EXPIRED_SESSION: 'The assumed session has expired. Reconnect the account to refresh it.',
    ACCOUNT_LIMIT: 'The AWS account reached a service limit for this request.',
    NETWORK: 'Could not reach AWS. Check the region and try again.',
  };
  let code = 'AWS_ERROR';
  if (name === 'ExpiredToken' || name === 'ExpiredTokenException' || name === 'RequestExpired') code = 'EXPIRED_SESSION';
  else if (name === 'ValidationError' || /not a valid ARN|Invalid ARN|MalformedPolicyDocument/i.test(raw)) code = 'BAD_ARN';
  else if (name === 'AccessDenied' && /external\s*id/i.test(raw)) code = 'WRONG_EXTERNAL_ID';
  else if (name === 'AccessDenied' || name === 'AccessDeniedException' || name === 'UnauthorizedOperation')
    code = 'MISSING_PERMISSION';
  else if (name === 'LimitExceededException' || name === 'RequestLimitExceeded') code = 'ACCOUNT_LIMIT';
  else if (
    name === 'NetworkingError' ||
    name === 'TimeoutError' ||
    name === 'CredentialsProviderError' ||
    name === 'EndpointError'
  )
    code = 'NETWORK';
  return { code, message: common[code] ?? 'AWS rejected the request. Verify the role and its permissions.', detail: raw };
}

// --- credential cache ------------------------------------------------------

const credCache = new Map();
const CRED_SAFETY_MS = 60_000;

async function assumeCredentials({ roleArn, region, externalId }) {
  const key = `${roleArn}|${region}|${externalId}`;
  const hit = credCache.get(key);
  if (hit && hit.expiresAtMs - CRED_SAFETY_MS > Date.now()) return hit.credentials;

  const sts = new STSClient({ region });
  const out = await sts.send(
    new AssumeRoleCommand({
      RoleArn: roleArn,
      RoleSessionName: `three-tier-console-${Date.now().toString(36)}`,
      ExternalId: externalId,
      DurationSeconds: 900,
    }),
  );
  const c = out.Credentials;
  if (!c?.AccessKeyId) throw new ApiError(502, 'AWS_ERROR', 'AWS did not return temporary credentials.');
  const credentials = {
    accessKeyId: c.AccessKeyId,
    secretAccessKey: c.SecretAccessKey,
    sessionToken: c.SessionToken,
  };
  credCache.set(key, { credentials, expiresAtMs: new Date(c.Expiration).getTime() });
  return credentials;
}

/** Verify a role by assuming it and calling GetCallerIdentity. */
export async function testConnection({ roleArn, region, externalId }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  const sts = new STSClient({ region, credentials });
  const out = await sts.send(new GetCallerIdentityCommand({}));
  return { accountId: out.Account, assumedRoleArn: out.Arn };
}

// --- 30s response cache ----------------------------------------------------

const responseCache = new Map();
export async function withCache(key, ttlMs, fn) {
  const hit = responseCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;
  const value = await fn();
  responseCache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

// --- metrics ---------------------------------------------------------------

const MAX_INSTANCES = 20;

/** CloudWatch period (seconds) matched to the requested look-back window. */
function periodForWindow(windowMinutes) {
  if (windowMinutes <= 15) return 60;
  if (windowMinutes <= 60) return 300;
  if (windowMinutes <= 360) return 900;
  return 3600;
}

export async function getMetrics({ roleArn, region, externalId, windowMinutes = 60 }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });

  const ec2 = new EC2Client({ region, credentials });
  const described = await ec2.send(
    new DescribeInstancesCommand({ Filters: [{ Name: 'instance-state-name', Values: ['running'] }] }),
  );
  const instanceIds = (described.Reservations ?? [])
    .flatMap((r) => r.Instances ?? [])
    .map((i) => i.InstanceId)
    .filter(Boolean)
    .slice(0, MAX_INSTANCES);

  if (instanceIds.length === 0) {
    return { points: [], snapshot: { cpuAverage: 0, instanceCount: 0, healthyTargets: 0 } };
  }

  const queries = [];
  const period = periodForWindow(windowMinutes);
  for (const [i, id] of instanceIds.entries()) {
    const dims = [{ Name: 'InstanceId', Value: id }];
    queries.push({
      Id: `cpu${i}`,
      MetricStat: { Metric: { Namespace: 'AWS/EC2', MetricName: 'CPUUtilization', Dimensions: dims }, Period: period, Stat: 'Average' },
    });
    queries.push({
      Id: `nin${i}`,
      MetricStat: { Metric: { Namespace: 'AWS/EC2', MetricName: 'NetworkIn', Dimensions: dims }, Period: period, Stat: 'Sum' },
    });
    queries.push({
      Id: `nout${i}`,
      MetricStat: { Metric: { Namespace: 'AWS/EC2', MetricName: 'NetworkOut', Dimensions: dims }, Period: period, Stat: 'Sum' },
    });
  }

  const cw = new CloudWatchClient({ region, credentials });
  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - windowMinutes * 60 * 1000);
  const out = await cw.send(
    new GetMetricDataCommand({ StartTime: startTime, EndTime: endTime, MetricDataQueries: queries, ScanBy: 'TimestampAscending' }),
  );

  const byTime = new Map();
  for (const r of out.MetricDataResults ?? []) {
    const kind = r.Id?.startsWith('cpu') ? 'cpu' : r.Id?.startsWith('nin') ? 'nin' : 'nout';
    const ts = r.Timestamps ?? [];
    const values = r.Values ?? [];
    for (let k = 0; k < ts.length; k += 1) {
      const key = new Date(ts[k]).toISOString();
      const entry = byTime.get(key) ?? { cpuSum: 0, cpuN: 0, nin: 0, nout: 0 };
      const v = Number(values[k] ?? 0);
      if (kind === 'cpu') {
        entry.cpuSum += v;
        entry.cpuN += 1;
      } else if (kind === 'nin') entry.nin += v;
      else entry.nout += v;
      byTime.set(key, entry);
    }
  }

  const points = [...byTime.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([t, e]) => ({
      t,
      cpu: Number((e.cpuN ? e.cpuSum / e.cpuN : 0).toFixed(1)),
      networkIn: Number(e.nin.toFixed(0)),
      networkOut: Number(e.nout.toFixed(0)),
    }));

  const cpuAverage = points.length
    ? Number((points.reduce((a, p) => a + p.cpu, 0) / points.length).toFixed(1))
    : 0;

  return {
    points,
    snapshot: { cpuAverage, instanceCount: instanceIds.length, healthyTargets: instanceIds.length },
  };
}

// --- resources -------------------------------------------------------------

function tagName(tags) {
  return tags?.find((t) => t.Key === 'Name')?.Value ?? null;
}

export async function getResources({ roleArn, region, externalId }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  const resources = [];

  const [ec2Res, asgRes, elbRes, rdsRes] = await Promise.allSettled([
    new EC2Client({ region, credentials }).send(new DescribeInstancesCommand({})),
    new AutoScalingClient({ region, credentials }).send(new DescribeAutoScalingGroupsCommand({ MaxRecords: 50 })),
    new ElasticLoadBalancingV2Client({ region, credentials }).send(new DescribeLoadBalancersCommand({})),
    new RDSClient({ region, credentials }).send(new DescribeDBInstancesCommand({})),
  ]);

  // Partial success is fine: a role may legitimately not cover every service.
  // Only surface an error when every describe failed.
  const settled = [ec2Res, asgRes, elbRes, rdsRes];
  if (settled.every((s) => s.status === 'rejected')) {
    throw new ApiError(502, 'AWS_ERROR', 'Could not read resources from this account.');
  }

  if (ec2Res.status === 'fulfilled') {
    for (const r of ec2Res.value.Reservations ?? []) {
      for (const i of r.Instances ?? []) {
        resources.push({
          id: i.InstanceId,
          type: 'ec2',
          name: tagName(i.Tags) ?? i.InstanceId,
          state: i.State?.Name ?? 'unknown',
          detail: `${i.InstanceType ?? 'instance'} · ${i.Placement?.AvailabilityZone ?? region}`,
          region,
        });
      }
    }
  }
  if (asgRes.status === 'fulfilled') {
    for (const g of asgRes.value.AutoScalingGroups ?? []) {
      resources.push({
        id: g.AutoScalingGroupName,
        type: 'asg',
        name: g.AutoScalingGroupName,
        state: `${(g.Instances ?? []).length} instance(s)`,
        detail: `min ${g.MinSize} / desired ${g.DesiredCapacity} / max ${g.MaxSize}`,
        region,
      });
    }
  }
  if (elbRes.status === 'fulfilled') {
    for (const lb of elbRes.value.LoadBalancers ?? []) {
      resources.push({
        id: lb.LoadBalancerArn ?? lb.LoadBalancerName,
        type: 'elb',
        name: lb.LoadBalancerName,
        state: lb.State?.Code ?? 'unknown',
        detail: `${lb.Type ?? 'application'} · ${lb.Scheme ?? 'internet-facing'}`,
        region,
      });
    }
  }
  if (rdsRes.status === 'fulfilled') {
    for (const db of rdsRes.value.DBInstances ?? []) {
      resources.push({
        id: db.DBInstanceIdentifier,
        type: 'rds',
        name: db.DBInstanceIdentifier,
        state: db.DBInstanceStatus ?? 'unknown',
        detail: `${db.Engine ?? 'db'} ${db.EngineVersion ?? ''} · ${db.DBInstanceClass ?? ''}`.trim(),
        region,
      });
    }
  }

  const counts = { ec2: 0, asg: 0, elb: 0, rds: 0 };
  for (const r of resources) counts[r.type] += 1;
  return { counts, resources };
}

// --- cost ------------------------------------------------------------------

export async function getCost({ roleArn, region, externalId }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  // Cost Explorer is a global service whose endpoint lives in us-east-1.
  const ce = new CostExplorerClient({ region: 'us-east-1', credentials });
  const end = new Date();
  const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
  const iso = (d) => d.toISOString().slice(0, 10);

  const out = await ce.send(
    new GetCostAndUsageCommand({
      TimePeriod: { Start: iso(start), End: iso(end) },
      Granularity: 'MONTHLY',
      Metrics: ['UnblendedCost'],
      GroupBy: [{ Type: 'DIMENSION', Key: 'SERVICE' }],
    }),
  );

  const totals = new Map();
  let total = 0;
  for (const period of out.ResultsByTime ?? []) {
    for (const group of period.Groups ?? []) {
      const service = group.Keys?.[0] ?? 'Other';
      const amount = Number(group.Metrics?.UnblendedCost?.Amount ?? 0);
      totals.set(service, (totals.get(service) ?? 0) + amount);
      total += amount;
    }
  }

  const byService = [...totals.entries()]
    .map(([service, amount]) => ({ service, amount: Number(amount.toFixed(2)) }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 12);

  return {
    currency: out.ResultsByTime?.[0]?.Groups?.[0]?.Metrics?.UnblendedCost?.Unit ?? 'USD',
    periodStart: iso(start),
    periodEnd: iso(end),
    total: Number(total.toFixed(2)),
    byService,
  };
}
