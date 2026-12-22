/**
 * Request authentication for the /api/aws/* and /api/account routes.
 *
 * The browser sends its Supabase access token (or, in demo mode, a `demo.<id>`
 * token) as `Authorization: Bearer <token>`. Because we authenticate with a
 * bearer token rather than an ambient cookie, CSRF is not applicable, but we
 * still require a custom header on state-changing calls so a cross-site form
 * post cannot trigger them.
 */
import { ApiError } from './errors.js';
import { hasSupabaseConfig } from './config.js';
import { verifyAccessToken } from './supabase-admin.js';

export async function requireAuth(req, _res, next) {
  try {
    const header = req.get('authorization') || '';
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    if (!match) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.');

    const token = match[1].trim();

    // Demo tokens are only honoured when Supabase is NOT configured, so a real
    // deployment can never be entered with a forged demo token.
    if (token.startsWith('demo.')) {
      if (hasSupabaseConfig()) {
        throw new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid. Please sign in again.');
      }
      const id = token.slice('demo.'.length);
      if (!/^demo-[0-9a-f]{1,16}$/.test(id)) {
        throw new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid. Please sign in again.');
      }
      req.user = { id, email: null, mode: 'demo' };
      return next();
    }

    const user = await verifyAccessToken(token);
    if (!user) {
      throw new ApiError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired. Please sign in again.');
    }
    req.user = { ...user, mode: 'supabase' };
    return next();
  } catch (err) {
    return next(err);
  }
}

const ANTI_CSRF_HEADER = 'aws-three-tier-console';

/** Reject state-changing requests that lack our custom header (blocks CSRF). */
export function requireAntiCsrfHeader(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== ANTI_CSRF_HEADER) {
    return next(new ApiError(403, 'CSRF_BLOCKED', 'Missing anti-CSRF header on a state-changing request.'));
  }
  return next();
}
