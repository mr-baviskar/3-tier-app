import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Boxes, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { ModuleCard } from '@/components/modules/ModuleCard';
import { ModuleDetail } from '@/components/modules/ModuleDetail';

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export default function ModulesPage() {
  const pushRecent = useAppStore((s) => s.pushRecent);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedName = searchParams.get('module');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const debouncedQuery = useDebounced(query, 250);

  useEffect(() => {
    pushRecent({ path: '/modules', label: 'Modules' });
  }, [pushRecent]);

  const modulesQuery = useQuery({
    queryKey: ['modules', debouncedQuery, category],
    queryFn: () => api.modules({ q: debouncedQuery || undefined, category: category || undefined }),
  });

  const modules = modulesQuery.data?.modules ?? [];
  const categories = modulesQuery.data?.categories ?? [];
  const selectedFromList = modules.find((m) => m.name === selectedName) ?? null;

  // Deep-linked modules that are filtered out of the list are resolved directly.
  const selectedQuery = useQuery({
    queryKey: ['module', selectedName],
    queryFn: () => api.module(selectedName as string),
    enabled: Boolean(selectedName) && !modulesQuery.isLoading && !selectedFromList,
  });
  const selected = selectedFromList ?? selectedQuery.data?.module ?? null;

  const selectModule = useCallback(
    (name: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('module', name);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setQuery('');
    setCategory('');
  }, []);

  const detailLoading = Boolean(selectedName) && !selected && (modulesQuery.isLoading || selectedQuery.isLoading);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Terraform Modules Visualizer"
        description="Explore production Terraform modules: multi-tier VPC, least-privilege security groups, auto-scaling compute, RDS Multi-AZ and CloudFront."
        badge={
          <Badge tone="brand">
            {modulesQuery.data ? `${modulesQuery.data.total} modules` : 'Loading…'}
          </Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search modules by name, title or description…"
              aria-label="Search modules"
              className="h-10 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-muted focus-ring"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {['', ...categories].map((option) => {
              const active = category === option;
              return (
                <Tooltip
                  key={option || 'all'}
                  content={option ? `Filter modules by ${option}` : 'Show modules from all categories'}
                >
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(option)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition duration-fast focus-ring',
                      active
                        ? 'border-brand bg-brand/10 text-brand'
                        : 'border-border bg-surface-2 text-muted hover:text-fg',
                    )}
                  >
                    {option || 'All'}
                  </button>
                </Tooltip>
              );
            })}
          </div>

          {modulesQuery.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-36" />
              ))}
            </div>
          ) : modulesQuery.isError ? (
            <ErrorState
              title="Couldn’t load modules"
              description="The module catalogue API did not respond."
              onRetry={() => modulesQuery.refetch()}
            />
          ) : modules.length === 0 ? (
            <EmptyState
              icon={<Boxes className="h-6 w-6" />}
              title="No modules match"
              description="Try a different search term or clear the category filter."
              action={{ label: 'Clear filters', onClick: clearFilters }}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {modules.map((module) => (
                <ModuleCard
                  key={module.name}
                  module={module}
                  selected={module.name === selectedName}
                  onSelect={selectModule}
                />
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          {selected ? (
            <ModuleDetail module={selected} onSelectModule={selectModule} />
          ) : detailLoading ? (
            <Skeleton className="h-96" />
          ) : selectedQuery.isError ? (
            <Card>
              <ErrorState title="Module not found" description={`No module named “${selectedName}”.`} />
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon={<Boxes className="h-6 w-6" />}
                title="Select a module"
                description="Pick a module from the list to inspect its inputs, outputs, dependencies and Terraform."
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
