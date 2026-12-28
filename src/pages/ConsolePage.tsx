import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CloudOff,
  Cpu,
  Database,
  Layers,
  Pause,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAwsConnection, useAwsMetrics, useAwsResources } from '@/hooks/useAws';
import { useAppStore } from '@/store/useAppStore';
import { cn, relativeTime } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ErrorState } from '@/components/common/EmptyState';
import { MetricChart, type MetricPoint, type MetricSeriesDef } from '@/components/charts/MetricChart';
import { CHART_COLORS } from '@/components/charts/palette';
import { AnimatedNumber } from '@/components/smoothui/animated-number';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionItem,
} from '@/components/ui/accordion';
import { Tooltip } from '@/components/ui/tooltip';

/** The CloudWatch look-back windows the API supports (minutes). */
const RANGES = [
  { label: '5m', minutes: 5 },
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '1h', minutes: 60 },
  { label: '6h', minutes: 360 },
  { label: '24h', minutes: 1440 },
] as const;

const CPU_SERIES: MetricSeriesDef[] = [{ key: 'cpu', label: 'CPU utilisation', color: CHART_COLORS.accent }];
const NETWORK_SERIES: MetricSeriesDef[] = [
  { key: 'networkIn', label: 'Network in', color: CHART_COLORS.info },
  { key: 'networkOut', label: 'Network out', color: CHART_COLORS.neutral },
];

const POLL_MS = 60_000;

const linkPrimary =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg transition duration-fast hover:brightness-110 focus-ring';
const linkOutline =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-fg transition duration-fast hover:bg-surface-2 focus-ring';

/** First vs last finite value of a series, as a percentage. Honest window delta. */
function windowDelta(series: number[]): number | undefined {
  const clean = series.filter((n) => Number.isFinite(n));
  if (clean.length < 2 || clean[0] === 0) return undefined;
  return ((clean[clean.length - 1] - clean[0]) / clean[0]) * 100;
}

/** Shown when no IAM role is connected yet - a real, actionable empty state. */
function ConnectAwsPrompt() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted"
            aria-hidden
          >
            <CloudOff className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-fg">Connect your AWS account to see live metrics</p>
            <p className="mt-1 max-w-xl text-sm text-muted">
              This console reads CloudWatch, EC2, Auto Scaling, ELB and RDS through a read-only IAM role you create.
              Until a role is connected there is nothing to chart, so no sample data is shown.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Link to="/connect-aws" className={linkPrimary}>
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Connect AWS
          </Link>
          <Link to="/modules" className={linkOutline}>
            <Upload className="h-4 w-4" aria-hidden />
            Upload Terraform files
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ConsolePage() {
  const [windowMinutes, setWindowMinutes] = useState(60);
  const [paused, setPaused] = useState(false);
  const [nowTick, setNowTick] = useState(0);

  const pushRecent = useAppStore((s) => s.pushRecent);
  const connection = useAwsConnection();
  const metrics = useAwsMetrics(windowMinutes);
  const resources = useAwsResources();

  useEffect(() => {
    pushRecent({ path: '/', label: 'Console' });
  }, [pushRecent]);

  // Re-render every 10s so "Updated Xs ago" stays truthful.
  useEffect(() => {
    const id = window.setInterval(() => setNowTick((t) => t + 1), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const connected = connection.data?.status === 'connected';
  const unconnectedPayload = metrics.data?.source === 'unconnected';
  const hasData = connected && !unconnectedPayload;

  // Poll every 60s while polling is on and the tab is visible.
  useEffect(() => {
    if (!hasData || paused) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void metrics.refetch();
        void resources.refetch();
      }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [hasData, paused, metrics, resources]);

  const points = useMemo(() => metrics.data?.points ?? [], [metrics.data]);
  // Never coerce missing measurements to zero: `null` renders as "-"/"No data".
  const snapshot = metrics.data?.snapshot ?? null;
  const counts = resources.data?.counts ?? null;
  const cpuAvg = snapshot?.cpuAverage ?? null;
  const instanceCount = snapshot?.instanceCount ?? null;
  const healthyTargets = snapshot?.healthyTargets ?? null;
  const unhealthyTargets = snapshot?.unhealthyTargets ?? null;
  const totalTargets = snapshot?.totalTargets ?? null;

  const targetTone: 'neutral' | 'success' | 'warning' =
    totalTargets === null || totalTargets === 0 || healthyTargets === null
      ? 'neutral'
      : unhealthyTargets && unhealthyTargets > 0
        ? 'warning'
        : 'success';

  const cpuSpark = useMemo(
    () => points.map((p) => p.cpu).filter((n): n is number => typeof n === 'number' && Number.isFinite(n)),
    [points],
  );
  const cpuDelta = useMemo(() => windowDelta(cpuSpark), [cpuSpark]);

  // Chart-safe points: nulls are preserved as gaps (a missing sample is not 0).
  const chartPoints = useMemo<MetricPoint[]>(
    () =>
      points.map((p) => ({
        t: p.t,
        cpu: p.cpu ?? null,
        networkIn: p.networkIn ?? null,
        networkOut: p.networkOut ?? null,
      })),
    [points],
  );

  const updatedLabel = useMemo(() => {
    // `nowTick` advances every 10s (see the interval above). Reading it here
    // forces the label to recompute so "Updated 12s ago" stays truthful even
    // when the underlying data has not changed.
    void nowTick;
    return metrics.dataUpdatedAt ? relativeTime(new Date(metrics.dataUpdatedAt).toISOString()) : 'never';
  }, [metrics.dataUpdatedAt, nowTick]);

  const tiers = useMemo(() => {
    const list = resources.data?.resources ?? [];
    const elb = list.filter((r) => r.type === 'elb');
    const rds = list.filter((r) => r.type === 'rds');
    const elbActive = elb.filter((r) => r.state === 'active').length;
    const rdsAvailable = rds.filter((r) => r.state === 'available').length;
    return [
      {
        id: 'presentation',
        name: 'Presentation tier',
        detail: 'CloudFront + S3',
        tone: 'unknown' as const,
        badge: 'Not read',
        note: 'The connected role has no CloudFront/S3 read permission, so this tier is not measured.',
      },
      {
        id: 'application',
        name: 'Application tier',
        detail: 'Elastic Load Balancing + Auto Scaling',
        tone: elb.length === 0 ? ('unknown' as const) : elbActive === elb.length ? ('healthy' as const) : ('degraded' as const),
        badge: elb.length === 0 ? 'No data' : elbActive === elb.length ? 'Healthy' : 'Degraded',
        note:
          elb.length === 0
            ? 'No load balancers found in this region.'
            : `${elbActive}/${elb.length} load balancer(s) active · ${instanceCount ?? '-'} instance(s) running.`,
      },
      {
        id: 'data',
        name: 'Data tier',
        detail: 'Amazon RDS',
        tone: rds.length === 0 ? ('unknown' as const) : rdsAvailable === rds.length ? ('healthy' as const) : ('degraded' as const),
        badge: rds.length === 0 ? 'No data' : rdsAvailable === rds.length ? 'Healthy' : 'Degraded',
        note:
          rds.length === 0
            ? 'No RDS instances found in this region.'
            : `${rdsAvailable}/${rds.length} database(s) available.`,
      },
    ];
  }, [resources.data, instanceCount]);

  const overall = useMemo(() => {
    if (tiers.some((t) => t.tone === 'degraded')) return { tone: 'warning' as const, label: 'Degradation detected' };
    if (tiers.some((t) => t.tone === 'healthy')) return { tone: 'success' as const, label: 'All measured tiers healthy' };
    return { tone: 'neutral' as const, label: 'No tier data yet' };
  }, [tiers]);

  const toneBadge = (tone: 'healthy' | 'degraded' | 'unknown') =>
    tone === 'healthy' ? 'success' : tone === 'degraded' ? 'warning' : 'neutral';

  // --- loading / error / empty gates ---------------------------------------

  if (connection.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (connection.isError) {
    return (
      <ErrorState
        title="Couldn’t read your connection"
        description="The console could not reach the API to check your AWS connection. Check your network and try again."
        onRetry={() => connection.refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Console"
        description="Live EC2 CPU and network from CloudWatch, plus your real load balancers, Auto Scaling groups and RDS instances."
        meta={
          hasData ? (
            <>
              <span>Updated {updatedLabel}</span>
              {metrics.data?.region && <span>· {metrics.data.region}</span>}
              <Badge tone={overall.tone} dot>
                {overall.label}
              </Badge>
            </>
          ) : (
            <span>Not connected</span>
          )
        }
        actions={
          hasData ? (
            <>
              <Tooltip content={paused ? 'Resume live updates' : 'Pause live updates'}>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-pressed={paused}
                  aria-label={paused ? 'Resume live updates' : 'Pause live updates'}
                  className="tap-target inline-flex items-center justify-center rounded-md border border-border text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring"
                >
                  {paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
                </button>
              </Tooltip>
              <Tooltip content="Fetch the latest CloudWatch metrics and resources now">
                <button
                  type="button"
                  onClick={() => {
                    void metrics.refetch();
                    void resources.refetch();
                  }}
                  disabled={metrics.isFetching}
                  aria-label="Refresh metrics"
                  className="tap-target inline-flex items-center justify-center rounded-md border border-border text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring disabled:opacity-50"
                >
                  <RefreshCw className={cn('h-4 w-4', metrics.isFetching && 'animate-spin')} aria-hidden />
                </button>
              </Tooltip>
            </>
          ) : null
        }
      />

      <details className="text-sm text-muted">
        <summary className="w-fit cursor-pointer rounded-sm transition duration-fast hover:text-fg focus-ring">
          About this view
        </summary>
        <p className="mt-2 max-w-2xl">
          Metrics come from CloudWatch <code className="font-mono text-xs">GetMetricData</code> for every running EC2
          instance in the connected region. The presentation tier (CloudFront + S3) is listed but not measured, because
          the read-only role covers compute, load balancing and RDS only.
        </p>
      </details>

      {!hasData ? (
        <ConnectAwsPrompt />
      ) : metrics.isError ? (
        <ErrorState
          title="Couldn’t load metrics"
          description="The metrics API did not respond. Check that the connected role still has read access, then retry."
          onRetry={() => metrics.refetch()}
        />
      ) : (
        <>
          {/* Full-width, horizontally scrollable range control with edge fade. */}
          <div
            className="scroll-fade-x -mx-1 overflow-x-auto px-1 pb-1 no-scrollbar"
            role="group"
            aria-label="Metrics time range"
          >
            <div className="flex w-max gap-1 rounded-md border border-border bg-surface-2 p-1">
              {RANGES.map((option) => {
                const active = option.minutes === windowMinutes;
                return (
                  <Tooltip key={option.label} content={`CloudWatch look-back: last ${option.label}`}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setWindowMinutes(option.minutes)}
                      className={cn(
                        'snap-start rounded-sm px-3 py-1.5 text-xs font-medium transition duration-fast focus-ring',
                        active ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg',
                      )}
                    >
                      {option.label}
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          {/* Health - full width, aligned to the grid, expands in place. */}
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle>Architecture health</CardTitle>
                <CardDescription>Status per tier, derived from the resources the role can read.</CardDescription>
              </div>
              <Badge tone={overall.tone} dot>
                {overall.label}
              </Badge>
            </CardHeader>
            <CardContent>
              <Accordion allowMultiple={false}>
                {tiers.map((tier) => (
                  <AccordionItem
                    key={tier.id}
                    id={tier.id}
                    icon={<Layers className="h-4 w-4" />}
                    title={tier.name}
                    subtitle={tier.detail}
                    meta={<Badge tone={toneBadge(tier.tone)}>{tier.badge}</Badge>}
                  >
                    {tier.note}
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          {/* KPI grid: 2 columns (1 under 340px), 4+ visible above the fold. */}
          <div className="grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label="CPU average"
              value={cpuAvg != null ? <AnimatedNumber value={cpuAvg} decimals={1} /> : '-'}
              unit={cpuAvg != null ? '%' : undefined}
              icon={<Cpu className="h-4 w-4" />}
              tone={cpuAvg != null && cpuAvg > 80 ? 'warning' : 'brand'}
              loading={metrics.isLoading}
              delta={cpuDelta}
              invertDelta
              sparkline={cpuSpark}
              hint="across window"
            />
            <StatCard
              label="Running instances"
              value={instanceCount != null ? <AnimatedNumber value={instanceCount} /> : '-'}
              icon={<Server className="h-4 w-4" />}
              tone="neutral"
              loading={metrics.isLoading}
            />
            <StatCard
              label="Healthy targets"
              value={healthyTargets != null ? <AnimatedNumber value={healthyTargets} /> : '-'}
              icon={<ShieldCheck className="h-4 w-4" />}
              tone={targetTone}
              loading={metrics.isLoading}
              hint={totalTargets != null ? `of ${totalTargets}` : 'target health unknown'}
            />
            <StatCard
              label="EC2 instances"
              value={counts?.ec2 != null ? <AnimatedNumber value={counts.ec2} /> : '-'}
              icon={<Server className="h-4 w-4" />}
              tone="neutral"
              loading={resources.isLoading}
            />
            <StatCard
              label="Load balancers"
              value={counts?.elb != null ? <AnimatedNumber value={counts.elb} /> : '-'}
              icon={<Activity className="h-4 w-4" />}
              tone="neutral"
              loading={resources.isLoading}
            />
            <StatCard
              label="RDS databases"
              value={counts?.rds != null ? <AnimatedNumber value={counts.rds} /> : '-'}
              icon={<Database className="h-4 w-4" />}
              tone="neutral"
              loading={resources.isLoading}
            />
          </div>

          {/* Charts - min height 140px, real axes, legend toggles, min/max/current. */}
          <div className="grid gap-4 lg:grid-cols-2">
            <MetricChart
              title="CPU utilisation"
              unit="%"
              data={chartPoints}
              series={CPU_SERIES}
              type="area"
              height={180}
              loading={metrics.isLoading}
              paused={paused}
            />
            <MetricChart
              title="Network throughput"
              unit="bytes"
              data={chartPoints}
              series={NETWORK_SERIES}
              type="line"
              height={180}
              loading={metrics.isLoading}
              paused={paused}
            />
          </div>

          {/* Real resources read from the connected account. */}
          <Card>
            <CardHeader>
              <CardTitle>Resources in {metrics.data?.region ?? 'this region'}</CardTitle>
              <CardDescription>
                Read live from EC2, Auto Scaling, Elastic Load Balancing and RDS. Counts: {counts?.ec2 ?? '-'} EC2 ·{' '}
                {counts?.asg ?? '-'} ASG · {counts?.elb ?? '-'} ELB · {counts?.rds ?? '-'} RDS.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {resources.isLoading ? (
                <Skeleton className="h-40 w-full" />
              ) : resources.isError ? (
                <ErrorState
                  title="Couldn’t load resources"
                  description="The resources API did not respond. Retry, or check the role’s read permissions."
                  onRetry={() => resources.refetch()}
                />
              ) : (resources.data?.resources.length ?? 0) === 0 ? (
                <p className="py-6 text-center text-sm text-muted">
                  The connected role can read metrics but returned no EC2, ELB or RDS resources in this region.
                </p>
              ) : (
                <div className="scroll-x -mx-5 px-5">
                  <table className="w-full min-w-[36rem] border-collapse text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wide text-muted">
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">
                          Type
                        </th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">
                          Name
                        </th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">
                          State
                        </th>
                        <th scope="col" className="border-b border-border py-2 font-medium">
                          Detail
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {resources.data?.resources.slice(0, 50).map((r) => (
                        <tr key={`${r.type}:${r.id}`} className="border-b border-border/60 last:border-0">
                          <td className="py-2 pr-3">
                            <Badge tone="neutral">{r.type.toUpperCase()}</Badge>
                          </td>
                          <td className="max-w-[16rem] truncate py-2 pr-3 font-mono text-xs text-fg" title={r.name}>
                            {r.name}
                          </td>
                          <td className="py-2 pr-3 text-muted">{r.state}</td>
                          <td className="py-2 text-muted">{r.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {(resources.data?.resources.length ?? 0) > 50 && (
                    <p className="pt-2 text-xs text-muted">
                      Showing the first 50 of {resources.data?.resources.length} resources.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
