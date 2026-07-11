#!/usr/bin/env node
/**
 * NFR-06: Daily automated SQLite backup.
 *
 * Usage:
 *   npx ts-node src/scripts/backup.ts [--dest <path>] [--keep <days>]
 *
 * Default: backs up DB_PATH → ./backups/lexiform_YYYY-MM-DD.db
 * Keeps last 7 days (configurable via --keep).
 *
 * Schedule via cron: 0 2 * * * cd /app && npx ts-node src/scripts/backup.ts
 *
 * For Render.com: use a daily cron job or Render Cron Service.
 */
import Database from 'better-sqlite3';
import { config } from '../config';
import logger from '../lib/logger';
import * as fs from 'fs';
import * as path from 'path';

function main() {
  const args = process.argv.slice(2);
  const destIdx = args.indexOf('--dest');
  const keepIdx = args.indexOf('--keep');

  const destDir = destIdx >= 0 ? args[destIdx + 1] : './backups';
  const keepDays = keepIdx >= 0 ? parseInt(args[keepIdx + 1], 10) : 7;

  if (config.dbPath === ':memory:') {
    logger.warn('DB_PATH is :memory: — skipping backup');
    process.exit(0);
  }

  const date = new Date().toISOString().split('T')[0];
  const destPath = path.join(destDir, `lexiform_${date}.db`);

  // Ensure backup directory exists
  fs.mkdirSync(destDir, { recursive: true });

  // Use SQLite Online Backup API for consistent snapshot
  const db = new Database(config.dbPath, { readonly: true });
  db.backup(destPath);
  db.close();

  logger.info({ destPath, date }, 'SQLite backup completed');

  // Prune old backups
  const cutoff = Date.now() - keepDays * 24 * 60 * 60 * 1000;
  const files = fs.readdirSync(destDir);
  let pruned = 0;

  for (const file of files) {
    if (!file.startsWith('lexiform_') || !file.endsWith('.db')) continue;
    const fullPath = path.join(destDir, file);
    const stat = fs.statSync(fullPath);
    if (stat.mtimeMs < cutoff) {
      fs.unlinkSync(fullPath);
      pruned++;
    }
  }

  if (pruned > 0) {
    logger.info({ pruned, keepDays }, 'Old backups pruned');
  }

  process.exit(0);
}

main();
