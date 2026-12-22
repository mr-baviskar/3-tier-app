import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, type TopologyNode } from '@/lib/api';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { CodeBlock } from '@/components/common/CodeBlock';
import { kindColor } from '@/components/charts/palette';

/** Node id → Terraform module name. Ids without a mapping hide the module section. */
const MODULE_BY_NODE: Record<string, string> = {
  cloudfront: 'cloudfront',
  s3: 's3',
  alb: 'alb',
  asg: 'asg',
  rds: 'rds',
  route53: 'route53',
  cloudwatch: 'cloudwatch',
};

/** The drawer is a right-hand panel on desktop and a bottom sheet on phones. */
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches,
  );
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 768px)');
    const onChange = () => setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return isDesktop;
}

export interface NodeDetailPanelProps {
  node: TopologyNode | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NodeDetailPanel({ node, open, onOpenChange }: NodeDetailPanelProps) {
  const isDesktop = useIsDesktop();
  const moduleName = node ? MODULE_BY_NODE[node.id] : undefined;

  const moduleQuery = useQuery({
    queryKey: ['module', moduleName],
    queryFn: () => api.module(moduleName as string),
    enabled: open && Boolean(moduleName),
    retry: false,
  });

  const accent = node ? kindColor(node.kind) : undefined;
  const notFound = moduleQuery.error instanceof ApiError && moduleQuery.error.status === 404;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side={isDesktop ? 'right' : 'bottom'} aria-describedby={undefined}>
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2 pr-6 text-lg">
            {accent && <span className="h-3 w-3 rounded-full" style={{ backgroundColor: accent }} aria-hidden />}
            {node?.label ?? 'Resource'}
          </DrawerTitle>
          <DrawerDescription>{node?.subtitle ?? 'No resource selected.'}</DrawerDescription>
        </DrawerHeader>

        {node && (
          <div className="flex-1 space-y-5 overflow-y-auto p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <Tooltip content="Architecture layer this resource belongs to">
              <span>
                <Badge tone="neutral">{node.kind}</Badge>
              </span>
            </Tooltip>

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Configuration</h3>
              <div className="overflow-hidden rounded-md border border-border">
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(node.config).map(([key, value]) => (
                      <tr key={key} className="border-b border-border last:border-0">
                        <td className="px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted">{key}</td>
                        <td className="px-3 py-2 text-right font-mono text-xs text-fg">{String(value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {moduleName && (
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  Related Terraform module
                </h3>
                {moduleQuery.isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : moduleQuery.isError ? (
                  <p className="rounded-md border border-border bg-surface-2/60 px-3 py-4 text-sm text-muted">
                    {notFound
                      ? `No module named "${moduleName}" exists in the catalogue.`
                      : 'The module catalogue could not be loaded.'}
                  </p>
                ) : moduleQuery.data ? (
                  <div className="space-y-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-fg">{moduleQuery.data.module.title}</p>
                        <Tooltip content="Category of the linked Terraform module">
                          <span>
                            <Badge tone="brand">{moduleQuery.data.module.category}</Badge>
                          </span>
                        </Tooltip>
                      </div>
                      <p className="mt-1 text-xs text-muted">{moduleQuery.data.module.description}</p>
                    </div>
                    <CodeBlock
                      lang="hcl"
                      code={moduleQuery.data.module.hcl}
                      filename={`${moduleQuery.data.module.name}/main.tf`}
                      maxHeight="20rem"
                    />
                  </div>
                ) : null}
              </section>
            )}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}

export default NodeDetailPanel;
