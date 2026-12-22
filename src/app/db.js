import mysql from 'mysql2/promise';
import { config, hasDatabaseConfig } from './config.js';
import { logger } from './logger.js';

/**
 * Database access with an explicit lifecycle:
 *   - credentials come from env OR AWS Secrets Manager (never a request)
 *   - the pool is created once, with retry + exponential backoff
 *   - `getDbStatus()` never throws, so it is safe for /ready
 *
 * The database is optional. When none is configured the module reports that
 * honestly — it never fabricates a "connected" claim.
 */
let pool = null;
let status = hasDatabaseConfig() ? 'disconnected' : 'demo';
let lastError = null;
let lastCheckedAt = new Date().toISOString();

export function isDemoMode() {
  return !hasDatabaseConfig();
}

export function getDbStatus() {
  return {
    mode: isDemoMode() ? 'demo' : 'configured',
    status,
    lastError: lastError ? String(lastError).slice(0, 300) : null,
    lastCheckedAt,
  };
}

async function resolveCredentials() {
  const base = {
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
  };
  if (!config.db.secretArn) return base;

  const { SecretsManagerClient, GetSecretValueCommand } = await import(
    '@aws-sdk/client-secrets-manager'
  );
  const client = new SecretsManagerClient({ region: config.AWS_REGION });
  const out = await client.send(new GetSecretValueCommand({ SecretId: config.db.secretArn }));
  const secret = JSON.parse(out.SecretString || '{}');
  return {
    host: secret.host || base.host,
    port: Number(secret.port) || base.port,
    user: secret.username || base.user,
    password: secret.password || base.password,
    database: secret.dbname || base.database,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Attempt to connect with exponential backoff. Resolves to true on success.
 * Non-fatal: callers keep a demo fallback so the API is always usable.
 */
export async function initDb({ attempts = 3, baseDelayMs = 200 } = {}) {
  if (isDemoMode()) {
    logger.info('no database configured — running with demo data');
    return false;
  }
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const creds = await resolveCredentials();
      const candidate = mysql.createPool({
        host: creds.host,
        port: creds.port,
        user: creds.user,
        password: creds.password,
        database: creds.database,
        waitForConnections: true,
        connectionLimit: config.db.poolSize,
        queueLimit: 0,
        connectTimeout: config.db.connectTimeoutMs,
      });
      const conn = await candidate.getConnection();
      await conn.query('SELECT 1');
      conn.release();
      pool = candidate;
      status = 'connected';
      lastError = null;
      lastCheckedAt = new Date().toISOString();
      logger.info({ host: creds.host }, 'database connected');
      return true;
    } catch (err) {
      lastError = err.message;
      status = 'error';
      lastCheckedAt = new Date().toISOString();
      logger.warn({ attempt, attempts, err: err.message }, 'database connection attempt failed');
      if (attempt < attempts) await sleep(baseDelayMs * 2 ** (attempt - 1));
    }
  }
  logger.error('database unavailable after retries — continuing in degraded mode');
  return false;
}

/** Lightweight readiness probe used by /ready. Returns true when usable. */
export async function pingDb() {
  if (isDemoMode()) return { ok: true, mode: 'demo' };
  if (!pool) return { ok: false, mode: 'configured', error: lastError || 'pool not initialised' };
  try {
    await pool.query('SELECT 1');
    status = 'connected';
    lastError = null;
    return { ok: true, mode: 'mysql' };
  } catch (err) {
    status = 'error';
    lastError = err.message;
    return { ok: false, mode: 'mysql', error: err.message };
  }
}

export async function closeDb() {
  if (pool) {
    await pool.end().catch(() => {});
    pool = null;
    status = 'closed';
  }
}
