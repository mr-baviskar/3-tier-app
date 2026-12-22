import { Router } from 'express';
import { config } from '../config.js';
import { pingDb, getDbStatus } from '../db.js';

/**
 * Liveness + readiness. `/health` only proves the process is up (no I/O), so
 * orchestrators do not restart a healthy pod whose DB is briefly down.
 * `/ready` performs the DB probe.
 */
export const healthRouter = Router();

// Presence-only diagnostics. Never expose values — only whether the runtime
// actually received them. A missing signing-credential pair is the top cause
// of "Could not load credentials from any providers" on cross-account AssumeRole.
const hasAwsCredentials = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

healthRouter.get('/health', (_req, res) => {
  res.json({
    status: 'UP',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    environment: config.NODE_ENV,
    region: config.AWS_REGION,
    checks: {
      process: 'UP',
      awsCredentials: hasAwsCredentials ? 'PRESENT' : 'ABSENT',
      appAccountId: config.aws.appAccountId ? 'SET' : 'UNSET',
    },
  });
});

healthRouter.get('/ready', async (_req, res) => {
  const db = await pingDb();
  const ready = db.ok;
  res.status(ready ? 200 : 503).json({
    status: ready ? 'READY' : 'NOT_READY',
    timestamp: new Date().toISOString(),
    checks: { database: db },
    db: getDbStatus(),
  });
});
