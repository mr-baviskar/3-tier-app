import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { githubApi } from '@/lib/github';

/**
 * React Query hooks for the read-only GitHub Actions endpoints. Gated on an
 * authenticated session; no retries so an unreachable GitHub surfaces its real
 * error immediately rather than silently spinning.
 */
const base = { staleTime: 60_000, retry: 0 as const, refetchOnWindowFocus: false };

export function useGithubStatus() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['github', 'status'],
    enabled: status === 'authenticated',
    queryFn: async () => githubApi.status(await getAccessToken()),
    ...base,
  });
}

export function useGithubWorkflows() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['github', 'workflows'],
    enabled: status === 'authenticated',
    queryFn: async () => githubApi.workflows(await getAccessToken()),
    ...base,
  });
}

export function useGithubRuns(params?: { workflow?: string; branch?: string; page?: number }) {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['github', 'runs', params?.workflow ?? '', params?.branch ?? '', params?.page ?? 1],
    enabled: status === 'authenticated',
    queryFn: async () => githubApi.runs(await getAccessToken(), params),
    ...base,
  });
}

export function useGithubJobs(runId: string | null) {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['github', 'jobs', runId ?? ''],
    enabled: status === 'authenticated' && Boolean(runId),
    queryFn: async () => githubApi.jobs(await getAccessToken(), runId as string),
    ...base,
  });
}
