import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-14 text-center', className)}>
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-2 text-muted" aria-hidden>
        {icon}
      </div>
      <div>
        <p className="font-medium text-fg">{title}</p>
        {description && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{description}</p>}
      </div>
      {action && (
        <Button variant="outline" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  const { t } = useI18n();

  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-14 text-center', className)} role="alert">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger/10 text-danger" aria-hidden>
        !
      </div>
      <div>
        <p className="font-medium text-fg">{title ?? t('state.error')}</p>
        {description && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{description}</p>}
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t('state.tryAgain')}
        </Button>
      )}
    </div>
  );
}
