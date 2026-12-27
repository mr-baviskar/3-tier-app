/**
 * Typed client for the authenticated /api/aws/* routes. Every call carries the
 * caller's Supabase JWT (or the demo token) as a Bearer header; the short-lived
 * STS credentials never leave the server.
 *
 * Honesty contract shared with the backend:
 *   - `source: 'unconnected'` means no role is linked; the payload is empty.
 *   - A missing value is `null` (Unknown), never a fabricated `0`.
 *   - `serviceStatus` / per-service `status` blocks report partial failures.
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
  requiredActions: string[];
  optionalActions: string[];
  wildcardNote: string;
  cfnTemplate: string;
  cfnQuickCreateUrl: string | null;
  terraformSnippet: string;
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
  const timeout = setTimeout(() => controller.abort(), 25_000);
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
  reconnect: (token: string | null) =>
    request<{ connection: AwsConnection }>('/api/aws/reconnect', token, { method: 'POST' }),
  test: (token: string | null, body: { roleArn: string; region: string }) =>
    request<AwsTestResult>('/api/aws/test', token, { method: 'POST', body: JSON.stringify(body) }),
  disconnect: (token: string | null) =>
    request<{ ok: true }>('/api/aws/disconnect', token, { method: 'POST' }),
  refresh: (token: string | null) =>
    request<{ ok: true; refreshedAt: string }>('/api/aws/refresh', token),
  metrics: (token: string | null, windowMinutes?: number) =>
    request<AwsMetricsResponse>(`/api/aws/metrics${windowMinutes ? `?window=${windowMinutes}` : ''}`, token),
  resources: (token: string | null) => request<AwsResourcesResponse>('/api/aws/resources', token),
  security: (token: string | null) => request<AwsSecurityResponse>('/api/aws/security', token),
  topology: (token: string | null) => request<AwsTopologyResponse>('/api/aws/topology', token),
  logs: (token: string | null, params?: { group?: string; search?: string; minutes?: number }) => {
    const qs = new URLSearchParams();
    if (params?.group) qs.set('group', params.group);
    if (params?.search) qs.set('search', params.search);
    if (params?.minutes) qs.set('minutes', String(params.minutes));
    const suffix = qs.toString() ? `?${qs}` : '';
    return request<AwsLogsResponse>(`/api/aws/logs${suffix}`, token);
  },
  cost: (token: string | null) => request<AwsCostResponse>('/api/aws/cost', token),
};

/** `unconnected` = no IAM role connected yet; the payload is honestly empty. */
export type AwsDataSource = 'aws' | 'unconnected';

export interface AwsErrorInfo {
  code: string;
  message: string;
}

export interface AwsServiceStatus {
  status: 'ok' | 'error' | 'unconnected';
  error?: AwsErrorInfo;
}

export interface AwsMetricPoint {
  t: string;
  cpu: number | null;
  networkIn: number | null;
  networkOut: number | null;
  diskReadBytes?: number | null;
  diskWriteBytes?: number | null;
  statusCheckFailed?: number | null;
}

export interface AwsTargetGroupHealth {
  arn: string;
  name: string | null;
  protocol: string | null;
  port: number | null;
  targetType?: string | null;
  health: {
    total: number;
    healthy: number;
    unhealthy: number;
    initial?: number;
    draining?: number;
    unavailable?: number;
    unknown?: number;
  } | null;
  healthError?: AwsErrorInfo | null;
  targets?: { id: string | null; port: number | null; az: string | null; state: string; reason: string | null }[];
}

export interface AwsAlb {
  name: string;
  arn: string;
  type: string | null;
  state: string;
  scheme: string | null;
  dns: string | null;
  vpcId: string | null;
  azs: string[];
  listeners: { port: number | null; protocol: string | null }[];
  targetGroups: AwsTargetGroupHealth[];
  metrics?: { requests: number | null; targetResponseTimeSec: number | null; http5xx: number | null; available: boolean };
  targets: { healthy: number; unhealthy: number; total: number } | null;
}

export interface AwsMetricsSnapshot {
  instanceCount: number | null;
  cpuAverage: number | null;
  healthyTargets: number | null;
  unhealthyTargets: number | null;
  totalTargets: number | null;
  metricsAvailable: boolean;
  metricsError: AwsErrorInfo | null;
}

export interface AwsMetricsResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  lastSync?: string;
  serviceStatus?: string;
  window?: number;
  periodSeconds?: number;
  points: AwsMetricPoint[];
  ec2?: { instances: { id: string; name: string; state: string; cpuAverage: number | null; networkIn: number | null; networkOut: number | null }[]; service: AwsServiceStatus };
  rds?: { instances: { id: string; engine: string | null; status: string; cpuAverage: number | null; connections: number | null }[]; service: AwsServiceStatus };
  alb?: { loadBalancers: AwsAlb[]; service: AwsServiceStatus };
  snapshot: AwsMetricsSnapshot;
  notes?: string[];
}

export interface AwsEc2 {
  id: string;
  name: string;
  type: string | null;
  state: string;
  az: string | null;
  vpcId: string | null;
  subnetId: string | null;
  privateIp: string | null;
  publicIp: string | null;
  ami: string | null;
  launchTime: string | null;
  platform: string | null;
  architecture: string | null;
  securityGroups: { id: string | null; name: string | null }[];
  volumes: { device: string | null; volumeId: string | null; deleteOnTermination: boolean | null }[];
  statusChecks: { system: string; instance: string; ok: boolean } | null;
  tags: Record<string, string>;
}

export interface AwsRds {
  id: string;
  engine: string | null;
  engineVersion: string | null;
  class: string | null;
  status: string;
  multiAz: boolean | null;
  storageGb: number | null;
  storageEncrypted: boolean | null;
  publiclyAccessible: boolean | null;
  backupRetentionDays: number | null;
  endpoint: { address: string | null; port: number | null } | null;
  vpcId: string | null;
  az: string | null;
}

export interface AwsElb {
  arn: string;
  name: string;
  type: string | null;
  state: string;
  scheme: string | null;
  dns: string | null;
  vpcId: string | null;
  azs: string[];
  listeners: { port: number | null; protocol: string | null }[];
  listenersError?: AwsErrorInfo | null;
  targetGroups: AwsTargetGroupHealth[];
}

export interface AwsAsg {
  name: string;
  min: number | null;
  desired: number | null;
  max: number | null;
  instanceCount: number;
  healthyCount: number;
  targetGroups: string[];
  azs: string[];
  vpcId: string | null;
}

export interface AwsSecurityGroupRule {
  protocol: string;
  fromPort: number | null;
  toPort: number | null;
  sources: { kind: string; value: string | null; description: string | null }[];
  public: boolean;
}

export interface AwsSecurityGroup {
  id: string;
  name: string | null;
  description: string | null;
  ingress: AwsSecurityGroupRule[];
  egress: AwsSecurityGroupRule[];
}

export interface AwsVpc {
  id: string;
  cidr: string | null;
  state: string;
  isDefault: boolean;
  name: string | null;
  subnets: { id: string; cidr: string | null; az: string | null; availableIps: number | null; mapPublicIp: boolean; name: string | null }[];
  internetGateways: { id: string }[];
  natGateways: { id: string; subnetId: string | null; state: string }[];
  securityGroups: AwsSecurityGroup[];
  nacls: { id: string; isDefault: boolean; subnets: string[]; entries: { ruleNumber: number | null; protocol: string; action: string | null; cidr: string | null; egress: boolean }[] }[];
}

export interface AwsResourceCounts {
  ec2: number | null;
  rds: number | null;
  elb: number | null;
  asg: number | null;
  vpc: number | null;
  subnet: number | null;
  securityGroup: number | null;
  nacl: number | null;
  internetGateway: number | null;
  natGateway: number | null;
}

export interface AwsResourceRow {
  id: string;
  type: 'ec2' | 'asg' | 'elb' | 'rds';
  name: string;
  state: string;
  detail: string;
  region: string;
}

export interface AwsResourcesResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  lastSync?: string;
  serviceStatus?: string;
  counts: AwsResourceCounts;
  resources: AwsResourceRow[];
  ec2: AwsEc2[];
  rds: AwsRds[];
  elb: AwsElb[];
  asg: AwsAsg[];
  vpc: AwsVpc[];
  truncated: boolean;
  services?: Record<string, AwsServiceStatus>;
}

export interface AwsSecurityFinding {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  resourceId: string;
  resourceType: string;
}

export interface AwsSecretMeta {
  name: string | null;
  arn: string | null;
  lastChanged: string | null;
  lastRotated: string | null;
  rotationEnabled: boolean;
  kmsKeyId: string | null;
  description: string | null;
}

export interface AwsS3Bucket {
  name: string;
  creationDate: string | null;
  region: string | null;
  versioning: string | null;
  publicAccessBlock: {
    blockPublicAcls: boolean | null;
    blockPublicPolicy: boolean | null;
    ignorePublicAcls: boolean | null;
    restrictPublicBuckets: boolean | null;
  } | null;
  publicAccessBlockConfigured: boolean;
  publicAccessBlockError: AwsErrorInfo | null;
}

export interface AwsSecurityResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  lastSync?: string;
  serviceStatus?: string;
  identity: { accountId: string | null; assumedRoleArn: string | null } | null;
  findings: AwsSecurityFinding[];
  securityGroups: AwsSecurityGroup[];
  rds: { id: string; publiclyAccessible: boolean | null; storageEncrypted: boolean | null; multiAz: boolean | null }[];
  s3: AwsS3Bucket[];
  secrets: { count: number | null; items: AwsSecretMeta[]; error?: AwsErrorInfo };
  securityHub: {
    status: string;
    hubArn?: string | null;
    autoEnable?: boolean | null;
    findings?: { id: string | null; title: string | null; severity: string | null; complianceStatus: string | null; resourceType: string | null; resourceId: string | null; updatedAt: string | null }[];
    error?: AwsErrorInfo;
  };
  guardDuty: { status: string; enabled?: boolean; detectors?: { id: string; status: string; findingPublishingFrequency: string | null }[]; error?: AwsErrorInfo };
  services?: Record<string, AwsServiceStatus>;
}

export interface AwsTopologyNode {
  id: string;
  label: string;
  kind: string;
  subtitle: string;
  config: Record<string, string | number | boolean>;
}
export interface AwsTopologyEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}
export interface AwsTopologyResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  lastSync?: string;
  nodes: AwsTopologyNode[];
  edges: AwsTopologyEdge[];
  empty: boolean;
}

export interface AwsLogGroup {
  name: string;
  storedBytes: number | null;
  retentionInDays: number | null;
  creationTime: string | null;
  metricFilterCount: number | null;
}

export interface AwsLogEvent {
  id: string | null;
  timestamp: string | null;
  ingestionTime: string | null;
  stream: string | null;
  message: string;
}

export interface AwsLogsResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  lastSync?: string;
  groups: AwsLogGroup[];
  truncated: boolean;
  selectedGroup: string | null;
  events: AwsLogEvent[] | null;
  eventError: AwsErrorInfo | null;
}

export interface AwsCostBreakdown {
  start: string;
  end: string;
  total: number;
  byService: { service: string; amount: number }[];
}

export interface AwsCostResponse {
  source: AwsDataSource;
  label: string;
  generatedAt: string;
  region: string | null;
  lastSync?: string;
  currency: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  total: number | null;
  byService: { service: string; amount: number }[];
  monthToDate: AwsCostBreakdown | null;
  previousMonth: AwsCostBreakdown | null;
  daily: { date: string | null; amount: number }[];
  lastUpdated?: string;
  note?: string;
}
