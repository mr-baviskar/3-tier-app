// @vitest-environment node
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const app = createApp({ serveStatic: false });

describe('catalogue routes', () => {
  it('GET /api/topology returns nodes and edges', async () => {
    const res = await request(app).get('/api/topology').expect(200);
    expect(res.body.nodes.length).toBeGreaterThan(5);
    expect(res.body.edges.length).toBeGreaterThan(5);
    expect(res.body.nodes.map((n) => n.id)).toContain('alb');
  });

  it('GET /api/modules lists all modules', async () => {
    const res = await request(app).get('/api/modules').expect(200);
    expect(res.body.modules.length).toBe(11);
    expect(res.body.categories.length).toBeGreaterThan(3);
  });

  it('GET /api/modules filters by query and category', async () => {
    const byQuery = await request(app).get('/api/modules?q=vpc').expect(200);
    expect(byQuery.body.modules.map((m) => m.name)).toContain('vpc');

    const byCategory = await request(app).get('/api/modules?category=Database').expect(200);
    expect(byCategory.body.modules.every((m) => m.category === 'Database')).toBe(true);
  });

  it('GET /api/modules/:name returns one module, 404 unknown', async () => {
    const res = await request(app).get('/api/modules/rds').expect(200);
    expect(res.body.module.name).toBe('rds');
    await request(app).get('/api/modules/nope').expect(404);
  });

  it('GET /api/environments returns all three', async () => {
    const res = await request(app).get('/api/environments').expect(200);
    expect(res.body.environments.map((e) => e.id)).toEqual(['dev', 'staging', 'prod']);
  });

  it('GET /api/environments/:id returns one, 404 unknown', async () => {
    const res = await request(app).get('/api/environments/prod').expect(200);
    expect(res.body.params.rdsMultiAz).toBe(true);
    await request(app).get('/api/environments/nope').expect(404);
  });

  it('GET /api/compare diffs environments, rejects unknown', async () => {
    const res = await request(app).get('/api/compare?ids=dev,prod').expect(200);
    expect(res.body.environments.length).toBe(2);
    await request(app).get('/api/compare?ids=dev,ghost').expect(400);
  });
});

describe('cost estimation', () => {
  it('GET /api/cost-estimate returns a breakdown with defaults', async () => {
    const res = await request(app).get('/api/cost-estimate').expect(200);
    expect(res.body.monthlyTotal).toBeGreaterThan(0);
    expect(res.body.lineItems.length).toBeGreaterThan(4);
    expect(res.body.tips.length).toBeGreaterThan(0);
  });

  it('scales with inputs', async () => {
    const small = await request(app).get('/api/cost-estimate?asgSize=1&natCount=1').expect(200);
    const big = await request(app)
      .get('/api/cost-estimate?asgSize=6&natCount=3&instanceType=c6i.xlarge&multiAz=true&storageGb=500')
      .expect(200);
    expect(big.body.monthlyTotal).toBeGreaterThan(small.body.monthlyTotal);
  });

  it('rejects out-of-range values', async () => {
    await request(app).get('/api/cost-estimate?asgSize=999').expect(400);
  });
});
