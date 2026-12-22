import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Maximize2, Minimize2, Network, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { TopologyFlow } from '@/components/topology/TopologyFlow';
import { NodeDetailPanel } from '@/components/topology/NodeDetailPanel';
import { kindColor } from '@/components/charts/palette';

/** Human labels for the architecture layers shown as filter chips. */
const KIND_LABEL: Record<string, string> = {
  external: 'External',
  network: 'Network',
  edge: 'Edge',
  security: 'Security',
  storage: 'Storage',
  compute: 'Compute',
  database: 'Database',
  observability: 'Observability',
};

const linkPrimary =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg transition duration-fast hover:brightness-110 focus-ring';
const linkOutline =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-fg transition duration-fast hover:bg-surface-2 focus-ring';

export default function TopologyPage() {
  const pushRecent = useAppStore((s) => s.pushRecent);
  const [searchParams, setSearchParams] = useSearchParams();
  const [fullscreen, setFullscreen] = useState(false);
  const [hiddenKinds, setHiddenKinds] = useState<Set<string>>(new Set());

  useEffect(() => {
    pushRecent({ path: '/topology', label: 'Topology' });
  }, [pushRecent]);

  const topologyQuery = useQuery({
    queryKey: ['topology'],
    queryFn: () => api.topology(),
  });

  const nodes = topologyQuery.data?.nodes ?? [];
  const edges = topologyQuery.data?.edges ?? [];

  const kinds = useMemo(() => [...new Set(nodes.map((n) => n.kind))].sort(), [nodes]);

  const selectedId = searchParams.get('node');
  const selectedNode = useMemo(() => nodes.find((n) => n.id === selectedId) ?? null, [nodes, selectedId]);

  const selectNode = useCallback(
    (id: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('node', id);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearSelection = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('node');
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const toggleKind = useCallback((kind: string) => {
    setHiddenKinds((prev) => {
      const next = new Set(prev);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  }, []);

  const visibleNodes = useMemo(() => nodes.filter((n) => !hiddenKinds.has(n.kind)), [nodes, hiddenKinds]);
  const visibleEdges = useMemo(() => {
    const allowed = new Set(visibleNodes.map((n) => n.id));
    return edges.filter((e) => allowed.has(e.source) && allowed.has(e.target));
  }, [edges, visibleNodes]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Topology"
        description="The three-tier reference architecture this console ships with — edge, network, compute, data and observability layers, traced from the repository's Terraform."
        badge={<Badge tone="brand">Reference architecture</Badge>}
        actions={
          <Tooltip content="Reload the topology from the API">
            <button
              type="button"
              onClick={() => topologyQuery.refetch()}
              disabled={topologyQuery.isFetching}
              aria-label="Refresh topology"
              className="tap-target inline-flex items-center justify-center rounded-md border border-border text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring disabled:opacity-50"
            >
              <RefreshCw className={cn('h-4 w-4', topologyQuery.isFetching && 'animate-spin')} aria-hidden />
            </button>
          </Tooltip>
        }
      />

      {topologyQuery.isLoading ? (
        <Skeleton className="h-[480px] w-full" />
      ) : topologyQuery.isError ? (
        <ErrorState
          title="Couldn’t load the topology"
          description="The topology API did not respond. Check your connection and try again."
          onRetry={() => topologyQuery.refetch()}
        />
      ) : nodes.length === 0 ? (
        <Card>
          <CardContent className="py-4">
            <EmptyState
              icon={<Network className="h-6 w-6" />}
              title="No architecture to draw yet"
              description="Upload your Terraform state or connect an AWS account to build a topology from your own resources."
            />
            <div className="mx-auto flex max-w-md flex-col gap-2 sm:flex-row sm:justify-center">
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
      ) : (
        <>
          {/* Layer toggles — animate tags, one chip per architecture layer. */}
          <div className="scroll-fade-x -mx-1 overflow-x-auto px-1 pb-1 no-scrollbar" role="group" aria-label="Filter layers">
            <div className="flex w-max flex-wrap gap-2">
              {kinds.map((kind) => {
                const active = !hiddenKinds.has(kind);
                return (
                  <Tooltip
                    key={kind}
                    content={`${active ? 'Hide' : 'Show'} the ${KIND_LABEL[kind] ?? kind} layer`}
                  >
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleKind(kind)}
                      className={cn(
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition duration-fast focus-ring',
                        active ? 'border-border bg-surface-2 text-fg' : 'border-border bg-transparent text-muted opacity-60',
                      )}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: active ? kindColor(kind) : 'transparent', border: `1px solid ${kindColor(kind)}` }}
                        aria-hidden
                      />
                      {KIND_LABEL[kind] ?? kind}
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle>Architecture</CardTitle>
                <CardDescription>
                  Drag nodes to rearrange, scroll or pinch to zoom, and select a node to inspect its configuration.
                </CardDescription>
              </div>
              <Tooltip content={fullscreen ? 'Exit fullscreen' : 'View fullscreen'}>
                <button
                  type="button"
                  onClick={() => setFullscreen((v) => !v)}
                  aria-label={fullscreen ? 'Exit fullscreen' : 'View fullscreen'}
                  className="tap-target inline-flex items-center justify-center rounded-md border border-border text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring"
                >
                  {fullscreen ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
                </button>
              </Tooltip>
            </CardHeader>
            <CardContent className={fullscreen ? '' : 'px-0 sm:px-6'}>
              <TopologyFlow
                key={fullscreen ? 'fullscreen' : 'inline'}
                nodes={visibleNodes}
                edges={visibleEdges}
                onNodeSelect={selectNode}
                showMiniMap
                className={cn(
                  'h-[60dvh] min-h-[360px] rounded-none border-x-0 sm:rounded-md sm:border-x',
                  fullscreen && 'fixed inset-0 z-50 h-dvh rounded-none border-0',
                )}
              />
            </CardContent>
          </Card>
        </>
      )}

      <NodeDetailPanel node={selectedNode} open={Boolean(selectedNode)} onOpenChange={(o) => !o && clearSelection()} />
    </div>
  );
}
