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
  getMetrics,
  getResources,
  getCost,
  withCache,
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

function toConnection(row) {
  if (!row) return null;
  return {
    roleArn: row.role_arn,
    region: row.region,
    externalId: row.external_id,
    status: row.status,
    accountId: row.account_id ?? null,
    createdAt: row.created_at,
    lastCheckedAt: row.last_checked_at ?? null,
  };
}

async function markStatus(userId, row, status) {
  const next = { ...row, status, last_checked_at: new Date().toISOString() };
  await saveConnection(userId, next);
  return next;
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

awsRouter.post('/aws/disconnect', requireAuth, requireAntiCsrfHeader, writeRateLimit(), async (req, res, next) => {
  try {
    await deleteConnection(req.user.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- live data -------------------------------------------------------------
//
// When no account is connected these routes return an honest empty payload
// (`source: 'unconnected'`) with zeroed counts — never fabricated numbers. The
// client renders a "Connect AWS" empty state instead of a chart.

async function connectedContext(req) {
  const row = await getConnection(req.user.id);
  if (!row || row.status !== 'connected') return { row: null };
  return { row };
}

async function readOrThrow(req, row, cacheKey, fn) {
  try {
    return await withCache(`aws:${req.user.id}:${row.role_arn}:${cacheKey}`, CACHE_MS, fn);
  } catch (err) {
    const friendly = friendlyAwsError(err);
    const status = friendly.code === 'EXPIRED_SESSION' ? 'expired' : 'invalid';
    await markStatus(req.user.id, row, status);
    throw new ApiError(502, friendly.code, friendly.message, { hint: friendly.detail });
  }
}

function unconnected(extra) {
  return { source: 'unconnected', label: 'Not connected', generatedAt: new Date().toISOString(), region: null, ...extra };
}

awsRouter.get('/aws/metrics', requireAuth, async (req, res, next) => {
  try {
    const parsedWindow = Number.parseInt(String(req.query.window ?? ''), 10);
    const window = METRIC_WINDOWS.has(parsedWindow) ? parsedWindow : DEFAULT_WINDOW;
    const { row } = await connectedContext(req);
    if (!row) {
      res.json(unconnected({ points: [], snapshot: { cpuAverage: 0, instanceCount: 0, healthyTargets: 0 } }));
      return;
    }
    const data = await readOrThrow(req, row, `metrics:${window}`, () =>
      getMetrics({ roleArn: row.role_arn, region: row.region, externalId: row.external_id, windowMinutes: window }),
    );
    res.json({ source: 'aws', label: `Live from ${row.region}`, generatedAt: new Date().toISOString(), region: row.region, window, ...data });
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/resources', requireAuth, async (req, res, next) => {
  try {
    const { row } = await connectedContext(req);
    if (!row) {
      res.json(unconnected({ counts: { ec2: 0, asg: 0, elb: 0, rds: 0 }, resources: [] }));
      return;
    }
    const data = await readOrThrow(req, row, 'resources', () =>
      getResources({ roleArn: row.role_arn, region: row.region, externalId: row.external_id }),
    );
    res.json({ source: 'aws', label: `Live from ${row.region}`, generatedAt: new Date().toISOString(), region: row.region, ...data });
  } catch (err) {
    next(err);
  }
});

awsRouter.get('/aws/cost', requireAuth, async (req, res, next) => {
  try {
    const { row } = await connectedContext(req);
    const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
    if (!row) {
      res.json(
        unconnected({
          currency: 'USD',
          periodStart: iso(Date.now() - 30 * 86_400_000),
          periodEnd: iso(Date.now()),
          total: 0,
          byService: [],
        }),
      );
      return;
    }
    const data = await readOrThrow(req, row, 'cost', () =>
      getCost({ roleArn: row.role_arn, region: row.region, externalId: row.external_id }),
    );
    res.json({ source: 'aws', label: `Last 30 days · ${row.region}`, generatedAt: new Date().toISOString(), ...data });
  } catch (err) {
    next(err);
  }
});
