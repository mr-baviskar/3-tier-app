import { Router } from 'express';
import { z } from 'zod';
import { MODULES, ENVIRONMENTS, TOPOLOGY } from '../catalog.js';
import { estimateCost } from '../cost.js';

export const catalogRouter = Router();

catalogRouter.get('/topology', (_req, res) => {
  res.json({ source: 'static', ...TOPOLOGY });
});

catalogRouter.get('/modules', (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const category = String(req.query.category || '').toLowerCase();
  const items = MODULES.filter((m) => {
    const matchesQuery =
      !q || m.name.includes(q) || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    const matchesCategory = !category || m.category.toLowerCase() === category;
    return matchesQuery && matchesCategory;
  });
  const categories = [...new Set(MODULES.map((m) => m.category))];
  res.json({ source: 'static', total: items.length, categories, modules: items });
});

catalogRouter.get('/modules/:name', (req, res) => {
  const mod = MODULES.find((m) => m.name === req.params.name);
  if (!mod) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: `No module named '${req.params.name}'` } });
  }
  res.json({ source: 'static', module: mod });
});

catalogRouter.get('/environments', (_req, res) => {
  res.json({
    source: 'static',
    environments: Object.entries(ENVIRONMENTS).map(([id, env]) => ({ id, ...env })),
  });
});

catalogRouter.get('/environments/:id', (req, res) => {
  const env = ENVIRONMENTS[req.params.id];
  if (!env) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: `No environment '${req.params.id}'` } });
  }
  res.json({ source: 'static', id: req.params.id, ...env });
});

catalogRouter.get('/compare', (req, res) => {
  const ids = String(req.query.ids || 'dev,prod')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const unknown = ids.filter((id) => !ENVIRONMENTS[id]);
  if (unknown.length) {
    return res.status(400).json({ error: { code: 'UNKNOWN_ENVIRONMENT', message: `Unknown: ${unknown.join(', ')}` } });
  }
  res.json({ source: 'static', ids, environments: ids.map((id) => ({ id, ...ENVIRONMENTS[id] })) });
});

const costSchema = z.object({
  environment: z.string().optional(),
  instanceType: z.string().optional(),
  asgSize: z.coerce.number().int().min(1).max(50).optional(),
  natCount: z.coerce.number().int().min(0).max(3).optional(),
  rdsClass: z.string().optional(),
  multiAz: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  storageGb: z.coerce.number().int().min(5).max(2000).optional(),
  trafficGb: z.coerce.number().min(0).max(100000).optional(),
});

catalogRouter.get('/cost-estimate', (req, res, next) => {
  try {
    const { multiAz, ...rest } = costSchema.parse(req.query);
    res.json({ source: 'estimate', ...estimateCost({ ...rest, ...(multiAz === undefined ? {} : { multiAz }) }) });
  } catch (err) {
    next(err);
  }
});
