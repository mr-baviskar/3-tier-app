import { useMemo } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { TopologyEdge, TopologyNode } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import { CHART_COLORS, GRID_STROKE, kindColor } from '@/components/charts/palette';

export interface TopologyFlowProps {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  highlightedPath?: string[];
  onNodeSelect?: (id: string) => void;
  /** Render the miniature overview map (hidden on the smallest screens by the caller). */
  showMiniMap?: boolean;
  /** Container classes — the caller controls the responsive height. */
  className?: string;
}

type TopoNodeData = {
  label: string;
  subtitle: string;
  kind: string;
  highlighted: boolean;
};

type TopoNode = Node<TopoNodeData, 'topo'>;

/**
 * Column index per node id, hand-tuned so the request flow reads left→right.
 * Unknown nodes fall back to a per-kind column so newer topology entries still
 * lay out sensibly.
 */
const NODE_COLUMN: Record<string, number> = {
  users: 0,
  waf: 0,
  route53: 1,
  cloudfront: 2,
  s3: 3,
  alb: 3,
  asg: 4,
  rds: 5,
  cloudwatch: 6,
};

const KIND_COLUMN: Record<string, number> = {
  external: 0,
  security: 0,
  network: 1,
  edge: 2,
  storage: 3,
  compute: 4,
  database: 5,
  observability: 6,
};

const COLUMN_WIDTH = 220;
const ROW_HEIGHT = 116;
const EDGE_STROKE = 'rgba(148, 163, 184, 0.7)';

function columnFor(node: TopologyNode): number {
  return NODE_COLUMN[node.id] ?? KIND_COLUMN[node.kind] ?? 2;
}

function TopoNodeCard({ data, selected }: NodeProps<TopoNode>) {
  const accent = kindColor(data.kind);
  return (
    <div
      className={cn(
        'w-[184px] overflow-hidden rounded-md border bg-surface shadow-card transition duration-base',
        selected ? 'border-brand ring-2 ring-brand/50' : 'border-border',
        data.highlighted && 'ring-2 ring-brand/60',
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        className="!h-1.5 !w-1.5 !border-0 !bg-transparent"
      />
      <div
        className="flex items-center gap-2 px-3 py-2"
        style={{ backgroundColor: `${accent}1f`, borderBottom: `2px solid ${accent}` }}
      >
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} aria-hidden />
        <Tooltip content={data.label}>
          <span className="truncate text-sm font-semibold text-fg">{data.label}</span>
        </Tooltip>
      </div>
      <div className="px-3 py-2">
        <Tooltip content={data.subtitle}>
          <p className="truncate text-xs text-muted">{data.subtitle}</p>
        </Tooltip>
        <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide" style={{ color: accent }}>
          {data.kind}
        </p>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        className="!h-1.5 !w-1.5 !border-0 !bg-transparent"
      />
    </div>
  );
}

const nodeTypes: NodeTypes = { topo: TopoNodeCard };

export function TopologyFlow({
  nodes,
  edges,
  highlightedPath = [],
  onNodeSelect,
  showMiniMap = false,
  className,
}: TopologyFlowProps) {
  const highlighted = useMemo(() => new Set(highlightedPath), [highlightedPath]);

  const rfNodes = useMemo<TopoNode[]>(() => {
    const rowsPerColumn: Record<number, number> = {};
    return nodes.map((node) => {
      const column = columnFor(node);
      const row = rowsPerColumn[column] ?? 0;
      rowsPerColumn[column] = row + 1;
      return {
        id: node.id,
        type: 'topo',
        position: { x: column * COLUMN_WIDTH, y: row * ROW_HEIGHT + 24 },
        data: {
          label: node.label,
          subtitle: node.subtitle,
          kind: node.kind,
          highlighted: highlighted.has(node.id),
        },
        draggable: true,
        selectable: true,
      };
    });
  }, [nodes, highlighted]);

  const rfEdges = useMemo<Edge[]>(
    () =>
      edges.map((edge) => {
        const hot = highlighted.has(edge.source) && highlighted.has(edge.target);
        const color = hot ? CHART_COLORS.brand : EDGE_STROKE;
        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          label: edge.label,
          animated: hot,
          style: { stroke: color, strokeWidth: hot ? 2.5 : 1.5 },
          labelStyle: { fill: CHART_COLORS.muted, fontSize: 10 },
          markerEnd: { type: MarkerType.ArrowClosed, color },
        };
      }),
    [edges, highlighted],
  );

  return (
    <div className={cn('h-[480px] w-full overflow-hidden rounded-md border border-border bg-surface-2/40', className)}>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onNodeSelect?.(node.id)}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={18} size={1} color={GRID_STROKE} />
        <Controls showInteractive={false} />
        {showMiniMap && (
          <MiniMap
            pannable
            zoomable
            className="!hidden !border-border !bg-surface sm:!block"
            nodeColor={(node) => kindColor((node.data as TopoNodeData).kind)}
            maskColor="rgba(0,0,0,0.12)"
          />
        )}
      </ReactFlow>
    </div>
  );
}

export default TopologyFlow;
