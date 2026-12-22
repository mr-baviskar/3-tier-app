/**
 * Typed client for the authenticated /api/aws/* routes. Every call carries the
 * caller's Supabase JWT (or the demo token) as a Bearer header; the short-lived
 * STS credentials never leave the server.
 */
import { env } from './env';

export type AwsConnectionStatus = 'connected' | 'invalid' | 'expired' | 'disconnected';

export interface AwsConnection {
  roleArn: string;
  region: string;
  externalId: string;
  status: AwsConnectionStatus;
  accountId: string | null;
  createdAt: string;
  lastCheckedAt: string | null;
  /** Present only when connected; the ARN of the assumed role. */
  assumedRoleArn?: string | null;
}

export interface AwsTestResult {
  ok: boolean;
  accountId?: string;
  assumedRoleArn?: string;
  expiresAt?: string;
  error?: { code: string; message: string; hint?: string };
}

/** Onboarding artifacts for the Connect-AWS wizard, derived server-side. */
export interface AwsSetup {
  externalId: string;
  appAccountId: string | null;
  appRoleArn: string | null;
  region: string;
  trustPolicy: unknown;
  permissionPolicy: unknown;
  permissions: string[];
  cfnTemplate: string;
  cfnQuickCreateUrl: string | null;
  terraformSnippet: string;
}

export interface AwsAwsError {
  code: string;
  message: string;
  hint?: string;
}

export class AwsApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public hint?: string,
  ) {
    super(message);
    this.name = 'AwsApiError';
  }
}

async function request<T>(path: string, token: string | null, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(`${env.apiBaseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        // Token auth (not cookies) + this header = CSRF is not applicable, but
        // the header lets the server reject simple cross-site form posts.
        'X-Requested-With': 'aws-three-tier-console',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const text = await res.text();
    const body = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const err = body?.error ?? {};
      throw new AwsApiError(res.status, err.code ?? 'HTTP_ERROR', err.message ?? res.statusText, err.hint);
    }
    return body as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const awsApi = {
  externalId: (token: string | null) => request<AwsSetup>('/api/aws/external-id', token),
  connection: (token: string | null) => request<{ connection: AwsConnection | null }>('/api/aws/connect', token),
  connect: (token: string | null, body: { roleArn: string; region: string }) =>
    request<{ connection: AwsConnection }>('/api/aws/connect', token, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  test: (token: string | null, body: { roleArn: string; region: string }) =>
    request<AwsTestResult>('/api/aws/test', token, { method: 'POST', body: JSON.stringify(body) }),
  disconnect: (token: string | null) =>
    request<{ ok: true }>('/api/aws/disconnect', token, { method: 'POST' }),
  metrics: (token: string | null, windowMinutes?: number) =>
    request<AwsMetricsResponse>(`/api/aws/metrics${windowMinutes ? `?window=${windowMinutes}` : ''}`, token),
  resources: (token: string | null) => request<AwsResourcesResponse>('/api/aws/resources', token),
  cost: (token: string | null) => request<AwsCostResponse>('/api/aws/cost', token),
};

/** `unconnected` = no IAM role connected yet; the payload is honestly empty. */
export type AwsDataSource = 'aws' | 'unconnected';

export interface AwsMetricsResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  /** Look-back window in minutes (echoed by the server). */
  window?: number;
  points: { t: string; cpu: number; networkIn: number; networkOut: number }[];
  snapshot: { cpuAverage: number; instanceCount: number; healthyTargets: number };
}

export interface AwsResourcesResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  counts: { ec2: number; asg: number; elb: number; rds: number };
  resources: {
    id: string;
    type: 'ec2' | 'asg' | 'elb' | 'rds';
    name: string;
    state: string;
    detail: string;
    region: string;
  }[];
}

export interface AwsCostResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
  total: number;
  byService: { service: string; amount: number }[];
}
