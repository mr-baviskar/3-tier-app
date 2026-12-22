// @vitest-environment node
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp({ serveStatic: false });

describe('health & readiness', () => {
  it('GET /health reports liveness without touching the DB', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.body.status).toBe('UP');
    expect(res.body.checks.process).toBe('UP');
    expect(['PRESENT', 'ABSENT']).toContain(res.body.checks.awsCredentials);
    expect(typeof res.body.uptimeSeconds).toBe('number');
  });

  it('GET /api/health mirrors liveness under /api', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.status).toBe('UP');
  });

  it('GET /api/ready returns READY in demo mode', async () => {
    const res = await request(app).get('/api/ready').expect(200);
    expect(res.body.status).toBe('READY');
    expect(res.body.checks.database.ok).toBe(true);
  });

  it('sets an X-Request-Id header', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.headers['x-request-id']).toBeTruthy();
  });
});
