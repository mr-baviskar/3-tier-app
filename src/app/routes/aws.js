import { Router } from 'express';
import { z } from 'zod';
import { ApiError } from '../errors.js';
import { requireAuth, requireAntiCsrfHeader } from '../auth.js';
import { writeRateLimit } from '../middleware/security.js';
import { getConnection, saveConnection, deleteConnection } from '../supabase-admin.js';
import { buildSetup, READ_ONLY_ACTIONS } from '../aws-setup.js';
import {
  externalIdFor,
  friendlyAwsError,
  testConnection,
  getIdentity,
  getMetrics,
  getResources,
  getSecurity,
  getTopology,
  getLogs,
  getCost,
  withCache,
  clearAwsCache,
  forgetCredentials,
  ROLE_ARN_REGEX,
  REGION_REGEX,
} from '../aws.js';

export const awsRouter = Router();

const CACHE_MS = 30_000;

/** Allowed CloudWatch look-back windows (minutes) for the metrics endpoint. */
const METRIC_WINDOWS = new Set([5, 15, 30, 60, 360, 1440]);
const DEFAULT_WINDOW = 60;

const connectSchema = z.object({
  roleArn: z.string().trim().regex(ROLE_ARN_REGEX, 'Enter a valid IAM role ARN (arn:aws:iam::<account>:role/<name>)'),
  region: z.string().trim().regex(REGION_REGEX, 'Enter a valid AWS region, e.g. us-east-1'),
});

const logsSchema = z.object({
  group: z.string().trim().max(512).optional(),
  search: z.string().trim().max(256).optional(),
  minutes: z.coerce.number().int().min(1).max(10080).optional(),
});

function toConnection(row) {
  if (!row) return null;
  return {
    roleArn: row.role_arn,
    region: row.region,
    externalId: row.external_id,
    status: row.status,
    accountId: row.account_id ?? null,
    assumedRoleArn: row.assumed_role_arn ?? null,
    createdAt: row.created_at,
    lastCheckedAt: row.last_checked_at ?? null,
  };
}

// --- connection state ------------------------------------------------------

/**
 * The connection status (if any) an AWS error implies.
 *
 * A per-service permission failure or a transient network blip must NOT mark
 * the whole account disconnected — only trust/credential problems do. This is
 * what keeps Dashboard and Security in agreement when, say, only
 * `securityhub:DescribeHub` is missing from the role.
 */
function connectionStatusFor(code) {
  if (code === 'EXPIRED_SESSION') return 'expired';
  if (code === 'BAD_ARN' || code === 'WRONG_EXTERNAL_ID') return 'invalid';
  return null; // MISSING_PERMISSION / ACCOUNT_LIMIT / NETWORK / NOT_CONFIGURED: transient or per-service
}

// Throttle "last successful sync" writes so a read path does not hammer the DB.
const lastSyncWrite = new Map();
const SYNC_WRITE_MS = 15_000;

async function touchStatus(userId, row, status) {
  const now = Date.now();
  const previous = lastSyncWrite.get(userId) ?? 0;
  if (status === row.status && now - previous < SYNC_WRITE_MS) return row;
  lastSyncWrite.set(userId, now);
  return saveConnection(userId, { ...row, status, last_checked_at: new Date().toISOString() });
}

// --- onboarding metadata ---------------------------------------------------

awsRouter.get('/aws/external-id', requireAuth, async (req, res, next) => {
  try {
    const setup = buildSetup({ externalId: externalIdFor(req.user.id) });
    res.json(setup);
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/permissions', (_req, res) => {
  res.json({ actions: READ_ONLY_ACTIONS });
});

// --- connection lifecycle --------------------------------------------------

awsRouter.get('/aws/connect', requireAuth, async (req, res, next) => {
  try {
    const row = await getConnection(req.user.id);
    res.json({ connection: toConnection(row) });
  } catch (err) {
    next(err);
  }
});

awsRouter.post('/aws/connect', requireAuth, requireAntiCsrfHeader, writeRateLimit(), async (req, res, next) => {
  try {
    const { roleArn, region } = connectSchema.parse(req.body ?? {});
    const externalId = externalIdFor(req.user.id);

    try {
      const { accountId, assumedRoleArn } = await testConnection({ roleArn, region, externalId });
      const now = new Date().toISOString();
      const saved = await saveConnection(req.user.id, {
        role_arn: roleArn,
        external_id: externalId,
        region,
        status: 'connected',
        account_id: accountId,
        assumed_role_arn: assumedRoleArn,
        created_at: now,
        last_checked_at: now,
      });
      clearAwsCache(`aws:${req.user.id}:`);
      res.status(201).json({ connection: toConnection(saved) });
    } catch (err) {
      const friendly = friendlyAwsError(err);
      throw new ApiError(502, friendly.code, friendly.message, { hint: friendly.detail });
    }
  } catch (err) {
    next(err);
  }
});

awsRouter.post('/aws/test', requireAuth, requireAntiCsrfHeader, writeRateLimit(), async (req, res, next) => {
  try {
    const parsed = connectSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.json({ ok: false, error: { code: 'BAD_ARN', message: parsed.error.issues[0]?.message ?? 'Invalid input' } });
      return;
    }
    const { roleArn, region } = parsed.data;
    try {
      const { accountId, assumedRoleArn } = await testConnection({
        roleArn,
        region,
        externalId: externalIdFor(req.user.id),
      });
      res.json({ ok: true, accountId, assumedRoleArn, expiresAt: new Date(Date.now() + 900_000).toISOString() });
    } catch (err) {
      const friendly = friendlyAwsError(err);
      res.json({ ok: false, error: { code: friendly.code, message: friendly.message, hint: friendly.detail } });
    }
  } catch (err) {
    next(err);
  }
});

/** Re-assume the stored role and re-verify identity, refreshing the session. */
awsRouter.post('/aws/reconnect', requireAuth, requireAntiCsrfHeader, writeRateLimit(), async (req, res, next) => {
  try {
    const row = await getConnection(req.user.id);
    if (!row) {
      throw new ApiError(404, 'NOT_CONNECTED', 'No AWS account is connected for this user yet.');
    }
    const externalId = row.external_id || externalIdFor(req.user.id);
    try {
      forgetCredentials({ roleArn: row.role_arn, region: row.region, externalId });
      const { accountId, assumedRoleArn } = await getIdentity({ roleArn: row.role_arn, region: row.region, externalId });
      const now = new Date().toISOString();
      const saved = await saveConnection(req.user.id, {
        ...row,
        status: 'connected',
        account_id: accountId,
        assumed_role_arn: assumedRoleArn,
        last_checked_at: now,
      });
      clearAwsCache(`aws:${req.user.id}:`);
      res.json({ connection: toConnection(saved) });
    } catch (err) {
      const friendly = friendlyAwsError(err);
      await touchStatus(req.user.id, row, connectionStatusFor(friendly.code) ?? row.status);
      throw new ApiError(502, friendly.code, friendly.message, { hint: friendly.detail });
    }
  } catch (err) {
    next(err);
  }
});

awsRouter.post('/aws/disconnect', requireAuth, requireAntiCsrfHeader, writeRateLimit(), async (req, res, next) => {
  try {
    const row = await getConnection(req.user.id);
    if (row) forgetCredentials({ roleArn: row.role_arn, region: row.region, externalId: row.external_id });
    await deleteConnection(req.user.id);
    clearAwsCache(`aws:${req.user.id}:`);
    lastSyncWrite.delete(req.user.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/** Force a fresh read: drop this user's cached responses. */
awsRouter.get('/aws/refresh', requireAuth, async (req, res, next) => {
  try {
    clearAwsCache(`aws:${req.user.id}:`);
    res.json({ ok: true, refreshedAt: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

// --- live data -------------------------------------------------------------
//
// When no account is connected these routes return an honest empty payload
// (`source: 'unconnected'`) with `null` counts — never fabricated numbers and
// never a misleading zero. The client renders a "Connect AWS" empty state.

async function connectedContext(req) {
  const row = await getConnection(req.user.id);
  if (!row || row.status !== 'connected') return { row: null, row0: row };
  return { row, row0: row };
}

async function readOrThrow(req, row, cacheKey, fn) {
  try {
    const value = await withCache(`aws:${req.user.id}:${row.role_arn}:${cacheKey}`, CACHE_MS, fn);
    // Truthful "last successful sync" — only recorded when the read succeeded.
    await touchStatus(req.user.id, row, 'connected');
    return value;
  } catch (err) {
    const friendly = friendlyAwsError(err);
    const next = connectionStatusFor(friendly.code);
    // Per-service / transient failures leave the connection state untouched.
    if (next) await touchStatus(req.user.id, row, next);
    throw new ApiError(502, friendly.code, friendly.message, { hint: friendly.detail });
  }
}

function unconnected(extra) {
  return {
    source: 'unconnected',
    label: 'Not connected',
    generatedAt: new Date().toISOString(),
    region: null,
    serviceStatus: 'unconnected',
    ...extra,
  };
}

awsRouter.get('/aws/metrics', requireAuth, async (req, res, next) => {
  try {
    const parsedWindow = Number.parseInt(String(req.query.window ?? ''), 10);
    const window = METRIC_WINDOWS.has(parsedWindow) ? parsedWindow : DEFAULT_WINDOW;
    const { row } = await connectedContext(req);
    if (!row) {
      res.json(
        unconnected({
          window,
          points: [],
          ec2: { instances: [], service: { status: 'unconnected' } },
          rds: { instances: [], service: { status: 'unconnected' } },
          alb: { loadBalancers: [], service: { status: 'unconnected' } },
          snapshot: {
            instanceCount: null,
            cpuAverage: null,
            healthyTargets: null,
            unhealthyTargets: null,
            totalTargets: null,
            metricsAvailable: false,
            metricsError: null,
          },
          notes: [],
        }),
      );
      return;
    }
    const data = await readOrThrow(req, row, `metrics:${window}`, () =>
      getMetrics({ roleArn: row.role_arn, region: row.region, externalId: row.external_id, windowMinutes: window }),
    );
    res.json({
      source: 'aws',
      label: `Live AWS · ${row.region}`,
      generatedAt: new Date().toISOString(),
      region: row.region,
      lastSync: new Date().toISOString(),
      window,
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/resources', requireAuth, async (req, res, next) => {
  try {
    const { row } = await connectedContext(req);
    if (!row) {
      const zero = null;
      res.json(
        unconnected({
          counts: {
            ec2: zero,
            rds: zero,
            elb: zero,
            asg: zero,
            vpc: zero,
            subnet: zero,
            securityGroup: zero,
            nacl: zero,
            internetGateway: zero,
            natGateway: zero,
          },
          resources: [],
          ec2: [],
          rds: [],
          elb: [],
          asg: [],
          vpc: [],
          truncated: false,
        }),
      );
      return;
    }
    const data = await readOrThrow(req, row, 'resources', () =>
      getResources({ roleArn: row.role_arn, region: row.region, externalId: row.external_id }),
    );
    res.json({
      source: 'aws',
      label: `Live AWS · ${row.region}`,
      generatedAt: new Date().toISOString(),
      region: row.region,
      lastSync: new Date().toISOString(),
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/security', requireAuth, async (req, res, next) => {
  try {
    const { row } = await connectedContext(req);
    if (!row) {
      res.json(
        unconnected({
          identity: null,
          findings: [],
          securityGroups: [],
          rds: [],
          s3: [],
          secrets: { count: null, items: [], error: null },
          securityHub: { status: 'unconnected' },
          guardDuty: { status: 'unconnected' },
        }),
      );
      return;
    }
    const data = await readOrThrow(req, row, 'security', () =>
      getSecurity({ roleArn: row.role_arn, region: row.region, externalId: row.external_id }),
    );
    res.json({
      source: 'aws',
      label: `Live AWS · ${row.region}`,
      generatedAt: new Date().toISOString(),
      region: row.region,
      lastSync: new Date().toISOString(),
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/topology', requireAuth, async (req, res, next) => {
  try {
    const { row } = await connectedContext(req);
    if (!row) {
      res.json(unconnected({ nodes: [], edges: [], empty: true }));
      return;
    }
    const data = await readOrThrow(req, row, 'topology', () =>
      getTopology({ roleArn: row.role_arn, region: row.region, externalId: row.external_id }),
    );
    res.json({
      source: 'aws',
      label: `Live AWS · ${row.region}`,
      generatedAt: new Date().toISOString(),
      region: row.region,
      lastSync: new Date().toISOString(),
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/logs', requireAuth, async (req, res, next) => {
  try {
    const parsed = logsSchema.safeParse({
      group: req.query.group,
      search: req.query.search,
      minutes: req.query.minutes,
    });
    if (!parsed.success) {
      throw new ApiError(400, 'INVALID_QUERY', parsed.error.issues[0]?.message ?? 'Invalid log query');
    }
    const { group, search, minutes } = parsed.data;
    const { row } = await connectedContext(req);
    if (!row) {
      res.json(unconnected({ groups: [], truncated: false, selectedGroup: group ?? null, events: null, eventError: null }));
      return;
    }
    const data = await readOrThrow(req, row, `logs:${group ?? ''}:${search ?? ''}:${minutes ?? 1440}`, () =>
      getLogs({
        roleArn: row.role_arn,
        region: row.region,
        externalId: row.external_id,
        group,
        search,
        minutes: minutes ?? 1440,
      }),
    );
    res.json({
      source: 'aws',
      label: `Live AWS · ${row.region}`,
      generatedAt: new Date().toISOString(),
      region: row.region,
      lastSync: new Date().toISOString(),
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/cost', requireAuth, async (req, res, next) => {
  try {
    const { row } = await connectedContext(req);
    if (!row) {
      res.json(
        unconnected({
          currency: null,
          periodStart: null,
          periodEnd: null,
          total: null,
          byService: [],
          monthToDate: null,
          previousMonth: null,
          daily: [],
        }),
      );
      return;
    }
    const data = await readOrThrow(req, row, 'cost', () =>
      getCost({ roleArn: row.role_arn, region: row.region, externalId: row.external_id }),
    );
    res.json({
      source: 'aws',
      label: 'Live AWS · Cost Explorer',
      generatedAt: new Date().toISOString(),
      region: row.region,
      lastSync: new Date().toISOString(),
      ...data,
    });
  } catch (err) {
    next(err);
  }
});
