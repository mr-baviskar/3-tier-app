import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calculator, Info } from 'lucide-react';
import { api, type CostInput, type Environment } from '@/lib/api';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { ErrorState } from '@/components/common/EmptyState';

export interface CostCalculatorProps {
  environments?: Environment[];
  selectedIds?: string[];
  className?: string;
}

const INSTANCE_TYPES = ['t3.micro', 't3.small', 't3.medium', 'c6i.large', 'c6i.xlarge', 'm6i.large'];
const RDS_CLASSES = [
  'db.t4g.micro',
  'db.t4g.small',
  'db.t4g.medium',
  'db.r6g.large',
  'db.r6g.xlarge',
  'db.r6g.2xlarge',
];

const DEFAULT_INPUT: CostInput = {
  environment: 'dev',
  instanceType: 't3.small',
  asgSize: 2,
  natCount: 1,
  rdsClass: 'db.t4g.small',
  multiAz: false,
  storageGb: 30,
  backupRetentionDays: 7,
  monthlyRequestsM: 10,
  trafficGb: 100,
};

const SELECT_CLASS =
  'h-9 w-full rounded-md border border-border bg-surface px-2 font-mono text-xs text-fg focus-ring';

function SliderRow({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className="font-mono text-xs text-fg">
          {formatNumber(value)}
          {suffix}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={1}
        aria-label={label}
        onValueChange={(next) => onChange(next[0] ?? min)}
      />
    </div>
  );
}

function SelectRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-2 block">
      <span className="text-xs font-medium text-muted">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={SELECT_CLASS}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface-2/50 p-4">
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">{title}</p>
      {children}
    </div>
  );
}

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/** Interactive monthly cost calculator backed by the /api/cost-estimate model. */
export function CostCalculator({ environments = [], selectedIds = [], className }: CostCalculatorProps) {
  const [input, setInput] = useState<CostInput>(DEFAULT_INPUT);
  const debounced = useDebounced(input, 300);

  const estimate = useQuery({
    queryKey: ['cost-estimate', debounced],
    queryFn: () => api.costEstimate(debounced),
    placeholderData: (previous) => previous,
  });

  const prefillSources = useMemo(
    () => environments.filter((env) => selectedIds.includes(env.id)),
    [environments, selectedIds],
  );

  function set<K extends keyof CostInput>(key: K, value: CostInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  function applyPrefill(env: Environment) {
    setInput((prev) => ({
      ...prev,
      environment: env.id,
      instanceType: env.params.instanceType,
      asgSize: env.params.asgDesired,
      natCount: env.params.natGateways,
      rdsClass: env.params.rdsClass,
      multiAz: env.params.rdsMultiAz,
      storageGb: env.params.rdsStorageGb,
      backupRetentionDays: env.params.backupRetentionDays,
    }));
  }

  const data = estimate.data;
  const lineItems = data?.lineItems ?? [];
  const maxAmount = Math.max(1, ...lineItems.map((item) => item.amount));

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div className="space-y-1">
          <CardTitle>Cost calculator</CardTitle>
          <CardDescription>
            Interactive monthly estimate for the three-tier stack — list prices, not a quote.
          </CardDescription>
        </div>
        <Calculator className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden />
      </CardHeader>

      <CardContent>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-5">
            {prefillSources.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">Prefill from environment:</span>
                {prefillSources.map((env) => (
                  <Tooltip key={env.id} content={`Prefill the inputs from ${env.label}`}>
                    <Button variant="outline" size="sm" onClick={() => applyPrefill(env)}>
                      {env.avatar}
                    </Button>
                  </Tooltip>
                ))}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <SelectRow
                label="Instance type"
                value={input.instanceType}
                options={INSTANCE_TYPES}
                onChange={(value) => set('instanceType', value)}
              />
              <SelectRow
                label="RDS class"
                value={input.rdsClass}
                options={RDS_CLASSES}
                onChange={(value) => set('rdsClass', value)}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-surface-2/50 px-3 py-2">
              <div>
                <p className="text-xs font-medium text-fg">RDS Multi-AZ</p>
                <p className="text-[11px] text-muted">Synchronous standby in a second AZ</p>
              </div>
              <Switch
                checked={input.multiAz}
                onCheckedChange={(value) => set('multiAz', value)}
                aria-label="RDS Multi-AZ"
              />
            </div>

            <div className="space-y-4">
              <SliderRow
                label="ASG size (instances)"
                value={input.asgSize}
                min={1}
                max={12}
                onChange={(value) => set('asgSize', value)}
              />
              <SliderRow
                label="NAT gateways"
                value={input.natCount}
                min={0}
                max={3}
                onChange={(value) => set('natCount', value)}
              />
              <SliderRow
                label="RDS storage"
                value={input.storageGb}
                min={5}
                max={500}
                suffix=" GB"
                onChange={(value) => set('storageGb', value)}
              />
              <SliderRow
                label="Monthly traffic"
                value={input.trafficGb}
                min={0}
                max={2000}
                suffix=" GB"
                onChange={(value) => set('trafficGb', value)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-surface-2/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs uppercase tracking-wide text-muted">Estimated monthly total</span>
              </div>
              {estimate.isError ? (
                <ErrorState
                  title="Estimate unavailable"
                  description="The cost API did not respond."
                  onRetry={() => estimate.refetch()}
                  className="py-6"
                />
              ) : !data ? (
                <Skeleton className="mt-2 h-10 w-40" />
              ) : (
                <>
                  <Tooltip content="Estimated total across all cost line items">
                    <p className="mt-1 text-3xl font-semibold tabular-nums text-fg" data-testid="cost-total">
                      {formatCurrency(data.monthlyTotal)}
                    </p>
                  </Tooltip>
                  <p className="mt-1 text-xs text-muted">
                    ≈ {formatCurrency(data.annualTotal)} / year · {data.currency} · us-east-1 list prices
                  </p>
                </>
              )}
            </div>

            {!data && !estimate.isError ? (
              <Skeleton className="h-40" />
            ) : data ? (
              <>
                <Panel title="Breakdown">
                  <ul className="space-y-2.5">
                    {lineItems.map((item) => (
                      <li key={item.key}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-muted">{item.label}</span>
                          <span className="font-mono tabular-nums text-fg">{formatCurrency(item.amount)}</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${Math.max(2, (item.amount / maxAmount) * 100)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </Panel>

                <Panel title="Optimisation tips">
                  <ul className="space-y-2">
                    {data.tips.map((tip) => (
                      <li key={tip} className="flex gap-2 text-xs text-muted">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" aria-hidden />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              </>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
