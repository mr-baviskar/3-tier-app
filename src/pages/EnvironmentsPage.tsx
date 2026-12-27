import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layers } from 'lucide-react';
import { api } from '@/lib/api';
import { useAwsConnection } from '@/hooks/useAws';
import { useAppStore } from '@/store/useAppStore';
import { cn, formatCurrency } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { EnvCompare } from '@/components/environments/EnvCompare';
import { CostCalculator } from '@/components/environments/CostCalculator';

export default function EnvironmentsPage() {
  const pushRecent = useAppStore((s) => s.pushRecent);
  const [selectedIds, setSelectedIds] = useState<string[]>(['dev', 'prod']);
  const connection = useAwsConnection();
  const connected = connection.data?.status === 'connected';

  useEffect(() => {
    pushRecent({ path: '/environments', label: 'Environments' });
  }, [pushRecent]);

  const query = useQuery({ queryKey: ['environments'], queryFn: api.environments });
  const environments = query.data?.environments ?? [];

  const toggle = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Multi-Environment Dashboard"
        description="Compare the committed Terraform configuration for dev, staging and production, and estimate the monthly cost of any change. Values reflect the repository's Terraform variables, not live deployments."
        badge={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">dev • staging • prod</Badge>
            <Badge tone="neutral" dot>
              Terraform Configuration
            </Badge>
          </span>
        }
      />

      {query.isError ? (
        <ErrorState
          title="Couldn’t load environments"
          description="The environments API did not respond."
          onRetry={() => query.refetch()}
        />
      ) : query.isLoading ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
          <Skeleton className="h-80" />
          <Skeleton className="h-96" />
        </>
      ) : environments.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="No environments found"
          description="The catalogue did not return any environments."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {environments.map((env) => {
              const active = selectedIds.includes(env.id);
              return (
                <Card
                  key={env.id}
                  className={cn('p-4 transition duration-base', active ? 'border-brand/50 shadow-card' : 'hover:shadow-pop')}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-md bg-brand/10 font-mono text-xs font-semibold text-brand">
                        {env.avatar}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-fg">{env.label}</p>
                        <Tooltip content="AWS region configured for this environment">
                          <p className="font-mono text-xs text-muted">{env.region}</p>
                        </Tooltip>
                      </div>
                    </div>
                    {active && (
                      <Tooltip content="This environment is included in the comparison below">
                        <span>
                          <Badge tone="brand">In compare</Badge>
                        </span>
                      </Tooltip>
                    )}
                  </div>

                  <Tooltip content="Estimated monthly list-price cost for this environment — not an actual AWS bill">
                    <p className="mt-3 text-2xl font-semibold tabular-nums text-fg">
                      {formatCurrency(env.params.monthlyCost)}
                      <span className="text-xs font-normal text-muted"> /mo</span>
                    </p>
                  </Tooltip>

                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    <dt className="text-muted">Availability zones</dt>
                    <dd className="text-right font-mono text-fg">{env.params.azs}</dd>
                    <dt className="text-muted">Instance type</dt>
                    <dd className="text-right font-mono text-fg">{env.params.instanceType}</dd>
                    <dt className="text-muted">RDS class</dt>
                    <dd className="text-right font-mono text-fg">{env.params.rdsClass}</dd>
                    <dt className="text-muted">Multi-AZ</dt>
                    <dd className="text-right font-mono text-fg">{env.params.rdsMultiAz ? 'yes' : 'no'}</dd>
                    <dt className="text-muted">Source</dt>
                    <dd className="text-right font-mono text-fg">Terraform</dd>
                    <dt className="text-muted">Deployment</dt>
                    <dd className="text-right">
                      <Tooltip
                        content={
                          connected
                            ? 'Deployment cannot be proven: this console reads committed Terraform configuration, not Terraform state, and cannot map live resources to this environment with confidence.'
                            : 'Connect a read-only AWS role to attempt deployment verification.'
                        }
                      >
                        <span>
                          <Badge tone={connected ? 'neutral' : 'warning'}>
                            {connected ? 'Status unavailable' : 'Unverified'}
                          </Badge>
                        </span>
                      </Tooltip>
                    </dd>
                  </dl>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardContent className="text-xs text-muted">
              <span className="font-medium text-fg">Configured vs. deployed:</span> the cards above describe the{' '}
              <span className="font-medium text-fg">committed Terraform configuration</span> for each environment. No
              environment is shown as deployed unless that can be independently proven — this console does not read
              Terraform state (which can contain secrets), so deployment status is reported honestly as unverified or
              unavailable.
            </CardContent>
          </Card>

          <EnvCompare environments={environments} selectedIds={selectedIds} onToggle={toggle} />

          <CostCalculator environments={environments} selectedIds={selectedIds} />
        </>
      )}
    </div>
  );
}
