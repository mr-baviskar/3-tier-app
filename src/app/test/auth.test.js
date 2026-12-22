// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { config } from '../config.js';
import {
  checkLockout,
  clearFailures,
  emailSchema,
  fingerprint,
  passwordSchema,
  registerFailure,
  resetAuthGate,
  signUpSchema,
} from '../authGate.js';

const app = createApp({ serveStatic: false });
const CSRF = { 'X-Requested-With': 'aws-three-tier-console' };

describe('auth endpoints — request hardening', () => {
  it('rejects a state-changing auth call without the anti-CSRF header', async () => {
    const res = await request(app)
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'secret123' })
      .expect(403);
    expect(res.body.error.code).toBe('CSRF_BLOCKED');
  });

  it('reports AUTH_UNAVAILABLE when Supabase is not configured', async () => {
    // The test environment has no SUPABASE_URL/ANON_KEY, so the proxy cannot
    // forward — it must degrade to a clear, non-crashing 503.
    const res = await request(app)
      .post('/api/auth/signin')
      .set(CSRF)
      .send({ email: 'ada@example.com', password: 'secret123' })
      .expect(503);
    expect(res.body.error.code).toBe('AUTH_UNAVAILABLE');
  });

  it('exposes the auth endpoints in /api/info', async () => {
    const res = await request(app).get('/api/info').expect(200);
    expect(res.body.endpoints).toEqual(
      expect.arrayContaining(['/api/auth/signin', '/api/auth/signup', '/api/auth/magic-link']),
    );
  });
});

describe('authGate — password policy', () => {
  it('accepts a strong password', () => {
    expect(passwordSchema.safeParse('correct-horse-battery').success).toBe(true);
  });

  it('rejects a password on the breached list', () => {
    expect(passwordSchema.safeParse('password123').success).toBe(false);
  });

  it('rejects a too-short password', () => {
    expect(passwordSchema.safeParse('short').success).toBe(false);
  });

  it('normalises email casing and surrounding whitespace', () => {
    expect(emailSchema.parse('  Ada@Example.COM ')).toBe('ada@example.com');
  });

  it('rejects a malformed email', () => {
    expect(emailSchema.safeParse('not-an-email').success).toBe(false);
  });

  it('rejects a sign-up whose password lacks strength', () => {
    const res = signUpSchema.safeParse({ email: 'ada@example.com', password: 'password', fullName: 'Ada' });
    expect(res.success).toBe(false);
  });
});

describe('authGate — per-account lockout', () => {
  beforeEach(() => resetAuthGate());

  it('blocks an account after the failure threshold and clears on success', () => {
    const prev = config.auth.lockoutThreshold;
    config.auth.lockoutThreshold = 2;
    try {
      registerFailure('user@example.com');
      expect(checkLockout('user@example.com').blocked).toBe(false);

      registerFailure('user@example.com');
      const locked = checkLockout('user@example.com');
      expect(locked.blocked).toBe(true);
      expect(locked.retryAfterSec).toBeGreaterThan(0);

      // A successful sign-in resets the counter, even during a lockout window.
      clearFailures('user@example.com');
      expect(checkLockout('user@example.com').blocked).toBe(false);
    } finally {
      config.auth.lockoutThreshold = prev;
    }
  });

  it('tracks accounts independently', () => {
    const prev = config.auth.lockoutThreshold;
    config.auth.lockoutThreshold = 2;
    try {
      registerFailure('a@example.com');
      registerFailure('a@example.com');
      expect(checkLockout('a@example.com').blocked).toBe(true);
      expect(checkLockout('b@example.com').blocked).toBe(false);
    } finally {
      config.auth.lockoutThreshold = prev;
    }
  });

  it('fingerprints emails without exposing the address', () => {
    const fp = fingerprint('User@Example.com');
    expect(fp).toBe(fingerprint('user@example.com'));
    expect(fp).not.toContain('@');
    expect(fp).toHaveLength(24);
  });
});
