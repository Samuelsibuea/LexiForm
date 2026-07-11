import Database from 'better-sqlite3';
import { runMigrations, getSchemaVersion, getPendingMigrations, getAllMigrations } from '../lib/migrations';

function freshDb(): Database.Database {
  const db = new Database(':memory:');
  db.pragma('journal_mode = WAL');
  return db;
}

describe('Migration system', () => {
  it('getAllMigrations returns 5 migrations', () => {
    const all = getAllMigrations();
    expect(all.length).toBe(5);
    expect(all[0].name).toBe('initial_schema');
    expect(all[1].name).toBe('users_table');
    expect(all[2].name).toBe('push_subscriptions');
    expect(all[3].name).toBe('quiz_attempts_and_flashcards');
    expect(all[4].name).toBe('phase3_share_leaderboard_achievements_webhooks');
  });

  it('getSchemaVersion returns 0 on fresh db', () => {
    const db = freshDb();
    expect(getSchemaVersion(db)).toBe(0);
    db.close();
  });

  it('getPendingMigrations returns all 5 on fresh db', () => {
    const db = freshDb();
    const pending = getPendingMigrations(db);
    expect(pending.length).toBe(5);
    db.close();
  });

  it('runMigrations applies all migrations → version 5', () => {
    const db = freshDb();
    runMigrations(db);

    expect(getSchemaVersion(db)).toBe(5);
    expect(getPendingMigrations(db).length).toBe(0);
    db.close();
  });

  it('running migrations again is idempotent (no-op)', () => {
    const db = freshDb();
    runMigrations(db);
    // Run again — should not error, version stays 5
    runMigrations(db);
    expect(getSchemaVersion(db)).toBe(5);
    expect(getPendingMigrations(db).length).toBe(0);
    db.close();
  });

  it('creates quizzes table', () => {
    const db = freshDb();
    runMigrations(db);

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[];
    const names = tables.map(t => t.name);

    expect(names).toContain('quizzes');
    expect(names).toContain('analytics_events');
    expect(names).toContain('users');
    expect(names).toContain('push_subscriptions');
    expect(names).toContain('schema_migrations');
    db.close();
  });

  it('users table has correct schema', () => {
    const db = freshDb();
    runMigrations(db);

    const cols = db.prepare('PRAGMA table_info(users)').all() as { name: string; type: string; notnull: number }[];
    const colNames = cols.map(c => c.name);

    expect(colNames).toContain('id');
    expect(colNames).toContain('email');
    expect(colNames).toContain('password_hash');
    expect(colNames).toContain('name');
    expect(colNames).toContain('created_at');
    expect(colNames).toContain('updated_at');
    db.close();
  });

  it('push_subscriptions has user_id FK → users', () => {
    const db = freshDb();
    runMigrations(db);

    const fks = db.prepare('PRAGMA foreign_key_list(push_subscriptions)').all() as { table: string; from: string; to: string }[];
    expect(fks.length).toBeGreaterThan(0);
    expect(fks[0].table).toBe('users');
    expect(fks[0].from).toBe('user_id');
    db.close();
  });

  it('schema_migrations tracks applied versions', () => {
    const db = freshDb();
    runMigrations(db);

    const rows = db.prepare('SELECT version, name FROM schema_migrations ORDER BY version').all() as { version: number; name: string }[];
    expect(rows.length).toBe(5);
    expect(rows[0]).toEqual({ version: 1, name: 'initial_schema' });
    expect(rows[1]).toEqual({ version: 2, name: 'users_table' });
    expect(rows[2]).toEqual({ version: 3, name: 'push_subscriptions' });
    expect(rows[3]).toEqual({ version: 4, name: 'quiz_attempts_and_flashcards' });
    expect(rows[4]).toEqual({ version: 5, name: 'phase3_share_leaderboard_achievements_webhooks' });
    db.close();
  });
});
