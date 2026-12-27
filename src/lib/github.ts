/**
 * Typed client for the read-only /api/github/* routes. Executes GET requests
 * against the server, which in turn reads the real GitHub Actions API. Nothing
 * here is simulated — when GitHub is unreachable the server returns the actual
 * error, which the Deployments page renders verbatim.
 */
import { env } from './env';

export interface GithubError {
  code: string;
  message: string;
  hint?: string;
}

export class GithubApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public hint?: string,
  ) {
    super(message);
    this.name = 'GithubApiError';
  }
}

export interface GithubStatus {
  source: 'github';
  configured: boolean;
  repo: string | null;
  authenticated: boolean;
  workflowRef: string | null;
  generatedAt: string;
}

export interface GithubWorkflow {
  id: string;
  name: string | null;
  path: string | null;
  state: string | null;
  createdAt: string | null;
  url: string | null;
}

export interface GithubWorkflowsResponse {
  source: 'github';
  configured?: boolean;
  generatedAt?: string;
  workflows: GithubWorkflow[];
  totalCount: number;
  error?: GithubError;
}

export interface GithubRun {
  id: string;
  name: string | null;
  displayTitle: string | null;
  workflowId: string | null;
  event: string | null;
  status: string | null;
  conclusion: string | null;
  branch: string | null;
  commit: string | null;
  commitMessage: string | null;
  actor: string | null;
  runNumber: number | null;
  runAttempt: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  url: string | null;
}

export interface GithubRunsResponse {
  source: 'github';
  configured?: boolean;
  generatedAt?: string;
  runs: GithubRun[];
  totalCount: number;
  page?: number;
  error?: GithubError;
}

export interface GithubStep {
  name: string | null;
  status: string | null;
  conclusion: string | null;
  number: number | null;
}

export interface GithubJob {
  id: string;
  name: string | null;
  status: string | null;
  conclusion: string | null;
  startedAt: string | null;
  completedAt: string | null;
  url: string | null;
  steps: GithubStep[];
}

export interface GithubJobsResponse {
  source: 'github';
  generatedAt?: string;
  jobs: GithubJob[];
  error?: GithubError;
}

async function request<T>(path: string, token: string | null): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(`${env.apiBaseUrl}${path}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'aws-three-tier-console',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const text = await res.text();
    const body = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const err = body?.error ?? {};
      throw new GithubApiError(res.status, err.code ?? 'HTTP_ERROR', err.message ?? res.statusText, err.hint);
    }
    return body as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const githubApi = {
  status: (token: string | null) => request<GithubStatus>('/api/github/status', token),
  workflows: (token: string | null) => request<GithubWorkflowsResponse>('/api/github/workflows', token),
  runs: (token: string | null, params?: { workflow?: string; branch?: string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.workflow) qs.set('workflow', params.workflow);
    if (params?.branch) qs.set('branch', params.branch);
    if (params?.page) qs.set('page', String(params.page));
    const suffix = qs.toString() ? `?${qs}` : '';
    return request<GithubRunsResponse>(`/api/github/runs${suffix}`, token);
  },
  jobs: (token: string | null, runId: string) =>
    request<GithubJobsResponse>(`/api/github/runs/${runId}/jobs`, token),
};
