import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes,
  Database,
  KeyRound,
  Network,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { StatCard } from '@/components/common/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { useAwsSecurity } from '@/hooks/useAws';
import { relativeTime } from '@/lib/utils';
import type {
  AwsSecurityFinding,
  AwsSecurityGroup,
  AwsSecurityResponse,
  AwsServiceStatus,
} from '@/lib/aws';

type Severity = AwsSecurityFinding['severity'];

const SEVERITY_TONE: Record<Severity, 'danger' | 'warning' | 'neutral'> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

function ServicePill({ name, status }: { name: string; status: AwsServiceStatus }) {
  const tone = status.status === 'ok' ? 'success' : status.status === 'error' ? 'warning' : 'neutral';
  const label = status.status === 'ok' ? 'ok' : status.status === 'error' ? 'Access denied / error' : 'not connected';
  return (
    <Tooltip content={status.error ? `${status.error.message}` : `${name}: ${label}`}>
      <span>
        <Badge tone={tone} dot>
          {name}: {label}
        </Badge>
      </span>
    </Tooltip>
  );
}

function RuleList({ rules, direction }: { rules: AwsSecurityGroup['ingress']; direction: 'in' | 'out' }) {
  if (rules.length === 0) return <span className="text-muted">none</span>;
  return (
    <ul className="space-y-1">
      {rules.map((r, i) => (
        <li key={i} className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge tone={r.public ? 'danger' : 'neutral'}>
            {r.protocol}
            {r.fromPort != null || r.toPort != null ? ` ${r.fromPort ?? '-'}-${r.toPort ?? '-'}` : ''}
          </Badge>
          <span className="text-muted">
            {direction === 'in' ? 'from' : 'to'}{' '}
            {r.sources.map((s) => s.value ?? s.kind).filter(Boolean).join(', ') || 'unspecified'}
          </span>
          {r.public && <Badge tone="danger">public</Badge>}
        </li>
      ))}
    </ul>
  );
}

function SkeletonBlock() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-28 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

function ConnectedView({ data }: { data: AwsSecurityResponse }) {
  const connected = data.source === 'aws';
  const severityCounts = useMemo(() => {
    const counts = { high: 0, medium: 0, low: 0 } as Record<Severity, number>;
    for (const f of data.findings) counts[f.severity] += 1;
    return counts;
  }, [data.findings]);

  return (
    <div className="space-y-6">
      <section aria-label="Security summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Findings"
          value={data.findings.length}
          icon={<ShieldAlert className="h-4 w-4" />}
          tone={severityCounts.high > 0 ? 'danger' : data.findings.length > 0 ? 'warning' : 'success'}
          hint={`${severityCounts.high} high · ${severityCounts.medium} medium · ${severityCounts.low} low`}
        />
        <StatCard
          label="Security groups"
          value={data.securityGroups.length}
          icon={<Network className="h-4 w-4" />}
          tone="neutral"
          hint="inspected for public ingress"
        />
        <StatCard
          label="Secrets"
          value={data.secrets.count != null ? data.secrets.count : '—'}
          icon={<KeyRound className="h-4 w-4" />}
          tone="neutral"
          hint={data.secrets.error ? 'access denied' : 'metadata only, never values'}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Findings</CardTitle>
          <CardDescription>
            Derived from the security groups, RDS instances and S3 buckets read from your account. A resource is never
            labelled secure without evidence.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!connected ? (
            <p className="py-6 text-center text-sm text-muted">Not connected.</p>
          ) : data.findings.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="No findings detected"
              description="No public security-group ingress, publicly accessible RDS instances, unencrypted RDS storage or missing S3 public-access blocks were found for the resources this role can read."
            />
          ) : (
            <ul className="divide-y divide-border">
              {data.findings.map((f) => (
                <li key={f.id} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-fg">{f.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{f.detail}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">
                      {f.resourceType} · {f.resourceId}
                    </p>
                  </div>
                  <Badge tone={SEVERITY_TONE[f.severity]}>{f.severity}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Network exposure</CardTitle>
          <CardDescription>Security-group ingress and egress rules read from the connected account.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.securityGroups.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No security groups were readable in this region.</p>
          ) : (
            <div className="space-y-4">
              {data.securityGroups.map((sg) => (
                <div key={sg.id} className="rounded-md border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-fg">{sg.name ?? sg.id}</p>
                    <Badge tone="neutral">{sg.id}</Badge>
                  </div>
                  {sg.description && <p className="mt-0.5 text-xs text-muted">{sg.description}</p>}
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Inbound</p>
                      <div className="mt-1">
                        <RuleList rules={sg.ingress} direction="in" />
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Outbound</p>
                      <div className="mt-1">
                        <RuleList rules={sg.egress} direction="out" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4" /> RDS posture
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.rds.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted">No RDS instances found.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {data.rds.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="font-mono text-xs text-fg">{d.id}</span>
                    <span className="flex flex-wrap gap-1.5">
                      <Badge tone={d.publiclyAccessible ? 'danger' : d.publiclyAccessible === null ? 'neutral' : 'success'}>
                        {d.publiclyAccessible === null ? 'public: unknown' : d.publiclyAccessible ? 'public' : 'private'}
                      </Badge>
                      <Badge tone={d.storageEncrypted === false ? 'danger' : d.storageEncrypted === null ? 'neutral' : 'success'}>
                        {d.storageEncrypted === null ? 'encryption: unknown' : d.storageEncrypted ? 'encrypted' : 'unencrypted'}
                      </Badge>
                      <Badge tone={d.multiAz === false ? 'warning' : d.multiAz === null ? 'neutral' : 'success'}>
                        {d.multiAz === null ? 'multi-AZ: unknown' : d.multiAz ? 'multi-AZ' : 'single-AZ'}
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Boxes className="h-4 w-4" /> S3 public access block
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.s3.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted">
                No S3 buckets returned (the role may lack s3:ListAllMyBuckets / s3:GetBucketPublicAccessBlock).
              </p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {data.s3.map((b) => {
                  const pab = b.publicAccessBlock;
                  const blocked = pab && pab.blockPublicAcls && pab.blockPublicPolicy && pab.ignorePublicAcls && pab.restrictPublicBuckets;
                  return (
                    <li key={b.name} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <span className="truncate font-mono text-xs text-fg">{b.name}</span>
                      <Badge tone={b.publicAccessBlockError ? 'neutral' : blocked ? 'success' : 'warning'}>
                        {b.publicAccessBlockError
                          ? 'access denied'
                          : blocked
                            ? 'fully blocked'
                            : b.publicAccessBlockConfigured
                              ? 'partially blocked'
                              : 'not configured'}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" /> Secrets Manager
            </CardTitle>
            <CardDescription>Metadata only — secret values are never requested or returned.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.secrets.error ? (
              <p className="py-4 text-sm text-muted">
                Not readable with this role: {data.secrets.error.message}
              </p>
            ) : data.secrets.items.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted">No secrets stored in this region.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {data.secrets.items.map((s) => (
                  <li key={s.arn ?? s.name ?? 'secret'} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="truncate text-fg">{s.name ?? '—'}</span>
                    <Badge tone={s.rotationEnabled ? 'success' : 'neutral'}>
                      {s.rotationEnabled ? 'rotation on' : 'rotation off'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-4 w-4" /> Threat detection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Security Hub</span>
              <Badge tone={data.securityHub.status === 'ok' ? 'success' : data.securityHub.status === 'unavailable' ? 'warning' : 'neutral'}>
                {data.securityHub.status === 'ok'
                  ? 'enabled'
                  : data.securityHub.status === 'unavailable'
                    ? 'not enabled / access denied'
                    : 'not connected'}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">GuardDuty</span>
              <Badge tone={data.guardDuty.status === 'ok' && data.guardDuty.enabled ? 'success' : data.guardDuty.status === 'ok' ? 'warning' : data.guardDuty.status === 'unavailable' ? 'warning' : 'neutral'}>
                {data.guardDuty.status === 'ok'
                  ? data.guardDuty.enabled
                    ? 'enabled'
                    : 'disabled'
                  : data.guardDuty.status === 'unavailable'
                    ? 'not enabled / access denied'
                    : 'not connected'}
              </Badge>
            </div>
            {(data.securityHub.error || data.guardDuty.error) && (
              <p className="text-xs text-muted">
                {data.securityHub.error?.message ?? data.guardDuty.error?.message}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function SecurityPage() {
  const navigate = useNavigate();
  const security = useAwsSecurity();

  const data = security.data;
  const loading = security.isLoading;
  const error = security.error as Error | null;
  const connected = data?.source === 'aws';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security"
        description="Network exposure, encryption, secret metadata and threat-detection status read live from your connected AWS account."
        meta={
          connected ? (
            <>
              {data?.region && <span>{data.region}</span>}
              {data?.lastSync && <span>· synced {relativeTime(data.lastSync)}</span>}
              <Badge tone="success" dot>
                Live AWS
              </Badge>
            </>
          ) : undefined
        }
        actions={
          <Button variant="outline" size="sm" onClick={() => security.refetch()} disabled={security.isFetching}>
            <RefreshCw className={security.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        }
      />

      {loading ? (
        <SkeletonBlock />
      ) : error ? (
        <ErrorState title="Could not load security data" description={error.message} onRetry={() => security.refetch()} />
      ) : connected && data ? (
        <ConnectedView data={data} />
      ) : (
        <Card>
          <CardContent>
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Connect AWS to assess security posture"
              description="Security analysis reads the security groups, RDS instances, S3 buckets and secret metadata of a connected account. Connect a read-only AWS account to begin."
              action={{ label: 'Connect AWS', onClick: () => navigate('/connect-aws') }}
            />
          </CardContent>
        </Card>
      )}

      {connected && data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Service read status</CardTitle>
            <CardDescription>
              A failure to read one service does not disconnect the account; each service is reported independently.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {data.services &&
              Object.entries(data.services).map(([name, status]) => (
                <ServicePill key={name} name={name} status={status} />
              ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
