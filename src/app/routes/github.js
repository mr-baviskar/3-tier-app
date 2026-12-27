import { Router } from 'express';
import { z } from 'zod';
import { ApiError } from '../errors.js';
import { requireAuth } from '../auth.js';
import {
  githubConfigured,
  githubMeta,
  friendlyGithubError,
  getWorkflows,
  getRuns,
  getRunJobs,
} from '../github.js';

export const githubRouter = Router();

// A short, process-wide cache: the repository's workflow data is shared across
// users and is not per-account, so caching it keeps us well under GitHub's
// rate limit without ever serving fabricated data (a stale read is still a real
// read — the payload carries its own generatedAt).
const CACHE_MS = 60_000;
const cache = new Map();

async function cached(key, fn) {
  const hit = cache.get(key);
  const now = Date.now();
  if (hit && now - hit.at < CACHE_MS) return hit.value;
  const value = await fn();
  cache.set(key, { at: now, value });
  return value;
}

function respondOk(res, data, extra = {}) {
  res.json({
    source: 'github',
    label: `GitHub · ${githubMeta().repo ?? 'not configured'}`,
    generatedAt: new Date().toISOString(),
    ...extra,
    ...data,
  });
}

function fail(res, err) {
  const friendly = friendlyGithubError(err);
  const status = friendly.code === 'NOT_CONFIGURED' ? 200 : 502;
  res.status(status).json({
    source: 'github',
    label: 'GitHub',
    generatedAt: new Date().toISOString(),
    error: { code: friendly.code, message: friendly.message, hint: friendly.detail },
  });
}

githubRouter.get('/github/status', requireAuth, (_req, res) => {
  const meta = githubMeta();
  res.json({
    source: 'github',
    configured: githubConfigured(),
    repo: meta.repo,
    authenticated: meta.authenticated,
    workflowRef: meta.workflowRef,
    generatedAt: new Date().toISOString(),
  });
});

githubRouter.get('/github/workflows', requireAuth, async (_req, res) => {
  if (!githubConfigured()) {
    res.json({ source: 'github', configured: false, workflows: [], totalCount: 0 });
    return;
  }
  try {
    const data = await cached('workflows', () => getWorkflows());
    respondOk(res, data, { configured: true });
  } catch (err) {
    fail(res, err);
  }
});

const runsSchema = z.object({
  workflow: z.string().trim().regex(/^\d{1,20}$/).optional(),
  branch: z.string().trim().max(255).optional(),
  page: z.coerce.number().int().min(1).max(10).optional(),
});

githubRouter.get('/github/runs', requireAuth, async (req, res, next) => {
  try {
    if (!githubConfigured()) {
      res.json({ source: 'github', configured: false, runs: [], totalCount: 0 });
      return;
    }
    const parsed = runsSchema.safeParse({
      workflow: req.query.workflow,
      branch: req.query.branch,
      page: req.query.page,
    });
    if (!parsed.success) {
      throw new ApiError(400, 'INVALID_QUERY', parsed.error.issues[0]?.message ?? 'Invalid run query');
    }
    const { workflow, branch, page } = parsed.data;
    try {
      const data = await cached(`runs:${workflow ?? ''}:${branch ?? ''}:${page ?? 1}`, () =>
        getRuns({ workflowId: workflow, branch, page: page ?? 1 }),
      );
      respondOk(res, data, { configured: true, page: page ?? 1 });
    } catch (err) {
      return fail(res, err);
    }
  } catch (err) {
    next(err);
  }
});

const runIdSchema = z.string().trim().regex(/^\d{1,20}$/);

githubRouter.get('/github/runs/:id/jobs', requireAuth, async (req, res, next) => {
  try {
    if (!githubConfigured()) {
      res.json({ source: 'github', configured: false, jobs: [] });
      return;
    }
    const parsed = runIdSchema.safeParse(req.params.id);
    if (!parsed.success) {
      throw new ApiError(400, 'INVALID_QUERY', 'Run id must be numeric.');
    }
    const data = await cached(`jobs:${parsed.data}`, () => getRunJobs(parsed.data));
    respondOk(res, data, { configured: true });
  } catch (err) {
    next(err);
  }
});
