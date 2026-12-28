import { useMemo, useState } from 'react';
import {
  ExternalLink,
  GitBranch,
  RefreshCw,
  Rocket,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useGithubStatus, useGithubWorkflows, useGithubRuns, useGithubJobs } from '@/hooks/useGithub';
import type { GithubRun } from '@/lib/github';
import { cn, relativeTime } from '@/lib/utils';

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

/** Map a GitHub conclusion/status to a visual tone. Never assumes success. */
function runTone(run: Pick<GithubRun, 'status' | 'conclusion'>): Tone {
  const c = run.conclusion;
  if (c === 'success') return 'success';
  if (c === 'failure' || c === 'timed_out' || c === 'action_required' || c === 'startup_failure') return 'danger';
  if (c === 'cancelled' || c === 'skipped' || c === 'neutral' || c === 'stale') return 'neutral';
  if (run.status === 'in_progress' || run.status === 'queued' || run.status === 'requested' || run.status === 'waiting' || run.status === 'pending') {
    return 'info';
  }
  return 'neutral';
}

function runLabel(run: Pick<GithubRun, 'status' | 'conclusion'>) {
  if (run.conclusion) return run.conclusion.replace(/_/g, ' ');
  if (run.status) return run.status.replace(/_/g, ' ');
  return 'unknown';
}

function duration(startIso: string | null, endIso: string | null) {
  if (!startIso || !endIso) return null;
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}

export default function DeploymentsPage() {
  const [selected, setSelected] = useState<string | null>(null);

  const status = useGithubStatus();
  const workflows = useGithubWorkflows();
  const runs = useGithubRuns();

  const configured = status.data?.configured ?? false;
  const repo = status.data?.repo ?? null;

  const statusError = status.error as Error | null;
  const runsError = runs.error as Error | null;

  const refreshing = workflows.isFetching || runs.isFetching || status.isFetching;
  const refresh = () => {
    status.refetch();
    workflows.refetch();
    runs.refetch();
  };

  const runList = useMemo(() => runs.data?.runs ?? [], [runs.data]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deployments"
        description={
          repo
            ? `GitHub Actions workflow runs for ${repo}, read live from the GitHub API.`
            : 'GitHub Actions workflow runs for the connected repository.'
        }
        meta={
          status.data ? (
            configured ? (
              <Badge tone="brand" dot>
                GitHub Configuration
              </Badge>
            ) : (
              <Badge tone="neutral" dot>
                Not configured
              </Badge>
            )
          ) : undefined
        }
        actions={
          <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing}>
            <RefreshCw className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        }
      />

      {status.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : statusError ? (
        <ErrorState
          title="Could not read GitHub configuration"
          description={statusError.message}
          onRetry={() => status.refetch()}
        />
      ) : !configured ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Rocket className="h-6 w-6" />}
              title="GitHub is not configured"
              description="Deployment runs appear only when a repository is configured on the server (GITHUB_REPO). Nothing is simulated - no pipeline data is shown until a real repository is connected."
            />
          </CardContent>
        </Card>
      ) : runsError ? (
        <ErrorState
          title="Could not read GitHub runs"
          description={runsError.message}
          onRetry={() => runs.refetch()}
        />
      ) : (
        <>
          {!status.data?.authenticated && (
            <Card>
              <CardContent className="flex items-start gap-3 pt-5 text-sm text-muted">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
                <p>
                  Reading GitHub anonymously. Public runs are available at GitHub&apos;s unauthenticated rate limit; for
                  private repositories or higher limits, set <code className="font-mono">GITHUB_TOKEN</code> on the
                  server.
                </p>
              </CardContent>
            </Card>
          )}

          <WorkflowConfigurationCard
            loading={workflows.isLoading}
            error={workflows.error as Error | null}
            workflows={workflows.data?.workflows ?? []}
            totalCount={workflows.data?.totalCount ?? 0}
            onRetry={() => workflows.refetch()}
          />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle>Workflow runs</CardTitle>
                <CardDescription>
                  {runs.data ? `${runs.data.totalCount} total run(s); showing the latest ${runList.length}.` : 'Recent runs.'}
                </CardDescription>
              </div>
              <Badge tone="neutral">GitHub Run</Badge>
            </CardHeader>
            <CardContent>
              {runs.isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : runList.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">
                  No workflow runs found for this repository.
                </p>
              ) : (
                <div className="scroll-x -mx-5 px-5">
                  <table className="w-full min-w-[52rem] border-collapse text-sm">
                    <caption className="sr-only">GitHub Actions workflow runs</caption>
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wide text-muted">
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Workflow</th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Branch</th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Event</th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Status</th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Actor</th>
                        <th scope="col" className="border-b border-border py-2 pr-3 font-medium">Started</th>
                        <th scope="col" className="border-b border-border py-2 font-medium">Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {runList.map((run) => (
                        <tr
                          key={run.id}
                          onClick={() => setSelected(selected === run.id ? null : run.id)}
                          className={cn(
                            'cursor-pointer border-b border-border/60 last:border-0 align-top transition duration-fast hover:bg-surface-2',
                            selected === run.id && 'bg-surface-2',
                          )}
                        >
                          <td className="py-2 pr-3">
                            <div className="flex items-center gap-2">
                              <RunIcon tone={runTone(run)} />
                              <div className="min-w-0">
                                <p className="truncate font-medium text-fg">
                                  {run.name ?? 'workflow'}
                                  {run.runNumber != null && (
                                    <span className="ml-1 text-muted">#{run.runNumber}</span>
                                  )}
                                </p>
                                {run.displayTitle && (
                                  <p className="truncate text-xs text-muted" title={run.displayTitle}>
                                    {run.displayTitle}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-2 pr-3">
                            <span className="inline-flex items-center gap-1 font-mono text-xs text-muted">
                              <GitBranch className="h-3.5 w-3.5" aria-hidden />
                              {run.branch ?? '-'}
                            </span>
                            {run.commit && <span className="block font-mono text-xs text-muted">{run.commit}</span>}
                          </td>
                          <td className="py-2 pr-3 text-xs text-muted">{run.event ?? '-'}</td>
                          <td className="py-2 pr-3">
                            <Badge tone={runTone(run)}>{runLabel(run)}</Badge>
                          </td>
                          <td className="py-2 pr-3 text-xs text-muted">{run.actor ?? '-'}</td>
                          <td className="whitespace-nowrap py-2 pr-3 text-xs text-muted">
                            {run.createdAt ? relativeTime(run.createdAt) : '-'}
                          </td>
                          <td className="whitespace-nowrap py-2 text-xs text-muted">
                            {duration(run.createdAt, run.updatedAt) ?? '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {selected && (
            <RunDetailCard runId={selected} run={runList.find((r) => r.id === selected) ?? null} />
          )}
        </>
      )}
    </div>
  );
}

function WorkflowConfigurationCard({
  loading,
  error,
  workflows,
  totalCount,
  onRetry,
}: {
  loading: boolean;
  error: Error | null;
  workflows: { id: string; name: string | null; path: string | null; state: string | null; url: string | null }[];
  totalCount: number;
  onRetry: () => void;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div className="space-y-1">
          <CardTitle>Workflow configuration</CardTitle>
          <CardDescription>Workflow definitions committed to the repository.</CardDescription>
        </div>
        <Badge tone="brand">GitHub Configuration</Badge>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-24 w-full" />
        ) : error ? (
          <ErrorState title="Could not read workflows" description={error.message} onRetry={onRetry} />
        ) : workflows.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">
            No workflow definitions found ({totalCount} total).
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {workflows.map((wf) => (
              <li key={wf.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-fg">{wf.name ?? wf.path ?? wf.id}</p>
                  {wf.path && <p className="truncate font-mono text-xs text-muted">{wf.path}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={wf.state === 'active' ? 'success' : 'neutral'}>{wf.state ?? 'unknown'}</Badge>
                  {wf.url && (
                    <a
                      href={wf.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-muted transition hover:text-fg focus-ring"
                      aria-label="Open workflow on GitHub"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function RunDetailCard({ runId, run }: { runId: string; run: GithubRun | null }) {
  const jobs = useGithubJobs(runId);
  const jobList = jobs.data?.jobs ?? [];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div className="space-y-1">
          <CardTitle>
            Run detail{run?.runNumber != null ? ` · #${run.runNumber}` : ''}
          </CardTitle>
          <CardDescription>{run?.commitMessage ?? run?.displayTitle ?? 'Jobs and steps for the selected run.'}</CardDescription>
        </div>
        {run?.url && (
          <a
            href={run.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 text-xs text-brand hover:underline focus-ring"
          >
            View on GitHub <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </CardHeader>
      <CardContent>
        {jobs.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : jobs.error ? (
          <ErrorState title="Could not read run jobs" description={(jobs.error as Error).message} onRetry={() => jobs.refetch()} />
        ) : jobList.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">No jobs reported for this run yet.</p>
        ) : (
          <div className="space-y-4">
            {jobList.map((job) => (
              <div key={job.id} className="rounded-md border border-border">
                <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
                  <div className="flex items-center gap-2">
                    <RunIcon tone={runTone({ status: job.status, conclusion: job.conclusion })} />
                    <span className="text-sm font-medium text-fg">{job.name ?? 'job'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted">
                    {duration(job.startedAt, job.completedAt) && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden />
                        {duration(job.startedAt, job.completedAt)}
                      </span>
                    )}
                    <Badge tone={runTone({ status: job.status, conclusion: job.conclusion })}>
                      {runLabel({ status: job.status, conclusion: job.conclusion })}
                    </Badge>
                  </div>
                </div>
                {job.steps.length > 0 && (
                  <ol className="divide-y divide-border/60">
                    {job.steps.map((step) => (
                      <li key={step.number ?? step.name} className="flex items-center justify-between gap-3 px-3 py-1.5">
                        <span className="truncate text-xs text-fg">{step.name ?? 'step'}</span>
                        <span className="shrink-0 text-xs text-muted">{step.conclusion ?? step.status ?? '-'}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RunIcon({ tone }: { tone: Tone }) {
  if (tone === 'success') return <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden />;
  if (tone === 'danger') return <XCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden />;
  if (tone === 'info') return <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-info" aria-hidden />;
  return <Clock className="h-4 w-4 shrink-0 text-muted" aria-hidden />;
}
