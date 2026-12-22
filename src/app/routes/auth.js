/**
 * Password authentication proxy.
 *
 * The browser never talks to GoTrue directly for password flows: it posts here,
 * the server applies the IP rate limit (`authRateLimit`) and the per-account
 * lockout (`emailLockout`), forwards the request to Supabase with the server's
 * anon key, and returns the resulting session. The client then hands that
 * session to the Supabase SDK with `setSession`, so token refresh and storage
 * keep working exactly as before — but every attempt is now counted and
 * throttled on infrastructure the user cannot bypass.
 *
 * OAuth (Google/GitHub) and email confirmation links stay client-side because
 * they are redirect-based; Supabase enforces its own limits on those.
 */
import { Router } from 'express';
import { ApiError } from '../errors.js';
import { config, hasSupabaseConfig } from '../config.js';
import { logger } from '../logger.js';
import { authRateLimit } from '../middleware/security.js';
import { requireAntiCsrfHeader } from '../auth.js';
import {
  clearFailures,
  emailLockout,
  fingerprint,
  magicLinkSchema,
  registerFailure,
  signInSchema,
  signUpSchema,
} from '../authGate.js';

export const authRouter = Router();

const TIMEOUT_MS = 8_000;

function baseUrl() {
  return config.supabase.url.replace(/\/+$/, '');
}

function requireSupabase() {
  if (!hasSupabaseConfig()) {
    throw new ApiError(
      503,
      'AUTH_UNAVAILABLE',
      'Password sign-in is not configured on the server. Set SUPABASE_URL and SUPABASE_ANON_KEY.',
    );
  }
}

/** POST to GoTrue with a short timeout so a hung upstream cannot pin a worker. */
async function gotrue(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${baseUrl()}/auth/v1${path}`, {
      method: 'POST',
      headers: { apikey: config.supabase.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/** The origin confirmation / magic-link emails should return the user to. */
function appOrigin() {
  return config.corsOrigins.find((origin) => origin !== '*');
}

function redirectQuery(path) {
  const origin = appOrigin();
  return origin ? `?redirect_to=${encodeURIComponent(`${origin}${path}`)}` : '';
}

/** Strip the GoTrue token payload down to what the client needs. */
function pickSession(payload) {
  if (!payload?.access_token) return null;
  return {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    expires_in: payload.expires_in,
    token_type: payload.token_type,
  };
}

authRouter.post('/auth/signin', requireAntiCsrfHeader, authRateLimit(), emailLockout, async (req, res, next) => {
  try {
    requireSupabase();
    const { email, password } = signInSchema.parse(req.body);
    const upstream = await gotrue('/token?grant_type=password', { email, password });
    const payload = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      registerFailure(email);
      logger.warn({ account: fingerprint(email), status: upstream.status }, 'auth sign-in rejected');
      // Identical response whether the address exists or the password is wrong,
      // so an attacker cannot enumerate accounts.
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    clearFailures(email);
    logger.info({ account: fingerprint(email) }, 'auth sign-in succeeded');
    res.json({ session: pickSession(payload), user: payload.user ?? null });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/signup', requireAntiCsrfHeader, authRateLimit(), async (req, res, next) => {
  try {
    requireSupabase();
    const { email, password, fullName } = signUpSchema.parse(req.body);
    const upstream = await gotrue(`/signup${redirectQuery('/verify-email')}`, {
      email,
      password,
      data: { full_name: fullName },
    });
    const payload = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      const detail = payload?.msg || payload?.error_description || payload?.message;
      logger.warn({ account: fingerprint(email), status: upstream.status }, 'auth sign-up rejected');
      if (upstream.status === 400 || upstream.status === 422) {
        throw new ApiError(
          400,
          'SIGNUP_REJECTED',
          typeof detail === 'string' && detail ? detail : 'Could not create an account with those details.',
        );
      }
      throw new ApiError(502, 'UPSTREAM_ERROR', 'Account creation is temporarily unavailable. Please try again.');
    }

    logger.info({ account: fingerprint(email) }, 'auth sign-up accepted');
    res.json({
      session: pickSession(payload),
      user: payload.user ?? null,
      needsEmailVerification: !payload?.access_token,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/magic-link', requireAntiCsrfHeader, authRateLimit({ skipSuccessfulRequests: false }), async (req, res, next) => {
  try {
    requireSupabase();
    const { email } = magicLinkSchema.parse(req.body);
    const upstream = await gotrue(`/otp${redirectQuery('/dashboard')}`, { email, create_user: true });
    if (!upstream.ok) {
      logger.warn({ account: fingerprint(email), status: upstream.status }, 'magic link request rejected');
      if (upstream.status === 429) {
        throw new ApiError(429, 'RATE_LIMITED', 'Too many link requests. Please wait a minute and try again.');
      }
      // Do not disclose whether the address exists.
      throw new ApiError(400, 'MAGIC_LINK_FAILED', 'We could not send that sign-in link. Check the address and try again.');
    }
    logger.info({ account: fingerprint(email) }, 'magic link requested');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
