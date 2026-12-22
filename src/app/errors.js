/**
 * Application error type + the centralised Express error handler.
 * All client-facing messages are safe to display; internal details are
 * logged, never returned.
 */
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Invalid request', details) {
    return new ApiError(400, 'BAD_REQUEST', message, details);
  }
  static notFound(message = 'Not found') {
    return new ApiError(404, 'NOT_FOUND', message);
  }
  static tooMany(message = 'Too many requests') {
    return new ApiError(429, 'RATE_LIMITED', message);
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}` } });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // Validation failures are the client's fault, not a server error.
  if (err instanceof ZodError) {
    req.log?.warn({ issues: err.issues.length }, 'validation failed');
    if (res.headersSent) return;
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request failed validation.',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
    });
    return;
  }

  const status = err instanceof ApiError ? err.status : err.status || 500;
  const code = err instanceof ApiError ? err.code : 'INTERNAL_ERROR';
  const message =
    err instanceof ApiError ? err.message : 'An unexpected error occurred while processing the request.';

  if (status >= 500) {
    req.log?.error({ err }, 'request failed');
  } else {
    req.log?.warn({ code, message }, 'request rejected');
  }

  if (res.headersSent) return;
  res.status(status).json({
    error: {
      code,
      message,
      ...(err instanceof ApiError && err.details ? { details: err.details } : {}),
    },
  });
}
