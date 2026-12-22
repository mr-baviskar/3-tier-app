/**
 * Authorisation gate for the password auth endpoints.
 *
 * Two independent limits protect `/api/auth/*`:
 *   1. A per-IP rate limit (see `authRateLimit` in middleware/security.js).
 *   2. A per-account lockout, implemented here, so a distributed attack that
 *      rotates IPs still cannot brute-force a single account's password.
 *
 * The store is in-memory and therefore per-instance. That is deliberate: it is
 * a best-effort guard that complements GoTrue's own server-side limits, not a
 * replacement for a shared store (e.g. Redis/Upstash) in a multi-instance
 * deployment. It never blocks legitimate traffic indefinitely — every lockout
 * expires.
 */
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { config } from './config.js';
import { logger } from './logger.js';

/**
 * The handful of passwords that appear at the top of every breach list. Rejecting
 * them here means the client-side strength meter and the server agree — a
 * password that passes the meter is never rejected by the API for a different
 * reason.
 */
const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwertyui',
  'qwerty123',
  'iloveyou',
  'letmein1',
  'welcome1',
  'admin123',
  'abc12345',
  'three-tier',
]);

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(254, 'That email is too long')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address')
  .transform((v) => v.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Passwords longer than 72 characters are not supported')
  .refine((v) => !COMMON_PASSWORDS.has(v.toLowerCase()), {
    message: 'That password is too common — choose something less guessable',
  });

export const signInSchema = z.object({
  email: emailSchema,
  // Never apply the strength policy on sign-in: an existing password that
  // predates the policy must still be able to log in.
  password: z.string().min(1, 'Password is required').max(72, 'That password is too long'),
});

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: z.string().trim().min(2, 'Enter your name').max(80, 'That name is too long'),
});

export const magicLinkSchema = z.object({ email: emailSchema });

/**
 * Stable, non-reversible key for an email address. The raw address is never
 * used as a map key or written to logs, so a log leak cannot enumerate accounts.
 */
export function fingerprint(email) {
  return createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 24);
}

// --- per-account lockout ---------------------------------------------------

/** @type {Map<string, { count: number; firstAt: number; blockedUntil: number }>} */
const attempts = new Map();

const now = () => Date.now();

/** Drop entries that have expired so the map cannot grow without bound. */
function sweep() {
  const t = now();
  for (const [key, entry] of attempts) {
    if (entry.blockedUntil <= t && t - entry.firstAt > config.auth.windowMs) attempts.delete(key);
  }
}

/** @returns {{ blocked: boolean; retryAfterSec: number }} */
export function checkLockout(email) {
  sweep();
  const entry = attempts.get(fingerprint(email));
  if (!entry) return { blocked: false, retryAfterSec: 0 };
  if (entry.blockedUntil > now()) {
    return { blocked: true, retryAfterSec: Math.ceil((entry.blockedUntil - now()) / 1000) };
  }
  return { blocked: false, retryAfterSec: 0 };
}

/** Record a failed sign-in and (re)arm the lockout once the threshold is hit. */
export function registerFailure(email) {
  const key = fingerprint(email);
  const t = now();
  const entry = attempts.get(key);
  if (!entry || t - entry.firstAt > config.auth.windowMs) {
    attempts.set(key, { count: 1, firstAt: t, blockedUntil: 0 });
    return;
  }
  entry.count += 1;
  if (entry.count >= config.auth.lockoutThreshold) {
    entry.blockedUntil = t + config.auth.lockoutMs;
    entry.count = 0;
    entry.firstAt = t;
    logger.warn({ account: key }, 'auth account locked after repeated failures');
  }
}

/** Clear the counter after a successful sign-in. */
export function clearFailures(email) {
  attempts.delete(fingerprint(email));
}

/** Test helper: forget every recorded attempt. */
export function resetAuthGate() {
  attempts.clear();
}

/**
 * Express middleware: refuse a sign-in attempt for an account that is currently
 * locked out, before the password is ever checked.
 */
export function emailLockout(req, res, next) {
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  const { blocked, retryAfterSec } = checkLockout(email);
  if (blocked) {
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: {
        code: 'ACCOUNT_LOCKED',
        message: 'Too many failed attempts for this account. Please wait before trying again.',
        retryAfter: retryAfterSec,
      },
    });
    return;
  }
  next();
}
