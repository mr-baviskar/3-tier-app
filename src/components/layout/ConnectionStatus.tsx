import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Loader2 } from 'lucide-react';
import { useAwsConnection } from '@/hooks/useAws';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

/**
 * Connection indicator. Shows a live green chip when an AWS account is
 * connected, and an honest amber "Not connected" chip otherwise — never a fake
 * "connected" state.
 */
export function ConnectionStatus({ className }: { className?: string }) {
  const { data: connection, isLoading } = useAwsConnection();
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
      <Tooltip content={`Live from AWS account ${connection.accountId} · ${connection.region}`}>
        <Link
          to="/dashboard"
          aria-label={`AWS connected to account ${connection.accountId} in ${connection.region}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success transition duration-fast hover:border-success/50 focus-ring"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          <span className="hidden sm:inline" aria-hidden>
            AWS connected
          </span>
          <span className="hidden md:inline" aria-hidden>
            · {connection.region}
          </span>
        </Link>
      </Tooltip>
    );
  }

  return (
    <Tooltip content="No AWS account connected — connect a read-only role for live metrics">
      <Link
        to="/connect-aws"
        aria-label="No AWS account connected. Connect a read-only role for live metrics."
        className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning transition duration-base hover:border-warning/50 focus-ring"
      >
        <Activity className="h-3.5 w-3.5" aria-hidden />
        <span aria-hidden>Not connected</span>
      </Link>
    </Tooltip>
  );
}
