import { Router } from 'express';
import { renderMetrics } from '../metrics.js';
import { getDbStatus } from '../db.js';

/**
 * Prometheus scrape endpoint. Public and side-effect free (like `/health`) so
 * a scraper can read it without credentials. Served at `/metrics`; on Vercel
 * the `/metrics` rewrite in vercel.json routes this path to the handler.
 */
export const metricsRouter = Router();

metricsRouter.get('/metrics', (_req, res) => {
  res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.set('Cache-Control', 'no-store');
  res.send(renderMetrics({ dbStatus: getDbStatus() }));
});
