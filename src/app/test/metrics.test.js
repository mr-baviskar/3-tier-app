// @vitest-environment node
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp({ serveStatic: false });

const countOf = (text) => {
  const m = text.match(/http_requests_total\{method="GET",status="200"\} (\d+)/);
  return m ? Number(m[1]) : 0;
};

describe('prometheus metrics', () => {
  it('GET /metrics returns the Prometheus text exposition format', async () => {
    const res = await request(app).get('/metrics').expect(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('three_tier_up 1');
    expect(res.text).toContain('process_uptime_seconds');
    expect(res.text).toContain('# TYPE http_requests_total counter');
  });

  it('counts a prior request by method and status', async () => {
    await request(app).get('/api/health').expect(200);
    const res = await request(app).get('/metrics').expect(200);
    expect(res.text).toMatch(/http_requests_total\{method="GET",status="200"\} \d+/);
  });

  it('does not count the scrape request itself', async () => {
    const before = await request(app).get('/metrics').expect(200);
    await request(app).get('/metrics').expect(200);
    const after = await request(app).get('/metrics').expect(200);
    expect(countOf(after.text)).toBe(countOf(before.text));
  });
});
