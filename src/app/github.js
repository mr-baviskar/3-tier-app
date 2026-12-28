/**
 * Read-only GitHub Actions integration.
 *
 * Powers the Deployments page from the ACTUAL workflow definitions and runs of
 * the configured repository - nothing here is simulated. When GitHub is not
 * reachable (no token, bad token, rate limit, network error) the caller reports
 * the real failure instead of inventing a result.
 *
 * Security notes:
 *   - The repository slug comes from server-side configuration, never from a
 *     request, so a caller cannot point the outbound fetch at an arbitrary
 *     host (no SSRF). Every path segment we interpolate is validated/encoded.
 *   - The token is optional. Without it, public repositories are still readable
 *     at GitHub's anonymous rate limit; private repositories return a real 404.
 *   - This module only issues GET requests against api.github.com.
 */
import { config } from './config.js';

const GITHUB_API = 'https://api.github.com';
const TIMEOUT_MS = 12_000;

/** Repository slug, e.g. `mr-baviskar/3-tier-app`. Empty disables the page. */
export const GITHUB_REPO_REGEX = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/;

export function githubConfigured() {
  return GITHUB_REPO_REGEX.test(config.github.repo);
}

export function githubMeta() {
  return {
    repo: githubConfigured() ? config.github.repo : null,
    authenticated: Boolean(config.github.token),
    workflowRef: config.github.ref || null,
  };
}

/** Classify a GitHub failure so the UI can show the real reason. */
export function friendlyGithubError(err) {
  if (err && err.githubCode) return { code: err.githubCode, message: err.message, detail: err.detail };
  if (err?.name === 'AbortError') {
    return { code: 'TIMEOUT', message: 'GitHub did not respond in time.', detail: 'The request was cancelled after 12s.' };
  }
  const status = err?.status;
  if (status === 401) {
    return { code: 'BAD_TOKEN', message: 'GitHub rejected the configured token.', detail: 'Check GITHUB_TOKEN.' };
  }
  if (status === 403) {
    return {
      code: 'RATE_LIMITED',
      message: 'GitHub API rate limit reached.',
      detail: err?.detail || 'Add a GITHUB_TOKEN to raise the rate limit, then retry.',
    };
  }
  if (status === 404) {
    return {
      code: 'NOT_FOUND',
      message: 'Repository or workflow not found.',
      detail: err?.detail || 'The repository may be private, renamed or deleted, or no token was provided.',
    };
  }
  return {
    code: 'NETWORK',
    message: 'Could not reach the GitHub API.',
    detail: err?.message ?? 'Network error.',
  };
}

/**
 * Perform a read-only GET against api.github.com. Throws an Error carrying a
 * `.githubCode`/`.status` so callers can map it to an honest message.
 */
async function githubGet(path) {
  if (!githubConfigured()) {
    const error = new Error('GitHub repository is not configured.');
    error.githubCode = 'NOT_CONFIGURED';
    error.detail = 'Set GITHUB_REPO on the server to enable the Deployments page.';
    throw error;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'tierqo-console',
    };
    if (config.github.token) headers.Authorization = `Bearer ${config.github.token}`;

    const res = await fetch(`${GITHUB_API}${path}`, { headers, signal: controller.signal });
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    if (!res.ok) {
      const error = new Error(body?.message || `GitHub responded ${res.status}`);
      error.status = res.status;
      error.detail = body?.message || res.statusText;
      if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
        const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
        error.detail = reset ? `Rate limit resets at ${new Date(reset).toISOString()}.` : error.detail;
      }
      throw error;
    }
    return body;
  } finally {
    clearTimeout(timer);
  }
}

function mapWorkflow(wf) {
  return {
    id: String(wf.id),
    name: wf.name ?? null,
    path: wf.path ?? null,
    state: wf.state ?? null,
    createdAt: wf.created_at ?? null,
    url: wf.html_url ?? null,
  };
}

function mapRun(run) {
  return {
    id: String(run.id),
    name: run.name ?? null,
    displayTitle: run.display_title ?? null,
    workflowId: run.workflow_id ? String(run.workflow_id) : null,
    event: run.event ?? null,
    status: run.status ?? null,
    conclusion: run.conclusion ?? null,
    branch: run.head_branch ?? null,
    commit: run.head_sha ? String(run.head_sha).slice(0, 7) : null,
    commitMessage: run.head_commit?.message?.split('\n')[0] ?? null,
    actor: run.actor?.login ?? null,
    runNumber: run.run_number ?? null,
    runAttempt: run.run_attempt ?? null,
    createdAt: run.created_at ?? null,
    updatedAt: run.updated_at ?? null,
    url: run.html_url ?? null,
  };
}

/** Real workflow definitions for the configured repository. */
export async function getWorkflows() {
  const body = await githubGet(`/repos/${config.github.repo}/actions/workflows?per_page=50`);
  return {
    totalCount: body?.total_count ?? 0,
    workflows: (body?.workflows ?? []).map(mapWorkflow),
  };
}

/** Real workflow runs, newest first, optionally filtered by workflow/branch. */
export async function getRuns({ workflowId, branch, perPage = 20, page = 1 } = {}) {
  const qs = new URLSearchParams({ per_page: String(perPage), page: String(page) });
  if (branch) qs.set('branch', branch);
  const base = workflowId
    ? `/repos/${config.github.repo}/actions/workflows/${encodeURIComponent(workflowId)}/runs`
    : `/repos/${config.github.repo}/actions/runs`;
  const body = await githubGet(`${base}?${qs.toString()}`);
  return {
    totalCount: body?.total_count ?? 0,
    runs: (body?.runs ?? []).map(mapRun),
  };
}

/** Real jobs (with steps + conclusion) for a single run. */
export async function getRunJobs(runId) {
  const body = await githubGet(`/repos/${config.github.repo}/actions/runs/${encodeURIComponent(runId)}/jobs?per_page=50`);
  return {
    jobs: (body?.jobs ?? []).map((job) => ({
      id: String(job.id),
      name: job.name ?? null,
      status: job.status ?? null,
      conclusion: job.conclusion ?? null,
      startedAt: job.started_at ?? null,
      completedAt: job.completed_at ?? null,
      url: job.html_url ?? null,
      steps: (job.steps ?? []).map((step) => ({
        name: step.name ?? null,
        status: step.status ?? null,
        conclusion: step.conclusion ?? null,
        number: step.number ?? null,
      })),
    })),
  };
}
