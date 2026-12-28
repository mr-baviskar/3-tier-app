import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { RefreshCw, ScrollText, Search } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAwsLogs } from '@/hooks/useAws';
import { cn, relativeTime } from '@/lib/utils';

/** CloudWatch Logs look-back windows (minutes). */
const RANGES = [
  { label: '15m', minutes: 15 },
  { label: '1h', minutes: 60 },
  { label: '6h', minutes: 360 },
  { label: '24h', minutes: 1440 },
  { label: '7d', minutes: 10080 },
] as const;

export default function LogsPage() {
  const navigate = useNavigate();
  const [group, setGroup] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [minutes, setMinutes] = useState<number>(1440);

  const logs = useAwsLogs({ group: group || undefined, search: search || undefined, minutes });

  const data = logs.data;
  const loading = logs.isLoading;
  const error = logs.error as Error | null;
  const connected = data?.source === 'aws';

  // Default to the first log group once the list arrives, so events render
  // without an extra click. A user choice always wins.
  useEffect(() => {
    if (!group && data && data.groups.length > 0) setGroup(data.groups[0].name);
  }, [data, group]);

  const events = data?.events ?? null;
  const eventError = data?.eventError ?? null;

  const groupOptions = useMemo(() => data?.groups ?? [], [data]);

  const applySearch = () => setSearch(searchInput.trim());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs"
        description="CloudWatch log groups and recent events, read live from your connected AWS account."
        meta={
          connected ? (
            <>
              {data?.region && <span>{data.region}</span>}
              {data?.lastSync && <span>· synced {relativeTime(data.lastSync)}</span>}
              <Badge tone="success" dot>
                Live AWS
              </Badge>
            </>
          ) : undefined
        }
        actions={
          <Button variant="outline" size="sm" onClick={() => logs.refetch()} disabled={logs.isFetching}>
            <RefreshCw className={logs.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load logs"
          description={error.message}
          onRetry={() => logs.refetch()}
        />
      ) : !connected ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<ScrollText className="h-6 w-6" />}
              title="Connect AWS to read logs"
              description="CloudWatch Logs events are read with a read-only role (logs:DescribeLogGroups, logs:FilterLogEvents). Nothing is shown until an account is connected."
              action={{ label: 'Connect AWS', onClick: () => navigate('/connect-aws') }}
            />
          </CardContent>
        </Card>
      ) : groupOptions.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<ScrollText className="h-6 w-6" />}
              title="No log groups found"
              description="The connected role could read the account but no CloudWatch log groups exist in this region - application logging is not configured."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-end">
              <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-muted">
                Log group
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  className="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-fg focus-ring"
                >
                  {groupOptions.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-muted">
                Filter pattern (optional)
                <div className="flex gap-2">
                  <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && applySearch()}
                    placeholder="e.g. ERROR"
                    className="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-fg focus-ring"
                  />
                  <Button variant="outline" size="md" onClick={applySearch} aria-label="Apply filter">
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </label>
              <div className="flex flex-col gap-1 text-xs font-medium text-muted">
                Range
                <div className="flex gap-1 rounded-md border border-border bg-surface-2 p-1">
                  {RANGES.map((r) => (
                    <button
                      key={r.label}
                      type="button"
                      aria-pressed={r.minutes === minutes}
                      onClick={() => setMinutes(r.minutes)}
                      className={cn(
                        'rounded-sm px-3 py-1.5 text-xs font-medium transition duration-fast focus-ring',
                        r.minutes === minutes ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg',
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle>{data?.selectedGroup ?? group}</CardTitle>
                <CardDescription>
                  {events
                    ? `${events.length} event(s) in the selected window${search ? ` matching "${search}"` : ''}.`
                    : 'Recent events for the selected log group.'}
                </CardDescription>
              </div>
              {events && <Badge tone="neutral">{events.length} events</Badge>}
            </CardHeader>
            <CardContent>
              {eventError ? (
                <div className="space-y-3">
                  <ErrorState
                    title="Could not read events"
                    description={`${eventError.message} (${eventError.code})`}
                    onRetry={() => logs.refetch()}
                  />
                  {eventError.code === 'MISSING_PERMISSION' && (
                    <p className="text-center text-sm text-muted">
                      The CloudWatch Logs actions this needs (logs:DescribeLogGroups, logs:FilterLogEvents) can be added
                      from{' '}
                      <Link to="/permissions" className="font-medium text-brand hover:underline focus-ring">
                        Permissions
                      </Link>
                      .
                    </p>
                  )}
                </div>
              ) : !events ? (
                <p className="py-6 text-center text-sm text-muted">Select a log group to load events.</p>
              ) : events.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">
                  No events in this window. Try a wider range{search ? ' or clear the filter' : ''}.
                </p>
              ) : (
                <div className="scroll-x -mx-5 px-5">
                  <table className="w-full min-w-[42rem] border-collapse text-sm">
                    <caption className="sr-only">Recent CloudWatch log events</caption>
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wide text-muted">
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Time</th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Stream</th>
                        <th scope="col" className="border-b border-border py-2 font-medium">Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {events.map((e, i) => (
                        <tr key={e.id ?? i} className="border-b border-border/60 last:border-0 align-top">
                          <td className="whitespace-nowrap py-2 pr-3 font-mono text-xs text-muted">
                            {e.timestamp ? formatTime(e.timestamp) : '-'}
                          </td>
                          <td className="max-w-[12rem] truncate py-2 pr-3 font-mono text-xs text-muted" title={e.stream ?? ''}>
                            {e.stream ?? '-'}
                          </td>
                          <td className="py-2 font-mono text-xs text-fg">
                            <span className="line-clamp-4 whitespace-pre-wrap break-words" title={e.message}>
                              {e.message}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

/** HH:MM:SS for log timestamps. */
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour12: false });
}
