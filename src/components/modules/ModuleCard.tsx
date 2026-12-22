import { memo } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Star } from 'lucide-react';
import type { Module } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';

export interface ModuleCardProps {
  module: Module;
  selected?: boolean;
  onSelect: (name: string) => void;
}

/** Selectable card for a single Terraform module with a favourite (star) toggle. */
export const ModuleCard = memo(function ModuleCard({ module, selected = false, onSelect }: ModuleCardProps) {
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const isFavorite = favorites.includes(module.name);

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${module.title} module`}
      onClick={() => onSelect(module.name)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(module.name);
        }
      }}
      className={cn(
        'group flex cursor-pointer flex-col gap-3 p-4 focus-ring',
        selected ? 'border-brand shadow-card' : 'hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-pop',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-fg">{module.title}</p>
          <p className="mt-0.5 truncate font-mono text-xs text-muted">{module.name}</p>
        </div>
        <Tooltip content={isFavorite ? 'Remove from favourites' : 'Add to favourites'}>
          <button
            type="button"
            aria-label={isFavorite ? `Remove ${module.title} from favourites` : `Add ${module.title} to favourites`}
            aria-pressed={isFavorite}
            onClick={(event) => {
              event.stopPropagation();
              toggleFavorite(module.name);
            }}
            onKeyDown={(event) => event.stopPropagation()}
            className={cn(
              'shrink-0 rounded-md p-1 transition duration-fast focus-ring',
              isFavorite ? 'text-warning' : 'text-muted hover:text-fg',
            )}
          >
            <Star className={cn('h-4 w-4', isFavorite && 'fill-current')} aria-hidden />
          </button>
        </Tooltip>
      </div>

      <p className="line-clamp-2 text-xs text-muted">{module.description}</p>

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Badge tone={selected ? 'brand' : 'neutral'}>{module.category}</Badge>
        <Tooltip content={`${module.inputs.length} input variables`}>
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden />
            {module.inputs.length} in
          </span>
        </Tooltip>
        <Tooltip content={`${module.outputs.length} output values`}>
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden />
            {module.outputs.length} out
          </span>
        </Tooltip>
      </div>
    </Card>
  );
});
