/**
 * Security middleware: helmet headers, a strict CORS allowlist, a JSON body
 * limit and rate limiters. No wildcard CORS in production.
 */
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';

const csp = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com'],
  imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com', 'https://*.gstatic.com'],
  connectSrc: ["'self'"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  frameAncestors: ["'none'"],
};

export function securityHeaders() {
  // HSTS and `upgrade-insecure-requests` are only valid on a secure origin.
  // Emitting them over plain HTTP makes WebKit-family browsers upgrade the
  // (loopback) origin to https, which then fails the TLS handshake — so we
  // compile two variants and pick per request. Behind Vercel the request
  // arrives with `x-forwarded-proto: https`, so production is unchanged.
  const build = (secure) =>
    helmet({
      contentSecurityPolicy: config.isProd
        ? { directives: secure ? csp : { ...csp, upgradeInsecureRequests: null } }
        : false,
      strictTransportSecurity: secure ? { maxAge: 15552000, includeSubDomains: true } : false,
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    });

  const secureHeaders = build(true);
  const insecureHeaders = build(false);

  return function securityHeadersMiddleware(req, res, next) {
    const secure = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
    (secure ? secureHeaders : insecureHeaders)(req, res, next);
  };
}

export function corsMiddleware() {
  const allow = new Set(config.corsOrigins);
  const allowAll = allow.has('*');
  return cors({
    origin(origin, cb) {
      // No Origin header => same-origin navigation, a static asset fetch or a
      // non-browser client: always allow.
      if (!origin || allowAll || allow.has(origin)) return cb(null, true);
      // Cross-origin request from an origin we do not trust: omit the CORS
      // headers so the browser blocks it. We must NOT pass an error — a thrown
      // error surfaces as a 500 and also breaks same-origin module scripts,
      // which send an Origin header because Vite marks them `crossorigin`.
      return cb(null, false);
    },
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id', 'Authorization', 'X-Requested-With'],
    credentials: false,
    maxAge: 600,
    optionsSuccessStatus: 204,
  });
}

const limiterOptions = {
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Tests run many requests quickly; keep the gate but make it generous.
  limit: config.isTest ? 10_000 : config.RATE_LIMIT_MAX,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, please slow down.' } },
};

export function globalRateLimit() {
  return rateLimit(limiterOptions);
}

/** Stricter limit for state-changing / simulation endpoints. */
export function writeRateLimit() {
  return rateLimit({ ...limiterOptions, limit: config.isTest ? 10_000 : Math.max(30, Math.floor(config.RATE_LIMIT_MAX / 4)) });
}

/**
 * The tightest limit in the app: password sign-in / sign-up / magic-link.
 *
 * Keyed by client IP and scoped to a long window. For password flows a
 * successful request does not count (`skipSuccessfulRequests`), so a legitimate
 * user is never throttled by their own working logins. Magic-link sends pass
 * `skipSuccessfulRequests: false` because a successful send is exactly what we
 * want to cap (to stop link spam). Failed attempts are also locked out per
 * account by `emailLockout` in authGate.js.
 */
export function authRateLimit({ skipSuccessfulRequests = true } = {}) {
  return rateLimit({
    windowMs: config.auth.windowMs,
    limit: config.isTest ? 10_000 : config.auth.max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many attempts from this network. Please wait a few minutes and try again.',
      },
    },
  });
}
