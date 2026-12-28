import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Cloud,
  Cpu,
  DollarSign,
  Network,
  PlugZap,
  RefreshCw,
  Server,
  TrendingUp,
  Unplug,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable, type Column } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip as UiTooltip } from '@/components/ui/tooltip';
import { AnimatedNumber } from '@/components/smoothui/animated-number';
import { StatusIsland } from '@/components/smoothui/status-island';
import { AXIS_TICK, CHART_COLORS, GRID_STROKE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from '@/components/charts/palette';
import { useAwsConnection, useAwsCost, useAwsMetrics, useAwsResources } from '@/hooks/useAws';
import { useAuth } from '@/lib/auth';
import { awsApi, type AwsMetricsSnapshot, type AwsResourcesResponse } from '@/lib/aws';
import { cn, formatCurrency, formatNumber, formatTime, relativeTime } from '@/lib/utils';

type Resource = AwsResourcesResponse['resources'][number];

const RESOURCE_LABEL: Record<Resource['type'], string> = { ec2: 'EC2', asg: 'Auto Scaling', elb: 'Load balancer', rds: 'RDS' };

/** Percentage change between the first and last finite point of a series. */
function pctChange(series: number[]): number | undefined {
  const clean = series.filter((n) => Number.isFinite(n));
  if (clean.length < 2) return undefined;
  const first = clean[0];
  if (!first) return undefined;
  return ((clean[clean.length - 1] - first) / first) * 100;
}

/**
 * Derive an honest health summary. A missing measurement is never treated as
 * "healthy": 0/0 targets renders as "No resources", and a null average CPU is
 * omitted rather than shown as 0%. Only a fully-read, non-empty snapshot can
 * report the green "all healthy" state.
 */
function describeHealth(snapshot: AwsMetricsSnapshot | undefined, connected: boolean) {
  if (!connected) {
    return {
      tone: 'info' as const,
      title: 'AWS account not connected',
      summary: 'Connect a read-only role to measure architecture health.',
    };
  }
  if (!snapshot) {
    return { tone: 'busy' as const, title: 'Loading account health', summary: 'Waiting for the metrics API…' };
  }
  const { instanceCount, cpuAverage, healthyTargets, unhealthyTargets, totalTargets } = snapshot;

  // Nothing readable at all — say so instead of inventing a state.
  if (instanceCount === null && totalTargets === null && cpuAverage === null) {
    return {
      tone: 'info' as const,
      title: 'No measurable data',
      summary: snapshot.metricsError
        ? `CloudWatch could not be read: ${snapshot.metricsError.message}`
        : 'No EC2 instances or load-balancer targets were found in the selected region.',
    };
  }
  // Measured, but the account genuinely hosts nothing to watch.
  if (totalTargets === 0 && (instanceCount === 0 || instanceCount === null)) {
    return {
      tone: 'info' as const,
      title: 'No resources to measure',
      summary: 'No EC2 instances or registered load-balancer targets exist in this region.',
    };
  }
  if (unhealthyTargets !== null && unhealthyTargets > 0) {
    return {
      tone: 'warning' as const,
      title: 'Application tier degraded',
      summary: `${unhealthyTargets} unhealthy of ${totalTargets ?? '—'} target(s)${
        cpuAverage !== null ? ` · CPU ${cpuAverage.toFixed(1)}%` : ''
      }.`,
    };
  }
  if (cpuAverage !== null && cpuAverage > 85) {
    return {
      tone: 'warning' as const,
      title: 'Capacity pressure',
      summary: `Average CPU ${cpuAverage.toFixed(1)}% across the window.`,
    };
  }
  if (healthyTargets !== null && totalTargets !== null && totalTargets > 0 && healthyTargets === totalTargets) {
    return {
      tone: 'healthy' as const,
      title: 'All measured tiers healthy',
      summary: `${healthyTargets}/${totalTargets} targets healthy${
        cpuAverage !== null ? ` · CPU ${cpuAverage.toFixed(1)}%` : ''
      }.`,
    };
  }
  return {
    tone: 'info' as const,
    title: 'Health unknown',
    summary: 'Health could not be determined from the available measurements.',
  };
}

function ConnectCallout() {
  return (
    <Card className="border-warning/30 bg-warning/5">
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-warning/15 text-warning" aria-hidden>
            <Unplug className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-fg">No AWS account connected</p>
            <p className="mt-0.5 text-sm text-muted">
              Connect a read-only AWS account to see live CloudWatch, EC2 and Cost Explorer data. No figures are shown
              until a role is linked.
            </p>
          </div>
        </div>
        <Link
          to="/connect-aws"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg transition duration-fast hover:brightness-110 focus-ring"
        >
          <PlugZap className="h-4 w-4" aria-hidden />
          Connect AWS
        </Link>
      </CardContent>
    </Card>
  );
}

function MetricsChart({
  title,
  points,
  loading,
}: {
  title: string;
  points: { t: string; cpu: number | null; networkIn: number | null; networkOut: number | null }[];
  loading: boolean;
}) {
  const [tab, setTab] = useState('cpu');
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[240px] w-full" />
        </CardContent>
      </Card>
    );
  }

  const sharedAxis = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
      <XAxis
        dataKey="t"
        tickFormatter={(v) => formatTime(String(v)).slice(0, 5)}
        tick={AXIS_TICK}
        tickLine={false}
        axisLine={false}
        minTickGap={28}
      />
      <YAxis
        tick={AXIS_TICK}
        tickLine={false}
        axisLine={false}
        width={48}
        tickFormatter={(v) => formatNumber(Number(v), { notation: 'compact', maximumFractionDigits: 1 })}
      />
      <RechartsTooltip
        contentStyle={TOOLTIP_STYLE}
        labelStyle={TOOLTIP_LABEL_STYLE}
        labelFormatter={(l) => formatTime(String(l))}
        cursor={{ stroke: GRID_STROKE }}
        formatter={(value, name) => [
          value == null ? 'No data' : formatNumber(Number(value), { maximumFractionDigits: 1 }),
          String(name),
        ]}
      />
    </>
  );

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>{title}</CardTitle>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="cpu">CPU</TabsTrigger>
            <TabsTrigger value="network">Network</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {tab === 'cpu' ? (
              <AreaChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="dash-cpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.brand} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={CHART_COLORS.brand} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                {sharedAxis}
                <Area
                  type="monotone"
                  dataKey="cpu"
                  name="CPU %"
                  stroke={CHART_COLORS.brand}
                  fill="url(#dash-cpu)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            ) : (
              <LineChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                {sharedAxis}
                <Line type="monotone" dataKey="networkIn" name="In (B)" stroke={CHART_COLORS.success} strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="networkOut" name="Out (B)" stroke={CHART_COLORS.violet} strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

type InsightTone = 'neutral' | 'success' | 'warning' | 'brand';

interface Insight {
  key: string;
  tone: InsightTone;
  icon: LucideIcon;
  title: string;
  detail: string;
}

const INSIGHT_TONE: Record<InsightTone, string> = {
  neutral: 'bg-surface-2 text-muted',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  brand: 'bg-brand/10 text-brand',
};

/**
 * A short list of facts derived from the values already on the page — a change
 * is never shown unless both ends of the comparison are real samples. When
 * nothing can be measured honestly the panel renders nothing at all.
 */
function InsightsPanel({ insights, loading }: { insights: Insight[]; loading: boolean }) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Operational insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  if (!insights.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Operational insights</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {insights.map((i) => (
            <li key={i.key} className="flex gap-3">
              <span className={cn('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md', INSIGHT_TONE[i.tone])} aria-hidden>
                <i.icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-fg">{i.title}</p>
                <p className="mt-0.5 text-xs text-muted">{i.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const connection = useAwsConnection();
  const metrics = useAwsMetrics();
  const resources = useAwsResources();
  const cost = useAwsCost();

  const connected = connection.data?.status === 'connected';

  const invalidate = () => {
    ['connection', 'metrics', 'resources', 'cost'].forEach((k) =>
      queryClient.invalidateQueries({ queryKey: ['aws', k] }),
    );
  };

  const usageColumns: Column<Resource>[] = useMemo(
    () => [
      { key: 'name', header: 'Resource', cell: (r) => <span className="font-medium text-fg">{r.name}</span> },
      { key: 'type', header: 'Type', cell: (r) => <Badge tone="neutral">{RESOURCE_LABEL[r.type]}</Badge> },
      { key: 'state', header: 'State', cell: (r) => r.state, hideOnMobile: false },
      { key: 'detail', header: 'Detail', cell: (r) => <span className="text-muted">{r.detail}</span> },
    ],
    [],
  );

  const metricsError = metrics.error as Error | null;
  const unconnectedNote = metrics.data?.source === 'unconnected';

  // Do not render zeroed numbers as if they were measurements.
  const snapshot = unconnectedNote ? undefined : metrics.data?.snapshot;

  // Sparkline feeds derived from the same points the chart renders. Nulls are
  // dropped: a sparkline of real samples only, never a zero filler.
  const spark = useMemo(() => {
    const pts = metrics.data?.points ?? [];
    const pick = (key: 'cpu' | 'networkIn' | 'networkOut') =>
      pts.map((p) => p[key]).filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
    return { cpu: pick('cpu'), networkIn: pick('networkIn'), networkOut: pick('networkOut') };
  }, [metrics.data]);

  const health = useMemo(() => describeHealth(snapshot, connected), [snapshot, connected]);

  // ALB target-health summary that never implies health when it was unreadable.
  const targets = useMemo(() => {
    if (!snapshot) return { tone: 'neutral' as const, label: 'no data' };
    const { healthyTargets, totalTargets, unhealthyTargets } = snapshot;
    if (totalTargets === null || healthyTargets === null) return { tone: 'neutral' as const, label: 'health unknown' };
    if (totalTargets === 0) return { tone: 'neutral' as const, label: 'no targets' };
    const tone = unhealthyTargets && unhealthyTargets > 0 ? ('warning' as const) : ('success' as const);
    return { tone, label: `${healthyTargets}/${totalTargets} targets healthy` };
  }, [snapshot]);

  // Facts derived only from the values already on the page. Every comparison
  // requires both ends to be real samples, so nothing is inferred from a gap.
  const insights = useMemo<Insight[]>(() => {
    const items: Insight[] = [];
    const pts = metrics.data?.points ?? [];

    const cpuTrend = pctChange(spark.cpu);
    if (cpuTrend !== undefined) {
      const abs = Math.abs(cpuTrend);
      items.push({
        key: 'cpu-trend',
        tone: abs < 3 ? 'neutral' : cpuTrend > 0 ? 'warning' : 'success',
        icon: TrendingUp,
        title: `CPU ${cpuTrend >= 0 ? 'up' : 'down'} ${abs.toFixed(1)}%`,
        detail: 'Average across this window, first to last sample.',
      });
    }

    const cpuPoints = pts.filter((p) => typeof p.cpu === 'number');
    if (cpuPoints.length >= 2) {
      const peak = cpuPoints.reduce((a, b) => ((b.cpu as number) > (a.cpu as number) ? b : a));
      const value = peak.cpu as number;
      items.push({
        key: 'cpu-peak',
        tone: value > 85 ? 'warning' : 'neutral',
        icon: Cpu,
        title: `Peak CPU ${value.toFixed(1)}%`,
        detail: `Reached at ${formatTime(peak.t)}.`,
      });
    }

    const networkTotals = pts
      .map((p) => [p.networkIn, p.networkOut].filter((n): n is number => typeof n === 'number'))
      .map((vals) => (vals.length ? vals.reduce((s, n) => s + n, 0) : null))
      .filter((n): n is number => n !== null);
    const netTrend = pctChange(networkTotals);
    if (netTrend !== undefined) {
      items.push({
        key: 'network-trend',
        tone: 'neutral',
        icon: Network,
        title: `Network ${netTrend >= 0 ? 'up' : 'down'} ${Math.abs(netTrend).toFixed(1)}%`,
        detail: 'Combined in + out bytes across the window.',
      });
    }

    const monthToDate = cost.data?.monthToDate?.total;
    const prevMonth = cost.data?.previousMonth?.total;
    if (typeof monthToDate === 'number' && typeof prevMonth === 'number' && prevMonth > 0) {
      const chg = ((monthToDate - prevMonth) / prevMonth) * 100;
      items.push({
        key: 'cost',
        tone: chg > 10 ? 'warning' : 'brand',
        icon: DollarSign,
        title: `Spend ${chg >= 0 ? 'up' : 'down'} ${Math.abs(chg).toFixed(1)}%`,
        detail: `${formatCurrency(monthToDate)} so far this month, vs last month.`,
      });
    }

    return items;
  }, [metrics.data, spark.cpu, cost.data]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={user?.fullName ? `Welcome, ${user.fullName.split(' ')[0]}` : 'Dashboard'}
        description="Operations overview for your connected AWS three-tier architecture."
        actions={
          <UiTooltip content="Re-check the connection and reload all data">
            <Button variant="outline" size="sm" onClick={() => invalidate()} aria-label="Refresh data">
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </UiTooltip>
        }
      />

      {!connected && <ConnectCallout />}

      {connected && connection.data && (
        <Card>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-success/15 text-success" aria-hidden>
                <Cloud className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-fg">
                  Connected to AWS account {connection.data.accountId ?? '—'}
                  <Badge tone="success" dot>
                    {connection.data.status}
                  </Badge>
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">{connection.data.roleArn}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {connection.data.region}
                  {connection.data.lastCheckedAt ? ` · checked ${relativeTime(connection.data.lastCheckedAt)}` : ''}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <UiTooltip content="Re-check the AWS connection status now">
                <Button variant="outline" size="sm" onClick={invalidate}>
                  <RefreshCw className="h-4 w-4" />
                  Re-test
                </Button>
              </UiTooltip>
              <DisconnectButton onDone={invalidate} />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-center sm:justify-start">
        <StatusIsland tone={health.tone} title={health.title} summary={health.summary}>
          <ul className="grid gap-1.5">
            <li className="flex items-center justify-between gap-4">
              <span>Application tier · ALB + Auto Scaling</span>
              <Badge tone={targets.tone}>{targets.label}</Badge>
            </li>
            <li className="flex items-center justify-between gap-4">
              <span>Average CPU utilisation</span>
              <span className="tabular-nums text-fg">
                {snapshot?.cpuAverage != null ? `${snapshot.cpuAverage.toFixed(1)} %` : '—'}
              </span>
            </li>
            <li className="flex items-center justify-between gap-4">
              <span>AWS account</span>
              <Badge tone={connected ? 'success' : 'neutral'}>{connected ? 'connected' : 'not connected'}</Badge>
            </li>
          </ul>
        </StatusIsland>
      </div>

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Avg CPU"
          value={snapshot?.cpuAverage != null ? <AnimatedNumber value={snapshot.cpuAverage} decimals={1} /> : '—'}
          unit={snapshot?.cpuAverage != null ? '%' : undefined}
          icon={<Cpu className="h-4 w-4" />}
          tone={snapshot?.cpuAverage != null && snapshot.cpuAverage > 80 ? 'warning' : 'brand'}
          loading={metrics.isLoading}
          delta={pctChange(spark.cpu)}
          invertDelta
          sparkline={spark.cpu}
        />
        <StatCard
          label="Instances"
          value={snapshot?.instanceCount != null ? <AnimatedNumber value={snapshot.instanceCount} decimals={0} /> : '—'}
          icon={<Server className="h-4 w-4" />}
          loading={metrics.isLoading}
          hint={targets.label}
          tone={targets.tone === 'warning' ? 'warning' : 'neutral'}
        />
        <StatCard
          label="Resources"
          value={resources.data ? <AnimatedNumber value={resources.data.resources.length} decimals={0} /> : '—'}
          icon={<Activity className="h-4 w-4" />}
          loading={resources.isLoading}
        />
        <StatCard
          label="Cost (month to date)"
          value={cost.data && cost.data.total != null ? <AnimatedNumber value={cost.data.total} format={formatCurrency} /> : '—'}
          icon={<DollarSign className="h-4 w-4" />}
          loading={cost.isLoading}
        />
      </section>

      <InsightsPanel insights={insights} loading={metrics.isLoading} />

      {metricsError && connected ? (
        <ErrorState
          title="Could not read live metrics"
          description={metricsError.message}
          onRetry={() => invalidate()}
        />
      ) : (
        <MetricsChart
          title="CPU utilisation"
          points={metrics.data?.points ?? []}
          loading={metrics.isLoading}
        />
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <CardTitle>Resources</CardTitle>
          {resources.data && <Badge tone={resources.data.source === 'aws' ? 'success' : 'warning'}>{resources.data.label}</Badge>}
        </CardHeader>
        <CardContent>
          {resources.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : resources.isError ? (
            <ErrorState title="Could not load resources" description={(resources.error as Error).message} onRetry={() => invalidate()} />
          ) : resources.data && resources.data.resources.length > 0 ? (
            <DataTable
              columns={usageColumns}
              rows={resources.data.resources}
              rowKey={(r) => r.id}
              caption="AWS resources"
            />
          ) : (
            <EmptyState icon={<Server className="h-6 w-6" />} title="No resources found" description="This account has no EC2, ASG, ELB or RDS resources in the selected region." />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <CardTitle>Cost by service</CardTitle>
          {cost.data && <Badge tone={cost.data.source === 'aws' ? 'success' : 'warning'}>{cost.data.label}</Badge>}
        </CardHeader>
        <CardContent>
          {cost.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : cost.isError ? (
            <ErrorState title="Could not load cost data" description={(cost.error as Error).message} onRetry={() => invalidate()} />
          ) : (
            <ul className="divide-y divide-border">
              {(cost.data?.byService ?? []).map((row) => (
                <li key={row.service} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="truncate text-muted">{row.service}</span>
                  <span className="shrink-0 font-medium tabular-nums text-fg">{formatCurrency(row.amount)}</span>
                </li>
              ))}
              {cost.data && cost.data.total != null && (
                <li className="flex items-center justify-between gap-4 pt-3 text-sm font-semibold">
                  <span>Total{cost.data.currency ? ` (${cost.data.currency})` : ''}</span>
                  <span className="tabular-nums">{formatCurrency(cost.data.total)}</span>
                </li>
              )}
            </ul>
          )}
        </CardContent>
      </Card>

      {!connected && (
        <p className="text-center text-xs text-muted">
          Ready for live data?{' '}
          <Link to="/connect-aws" className="font-medium text-brand hover:underline focus-ring">
            Connect your AWS account
          </Link>{' '}
          — no access keys, read-only, revocable.
        </p>
      )}
    </div>
  );
}

function DisconnectButton({ onDone }: { onDone: () => void }) {
  const { getAccessToken } = useAuth();
  const [busy, setBusy] = useState(false);

  async function onClick() {
    setBusy(true);
    try {
      await awsApi.disconnect(await getAccessToken());
      toast.success('AWS account disconnected');
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Disconnect failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <UiTooltip content="Disconnect AWS and revoke the read-only role">
      <Button variant="ghost" size="sm" className="text-danger hover:text-danger" onClick={onClick} disabled={busy} aria-label="Disconnect">
        <Unplug className="h-4 w-4" />
        <span className="hidden sm:inline">Disconnect</span>
      </Button>
    </UiTooltip>
  );
}
