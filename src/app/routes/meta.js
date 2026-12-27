import { Router } from 'express';
import os from 'node:os';
import { config } from '../config.js';
import { getDbStatus } from '../db.js';

export const metaRouter = Router();

metaRouter.get('/info', (_req, res) => {
  res.json({
    app: 'AWS Three-Tier Console API',
    version: '2.0.0',
    tier: 'application',
    runtime: `node ${process.version}`,
    platform: `${os.platform()} ${os.arch()}`,
    hostname: os.hostname(),
    region: config.AWS_REGION,
    environment: config.NODE_ENV,
    database: getDbStatus(),
    endpoints: [
      '/api/health',
      '/api/ready',
      '/api/info',
      '/api/auth/signin',
      '/api/auth/signup',
      '/api/auth/magic-link',
      '/api/topology',
      '/api/modules',
      '/api/environments',
      '/api/compare',
      '/api/cost-estimate',
      '/api/aws/connect',
      '/api/aws/test',
      '/api/aws/reconnect',
      '/api/aws/disconnect',
      '/api/aws/refresh',
      '/api/aws/permissions',
      '/api/aws/metrics',
      '/api/aws/resources',
      '/api/aws/security',
      '/api/aws/topology',
      '/api/aws/logs',
      '/api/aws/cost',
      '/api/github/status',
      '/api/github/workflows',
      '/api/github/runs',
      '/api/github/runs/:id/jobs',
    ],
  });
});
