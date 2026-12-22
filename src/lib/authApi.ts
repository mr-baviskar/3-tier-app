import { env } from './env';

/**
 * Custom header the API requires on state-changing auth calls. A cross-site
 * form post cannot set a custom header without a CORS preflight, so requiring
 * it blocks "login CSRF" (forcing a victim into an attacker's session).
 */
export const ANTI_CSRF_HEADER = 'aws-three-tier-console';

/** A failure from the auth API, carrying the server's code + retry hint. */
export class AuthError extends Error {
  readonly code: string;
  /** Seconds to wait before retrying, when the server throttled the attempt. */
  readonly retryAfterSec?: number;

  constructor(message: string, code = 'AUTH_ERROR', retryAfterSec?: number) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

/**
 * True when the failure means "the auth proxy is not reachable" (not deployed,
 * or Supabase is unset server-side). Callers may then fall back to talking to
 * Supabase directly so sign-in never breaks — the direct path is still rate
 * limited by Supabase itself.
 */
export function isProxyUnavailable(err: unknown): boolean {
  return err instanceof AuthError && err.code === 'UNAVAILABLE';
}

interface ApiErrorBody {
  error?: { code?: string; message?: string; retryAfter?: number };
}

/** POST JSON to the auth API, normalising every failure into an `AuthError`. */
export async function postAuth<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${env.apiBaseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': ANTI_CSRF_HEADER },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthError(
      'We could not reach the sign-in service. Check your connection and try again.',
      'UNAVAILABLE',
    );
  }

  // The proxy route is missing (older deployment) or auth is unconfigured.
  if (res.status === 404 || res.status === 503) {
    throw new AuthError('The sign-in service is not available.', 'UNAVAILABLE');
  }

  const payload = (await res.json().catch(() => null)) as (T & ApiErrorBody) | null;

  if (!res.ok) {
    const headerRetry = Number(res.headers.get('Retry-After'));
    const retryAfter = payload?.error?.retryAfter ?? (Number.isFinite(headerRetry) ? headerRetry : undefined);
    throw new AuthError(
      payload?.error?.message || 'Sign-in failed. Please try again.',
      payload?.error?.code || 'AUTH_ERROR',
      retryAfter,
    );
  }

  return payload as T;
}
