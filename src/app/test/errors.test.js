// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { ZodError } from 'zod';
import { ApiError, notFoundHandler, errorHandler } from '../errors.js';

function makeRes() {
  const res = { statusCode: 200, headersSent: false, body: undefined };
  res.status = vi.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((body) => {
    res.body = body;
    return res;
  });
  return res;
}

describe('ApiError helpers', () => {
  it('builds typed errors with the right status and code', () => {
    expect(ApiError.badRequest()).toMatchObject({ status: 400, code: 'BAD_REQUEST' });
    expect(ApiError.notFound()).toMatchObject({ status: 404, code: 'NOT_FOUND' });
    expect(ApiError.tooMany()).toMatchObject({ status: 429, code: 'RATE_LIMITED' });
    expect(ApiError.badRequest('nope', { field: 'x' }).details).toEqual({ field: 'x' });
  });
});

describe('notFoundHandler', () => {
  it('returns a JSON 404 describing the missing route', () => {
    const res = makeRes();
    notFoundHandler({ method: 'GET', path: '/nope' }, res);
    expect(res.statusCode).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.message).toContain('/nope');
  });
});

describe('errorHandler', () => {
  it('maps ZodError to a 400 validation payload', () => {
    const res = makeRes();
    const err = new ZodError([{ code: 'custom', path: ['range'], message: 'bad range' }]);
    errorHandler(err, {}, res, () => {});
    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0]).toEqual({ path: 'range', message: 'bad range' });
  });

  it('passes through ApiError status/code/details', () => {
    const res = makeRes();
    errorHandler(ApiError.badRequest('bad', { a: 1 }), {}, res, () => {});
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: { code: 'BAD_REQUEST', message: 'bad', details: { a: 1 } } });
  });

  it('hides internal error details behind a generic 500', () => {
    const res = makeRes();
    errorHandler(new Error('secret db string'), {}, res, () => {});
    expect(res.statusCode).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(res.body.error.message).not.toContain('secret');
  });

  it('does nothing when headers were already sent', () => {
    const res = makeRes();
    res.headersSent = true;
    errorHandler(new Error('late'), {}, res, () => {});
    expect(res.status).not.toHaveBeenCalled();
  });
});
