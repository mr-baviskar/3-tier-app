import { ArrowRight, GitBranch, Star } from 'lucide-react';
import type { Module } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { CodeBlock } from '@/components/common/CodeBlock';

export interface ModuleDetailProps {
  module: Module;
  onSelectModule: (name: string) => void;
  className?: string;
}

function ChipList({ label, items, tone }: { label: string; items: string[]; tone: 'neutral' | 'brand' }) {
  return (
    <div>
      <p className="mb-2 font-mono text-xs text-muted">{label}</p>
      {items.length ? (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item}
              className={cn(
                'rounded-sm border px-2 py-0.5 font-mono text-xs',
                tone === 'brand' ? 'border-info/30 bg-info/10 text-info' : 'border-border bg-surface-2 text-fg',
              )}
            >
              {item}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted">None</p>
      )}
    </div>
  );
}

/** Detail view for a selected module: I/O, dependencies, mini-graph and HCL. */
export function ModuleDetail({ module, onSelectModule, className }: ModuleDetailProps) {
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const isFavorite = favorites.includes(module.name);

  return (
    <div className={cn('space-y-4', className)}>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-lg">{module.title}</CardTitle>
                <Badge tone="brand">{module.category}</Badge>
              </div>
              <p className="font-mono text-xs text-muted">{module.name}</p>
            </div>
            <Tooltip content={isFavorite ? 'Remove from favourites' : 'Add to favourites'}>
              <button
                type="button"
                aria-label={isFavorite ? `Remove ${module.title} from favourites` : `Add ${module.title} to favourites`}
                aria-pressed={isFavorite}
                onClick={() => toggleFavorite(module.name)}
                className={cn(
                  'shrink-0 rounded-md border p-1.5 transition duration-fast focus-ring',
                  isFavorite
                    ? 'border-warning/30 bg-warning/10 text-warning'
                    : 'border-border text-muted hover:text-fg',
                )}
              >
                <Star className={cn('h-4 w-4', isFavorite && 'fill-current')} aria-hidden />
              </button>
            </Tooltip>
          </div>
          <p className="text-sm text-muted">{module.description}</p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <ChipList label="// inputs" items={module.inputs} tone="neutral" />
            <ChipList label="// outputs" items={module.outputs} tone="brand" />
          </div>

          <div>
            <p className="mb-2 font-mono text-xs text-muted">// depends on</p>
            {module.dependsOn.length ? (
              <div className="flex flex-wrap gap-2">
                {module.dependsOn.map((dep) => (
                  <Tooltip key={dep} content={`Open the ${dep} module`}>
                    <button
                      type="button"
                      onClick={() => onSelectModule(dep)}
                      className="rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 font-mono text-xs text-brand transition duration-fast focus-ring hover:bg-brand/20"
                    >
                      {dep}
                    </button>
                  </Tooltip>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">No upstream dependencies — this is a root module.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center gap-2">
          <GitBranch className="h-4 w-4 text-muted" aria-hidden />
          <CardTitle className="text-sm">Dependency graph</CardTitle>
        </CardHeader>
        <CardContent>
          {module.dependsOn.length ? (
            <div className="space-y-2">
              {module.dependsOn.map((dep) => (
                <div key={dep} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-sm border border-border bg-surface-2 px-2 py-0.5 font-mono text-muted">
                    {dep}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted" aria-hidden />
                  <span className="rounded-sm border border-brand/30 bg-brand/10 px-2 py-0.5 font-mono text-brand">
                    {module.name}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">This module has no upstream edges in the graph.</p>
          )}
        </CardContent>
      </Card>

      <CodeBlock code={module.hcl} lang="hcl" filename="main.tf" />
    </div>
  );
}
