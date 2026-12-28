import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { pinoHttp } from 'pino-http';
import { randomUUID } from 'node:crypto';
import { config } from './config.js';
import { logger } from './logger.js';
import { apiRouter } from './routes/index.js';
import { healthRouter } from './routes/health.js';
import { metricsRouter } from './routes/metrics.js';
import { incInFlight, decInFlight, recordRequest } from './metrics.js';
import { errorHandler, notFoundHandler } from './errors.js';
import { corsMiddleware, globalRateLimit, securityHeaders } from './middleware/security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = process.env.STATIC_DIR || path.resolve(__dirname, '..', '..', 'dist');

/**
 * Build the Express app. Kept separate from `index.js` so tests (and the
 * Vercel function) can import it without opening a listening socket.
 */
export function createApp({ serveStatic = true } = {}) {
  const app = express();

  // Behind CloudFront/ALB/Nginx the client IP arrives via X-Forwarded-For.
  app.set('trust proxy', config.isProd ? 1 : false);
  app.disable('x-powered-by');

  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const id = req.headers['x-request-id'] || randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
      },
      autoLogging: { ignore: (req) => req.url === '/api/health' },
    }),
  );

  // Prometheus request instrumentation. `/metrics` itself is excluded so a
  // scrape never inflates the very counters it reports.
  app.use((req, res, next) => {
    if (req.path === '/metrics') return next();
    const startedAt = process.hrtime.bigint();
    incInFlight();
    res.on('finish', () => {
      decInFlight();
      recordRequest(req.method, res.statusCode, Number(process.hrtime.bigint() - startedAt) / 1e9);
    });
    next();
  });

  app.use(securityHeaders());
  app.use(corsMiddleware());
  app.use(express.json({ limit: '32kb' }));

  // Health + metrics at the root for load balancers and scrapers, and under
  // /api for the console.
  app.use(healthRouter);
  app.use(metricsRouter);
  app.use('/api', globalRateLimit(), apiRouter);

  if (serveStatic && fs.existsSync(DIST_DIR)) {
    app.use(
      express.static(DIST_DIR, {
        maxAge: '1y',
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
        },
      }),
    );
    // SPA fallback: unknown non-API GETs return the app shell.
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
  }

  // Unknown /api routes must 404 as JSON, never fall through to HTML.
  app.use('/api', notFoundHandler);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
