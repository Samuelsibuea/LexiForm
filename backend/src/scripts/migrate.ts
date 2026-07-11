#!/usr/bin/env node
/**
 * Migration CLI — run pending database migrations.
 *
 * Usage:
 *   npx ts-node src/scripts/migrate.ts              # Run pending migrations
 *   npx ts-node src/scripts/migrate.ts --status      # Show migration status
 *
 * Environment variables:
 *   USE_PERSISTENCE=true (default)
 *   DB_PATH=./data/lexiform.sqlite (default)
 */
import dotenv from 'dotenv';
dotenv.config();

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { runMigrations, getSchemaVersion, getPendingMigrations, getAllMigrations } from '../lib/migrations';
import { config } from '../config';
import logger from '../lib/logger';

function main(): void {
  if (!config.usePersistence) {
    console.error('USE_PERSISTENCE=false — nothing to migrate.');
    process.exit(0);
  }

  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const db = new Database(config.dbPath);
  db.pragma('journal_mode = WAL');

  const cmd = process.argv[2];

  if (cmd === '--status') {
    const current = getSchemaVersion(db);
    const pending = getPendingMigrations(db);
    const all = getAllMigrations();

    console.log('\n=== Migration Status ===');
    console.log(`Current schema version: ${current}`);
    console.log(`Total migrations defined: ${all.length}`);
    console.log(`Pending: ${pending.length}`);

    if (pending.length > 0) {
      console.log('\nPending migrations:');
      for (const m of pending) {
        console.log(`  [v${m.version}] ${m.name}`);
      }
    } else {
      console.log('\n✓ All migrations applied.');
    }

    db.close();
    process.exit(0);
  }

  // Run migrations
  console.log('Running migrations...');
  runMigrations(db);

  const version = getSchemaVersion(db);
  console.log(`\n✓ Schema version: ${version}`);
  db.close();
  process.exit(0);
}

main();
