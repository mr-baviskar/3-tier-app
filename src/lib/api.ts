/**
 * Typed client for the consolidated Express API. Catalogue responses carry a
 * `source` field so the UI can label where data came from and never imply a
 * live AWS status it does not have.
 */
export type DataSource = 'static' | 'estimate';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), init?.timeoutMs ?? 12_000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    const text = await res.text();
    const body = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const err = body?.error;
      throw new ApiError(res.status, err?.code ?? 'HTTP_ERROR', err?.message ?? res.statusText, err?.details);
    }
    return body as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  health: () => request<{ status: string; uptimeSec: number }>('/health'),
  ready: () => request<{ status: string; checks: unknown }>('/ready'),
  info: () => request<{ app: string; version: string; endpoints: string[] }>('/api/info'),

  topology: () => request<{ source: DataSource } & Topology>('/api/topology'),

  modules: (params?: { q?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.category) qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs}` : '';
    return request<ModulesResponse>(`/api/modules${suffix}`);
  },
  module: (name: string) => request<{ module: Module }>(`/api/modules/${name}`),

  environments: () => request<{ environments: Environment[] }>('/api/environments'),
  environment: (id: string) => request<Environment & { id: string }>(`/api/environments/${id}`),
  compare: (ids: string[]) =>
    request<{ ids: string[]; environments: Environment[] }>(`/api/compare?ids=${ids.join(',')}`),

  costEstimate: (input: Partial<CostInput>) => {
    const qs = new URLSearchParams();
    Object.entries(input).forEach(([k, v]) => {
      if (v !== undefined) qs.set(k, String(v));
    });
    return request<CostEstimate>(`/api/cost-estimate?${qs}`);
  },
};

// ---------- Shared types (mirror the backend contracts) ----------

export interface Module {
  name: string;
  title: string;
  category: string;
  description: string;
  inputs: string[];
  outputs: string[];
  dependsOn: string[];
  hcl: string;
}

export interface ModulesResponse {
  total: number;
  categories: string[];
  modules: Module[];
}

export interface Environment {
  id: string;
  label: string;
  region: string;
  avatar: string;
  params: {
    azs: number;
    natGateways: number;
    instanceType: string;
    asgMin: number;
    asgDesired: number;
    asgMax: number;
    rdsClass: string;
    rdsMultiAz: boolean;
    rdsStorageGb: number;
    backupRetentionDays: number;
    deletionProtection: boolean;
    monthlyCost: number;
  };
  tfvars: string;
}

export interface TopologyNode {
  id: string;
  label: string;
  kind: string;
  subtitle: string;
  config: Record<string, string | number | boolean>;
}
export interface TopologyEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}
export interface Topology {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
}

export interface CostInput {
  environment: string;
  instanceType: string;
  asgSize: number;
  natCount: number;
  rdsClass: string;
  multiAz: boolean;
  storageGb: number;
  backupRetentionDays: number;
  monthlyRequestsM: number;
  trafficGb: number;
}

export interface CostEstimate {
  source: string;
  currency: string;
  period: string;
  monthlyTotal: number;
  annualTotal: number;
  inputs: CostInput;
  lineItems: { key: string; label: string; amount: number }[];
  tips: string[];
}

export interface InfraEvent {
  id: string;
  at: string;
  type: string;
  severity: 'info' | 'success' | 'warning' | 'critical';
  title: string;
  detail?: string;
}
