import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { awsApi } from '@/lib/aws';

/**
 * React Query hooks for the authenticated AWS endpoints. Every query is gated
 * on an authenticated session and skips retries on auth/connection errors so a
 * signed-out or unconnected user sees an immediate, honest state.
 */
const base = { staleTime: 30_000, retry: 0 as const, refetchOnWindowFocus: false };

export function useAwsSetup() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'setup'],
    enabled: status === 'authenticated',
    queryFn: async () => awsApi.externalId(await getAccessToken()),
    staleTime: Infinity,
    retry: 0,
  });
}

export function useAwsConnection() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'connection'],
    enabled: status === 'authenticated',
    queryFn: async () => (await awsApi.connection(await getAccessToken())).connection,
    ...base,
  });
}

export function useAwsMetrics(windowMinutes = 60) {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'metrics', windowMinutes],
    enabled: status === 'authenticated',
    queryFn: async () => awsApi.metrics(await getAccessToken(), windowMinutes),
    ...base,
  });
}

export function useAwsResources() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'resources'],
    enabled: status === 'authenticated',
    queryFn: async () => awsApi.resources(await getAccessToken()),
    ...base,
  });
}

export function useAwsCost() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'cost'],
    enabled: status === 'authenticated',
    queryFn: async () => awsApi.cost(await getAccessToken()),
    ...base,
  });
}
