import { useEffect } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BadgeDollarSign, Coins, Download, LayoutGrid, RefreshCw, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { StatCard } from '@/components/common/StatCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip as UiTooltip } from '@/components/ui/tooltip';
import { AXIS_TICK, CHART_COLORS, GRID_STROKE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from '@/components/charts/palette';
import { useAwsCost } from '@/hooks/useAws';
import { cn, downloadFile, formatCurrency, toCsv } from '@/lib/utils';

const DESCRIPTION =
  'Actual spend for the connected AWS account, read live from Cost Explorer (ce:GetCostAndUsage).';

/** Services beyond the top 8 stay out of the chart but remain in the table. */
const CHART_LIMIT = 8;

export default function CostExplorerPage() {
  const cost = useAwsCost();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Cost Explorer · Three-Tier Console';
  }, []);

  if (cost.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Cost Explorer"
          description={DESCRIPTION}
          actions={
            <Button variant="outline" size="md" disabled>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[104px] w-full" />
          ))}
        </div>
        <Skeleton className="h-[340px] w-full" />
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }

  if (cost.isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Cost Explorer"
          description={DESCRIPTION}
          actions={
            <Button variant="outline" size="md" onClick={() => cost.refetch()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          }
        />
        <Card>
          <CardContent>
            <ErrorState
              title="Couldn’t load cost data"
              description="The Cost Explorer API did not respond. Check that the connected role still has ce:GetCostAndUsage permission, then retry."
              onRetry={() => cost.refetch()}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const data = cost.data;

  if (!data || data.source === 'unconnected' || data.byService.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Cost Explorer"
          description={DESCRIPTION}
          meta={<span>Not connected</span>}
          actions={
            <Button variant="outline" size="md" onClick={() => cost.refetch()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          }
        />
        <Card>
          <CardContent>
            <EmptyState
              icon={<Coins className="h-6 w-6" />}
              title="Connect AWS to see real cost"
              description="Cost Explorer figures come from the read-only role you connect to this account. Nothing is estimated here until a role is linked."
              action={{ label: 'Connect AWS', onClick: () => navigate('/connect-aws') }}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Real values only — no deltas, forecasts or projections are derived.
  const { total, currency, periodStart, periodEnd, label } = data;
  const services = [...data.byService].sort((a, b) => b.amount - a.amount);
  const chartData = services.slice(0, CHART_LIMIT);
  const restCount = services.length - chartData.length;
  const top = services[0];
  const averagePerService = total != null ? total / services.length : null;

  function exportCsv() {
    downloadFile(
      'cost-explorer.csv',
      toCsv(services.map((s) => ({ service: s.service, amount: s.amount }))),
      'text/csv',
    );
    toast.success('Downloaded cost-explorer.csv');
  }

  function exportJson() {
    downloadFile(
      'cost-explorer.json',
      JSON.stringify(
        {
          total,
          currency,
          periodStart,
          periodEnd,
          byService: services,
        },
        null,
        2,
      ),
    );
    toast.success('Downloaded cost-explorer.json');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cost Explorer"
        description={DESCRIPTION}
        meta={
          <>
            <span>
              {periodStart} → {periodEnd}
            </span>
            <span>· {currency}</span>
            <Badge tone="brand" dot>
              {label}
            </Badge>
          </>
        }
        actions={
          <Button variant="outline" size="md" onClick={() => cost.refetch()} disabled={cost.isFetching}>
            <RefreshCw className={cn('h-4 w-4', cost.isFetching && 'animate-spin')} /> Refresh
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Spend (period)"
          value={total != null ? formatCurrency(total) : '—'}
          unit={currency ?? undefined}
          icon={<Coins className="h-4 w-4" />}
          tone="brand"
          hint={total != null ? `${periodStart} → ${periodEnd}` : 'No cost data returned for this period'}
        />
        <StatCard
          label="Top service"
          value={top.service}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="neutral"
          hint={formatCurrency(top.amount)}
        />
        <StatCard
          label="Services tracked"
          value={services.length}
          icon={<LayoutGrid className="h-4 w-4" />}
          tone="neutral"
          hint="billed in this period"
        />
        <StatCard
          label="Average per service"
          value={averagePerService != null ? formatCurrency(averagePerService) : '—'}
          icon={<BadgeDollarSign className="h-4 w-4" />}
          tone="neutral"
          hint={averagePerService != null ? 'total ÷ services' : 'No cost data'}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cost by service</CardTitle>
          <CardDescription>
            Actual spend per AWS service for {periodStart} → {periodEnd}.
            {restCount > 0
              ? ` Top ${chartData.length} shown; the other ${restCount} are listed in the table below.`
              : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 12, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="service"
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  height={72}
                  angle={-35}
                  textAnchor="end"
                  tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
                />
                <YAxis
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                  tickFormatter={(v) => formatCurrency(Number(v))}
                />
                <RechartsTooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  cursor={{ fill: GRID_STROKE }}
                  formatter={(v) => [formatCurrency(Number(v)), 'Spend']}
                />
                <Bar
                  dataKey="amount"
                  fill={CHART_COLORS.accent}
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>All services</CardTitle>
            <CardDescription>
              Every service billed in this period, largest first.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <UiTooltip content="Download every service and amount as CSV">
              <Button variant="outline" size="md" onClick={exportCsv}>
                <Download className="h-4 w-4" /> CSV
              </Button>
            </UiTooltip>
            <UiTooltip content="Download the full breakdown as JSON">
              <Button variant="outline" size="md" onClick={exportJson}>
                <Download className="h-4 w-4" /> JSON
              </Button>
            </UiTooltip>
          </div>
        </CardHeader>
        <CardContent>
          <div className="scroll-x">
            <table className="w-full min-w-[16rem] border-collapse text-sm">
              <caption className="sr-only">Cost by AWS service</caption>
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="border-b border-border py-2 pr-3 font-medium">
                    Service
                  </th>
                  <th scope="col" className="border-b border-border py-2 text-right font-medium">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s.service} className="border-b border-border/60 last:border-0">
                    <td className="py-2.5 pr-3 font-medium text-fg">{s.service}</td>
                    <td className="py-2.5 text-right tabular-nums text-fg">{formatCurrency(s.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
