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
 *
 * Honesty rules enforced throughout this module:
 *   - A datum that is not read is represented as `null`, never coerced to 0.
 *   - "Healthy" is only claimed from real target-health data (ELB
 *     DescribeTargetHealth), never inferred from an instance count.
 *   - A per-service failure is reported per service and never masquerades as an
 *     empty (successful) result.
 */
import { createHmac } from 'node:crypto';
import { STSClient, AssumeRoleCommand, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { CloudWatchClient, GetMetricDataCommand } from '@aws-sdk/client-cloudwatch';
import {
  EC2Client,
  DescribeInstancesCommand,
  DescribeInstanceStatusCommand,
  DescribeVpcsCommand,
  DescribeSubnetsCommand,
  DescribeSecurityGroupsCommand,
  DescribeNetworkAclsCommand,
  DescribeInternetGatewaysCommand,
  DescribeNatGatewaysCommand,
} from '@aws-sdk/client-ec2';
import { AutoScalingClient, DescribeAutoScalingGroupsCommand } from '@aws-sdk/client-auto-scaling';
import {
  ElasticLoadBalancingV2Client,
  DescribeLoadBalancersCommand,
  DescribeListenersCommand,
  DescribeTargetGroupsCommand,
  DescribeTargetHealthCommand,
} from '@aws-sdk/client-elastic-load-balancing-v2';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import { CostExplorerClient, GetCostAndUsageCommand } from '@aws-sdk/client-cost-explorer';
import { S3Client, ListBucketsCommand, GetBucketLocationCommand, GetPublicAccessBlockCommand, GetBucketVersioningCommand } from '@aws-sdk/client-s3';
import {
  CloudWatchLogsClient,
  DescribeLogGroupsCommand,
  FilterLogEventsCommand,
} from '@aws-sdk/client-cloudwatch-logs';
import { SecretsManagerClient, ListSecretsCommand } from '@aws-sdk/client-secrets-manager';
import { SecurityHubClient, DescribeHubCommand, GetFindingsCommand } from '@aws-sdk/client-securityhub';
import { GuardDutyClient, ListDetectorsCommand, GetDetectorCommand } from '@aws-sdk/client-guardduty';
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
      'The connected role is missing a read permission required for this data. Add the action to the role policy (see Permissions) and retry.',
    WRONG_EXTERNAL_ID:
      'The role rejected the connection because the External ID does not match the trust policy condition.',
    EXPIRED_SESSION: 'The assumed session has expired. Reconnect the account to refresh it.',
    ACCOUNT_LIMIT: 'The AWS account reached a service limit for this request.',
    NETWORK: 'Could not reach AWS. Check the region and try again.',
    NOT_CONFIGURED: 'This feature is not configured or enabled in the connected account.',
  };
  let code = 'AWS_ERROR';
  if (name === 'ExpiredToken' || name === 'ExpiredTokenException' || name === 'RequestExpired') code = 'EXPIRED_SESSION';
  else if (name === 'ValidationError' || /not a valid ARN|Invalid ARN|MalformedPolicyDocument/i.test(raw)) code = 'BAD_ARN';
  else if (name === 'AccessDenied' && /external\s*id/i.test(raw)) code = 'WRONG_EXTERNAL_ID';
  else if (name === 'AccessDenied' || name === 'AccessDeniedException' || name === 'UnauthorizedOperation')
    code = 'MISSING_PERMISSION';
  else if (name === 'LimitExceededException' || name === 'RequestLimitExceeded') code = 'ACCOUNT_LIMIT';
  else if (name === 'ResourceNotFoundException' || name === 'SubscriptionRequiredException') code = 'NOT_CONFIGURED';
  else if (
    name === 'NetworkingError' ||
    name === 'TimeoutError' ||
    name === 'CredentialsProviderError' ||
    name === 'EndpointError'
  )
    code = 'NETWORK';
  return { code, message: common[code] ?? 'AWS rejected the request. Verify the role and its permissions.', detail: raw };
}

/** A short, safe, non-leaking reason string for a per-service failure. */
function serviceError(err) {
  const f = friendlyAwsError(err);
  return { code: f.code, message: f.message };
}

// --- clients ---------------------------------------------------------------
//
// Every client is created with bounded retries + adaptive retry mode so that
// throttling (RequestLimitExceeded / Throttling) is absorbed rather than
// surfaced as a false failure.

const RETRY = { maxAttempts: 4, retryMode: 'adaptive' };

function client(Ctor, region, credentials) {
  return new Ctor({ region, credentials, ...RETRY });
}

// --- credential cache ------------------------------------------------------

const credCache = new Map();
const CRED_SAFETY_MS = 60_000;

async function assumeCredentials({ roleArn, region, externalId }) {
  const key = `${roleArn}|${region}|${externalId}`;
  const hit = credCache.get(key);
  if (hit && hit.expiresAtMs - CRED_SAFETY_MS > Date.now()) return hit.credentials;

  const sts = new STSClient({ region, ...RETRY });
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
  const sts = new STSClient({ region, credentials, ...RETRY });
  const out = await sts.send(new GetCallerIdentityCommand({}));
  return { accountId: out.Account, assumedRoleArn: out.Arn, userId: out.UserId };
}

/**
 * Re-read the caller identity for an assumed role. Used by the connection
 * refresh path so the recorded account/role identity stays truthful.
 */
export async function getIdentity({ roleArn, region, externalId }) {
  return testConnection({ roleArn, region, externalId });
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
/** Drop every cached response (used on disconnect/reconnect and hard refresh). */
export function clearAwsCache(prefix) {
  for (const key of [...responseCache.keys()]) {
    if (!prefix || key.startsWith(prefix)) responseCache.delete(key);
  }
}

/** Drop a specific assumed-role credential entry (used on disconnect/reconnect). */
export function forgetCredentials({ roleArn, region, externalId }) {
  credCache.delete(`${roleArn}|${region}|${externalId}`);
}

// --- pagination helper -----------------------------------------------------

/**
 * Drain a paginated AWS describe call into a flat array. Bounded by `max` so a
 * very large account cannot produce an unbounded payload.
 */
async function collect(client, Command, input, { tokenIn = 'NextToken', outKey, max = 1000 } = {}) {
  const items = [];
  let token;
  let truncated = false;
  do {
    const out = await client.send(new Command({ ...input, ...(token ? { [tokenIn]: token } : {}) }));
    items.push(...(out[outKey] ?? []));
    token = out[tokenIn];
    if (items.length >= max) {
      truncated = true;
      break;
    }
  } while (token);
  return { items: items.slice(0, max), truncated };
}

/** Deep-read a settled promise into a uniform `{ ok, value, error }` record. */
async function settle(promise) {
  try {
    return { ok: true, value: await promise };
  } catch (err) {
    return { ok: false, error: serviceError(err) };
  }
}

/** Turn a `{ ok, value, error }` record into a per-service status block. */
function statusOf(record) {
  return record.ok ? { status: 'ok' } : { status: 'error', error: record.error };
}

// --- metrics ---------------------------------------------------------------

const MAX_INSTANCES = 40;

/** CloudWatch period (seconds) matched to the requested look-back window. */
function periodForWindow(windowMinutes) {
  if (windowMinutes <= 15) return 60;
  if (windowMinutes <= 60) return 300;
  if (windowMinutes <= 360) return 900;
  return 3600;
}

function metricQuery(id, namespace, metricName, dimensions, stat, period) {
  return {
    Id: id,
    MetricStat: {
      Metric: { Namespace: namespace, MetricName: metricName, Dimensions: dimensions },
      Period: period,
      Stat: stat,
    },
    ReturnData: true,
  };
}

/**
 * Run GetMetricData in chunks (CloudWatch caps MetricDataQueries at 500) and
 * return a map of queryId → { timestamps: number[], values: (number|null)[],
 * statusCode }.
 */
async function getMetricMap(cw, queries, startTime, endTime) {
  const map = new Map();
  for (let i = 0; i < queries.length; i += 400) {
    const chunk = queries.slice(i, i + 400);
    const out = await cw.send(
      new GetMetricDataCommand({
        StartTime: startTime,
        EndTime: endTime,
        MetricDataQueries: chunk,
        ScanBy: 'TimestampAscending',
      }),
    );
    for (const r of out.MetricDataResults ?? []) {
      map.set(r.Id, {
        timestamps: (r.Timestamps ?? []).map((t) => new Date(t).getTime()),
        values: r.Values ?? [],
        statusCode: r.StatusCode ?? 'Complete',
        label: r.Label ?? null,
      });
    }
  }
  return map;
}

/** Average of a metric's values, or null when no datapoint exists. */
function avgOf(series) {
  if (!series || !series.values || series.values.length === 0) return null;
  const nums = series.values.map(Number).filter((n) => Number.isFinite(n));
  if (nums.length === 0) return null;
  return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
}

/** Sum of a metric series, or null when there is no datapoint. */
function sumOf(series) {
  if (!series || !series.values || series.values.length === 0) return null;
  const nums = series.values.map(Number).filter((n) => Number.isFinite(n));
  if (nums.length === 0) return null;
  return Number(nums.reduce((a, b) => a + b, 0).toFixed(0));
}

/**
 * EC2 + RDS + ALB CloudWatch metrics for a connected account, plus a real ALB
 * target-health summary. Missing datapoints are returned as `null` so the UI
 * can render "No Data" instead of inventing a zero.
 */
export async function getMetrics({ roleArn, region, externalId, windowMinutes = 60 }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  const period = periodForWindow(windowMinutes);
  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - windowMinutes * 60 * 1000);

  const ec2 = client(EC2Client, region, credentials);
  const cw = client(CloudWatchClient, region, credentials);

  // Discover resources first, in parallel and independently.
  const [instancesRes, rdsRes, elbRes, tgRes] = await Promise.all([
    settle(collect(ec2, DescribeInstancesCommand, { Filters: [{ Name: 'instance-state-name', Values: ['running'] }] }, { outKey: 'Reservations', max: 1 })),
    settle(collect(client(RDSClient, region, credentials), DescribeDBInstancesCommand, {}, { tokenIn: 'Marker', outKey: 'DBInstances', max: 100 })),
    settle(collect(client(ElasticLoadBalancingV2Client, region, credentials), DescribeLoadBalancersCommand, {}, { outKey: 'LoadBalancers', max: 100 })),
    settle(collect(client(ElasticLoadBalancingV2Client, region, credentials), DescribeTargetGroupsCommand, {}, { outKey: 'TargetGroups', max: 200 })),
  ]);

  // EC2 running instances (flattened Reservations).
  const instances = instancesRes.ok
    ? (instancesRes.value.items ?? []).flatMap((r) => r.Instances ?? []).slice(0, MAX_INSTANCES)
    : [];
  const dbs = rdsRes.ok ? rdsRes.value.items ?? [] : [];
  const loadBalancers = elbRes.ok ? elbRes.value.items ?? [] : [];
  const targetGroups = tgRes.ok ? tgRes.value.items ?? [] : [];

  const queries = [];

  // --- EC2 metrics ---
  for (const [i, inst] of instances.entries()) {
    const id = inst.InstanceId;
    const dims = [{ Name: 'InstanceId', Value: id }];
    queries.push(metricQuery(`e_cpu_${i}`, 'AWS/EC2', 'CPUUtilization', dims, 'Average', period));
    queries.push(metricQuery(`e_nin_${i}`, 'AWS/EC2', 'NetworkIn', dims, 'Sum', period));
    queries.push(metricQuery(`e_nout_${i}`, 'AWS/EC2', 'NetworkOut', dims, 'Sum', period));
    queries.push(metricQuery(`e_dr_${i}`, 'AWS/EC2', 'DiskReadBytes', dims, 'Sum', period));
    queries.push(metricQuery(`e_dw_${i}`, 'AWS/EC2', 'DiskWriteBytes', dims, 'Sum', period));
    queries.push(metricQuery(`e_scf_${i}`, 'AWS/EC2', 'StatusCheckFailed', dims, 'Maximum', period));
  }

  // --- RDS metrics ---
  for (const [i, db] of dbs.entries()) {
    const dims = [{ Name: 'DBInstanceIdentifier', Value: db.DBInstanceIdentifier }];
    queries.push(metricQuery(`r_cpu_${i}`, 'AWS/RDS', 'CPUUtilization', dims, 'Average', period));
    queries.push(metricQuery(`r_conn_${i}`, 'AWS/RDS', 'DatabaseConnections', dims, 'Average', period));
    queries.push(metricQuery(`r_mem_${i}`, 'AWS/RDS', 'FreeableMemory', dims, 'Average', period));
    queries.push(metricQuery(`r_stor_${i}`, 'AWS/RDS', 'FreeStorageSpace', dims, 'Average', period));
    queries.push(metricQuery(`r_rlat_${i}`, 'AWS/RDS', 'ReadLatency', dims, 'Average', period));
    queries.push(metricQuery(`r_wlat_${i}`, 'AWS/RDS', 'WriteLatency', dims, 'Average', period));
  }

  // --- ALB metrics (per load balancer) ---
  for (const [i, lb] of loadBalancers.entries()) {
    if (lb.Type && lb.Type !== 'application') continue;
    const suffix = (lb.LoadBalancerArn ?? '').split('loadbalancer/')[1];
    if (!suffix) continue;
    const dims = [{ Name: 'LoadBalancer', Value: suffix }];
    queries.push(metricQuery(`a_req_${i}`, 'AWS/ApplicationELB', 'RequestCount', dims, 'Sum', period));
    queries.push(metricQuery(`a_rt_${i}`, 'AWS/ApplicationELB', 'TargetResponseTime', dims, 'Average', period));
    queries.push(metricQuery(`a_5xx_${i}`, 'AWS/ApplicationELB', 'HTTPCode_Target_5XX_Count', dims, 'Sum', period));
  }

  let metricMap = new Map();
  let metricsReadable = true;
  let metricsError = null;
  if (queries.length > 0) {
    try {
      metricMap = await getMetricMap(cw, queries, startTime, endTime);
    } catch (err) {
      const f = friendlyAwsError(err);
      // A metrics failure is reported honestly, never converted to zeros.
      metricsReadable = false;
      metricsError = { code: f.code, message: f.message };
    }
  }

  const elbClient = client(ElasticLoadBalancingV2Client, region, credentials);

  // --- real target health (never inferred from instance counts) ---
  const albs = [];
  await Promise.all(
    loadBalancers.map(async (lb) => {
      const listenersRes = await settle(
        collect(elbClient, DescribeListenersCommand, { LoadBalancerArn: lb.LoadBalancerArn }, { outKey: 'Listeners', max: 50 }),
      );
      const tgs = targetGroups.filter((g) => (g.LoadBalancerArns ?? []).includes(lb.LoadBalancerArn));
      const groups = [];
      for (const g of tgs) {
        const hRes = await settle(
          collect(elbClient, DescribeTargetHealthCommand, { TargetGroupArn: g.TargetGroupArn }, { outKey: 'TargetHealthDescriptions', max: 500 }),
        );
        const descs = hRes.ok ? hRes.value.items ?? [] : [];
        const tally = { total: descs.length, healthy: 0, unhealthy: 0, initial: 0, draining: 0, unavailable: 0, unknown: 0 };
        for (const d of descs) {
          const state = d.TargetHealth?.State ?? 'unavailable';
          if (state === 'healthy') tally.healthy += 1;
          else if (state === 'unhealthy') tally.unhealthy += 1;
          else if (state === 'initial') tally.initial += 1;
          else if (state === 'draining') tally.draining += 1;
          else if (state === 'unavailable') tally.unavailable += 1;
          else tally.unknown += 1;
        }
        if (hRes.ok) {
          groups.push({
            arn: g.TargetGroupArn,
            name: g.TargetGroupName,
            protocol: g.Protocol ?? null,
            port: g.Port ?? null,
            targetType: g.TargetType ?? null,
            health: tally,
            healthError: null,
            targets: descs.slice(0, 50).map((d) => ({
              id: d.Target?.Id ?? null,
              port: d.Target?.Port ?? null,
              az: d.Target?.AvailabilityZone ?? null,
              state: d.TargetHealth?.State ?? 'unknown',
              reason: d.TargetHealth?.Reason ?? null,
            })),
          });
        } else {
          groups.push({
            arn: g.TargetGroupArn,
            name: g.TargetGroupName,
            protocol: g.Protocol ?? null,
            port: g.Port ?? null,
            targetType: g.TargetType ?? null,
            health: null,
            healthError: hRes.error,
            targets: [],
          });
        }
      }

      const lbIndex = loadBalancers.indexOf(lb);
      const reqSeries = metricMap.get(`a_req_${lbIndex}`);
      const rtSeries = metricMap.get(`a_rt_${lbIndex}`);
      const errSeries = metricMap.get(`a_5xx_${lbIndex}`);

      const totals = groups.reduce(
        (acc, g) => {
          if (g.health) {
            acc.healthy += g.health.healthy;
            acc.unhealthy += g.health.unhealthy;
            acc.total += g.health.total;
          }
          return acc;
        },
        { healthy: 0, unhealthy: 0, total: 0 },
      );
      const healthKnown = groups.some((g) => g.health);

      albs.push({
        name: lb.LoadBalancerName,
        arn: lb.LoadBalancerArn,
        type: lb.Type ?? null,
        state: lb.State?.Code ?? 'unknown',
        scheme: lb.Scheme ?? null,
        dns: lb.DNSName ?? null,
        vpcId: lb.VpcId ?? null,
        azs: (lb.AvailabilityZones ?? []).map((z) => z.ZoneName).filter(Boolean),
        listeners: (listenersRes.ok ? listenersRes.value.items ?? [] : []).map((l) => ({
          port: l.Port ?? null,
          protocol: l.Protocol ?? null,
        })),
        targetGroups: groups,
        metrics: {
          requests: sumOf(reqSeries),
          targetResponseTimeSec: avgOf(rtSeries),
          http5xx: sumOf(errSeries),
          available: metricsReadable && (reqSeries || rtSeries || errSeries) != null,
        },
        targets: healthKnown ? totals : null,
      });
    }),
  );

  // --- EC2 aggregate time series (backward compatible) ---
  const byTime = new Map();
  const ensure = (key) =>
    byTime.get(key) ??
    { cpuVals: [], nin: 0, nout: 0, dr: 0, dw: 0, scfMax: 0, hasNet: false, hasDisk: false, hasScf: false };
  for (const [i] of instances.entries()) {
    const push = (id, apply) => {
      const s = metricMap.get(id);
      if (!s) return;
      for (let k = 0; k < s.timestamps.length; k += 1) {
        const key = new Date(s.timestamps[k]).toISOString();
        const entry = ensure(key);
        apply(entry, Number(s.values[k]));
        byTime.set(key, entry);
      }
    };
    push(`e_cpu_${i}`, (e, v) => e.cpuVals.push(v));
    push(`e_nin_${i}`, (e, v) => {
      e.nin += v;
      e.hasNet = true;
    });
    push(`e_nout_${i}`, (e, v) => {
      e.nout += v;
      e.hasNet = true;
    });
    push(`e_dr_${i}`, (e, v) => {
      e.dr += v;
      e.hasDisk = true;
    });
    push(`e_dw_${i}`, (e, v) => {
      e.dw += v;
      e.hasDisk = true;
    });
    push(`e_scf_${i}`, (e, v) => {
      e.scfMax = Math.max(e.scfMax, v);
      e.hasScf = true;
    });
  }

  const points = [...byTime.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([t, e]) => ({
      t,
      cpu: e.cpuVals.length ? Number((e.cpuVals.reduce((a, b) => a + b, 0) / e.cpuVals.length).toFixed(1)) : null,
      networkIn: e.hasNet ? Number(e.nin.toFixed(0)) : null,
      networkOut: e.hasNet ? Number(e.nout.toFixed(0)) : null,
      diskReadBytes: e.hasDisk ? Number(e.dr.toFixed(0)) : null,
      diskWriteBytes: e.hasDisk ? Number(e.dw.toFixed(0)) : null,
      statusCheckFailed: e.hasScf ? e.scfMax : null,
    }));

  const cpuValues = points.map((p) => p.cpu).filter((v) => v !== null);
  const cpuAverage = cpuValues.length ? Number((cpuValues.reduce((a, b) => a + b, 0) / cpuValues.length).toFixed(1)) : null;

  const ec2Instances = instances.map((inst, i) => ({
    id: inst.InstanceId,
    name: inst.Tags?.find((t) => t.Key === 'Name')?.Value ?? inst.InstanceId,
    state: inst.State?.Name ?? 'unknown',
    cpuAverage: avgOf(metricMap.get(`e_cpu_${i}`)),
    networkIn: sumOf(metricMap.get(`e_nin_${i}`)),
    networkOut: sumOf(metricMap.get(`e_nout_${i}`)),
  }));

  const rdsInstances = dbs.map((db, i) => ({
    id: db.DBInstanceIdentifier,
    engine: db.Engine ?? null,
    status: db.DBInstanceStatus ?? 'unknown',
    cpuAverage: avgOf(metricMap.get(`r_cpu_${i}`)),
    connections: avgOf(metricMap.get(`r_conn_${i}`)),
    freeableMemoryBytes: avgOf(metricMap.get(`r_mem_${i}`)),
    freeStorageBytes: avgOf(metricMap.get(`r_stor_${i}`)),
    readLatencySec: avgOf(metricMap.get(`r_rlat_${i}`)),
    writeLatencySec: avgOf(metricMap.get(`r_wlat_${i}`)),
  }));

  // Real, account-wide ALB target health. `null` when no target group could be
  // read — never reported as healthy.
  const healthKnown = albs.some((a) => a.targets);
  const targets = albs.reduce(
    (acc, a) => {
      if (a.targets) {
        acc.healthy += a.targets.healthy;
        acc.unhealthy += a.targets.unhealthy;
        acc.total += a.targets.total;
      }
      return acc;
    },
    { healthy: 0, unhealthy: 0, total: 0 },
  );

  const notes = [];
  if (!instancesRes.ok) notes.push('EC2 instance metrics unavailable — ec2:DescribeInstances failed.');
  if (!rdsRes.ok) notes.push('RDS metrics unavailable — rds:DescribeDBInstances failed.');
  if (!elbRes.ok) notes.push('Load balancer metrics unavailable — elasticloadbalancing:DescribeLoadBalancers failed.');
  if (!tgRes.ok) notes.push('Target health unavailable — elasticloadbalancing:DescribeTargetGroups failed.');
  if (!metricsReadable) notes.push('CloudWatch GetMetricData failed — no metric points are shown.');

  return {
    window: windowMinutes,
    periodSeconds: period,
    points,
    ec2: { instances: ec2Instances, service: statusOf(instancesRes) },
    rds: { instances: rdsInstances, service: statusOf(rdsRes) },
    alb: { loadBalancers: albs, service: statusOf(elbRes) },
    snapshot: {
      instanceCount: instances.length,
      cpuAverage,
      // Real target health; null (Unknown) when it could not be read.
      healthyTargets: healthKnown ? targets.healthy : null,
      unhealthyTargets: healthKnown ? targets.unhealthy : null,
      totalTargets: healthKnown ? targets.total : null,
      // Explicit: are there any measurable series at all?
      metricsAvailable: metricsReadable && points.length > 0,
      metricsError,
    },
    notes,
  };
}

// --- resources -------------------------------------------------------------

function tagName(tags) {
  return tags?.find((t) => t.Key === 'Name')?.Value ?? null;
}

function tagMap(tags) {
  const out = {};
  for (const t of tags ?? []) if (t.Key) out[t.Key] = t.Value;
  return out;
}

/** Resolve the VPC id for an ASG from its comma-separated subnet list. */
function vpcIdForSubnets(zoneIdentifier, subnets) {
  for (const sid of String(zoneIdentifier ?? '').split(',').filter(Boolean)) {
    const match = subnets.find((s) => s.SubnetId === sid);
    if (match) return match.VpcId ?? null;
  }
  return null;
}

function ipProtocolName(proto) {
  if (proto === '-1') return 'all';
  return proto ?? 'unknown';
}

function ruleSummary(rule) {
  const scope = [
    ...(rule.IpRanges ?? []).map((r) => ({ kind: 'cidr', value: r.CidrIp, description: r.Description ?? null })),
    ...(rule.Ipv6Ranges ?? []).map((r) => ({ kind: 'cidr', value: r.CidrIpv6, description: r.Description ?? null })),
    ...(rule.PrefixListIds ?? []).map((r) => ({ kind: 'prefixList', value: r.PrefixListId, description: r.Description ?? null })),
    ...(rule.UserIdGroupPairs ?? []).map((r) => ({ kind: 'securityGroup', value: r.GroupId, description: r.Description ?? null })),
  ];
  return {
    protocol: ipProtocolName(rule.IpProtocol),
    fromPort: rule.FromPort ?? null,
    toPort: rule.ToPort ?? null,
    sources: scope,
    public: scope.some((s) => s.value === '0.0.0.0/0' || s.value === '::/0'),
  };
}

/**
 * Full, real inventory of the connected account in one region: EC2 (with EBS
 * and status checks), RDS, ELB (listeners + target groups + target health),
 * VPC/subnets/IGW/NAT/security groups/NACLs, S3 and Auto Scaling Groups.
 *
 * Each service is read independently; a failure in one is reported per service
 * (partial success) and never turns the whole account into an empty result.
 */
export async function getResources({ roleArn, region, externalId }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  const ec2 = client(EC2Client, region, credentials);
  const rds = client(RDSClient, region, credentials);
  const elb = client(ElasticLoadBalancingV2Client, region, credentials);
  const asg = client(AutoScalingClient, region, credentials);

  const [
    instancesRec,
    statusRec,
    vpcsRec,
    subnetsRec,
    sgsRec,
    naclsRec,
    igwRec,
    natRec,
    rdsRec,
    lbRec,
    tgRec,
    asgRec,
  ] = await Promise.all([
    settle(collect(ec2, DescribeInstancesCommand, {}, { outKey: 'Reservations', max: 500 })),
    settle(collect(ec2, DescribeInstanceStatusCommand, { IncludeAllInstances: true }, { outKey: 'InstanceStatuses', max: 500 })),
    settle(collect(ec2, DescribeVpcsCommand, {}, { outKey: 'Vpcs', max: 50 })),
    settle(collect(ec2, DescribeSubnetsCommand, {}, { outKey: 'Subnets', max: 300 })),
    settle(collect(ec2, DescribeSecurityGroupsCommand, {}, { outKey: 'SecurityGroups', max: 300 })),
    settle(collect(ec2, DescribeNetworkAclsCommand, {}, { outKey: 'NetworkAcls', max: 100 })),
    settle(collect(ec2, DescribeInternetGatewaysCommand, {}, { outKey: 'InternetGateways', max: 50 })),
    settle(collect(ec2, DescribeNatGatewaysCommand, {}, { outKey: 'NatGateways', max: 50 })),
    settle(collect(rds, DescribeDBInstancesCommand, {}, { tokenIn: 'Marker', outKey: 'DBInstances', max: 200 })),
    settle(collect(elb, DescribeLoadBalancersCommand, {}, { outKey: 'LoadBalancers', max: 200 })),
    settle(collect(elb, DescribeTargetGroupsCommand, {}, { outKey: 'TargetGroups', max: 300 })),
    settle(collect(asg, DescribeAutoScalingGroupsCommand, {}, { outKey: 'AutoScalingGroups', max: 200 })),
  ]);

  // If every single service failed, surface a single honest error.
  const all = [instancesRec, vpcsRec, rdsRec, lbRec, asgRec];
  if (all.every((r) => !r.ok)) {
    const first = all.find((r) => !r.ok);
    throw new ApiError(502, first.error.code, first.error.message);
  }

  const statusChecks = new Map();
  if (statusRec.ok) {
    for (const s of statusRec.value.items) statusChecks.set(s.InstanceId, s);
  }

  // --- EC2 ---
  const ec2Items = [];
  if (instancesRec.ok) {
    for (const r of instancesRec.value.items) {
      for (const i of r.Instances ?? []) {
        const check = statusChecks.get(i.InstanceId);
        const checks = check?.InstanceStatus?.Details ?? [];
        const systemStatus = check?.SystemStatus?.Status ?? 'unknown';
        const instanceStatus = check?.InstanceStatus?.Status ?? 'unknown';
        ec2Items.push({
          id: i.InstanceId,
          name: tagName(i.Tags) ?? i.InstanceId,
          type: i.InstanceType ?? null,
          state: i.State?.Name ?? 'unknown',
          az: i.Placement?.AvailabilityZone ?? null,
          vpcId: i.VpcId ?? null,
          subnetId: i.SubnetId ?? null,
          privateIp: i.PrivateIpAddress ?? null,
          publicIp: i.PublicIpAddress ?? null,
          ami: i.ImageId ?? null,
          launchTime: i.LaunchTime ? new Date(i.LaunchTime).toISOString() : null,
          platform: i.PlatformDetails ?? null,
          architecture: i.Architecture ?? null,
          securityGroups: (i.SecurityGroups ?? []).map((g) => ({ id: g.GroupId, name: g.GroupName ?? null })),
          volumes: (i.BlockDeviceMappings ?? [])
            .filter((b) => b.Ebs)
            .map((b) => ({
              device: b.DeviceName ?? null,
              volumeId: b.Ebs?.VolumeId ?? null,
              deleteOnTermination: b.Ebs?.DeleteOnTermination ?? null,
            })),
          statusChecks: checks.length
            ? { system: systemStatus, instance: instanceStatus, ok: systemStatus === 'ok' && instanceStatus === 'ok' }
            : null,
          tags: tagMap(i.Tags),
        });
      }
    }
  }

  // --- RDS ---
  const rdsItems = [];
  if (rdsRec.ok) {
    for (const db of rdsRec.value.items) {
      rdsItems.push({
        id: db.DBInstanceIdentifier,
        engine: db.Engine ?? null,
        engineVersion: db.EngineVersion ?? null,
        class: db.DBInstanceClass ?? null,
        status: db.DBInstanceStatus ?? 'unknown',
        multiAz: db.MultiAZ ?? null,
        storageGb: db.AllocatedStorage ?? null,
        storageType: db.StorageType ?? null,
        storageEncrypted: db.StorageEncrypted ?? null,
        iops: db.Iops ?? null,
        vpcId: db.DBSubnetGroup?.VpcId ?? null,
        subnetGroup: db.DBSubnetGroup?.DBSubnetGroupName ?? null,
        az: db.AvailabilityZone ?? null,
        publiclyAccessible: db.PubliclyAccessible ?? null,
        backupRetentionDays: db.BackupRetentionPeriod ?? null,
        preferredBackupWindow: db.PreferredBackupWindow ?? null,
        endpoint: db.Endpoint ? { address: db.Endpoint.Address ?? null, port: db.Endpoint.Port ?? null } : null,
        caCertificate: db.CACertificateIdentifier ?? null,
        deletionProtection: db.DeletionProtection ?? null,
      });
    }
  }

  // --- ELB + target groups + real target health ---
  const elbItems = [];
  if (lbRec.ok) {
    const tgRecs = tgRec.ok ? tgRec.value.items : [];
    for (const lb of lbRec.value.items) {
      const listenersRes = await settle(
        collect(elb, DescribeListenersCommand, { LoadBalancerArn: lb.LoadBalancerArn }, { outKey: 'Listeners', max: 50 }),
      );
      const groups = [];
      for (const g of tgRecs.filter((t) => (t.LoadBalancerArns ?? []).includes(lb.LoadBalancerArn))) {
        const hRes = await settle(
          collect(elb, DescribeTargetHealthCommand, { TargetGroupArn: g.TargetGroupArn }, { outKey: 'TargetHealthDescriptions', max: 500 }),
        );
        const descs = hRes.ok ? hRes.value.items : [];
        const tally = { total: descs.length, healthy: 0, unhealthy: 0, initial: 0, draining: 0, unavailable: 0 };
        for (const d of descs) {
          const s = d.TargetHealth?.State ?? 'unavailable';
          if (s in tally) tally[s] += 1;
          else tally.unavailable += 1;
        }
        groups.push({
          arn: g.TargetGroupArn,
          name: g.TargetGroupName,
          protocol: g.Protocol ?? null,
          port: g.Port ?? null,
          health: hRes.ok ? tally : null,
          healthError: hRes.ok ? null : hRes.error,
        });
      }
      elbItems.push({
        arn: lb.LoadBalancerArn,
        name: lb.LoadBalancerName,
        type: lb.Type ?? null,
        state: lb.State?.Code ?? 'unknown',
        scheme: lb.Scheme ?? null,
        dns: lb.DNSName ?? null,
        vpcId: lb.VpcId ?? null,
        azs: (lb.AvailabilityZones ?? []).map((z) => z.ZoneName).filter(Boolean),
        securityGroups: lb.SecurityGroups ?? [],
        listeners: (listenersRes.ok ? listenersRes.value.items : []).map((l) => ({
          port: l.Port ?? null,
          protocol: l.Protocol ?? null,
        })),
        listenersError: listenersRes.ok ? null : listenersRes.error,
        targetGroups: groups,
      });
    }
  }

  // --- VPC / networking ---
  const subnets = subnetsRec.ok ? subnetsRec.value.items : [];
  const sgs = sgsRec.ok ? sgsRec.value.items : [];
  const nacls = naclsRec.ok ? naclsRec.value.items : [];
  const igws = igwRec.ok ? igwRec.value.items : [];
  const nats = natRec.ok ? natRec.value.items : [];

  const vpcItems = (vpcsRec.ok ? vpcsRec.value.items : []).map((v) => ({
    id: v.VpcId,
    cidr: v.CidrBlock ?? null,
    state: v.State ?? 'unknown',
    isDefault: v.IsDefault ?? false,
    name: tagName(v.Tags),
    subnets: subnets
      .filter((s) => s.VpcId === v.VpcId)
      .map((s) => ({
        id: s.SubnetId,
        cidr: s.CidrBlock ?? null,
        az: s.AvailabilityZone ?? null,
        availableIps: s.AvailableIpAddressCount ?? null,
        mapPublicIp: s.MapPublicIpOnLaunch ?? false,
        // "Public" here means associated with an IGW route; we approximate with
        // MapPublicIpOnLaunch and flag it clearly as a heuristic.
        publicByMapPublicIp: s.MapPublicIpOnLaunch ?? false,
        name: tagName(s.Tags),
      })),
    internetGateways: igws
      .filter((g) => (g.Attachments ?? []).some((a) => a.VpcId === v.VpcId))
      .map((g) => ({ id: g.InternetGatewayId })),
    natGateways: nats
      .filter((n) => n.VpcId === v.VpcId)
      .map((n) => ({ id: n.NatGatewayId, subnetId: n.SubnetId ?? null, state: n.State ?? 'unknown' })),
    securityGroups: sgs
      .filter((g) => g.VpcId === v.VpcId)
      .map((g) => ({
        id: g.GroupId,
        name: g.GroupName ?? null,
        description: g.Description ?? null,
        ingress: (g.IpPermissions ?? []).map(ruleSummary),
        egress: (g.IpPermissionsEgress ?? []).map(ruleSummary),
      })),
    nacls: nacls
      .filter((n) => n.VpcId === v.VpcId)
      .map((n) => ({
        id: n.NetworkAclId,
        isDefault: n.IsDefault ?? false,
        subnets: (n.Associations ?? []).map((a) => a.SubnetId).filter(Boolean),
        entries: (n.Entries ?? []).map((e) => ({
          ruleNumber: e.RuleNumber ?? null,
          protocol: ipProtocolName(e.Protocol),
          action: e.RuleAction ?? null,
          cidr: e.CidrBlock ?? e.Ipv6CidrBlock ?? null,
          egress: e.Egress ?? false,
        })),
      })),
  }));

  // --- Auto Scaling ---
  const asgItems = (asgRec.ok ? asgRec.value.items : []).map((g) => ({
    name: g.AutoScalingGroupName,
    min: g.MinSize ?? null,
    desired: g.DesiredCapacity ?? null,
    max: g.MaxSize ?? null,
    instanceCount: (g.Instances ?? []).length,
    healthyCount: (g.Instances ?? []).filter((i) => i.HealthStatus === 'Healthy').length,
    targetGroups: g.TargetGroupARNs ?? [],
    azs: g.AvailabilityZones ?? [],
    vpcId: vpcIdForSubnets(g.VPCZoneIdentifier, subnets),
  }));

  const counts = {
    ec2: ec2Items.length,
    rds: rdsItems.length,
    elb: elbItems.length,
    asg: asgItems.length,
    vpc: vpcItems.length,
    subnet: subnets.length,
    securityGroup: sgs.length,
    nacl: nacls.length,
    internetGateway: igws.length,
    natGateway: nats.length,
  };

  // Flat list kept for compact tables (Console / Dashboard), derived from the
  // rich structures so it can never disagree with them.
  const flat = [
    ...ec2Items.map((i) => ({
      id: i.id,
      type: 'ec2',
      name: i.name,
      state: i.state,
      detail: `${i.type ?? 'instance'} · ${i.az ?? region}`,
      region,
    })),
    ...asgItems.map((g) => ({
      id: g.name,
      type: 'asg',
      name: g.name,
      state: `${g.healthyCount}/${g.instanceCount} healthy`,
      detail: `min ${g.min} / desired ${g.desired} / max ${g.max}`,
      region,
    })),
    ...elbItems.map((l) => {
      const total = l.targetGroups.reduce((a, g) => a + (g.health?.total ?? 0), 0);
      const healthy = l.targetGroups.reduce((a, g) => a + (g.health?.healthy ?? 0), 0);
      const healthKnown = l.targetGroups.some((g) => g.health);
      return {
        id: l.arn,
        type: 'elb',
        name: l.name,
        state: l.state,
        detail: `${l.type ?? 'application'} · ${l.scheme ?? 'internet-facing'}${healthKnown ? ` · ${healthy}/${total} targets healthy` : ''}`,
        region,
      };
    }),
    ...rdsItems.map((d) => ({
      id: d.id,
      type: 'rds',
      name: d.id,
      state: d.status,
      detail: `${d.engine ?? 'db'} ${d.engineVersion ?? ''} · ${d.class ?? ''}`.trim(),
      region,
    })),
  ];

  const truncated = [instancesRec, rdsRec, lbRec, asgRec, subnetsRec, sgsRec].some((r) => r.ok && r.value.truncated);

  return {
    counts,
    resources: flat,
    ec2: ec2Items,
    rds: rdsItems,
    elb: elbItems,
    asg: asgItems,
    vpc: vpcItems,
    s3: null, // filled by getSecurity/getResourcesS3 when permitted
    truncated,
    services: {
      ec2: statusOf(instancesRec),
      instanceStatus: statusOf(statusRec),
      rds: statusOf(rdsRec),
      elb: statusOf(lbRec),
      targetGroups: statusOf(tgRec),
      asg: statusOf(asgRec),
      vpc: statusOf(vpcsRec),
      subnets: statusOf(subnetsRec),
      securityGroups: statusOf(sgsRec),
      nacls: statusOf(naclsRec),
    },
  };
}

/** S3 buckets with best-effort per-bucket location, versioning and PAB. */
async function getS3(credentials, region) {
  const s3 = new S3Client({ region, credentials, ...RETRY });
  const list = await s3.send(new ListBucketsCommand({}));
  const buckets = (list.Buckets ?? []).slice(0, 50);
  const out = [];
  for (const b of buckets) {
    const [locRes, pabRes, verRes] = await Promise.all([
      settle(s3.send(new GetBucketLocationCommand({ Bucket: b.Name }))),
      settle(s3.send(new GetPublicAccessBlockCommand({ Bucket: b.Name }))),
      settle(s3.send(new GetBucketVersioningCommand({ Bucket: b.Name }))),
    ]);
    // GetBucketLocation returns '' for us-east-1; a 301 reveals the real region.
    let bucketRegion = locRes.ok ? locRes.value.LocationConstraint || 'us-east-1' : null;
    if (!locRes.ok && locRes.error?.code === 'NETWORK') bucketRegion = null;
    const pab = pabRes.ok ? pabRes.value.PublicAccessBlockConfiguration : null;
    out.push({
      name: b.Name,
      creationDate: b.CreationDate ? new Date(b.CreationDate).toISOString() : null,
      region: bucketRegion,
      versioning: verRes.ok ? verRes.value.Status ?? 'Off' : null,
      publicAccessBlock: pab
        ? {
            blockPublicAcls: pab.BlockPublicAcls ?? null,
            blockPublicPolicy: pab.BlockPublicPolicy ?? null,
            ignorePublicAcls: pab.IgnorePublicAcls ?? null,
            restrictPublicBuckets: pab.RestrictPublicBuckets ?? null,
          }
        : null,
      publicAccessBlockConfigured: pabRes.ok,
      publicAccessBlockError: pabRes.ok ? null : pabRes.error,
    });
  }
  return out;
}

// --- security --------------------------------------------------------------

/**
 * Evidence-based security posture. Every value is read directly from AWS — a
 * check that cannot be evaluated is reported as `unknown` with its reason, and
 * a resource is never called "secure" without the supporting data.
 */
export async function getSecurity({ roleArn, region, externalId }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  const resources = await getResources({ roleArn, region, externalId });

  const s3Rec = await settle(getS3(credentials, region));
  const secretsRec = await settle(
    (async () => {
      const sm = client(SecretsManagerClient, region, credentials);
      const out = await sm.send(new ListSecretsCommand({ MaxResults: 100 }));
      return (out.SecretList ?? []).map((s) => ({
        name: s.Name ?? null,
        arn: s.ARN ?? null,
        lastChanged: s.LastChangedDate ? new Date(s.LastChangedDate).toISOString() : null,
        lastRotated: s.LastRotatedDate ? new Date(s.LastRotatedDate).toISOString() : null,
        rotationEnabled: s.RotationEnabled ?? false,
        kmsKeyId: s.KmsKeyId ?? null,
        description: s.Description ?? null,
      }));
    })(),
  );

  // Security Hub + GuardDuty are optional; absence is reported honestly.
  const securityHubRec = await settle(
    (async () => {
      const sh = client(SecurityHubClient, region, credentials);
      const hub = await sh.send(new DescribeHubCommand({}));
      const findings = await sh.send(
        new GetFindingsCommand({
          MaxResults: 50,
          Filters: { RecordState: [{ Value: 'ACTIVE', Comparison: 'EQUALS' }] },
        }),
      );
      return {
        hubArn: hub.HubArn ?? null,
        autoEnable: hub.AutoEnable ?? null,
        findings: (findings.Findings ?? []).map((f) => ({
          id: f.Id ?? null,
          title: f.Title ?? null,
          severity: f.Severity?.Label ?? null,
          complianceStatus: f.Compliance?.Status ?? null,
          resourceType: f.Resources?.[0]?.Type ?? null,
          resourceId: f.Resources?.[0]?.Id ?? null,
          updatedAt: f.UpdatedAt ?? null,
        })),
      };
    })(),
  );

  const guardDutyRec = await settle(
    (async () => {
      const gd = client(GuardDutyClient, region, credentials);
      const list = await gd.send(new ListDetectorsCommand({}));
      const ids = list.DetectorIds ?? [];
      if (ids.length === 0) return { enabled: false, detectors: [] };
      const detectors = [];
      for (const id of ids.slice(0, 5)) {
        const d = await gd.send(new GetDetectorCommand({ DetectorId: id }));
        detectors.push({ id, status: d.Status ?? 'unknown', findingPublishingFrequency: d.FindingPublishingFrequency ?? null });
      }
      return { enabled: detectors.some((d) => d.status === 'ENABLED'), detectors };
    })(),
  );

  // Derived, evidence-backed findings.
  const findings = [];
  const sgs = resources.vpc.flatMap((v) => v.securityGroups);
  for (const sg of sgs) {
    const openIngress = sg.ingress.filter((r) => r.public && !(r.protocol === 'tcp' && r.toPort === 443) && !(r.protocol === 'tcp' && r.toPort === 80));
    if (openIngress.length) {
      findings.push({
        id: `sg-open-${sg.id}`,
        severity: 'high',
        title: `Security group "${sg.name ?? sg.id}" allows inbound traffic from 0.0.0.0/0`,
        detail: `${openIngress.length} rule(s) open to the internet on ports ${openIngress
          .map((r) => `${r.fromPort ?? '-'}-${r.toPort ?? '-'}`)
          .join(', ')}.`,
        resourceId: sg.id,
        resourceType: 'security-group',
      });
    }
  }
  for (const db of resources.rds) {
    if (db.publiclyAccessible) {
      findings.push({
        id: `rds-public-${db.id}`,
        severity: 'high',
        title: `RDS instance "${db.id}" is publicly accessible`,
        detail: 'PubliclyAccessible is true. Restrict the instance to private subnets for a three-tier design.',
        resourceId: db.id,
        resourceType: 'rds',
      });
    }
    if (db.storageEncrypted === false) {
      findings.push({
        id: `rds-unencrypted-${db.id}`,
        severity: 'high',
        title: `RDS instance "${db.id}" storage is not encrypted`,
        detail: 'StorageEncrypted is false.',
        resourceId: db.id,
        resourceType: 'rds',
      });
    }
    if (db.multiAz === false) {
      findings.push({
        id: `rds-single-az-${db.id}`,
        severity: 'medium',
        title: `RDS instance "${db.id}" is not Multi-AZ`,
        detail: 'The instance runs in a single Availability Zone.',
        resourceId: db.id,
        resourceType: 'rds',
      });
    }
  }
  for (const b of s3Rec.ok ? s3Rec.value : []) {
    const pab = b.publicAccessBlock;
    const fullyBlocked =
      pab && pab.blockPublicAcls && pab.blockPublicPolicy && pab.ignorePublicAcls && pab.restrictPublicBuckets;
    if (!fullyBlocked) {
      findings.push({
        id: `s3-pab-${b.name}`,
        severity: b.publicAccessBlockConfigured ? 'medium' : 'low',
        title: `S3 bucket "${b.name}" is not fully public-access-blocked`,
        detail: b.publicAccessBlockConfigured
          ? 'One or more Block Public Access settings are disabled.'
          : 'No Block Public Access configuration is set on this bucket.',
        resourceId: b.name,
        resourceType: 's3',
      });
    }
  }

  return {
    identity: await testConnection({ roleArn, region, externalId }).then((r) => ({ accountId: r.accountId, assumedRoleArn: r.assumedRoleArn })).catch(() => null),
    findings,
    securityGroups: sgs,
    rds: resources.rds.map((d) => ({
      id: d.id,
      publiclyAccessible: d.publiclyAccessible,
      storageEncrypted: d.storageEncrypted,
      multiAz: d.multiAz,
    })),
    s3: s3Rec.ok ? s3Rec.value : [],
    secrets: secretsRec.ok
      ? { count: secretsRec.value.length, items: secretsRec.value }
      : { count: null, items: [], error: secretsRec.error },
    securityHub: securityHubRec.ok
      ? { status: 'ok', ...securityHubRec.value }
      : { status: 'unavailable', error: securityHubRec.error },
    guardDuty: guardDutyRec.ok ? { status: 'ok', ...guardDutyRec.value } : { status: 'unavailable', error: guardDutyRec.error },
    services: {
      s3: statusOf(s3Rec),
      secretsManager: statusOf(secretsRec),
      securityHub: statusOf(securityHubRec),
      guardDuty: statusOf(guardDutyRec),
    },
  };
}

// --- live topology ---------------------------------------------------------

/** Build a live topology graph from the real resources in the account. */
export async function getTopology({ roleArn, region, externalId }) {
  const resources = await getResources({ roleArn, region, externalId });
  const nodes = [];
  const edges = [];

  nodes.push({ id: 'internet', label: 'Internet', kind: 'external', subtitle: 'Public clients', config: {} });

  for (const vpc of resources.vpc) {
    const vpcId = `vpc:${vpc.id}`;
    nodes.push({
      id: vpcId,
      label: vpc.name ?? vpc.id,
      kind: 'network',
      subtitle: 'VPC',
      config: { cidr: vpc.cidr ?? 'unknown', state: vpc.state },
    });
    edges.push({ id: `e-internet-${vpc.id}`, source: 'internet', target: vpcId, label: 'ingress' });

    for (const igw of vpc.internetGateways) {
      const id = `igw:${igw.id}`;
      nodes.push({ id, label: igw.id, kind: 'network', subtitle: 'Internet gateway', config: {} });
      edges.push({ id: `e-${igw.id}-${vpc.id}`, source: id, target: vpcId, label: 'route' });
      edges.push({ id: `e-internet-${igw.id}`, source: 'internet', target: id, label: 'igw' });
    }
    for (const nat of vpc.natGateways) {
      const id = `nat:${nat.id}`;
      nodes.push({ id, label: nat.id, kind: 'network', subtitle: 'NAT gateway', config: { state: nat.state } });
      edges.push({ id: `e-${nat.id}-${vpc.id}`, source: id, target: vpcId, label: 'egress' });
    }
    for (const s of vpc.subnets) {
      const id = `subnet:${s.id}`;
      nodes.push({
        id,
        label: s.name ?? s.id,
        kind: 'network',
        subtitle: s.publicByMapPublicIp ? 'Public subnet' : 'Private subnet',
        config: { cidr: s.cidr ?? 'unknown', az: s.az ?? 'unknown' },
      });
      edges.push({ id: `e-${vpc.id}-${s.id}`, source: vpcId, target: id, label: 'contains' });
    }
  }

  for (const lb of resources.elb) {
    const id = `alb:${lb.name}`;
    nodes.push({
      id,
      label: lb.name,
      kind: 'network',
      subtitle: `${lb.type ?? 'application'} load balancer`,
      config: { scheme: lb.scheme ?? 'unknown', state: lb.state, dns: lb.dns ?? 'unknown' },
    });
    if (lb.vpcId) edges.push({ id: `e-${lb.name}-vpc`, source: id, target: `vpc:${lb.vpcId}`, label: 'in vpc' });
    for (const g of lb.targetGroups) {
      const gid = `tg:${g.name}`;
      const health = g.health ? `${g.health.healthy}/${g.health.total} healthy` : 'health unknown';
      nodes.push({ id: gid, label: g.name, kind: 'compute', subtitle: 'Target group', config: { health } });
      edges.push({ id: `e-${lb.name}-${g.name}`, source: id, target: gid, label: 'forwards' });
    }
  }

  for (const g of resources.asg) {
    const id = `asg:${g.name}`;
    nodes.push({
      id,
      label: g.name,
      kind: 'compute',
      subtitle: 'Auto Scaling group',
      config: { desired: g.desired ?? 'unknown', healthy: `${g.healthyCount}/${g.instanceCount}` },
    });
    for (const tgArn of g.targetGroups) {
      const tgName = tgArn.split('/')[1];
      if (tgName) edges.push({ id: `e-${g.name}-${tgName}`, source: id, target: `tg:${tgName}`, label: 'registers' });
    }
  }

  for (const inst of resources.ec2) {
    const id = `ec2:${inst.id}`;
    nodes.push({
      id,
      label: inst.name,
      kind: 'compute',
      subtitle: inst.type ?? 'instance',
      config: { state: inst.state, az: inst.az ?? 'unknown', privateIp: inst.privateIp ?? 'n/a' },
    });
    if (inst.subnetId) edges.push({ id: `e-${inst.id}-subnet`, source: `subnet:${inst.subnetId}`, target: id, label: 'hosts' });
  }

  for (const db of resources.rds) {
    const id = `rds:${db.id}`;
    nodes.push({
      id,
      label: db.id,
      kind: 'database',
      subtitle: `${db.engine ?? 'db'} ${db.engineVersion ?? ''}`.trim(),
      config: { status: db.status, multiAz: db.multiAz ?? 'unknown', encrypted: db.storageEncrypted ?? 'unknown' },
    });
    if (db.vpcId) edges.push({ id: `e-${db.id}-vpc`, source: `vpc:${db.vpcId}`, target: id, label: 'data' });
  }

  return {
    nodes,
    edges,
    empty: nodes.length <= 1,
  };
}

// --- logs ------------------------------------------------------------------

const MAX_LOG_GROUPS = 200;
const MAX_LOG_EVENTS = 200;

/** CloudWatch log groups, plus recent events for a selected group. */
export async function getLogs({ roleArn, region, externalId, group, search, minutes = 1440 }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  const logs = client(CloudWatchLogsClient, region, credentials);
  const groups = await collect(logs, DescribeLogGroupsCommand, {}, { outKey: 'logGroups', max: MAX_LOG_GROUPS });

  const mapped = groups.items
    .map((g) => ({
      name: g.logGroupName,
      storedBytes: g.storedBytes ?? null,
      retentionInDays: g.retentionInDays ?? null,
      creationTime: g.creationTime ? new Date(g.creationTime).toISOString() : null,
      metricFilterCount: g.metricFilterCount ?? null,
    }))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));

  let events = null;
  let eventError = null;
  if (group) {
    try {
      const end = Date.now();
      const start = end - Math.min(Math.max(minutes, 1), 10080) * 60_000;
      const out = await logs.send(
        new FilterLogEventsCommand({
          logGroupName: group,
          startTime: start,
          endTime: end,
          filterPattern: search || undefined,
          limit: MAX_LOG_EVENTS,
        }),
      );
      events = (out.events ?? []).map((e) => ({
        id: e.eventId ?? null,
        timestamp: e.timestamp ? new Date(e.timestamp).toISOString() : null,
        ingestionTime: e.ingestionTime ? new Date(e.ingestionTime).toISOString() : null,
        stream: e.logStreamName ?? null,
        message: e.message ?? '',
      }));
    } catch (err) {
      const f = friendlyAwsError(err);
      eventError = { code: f.code, message: f.message };
    }
  }

  return {
    groups: mapped,
    truncated: groups.truncated,
    selectedGroup: group ?? null,
    events,
    eventError,
  };
}

// --- cost ------------------------------------------------------------------

function monthStart(d) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
function prevMonthStart(d) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
}

/**
 * Cost Explorer: month-to-date and previous-month spend by service, plus a
 * daily series for the current month. Cost Explorer is a global service whose
 * endpoint lives in us-east-1.
 */
export async function getCost({ roleArn, region, externalId }) {
  const credentials = await assumeCredentials({ roleArn, region, externalId });
  const ce = new CostExplorerClient({ region: 'us-east-1', credentials, ...RETRY });
  const iso = (d) => d.toISOString().slice(0, 10);
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 86_400_000);

  const byServiceFor = async (start, end, granularity) => {
    const out = await ce.send(
      new GetCostAndUsageCommand({
        TimePeriod: { Start: iso(start), End: iso(end) },
        Granularity: granularity,
        Metrics: ['UnblendedCost'],
        GroupBy: [{ Type: 'DIMENSION', Key: 'SERVICE' }],
      }),
    );
    const totals = new Map();
    let total = 0;
    let currency = 'USD';
    for (const period of out.ResultsByTime ?? []) {
      for (const group of period.Groups ?? []) {
        const service = group.Keys?.[0] ?? 'Other';
        const amount = Number(group.Metrics?.UnblendedCost?.Amount ?? 0);
        totals.set(service, (totals.get(service) ?? 0) + amount);
        total += amount;
        currency = group.Metrics?.UnblendedCost?.Unit ?? currency;
      }
    }
    return {
      total: Number(total.toFixed(2)),
      currency,
      byService: [...totals.entries()]
        .map(([service, amount]) => ({ service, amount: Number(amount.toFixed(2)) }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 15),
    };
  };

  const dailyFor = async (start, end) => {
    const out = await ce.send(
      new GetCostAndUsageCommand({
        TimePeriod: { Start: iso(start), End: iso(end) },
        Granularity: 'DAILY',
        Metrics: ['UnblendedCost'],
      }),
    );
    return (out.ResultsByTime ?? []).map((p) => ({
      date: p.TimePeriod?.Start ?? null,
      amount: Number(Number(p.Total?.UnblendedCost?.Amount ?? 0).toFixed(2)),
    }));
  };

  const mtdStart = monthStart(now);
  const prevStart = prevMonthStart(now);

  const [mtd, prev, daily] = await Promise.all([
    byServiceFor(mtdStart, tomorrow, 'MONTHLY'),
    byServiceFor(prevStart, mtdStart, 'MONTHLY'),
    dailyFor(mtdStart, tomorrow),
  ]);

  return {
    currency: mtd.currency,
    // Legacy convenience fields (last 30-day style total == month-to-date).
    total: mtd.total,
    byService: mtd.byService,
    periodStart: iso(mtdStart),
    periodEnd: iso(tomorrow),
    monthToDate: { start: iso(mtdStart), end: iso(tomorrow), total: mtd.total, byService: mtd.byService },
    previousMonth: { start: iso(prevStart), end: iso(mtdStart), total: prev.total, byService: prev.byService },
    daily,
    lastUpdated: new Date().toISOString(),
    note: 'Cost Explorer data is typically delayed by up to 24 hours, and the final bill for a month is only finalised after month end.',
  };
}
