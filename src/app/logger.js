import pino from 'pino';
import { config } from './config.js';

const level = config.isTest ? 'silent' : config.LOG_LEVEL;

export const logger = pino({
  level,
  base: { service: 'three-tier-api', env: config.NODE_ENV },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      '*.password',
      'db.password',
      'DB_PASSWORD',
    ],
    censor: '[redacted]',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
