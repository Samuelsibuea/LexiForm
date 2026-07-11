import dotenv from 'dotenv';
dotenv.config();

import { createApp } from './app';
import { config } from './config';
import { startTtlCleanup, stopTtlCleanup } from './lib/db';
import { initPush } from './lib/push';
import logger from './lib/logger';

const app = createApp();
startTtlCleanup();
initPush();

const server = app.listen(config.port, () => {
  logger.info(
    {
      port: config.port,
      persistence: config.usePersistence,
      env: config.nodeEnv,
    },
    'LexiForm backend listening'
  );
});

/**
 * Graceful shutdown (NFR-12: zero-downtime deployment).
 * On SIGTERM/SIGINT:
 * 1. Stop accepting new connections.
 * 2. Wait for in-flight requests to finish (timeout 10s).
 * 3. Close DB, stop TTL cleanup.
 * 4. Exit cleanly.
 */
function gracefulShutdown(signal: string) {
  logger.info({ signal }, 'Graceful shutdown initiated');

  server.close((err) => {
    if (err) {
      logger.error({ err }, 'Error closing server');
      process.exit(1);
    }

    stopTtlCleanup();
    logger.info('Server closed, cleanup done. Exiting.');
    process.exit(0);
  });

  // Force exit after 10s if server.close hangs
  setTimeout(() => {
    logger.error('Forced exit after 10s timeout');
    process.exit(1);
  }, 10_000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
