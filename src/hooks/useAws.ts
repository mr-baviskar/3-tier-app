import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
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

export function useAwsSecurity() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'security'],
    enabled: status === 'authenticated',
    queryFn: async () => awsApi.security(await getAccessToken()),
    ...base,
  });
}

export function useAwsTopology() {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'topology'],
    enabled: status === 'authenticated',
    queryFn: async () => awsApi.topology(await getAccessToken()),
    ...base,
  });
}

export function useAwsLogs(params?: { group?: string; search?: string; minutes?: number }) {
  const { status, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['aws', 'logs', params?.group ?? '', params?.search ?? '', params?.minutes ?? 1440],
    enabled: status === 'authenticated',
    queryFn: async () => awsApi.logs(await getAccessToken(), params),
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

/**
 * Force a fresh read: ask the server to drop its 30s caches, then refetch every
 * AWS query so each page reflects the very latest AWS state.
 */
export function useAwsRefresh() {
  const { getAccessToken } = useAuth();
  const queryClient = useQueryClient();
  return useCallback(async () => {
    try {
      await awsApi.refresh(await getAccessToken());
    } catch {
      // A failed refresh still refetches; the per-query error states surface.
    }
    await queryClient.invalidateQueries({ queryKey: ['aws'] });
  }, [getAccessToken, queryClient]);
}
