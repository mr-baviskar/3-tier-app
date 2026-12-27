import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Maximize2, Minimize2, Network, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import { useAwsTopology } from '@/hooks/useAws';
import { useAppStore } from '@/store/useAppStore';
import { cn, relativeTime } from '@/lib/utils';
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

type Source = 'live' | 'reference';

export default function TopologyPage() {
  const pushRecent = useAppStore((s) => s.pushRecent);
  const [searchParams, setSearchParams] = useSearchParams();
  const [fullscreen, setFullscreen] = useState(false);
  const [hiddenKinds, setHiddenKinds] = useState<Set<string>>(new Set());
  const [source, setSource] = useState<Source>('live');

  useEffect(() => {
    pushRecent({ path: '/topology', label: 'Topology' });
  }, [pushRecent]);

  const liveQuery = useAwsTopology();
  const referenceQuery = useQuery({
    queryKey: ['topology'],
    queryFn: () => api.topology(),
  });

  const liveConnected = liveQuery.data?.source === 'aws';
  const isLive = source === 'live';
  const activeQuery = isLive ? liveQuery : referenceQuery;

  const nodes = useMemo(
    () => (isLive ? (liveQuery.data?.nodes ?? []) : (referenceQuery.data?.nodes ?? [])),
    [isLive, liveQuery.data, referenceQuery.data],
  );
  const edges = useMemo(
    () => (isLive ? (liveQuery.data?.edges ?? []) : (referenceQuery.data?.edges ?? [])),
    [isLive, liveQuery.data, referenceQuery.data],
  );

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

  const sourceLabel = isLive
    ? liveConnected
      ? `Live AWS${liveQuery.data?.region ? ` · ${liveQuery.data.region}` : ''}`
      : 'Not connected'
    : 'Terraform Architecture Preview';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Topology"
        description="Architecture diagram built from live AWS resources, or the repository's Terraform reference architecture. The two are labelled so a preview is never mistaken for live."
        badge={
          <Badge tone={isLive ? (liveConnected ? 'success' : 'neutral') : 'brand'} dot>
            {sourceLabel}
          </Badge>
        }
        actions={
          <Tooltip content="Reload the topology">
            <button
              type="button"
              onClick={() => activeQuery.refetch()}
              disabled={activeQuery.isFetching}
              aria-label="Refresh topology"
              className="tap-target inline-flex items-center justify-center rounded-md border border-border text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring disabled:opacity-50"
            >
              <RefreshCw className={cn('h-4 w-4', activeQuery.isFetching && 'animate-spin')} aria-hidden />
            </button>
          </Tooltip>
        }
      />

      {/* Source switch: live AWS vs the Terraform preview. */}
      <div role="group" aria-label="Topology source" className="flex flex-wrap gap-1 rounded-md border border-border bg-surface-2 p-1 sm:w-fit">
        {(['live', 'reference'] as const).map((option) => {
          const active = source === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setSource(option)}
              className={cn(
                'rounded-sm px-3 py-1.5 text-xs font-medium transition duration-fast focus-ring',
                active ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg',
              )}
            >
              {option === 'live' ? 'Live AWS' : 'Terraform Architecture Preview'}
            </button>
          );
        })}
      </div>

      {isLive && liveConnected && liveQuery.data?.lastSync && (
        <p className="text-xs text-muted">Last successful sync {relativeTime(liveQuery.data.lastSync)}</p>
      )}

      {activeQuery.isLoading ? (
        <Skeleton className="h-[480px] w-full" />
      ) : activeQuery.isError ? (
        <ErrorState
          title="Couldn’t load the topology"
          description={(activeQuery.error as Error).message}
          onRetry={() => activeQuery.refetch()}
        />
      ) : !isLive ? (
        nodes.length === 0 ? (
          <Card>
            <CardContent className="py-4">
              <EmptyState
                icon={<Network className="h-6 w-6" />}
                title="No reference architecture available"
                description="The repository's Terraform reference topology could not be loaded."
              />
            </CardContent>
          </Card>
        ) : (
          <TopologyCard
            nodes={visibleNodes}
            edges={visibleEdges}
            kinds={kinds}
            hiddenKinds={hiddenKinds}
            toggleKind={toggleKind}
            fullscreen={fullscreen}
            setFullscreen={setFullscreen}
            onNodeSelect={selectNode}
            description="Preview derived from the repository's Terraform — not read from your AWS account."
          />
        )
      ) : !liveConnected ? (
        <Card>
          <CardContent className="py-4">
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Connect AWS to draw your live topology"
              description="Live topology is built from the real VPCs, subnets, gateways, load balancers, Auto Scaling groups, EC2 instances and RDS databases in your connected account."
            />
            <div className="mx-auto flex max-w-md flex-col gap-2 sm:flex-row sm:justify-center">
              <Link to="/connect-aws" className={linkPrimary}>
                <ShieldCheck className="h-4 w-4" aria-hidden />
                Connect AWS
              </Link>
              <button type="button" onClick={() => setSource('reference')} className={linkOutline}>
                <Upload className="h-4 w-4" aria-hidden />
                View Terraform preview
              </button>
            </div>
          </CardContent>
        </Card>
      ) : liveQuery.data?.empty ? (
        <Card>
          <CardContent className="py-4">
            <EmptyState
              icon={<Network className="h-6 w-6" />}
              title="No resources to draw"
              description="The connected account has no VPC, subnet, load balancer, EC2 or RDS resources in the selected region, so there is nothing to connect."
            />
          </CardContent>
        </Card>
      ) : (
        <TopologyCard
          nodes={visibleNodes}
          edges={visibleEdges}
          kinds={kinds}
          hiddenKinds={hiddenKinds}
          toggleKind={toggleKind}
          fullscreen={fullscreen}
          setFullscreen={setFullscreen}
          onNodeSelect={selectNode}
          description="Live from your AWS account. Drag nodes to rearrange, scroll or pinch to zoom, and select a node to inspect its configuration."
        />
      )}

      <NodeDetailPanel node={selectedNode} open={Boolean(selectedNode)} onOpenChange={(o) => !o && clearSelection()} />
    </div>
  );
}

function TopologyCard({
  nodes,
  edges,
  kinds,
  hiddenKinds,
  toggleKind,
  fullscreen,
  setFullscreen,
  onNodeSelect,
  description,
}: {
  nodes: { id: string; label: string; kind: string; subtitle: string; config: Record<string, string | number | boolean> }[];
  edges: { id: string; source: string; target: string; label: string }[];
  kinds: string[];
  hiddenKinds: Set<string>;
  toggleKind: (kind: string) => void;
  fullscreen: boolean;
  setFullscreen: (updater: (v: boolean) => boolean) => void;
  onNodeSelect: (id: string) => void;
  description: string;
}) {
  return (
    <>
      {/* Layer toggles — one chip per architecture layer. */}
      <div className="scroll-fade-x -mx-1 overflow-x-auto px-1 pb-1 no-scrollbar" role="group" aria-label="Filter layers">
        <div className="flex w-max flex-wrap gap-2">
          {kinds.map((kind) => {
            const active = !hiddenKinds.has(kind);
            return (
              <Tooltip key={kind} content={`${active ? 'Hide' : 'Show'} the ${KIND_LABEL[kind] ?? kind} layer`}>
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
            <CardDescription>{description}</CardDescription>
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
            nodes={nodes}
            edges={edges}
            onNodeSelect={onNodeSelect}
            showMiniMap
            className={cn(
              'h-[60dvh] min-h-[360px] rounded-none border-x-0 sm:rounded-md sm:border-x',
              fullscreen && 'fixed inset-0 z-50 h-dvh rounded-none border-0',
            )}
          />
        </CardContent>
      </Card>
    </>
  );
}
