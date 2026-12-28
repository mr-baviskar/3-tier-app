import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Loader2 } from 'lucide-react';
import { useAwsConnection } from '@/hooks/useAws';
import { Tooltip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/**
 * Connection indicator. Shows a live green chip when an AWS account is
 * connected, and an honest amber "Not connected" chip otherwise - never a fake
 * "connected" state.
 */
export function ConnectionStatus({ className }: { className?: string }) {
  const { data: connection, isLoading } = useAwsConnection();
  const { t } = useI18n();
  const connected = connection?.status === 'connected';

  if (isLoading) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2/60 px-2.5 py-1 text-xs text-muted',
          className,
        )}
        aria-hidden
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      </span>
    );
  }

  if (connected && connection) {
    return (
      <Tooltip content={t('conn.liveTooltip', { account: connection.accountId ?? '', region: connection.region })}>
        <Link
          to="/dashboard"
          aria-label={t('conn.connectedAria', { account: connection.accountId ?? '', region: connection.region })}
          className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success transition duration-fast hover:border-success/50 focus-ring"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          <span className="hidden sm:inline" aria-hidden>
            {t('conn.connected')}
          </span>
          <span className="hidden md:inline" aria-hidden>
            · {connection.region}
          </span>
        </Link>
      </Tooltip>
    );
  }

  return (
    <Tooltip content={t('conn.notConnectedTooltip')}>
      <Link
        to="/connect-aws"
        aria-label={t('conn.notConnectedAria')}
        className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning transition duration-base hover:border-warning/50 focus-ring"
      >
        <Activity className="h-3.5 w-3.5" aria-hidden />
        <span aria-hidden>{t('conn.notConnected')}</span>
      </Link>
    </Tooltip>
  );
}
