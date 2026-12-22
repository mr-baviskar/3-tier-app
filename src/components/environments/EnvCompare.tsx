import type { Environment } from '@/lib/api';
import { cn, formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CodeBlock } from '@/components/common/CodeBlock';
import { EmptyState } from '@/components/common/EmptyState';
import { Tooltip } from '@/components/ui/tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface EnvCompareProps {
  environments: Environment[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  className?: string;
}

interface ParameterRow {
  label: string;
  get: (env: Environment) => string;
}

const ROWS: ParameterRow[] = [
  { label: 'Availability zones', get: (env) => String(env.params.azs) },
  { label: 'NAT gateways', get: (env) => String(env.params.natGateways) },
  { label: 'Instance type', get: (env) => env.params.instanceType },
  { label: 'ASG min', get: (env) => String(env.params.asgMin) },
  { label: 'ASG desired', get: (env) => String(env.params.asgDesired) },
  { label: 'ASG max', get: (env) => String(env.params.asgMax) },
  { label: 'RDS class', get: (env) => env.params.rdsClass },
  { label: 'RDS Multi-AZ', get: (env) => (env.params.rdsMultiAz ? 'Enabled' : 'Disabled') },
  { label: 'Storage (GB)', get: (env) => String(env.params.rdsStorageGb) },
  { label: 'Backup retention (days)', get: (env) => String(env.params.backupRetentionDays) },
  { label: 'Deletion protection', get: (env) => (env.params.deletionProtection ? 'Enabled' : 'Disabled') },
  { label: 'Monthly cost', get: (env) => formatCurrency(env.params.monthlyCost) },
];

/** Side-by-side comparison of environment parameters with differing values emphasised. */
export function EnvCompare({ environments, selectedIds, onToggle, className }: EnvCompareProps) {
  const selected = environments.filter((env) => selectedIds.includes(env.id));

  return (
    <Card className={className}>
      <CardHeader className="gap-3">
        <div className="space-y-1">
          <CardTitle>Compare environments</CardTitle>
          <CardDescription>
            Rows whose values differ across the selected environments are highlighted in brand colour.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Environments to compare">
          {environments.map((env) => {
            const active = selectedIds.includes(env.id);
            return (
              <Tooltip
                key={env.id}
                content={active ? `Remove ${env.label} from the comparison` : `Add ${env.label} to the comparison`}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggle(env.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition duration-fast focus-ring',
                    active
                      ? 'border-brand bg-brand/10 text-brand'
                      : 'border-border bg-surface-2 text-muted hover:text-fg',
                  )}
                >
                  <span className="font-mono">{env.avatar}</span>
                  {env.label}
                </button>
              </Tooltip>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {selected.length === 0 ? (
          <EmptyState title="Nothing to compare" description="Select at least one environment above to compare its parameters." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="border-b border-border px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted">
                      Parameter
                    </th>
                    {selected.map((env) => (
                      <th
                        key={env.id}
                        className="border-b border-border px-3 py-2 text-left text-xs font-medium text-fg"
                      >
                        <span className="font-mono text-muted">{env.avatar}</span> {env.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row) => {
                    const values = selected.map(row.get);
                    const differs = new Set(values).size > 1;
                    return (
                      <tr key={row.label} className={cn('border-b border-border/60', differs && 'bg-brand/5')}>
                        <td className={cn('px-3 py-2 text-xs', differs ? 'font-medium text-fg' : 'text-muted')}>
                          {row.label}
                        </td>
                        {selected.map((env, index) => (
                          <td
                            key={env.id}
                            className={cn(
                              'px-3 py-2 font-mono text-xs tabular-nums',
                              differs ? 'font-medium text-brand' : 'text-muted',
                            )}
                          >
                            {values[index]}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-brand/20 ring-1 ring-brand/40" aria-hidden />
                Differs between environments
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-surface-2 ring-1 ring-border" aria-hidden />
                Identical
              </span>
            </div>

            <Tabs key={selected.map((env) => env.id).join(',')} defaultValue={selected[0].id}>
              <TabsList>
                {selected.map((env) => (
                  <TabsTrigger key={env.id} value={env.id}>
                    {env.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {selected.map((env) => (
                <TabsContent key={env.id} value={env.id}>
                  <CodeBlock code={env.tfvars} lang="hcl" filename="terraform.tfvars" />
                </TabsContent>
              ))}
            </Tabs>
          </>
        )}
      </CardContent>
    </Card>
  );
}
