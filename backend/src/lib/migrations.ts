import Database from 'better-sqlite3';
import logger from './logger';

/**
 * Versioned migration system.
 * Each migration is a SQL string + version number.
 * The `schema_migrations` table tracks applied versions.
 * Migrations are idempotent-safe (use IF NOT EXISTS) and run in order.
 */

interface Migration {
  version: number;
  name: string;
  sql: string;
}

const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS quizzes (
        id TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        generator TEXT NOT NULL DEFAULT 'mock',
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_quizzes_expires ON quizzes(expires_at);

      CREATE TABLE IF NOT EXISTS analytics_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        quiz_id TEXT,
        generator TEXT,
        question_count INTEGER,
        score REAL,
        meta TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(type);
      CREATE INDEX IF NOT EXISTS idx_events_created ON analytics_events(created_at);
    `,
  },
  {
    version: 2,
    name: 'users_table',
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `,
  },
  {
    version: 3,
    name: 'push_subscriptions',
    sql: `
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        endpoint TEXT NOT NULL,
        keys_p256dh TEXT NOT NULL,
        keys_auth TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_push_user ON push_subscriptions(user_id);
    `,
  },
  {
    version: 4,
    name: 'quiz_attempts_and_flashcards',
    sql: `
      CREATE TABLE IF NOT EXISTS quiz_attempts (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        quiz_id TEXT NOT NULL,
        topic TEXT,
        difficulty TEXT NOT NULL DEFAULT 'medium',
        score REAL NOT NULL,
        total_questions INTEGER NOT NULL,
        correct_count INTEGER NOT NULL,
        answers TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_attempts_user ON quiz_attempts(user_id);
      CREATE INDEX IF NOT EXISTS idx_attempts_quiz ON quiz_attempts(quiz_id);
      CREATE INDEX IF NOT EXISTS idx_attempts_created ON quiz_attempts(created_at);

      CREATE TABLE IF NOT EXISTS flashcards (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        quiz_id TEXT,
        front TEXT NOT NULL,
        back TEXT NOT NULL,
        topic TEXT,
        -- SM-2 spaced repetition fields
        sm2_interval INTEGER NOT NULL DEFAULT 0,
        sm2_repetitions INTEGER NOT NULL DEFAULT 0,
        sm2_easiness REAL NOT NULL DEFAULT 2.5,
        sm2_next_review TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_flashcards_user ON flashcards(user_id);
      CREATE INDEX IF NOT EXISTS idx_flashcards_review ON flashcards(sm2_next_review);
    `,
  },
];

// ─ Migration v5: Phase 3 — sharing, leaderboard, achievements, webhooks, question pools

migrations.push({
  version: 5,
  name: 'phase3_share_leaderboard_achievements_webhooks',
  sql: `
    -- Share links with expiry + view count
    CREATE TABLE IF NOT EXISTS share_links (
      id TEXT PRIMARY KEY,
      quiz_id TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      creator_id TEXT,
      expires_at TEXT NOT NULL,
      view_count INTEGER NOT NULL DEFAULT 0,
      max_views INTEGER,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_share_slug ON share_links(slug);
    CREATE INDEX IF NOT EXISTS idx_share_quiz ON share_links(quiz_id);

    -- Leaderboard per quiz
    CREATE TABLE IF NOT EXISTS leaderboard (
      id TEXT PRIMARY KEY,
      quiz_id TEXT NOT NULL,
      user_id TEXT,
      user_name TEXT,
      score REAL NOT NULL,
      correct_count INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_leaderboard_quiz ON leaderboard(quiz_id, score DESC);

    -- Achievement system
    CREATE TABLE IF NOT EXISTS achievements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      earned_at TEXT NOT NULL,
      meta TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_achievements_user ON achievements(user_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_achievements_user_type ON achievements(user_id, type);

    -- Webhook subscriptions for quiz completion
    CREATE TABLE IF NOT EXISTS webhooks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      url TEXT NOT NULL,
      event TEXT NOT NULL DEFAULT 'quiz.completed',
      secret TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_webhooks_user ON webhooks(user_id);
    CREATE INDEX IF NOT EXISTS idx_webhooks_event ON webhooks(event);
  `,
});

/**
 * Run all pending migrations in a single transaction.
 * Safe to call on every startup — skips already-applied migrations.
 */
export function runMigrations(d: Database.Database): void {
  // Ensure migrations tracking table exists
  d.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const applied = new Set(
    (d.prepare('SELECT version FROM schema_migrations').all() as { version: number }[]).map(r => r.version),
  );

  const pending = migrations.filter(m => !applied.has(m.version));

  if (pending.length === 0) {
    logger.info({ totalMigrations: migrations.length }, 'all migrations already applied');
    return;
  }

  for (const migration of pending) {
    const tx = d.transaction(() => {
      d.exec(migration.sql);
      d.prepare(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
      ).run(migration.version, migration.name, new Date().toISOString());
    });
    tx();
    logger.info({ version: migration.version, name: migration.name }, 'migration applied');
  }

  logger.info({ applied: pending.length, total: migrations.length }, 'migrations complete');
}

/**
 * Get current schema version (highest applied migration version).
 * Returns 0 if no migrations have been applied or table doesn't exist yet.
 */
export function getSchemaVersion(d: Database.Database): number {
  d.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);
  const row = d.prepare('SELECT MAX(version) AS v FROM schema_migrations').get() as { v: number | null } | undefined;
  return row?.v ?? 0;
}

/**
 * Get list of pending migrations (not yet applied).
 */
export function getPendingMigrations(d: Database.Database): Migration[] {
  d.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);
  const applied = new Set(
    (d.prepare('SELECT version FROM schema_migrations').all() as { version: number }[]).map(r => r.version),
  );
  return migrations.filter(m => !applied.has(m.version));
}

/**
 * Get all migration definitions.
 */
export function getAllMigrations(): readonly Migration[] {
  return migrations;
}
