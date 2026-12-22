import { createApp } from './app.js';
import { config } from './config.js';
import { logger } from './logger.js';
import { initDb, closeDb } from './db.js';

/**
 * Process entry point: boot the database (best-effort, with retry), start the
 * HTTP server, and shut down gracefully on SIGTERM/SIGINT so in-flight
 * requests finish and the connection pool closes.
 */
const app = createApp();

async function start() {
  await initDb();

  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT, env: config.NODE_ENV }, 'api listening');
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'shutting down');

    const force = setTimeout(() => {
      logger.error('forced shutdown after timeout');
      process.exit(1);
    }, 10_000);
    force.unref();

    server.close(async () => {
      await closeDb();
      logger.info('shutdown complete');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => logger.error({ reason }, 'unhandled rejection'));
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'uncaught exception');
    shutdown('uncaughtException');
  });
}

start();
