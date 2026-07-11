import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import logger from './logger';
import { config } from '../config';
import { runMigrations } from './migrations';

let db: Database.Database | null = null;

export function getDb(): Database.Database | null {
  if (!config.usePersistence) return null;
  if (db) return db;
  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  db = new Database(config.dbPath);
  db.pragma('journal_mode = WAL');
  runMigrations(db);
  return db;
}

// ── Quiz operations ──────────────────────────────────────────

export function saveQuiz(record: {
  id: string;
  payload: string;
  generator: string;
  created_at: string;
  expires_at: string;
}): void {
  const d = getDb();
  if (!d) return;
  d.prepare(
    `INSERT OR REPLACE INTO quizzes (id, payload, generator, created_at, expires_at)
     VALUES (@id, @payload, @generator, @created_at, @expires_at)`
  ).run(record);
}

export function getQuiz(id: string): string | null {
  const d = getDb();
  if (!d) return null;
  const row = d.prepare(`SELECT payload FROM quizzes WHERE id = ? AND expires_at > ?`).get(id, new Date().toISOString()) as
    | { payload: string }
    | undefined;
  return row ? row.payload : null;
}

/** Store an analytics event (Phase 2 persistence). */
export function saveAnalyticsEvent(e: {
  type: string;
  quizId?: string;
  generator?: string;
  questionCount?: number;
  score?: number;
  meta?: Record<string, unknown>;
}): void {
  const d = getDb();
  if (!d) return;
  d.prepare(
    `INSERT INTO analytics_events (type, quiz_id, generator, question_count, score, meta, created_at)
     VALUES (@type, @quizId, @generator, @questionCount, @score, @meta, @created_at)`
  ).run({
    type: e.type,
    quizId: e.quizId ?? null,
    generator: e.generator ?? null,
    questionCount: e.questionCount ?? null,
    score: e.score ?? null,
    meta: e.meta ? JSON.stringify(e.meta) : null,
    created_at: new Date().toISOString(),
  });
}

export function getAnalyticsSummary(): { generated: number; completed: number; shared: number } {
  const d = getDb();
  if (!d) return { generated: 0, completed: 0, shared: 0 };
  const q = (t: string) =>
    (d.prepare(`SELECT COUNT(*) AS c FROM analytics_events WHERE type = ?`).get(t) as { c: number }).c;
  return { generated: q('quiz_generated'), completed: q('quiz_completed'), shared: q('quiz_shared') };
}

/** Remove expired quizzes. Returns count removed. */
export function cleanupExpired(): number {
  const d = getDb();
  if (!d) return 0;
  const info = d.prepare(`DELETE FROM quizzes WHERE expires_at <= ?`).run(new Date().toISOString());
  const n = info.changes;
  if (n > 0) logger.info({ removed: n }, 'expired quizzes cleaned');
  return n;
}

// ── User operations ──────────────────────────────────────────

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string | null;
  created_at: string;
  updated_at: string;
}

export function createUser(input: { email: string; passwordHash: string; name?: string }): UserRow {
  const d = getDb();
  if (!d) throw new Error('Persistence disabled');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  d.prepare(
    `INSERT INTO users (id, email, password_hash, name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, input.email, input.passwordHash, input.name ?? null, now, now);
  return {
    id,
    email: input.email,
    password_hash: input.passwordHash,
    name: input.name ?? null,
    created_at: now,
    updated_at: now,
  };
}

export function findUserByEmail(email: string): UserRow | null {
  const d = getDb();
  if (!d) return null;
  const row = d.prepare(`SELECT * FROM users WHERE email = ?`).get(email) as UserRow | undefined;
  return row ?? null;
}

export function getUserById(id: string): UserRow | null {
  const d = getDb();
  if (!d) return null;
  const row = d.prepare(`SELECT * FROM users WHERE id = ?`).get(id) as UserRow | undefined;
  return row ?? null;
}

// ── Push subscription operations ─────────────────────────────

export interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  keys_p256dh: string;
  keys_auth: string;
  created_at: string;
}

export function savePushSubscription(input: {
  userId: string;
  endpoint: string;
  keysP256dh: string;
  keysAuth: string;
}): void {
  const d = getDb();
  if (!d) return;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  d.prepare(
    `INSERT OR REPLACE INTO push_subscriptions (id, user_id, endpoint, keys_p256dh, keys_auth, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, input.userId, input.endpoint, input.keysP256dh, input.keysAuth, now);
}

export function removePushSubscription(userId: string, endpoint: string): void {
  const d = getDb();
  if (!d) return;
  d.prepare(`DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?`).run(userId, endpoint);
}

export function getPushSubscriptions(userId: string): PushSubscriptionRow[] {
  const d = getDb();
  if (!d) return [];
  return d.prepare(`SELECT * FROM push_subscriptions WHERE user_id = ?`).all(userId) as PushSubscriptionRow[];
}

// ── Quiz attempt operations (Phase 2B/2C) ──────────────────────

export interface QuizAttemptRow {
  id: string;
  user_id: string | null;
  quiz_id: string;
  topic: string | null;
  difficulty: string;
  score: number;
  total_questions: number;
  correct_count: number;
  answers: string;
  created_at: string;
}

export function saveQuizAttempt(input: {
  id: string;
  userId?: string;
  quizId: string;
  topic?: string;
  difficulty: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  answers: string;
}): void {
  const d = getDb();
  if (!d) return;
  const now = new Date().toISOString();
  d.prepare(
    `INSERT INTO quiz_attempts (id, user_id, quiz_id, topic, difficulty, score, total_questions, correct_count, answers, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.id, input.userId ?? null, input.quizId, input.topic ?? null,
    input.difficulty, input.score, input.totalQuestions, input.correctCount,
    input.answers, now,
  );
}

export function getQuizAttempts(userId: string, limit = 20): QuizAttemptRow[] {
  const d = getDb();
  if (!d) return [];
  return d.prepare(
    `SELECT * FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
  ).all(userId, limit) as QuizAttemptRow[];
}

export function getUserStats(userId: string): {
  totalAttempts: number;
  avgScore: number;
  totalQuestions: number;
  totalCorrect: number;
} {
  const d = getDb();
  if (!d) return { totalAttempts: 0, avgScore: 0, totalQuestions: 0, totalCorrect: 0 };
  const row = d.prepare(
    `SELECT
      COUNT(*) as totalAttempts,
      AVG(score) as avgScore,
      SUM(total_questions) as totalQuestions,
      SUM(correct_count) as totalCorrect
    FROM quiz_attempts WHERE user_id = ?`,
  ).get(userId) as { totalAttempts: number; avgScore: number | null; totalQuestions: number | null; totalCorrect: number | null };
  return {
    totalAttempts: row.totalAttempts || 0,
    avgScore: row.avgScore ? Math.round(row.avgScore * 100) / 100 : 0,
    totalQuestions: row.totalQuestions || 0,
    totalCorrect: row.totalCorrect || 0,
  };
}

// ── Flashcard operations (Phase 2C) ───────────────────────────

export interface FlashcardRow {
  id: string;
  user_id: string | null;
  quiz_id: string | null;
  front: string;
  back: string;
  topic: string | null;
  sm2_interval: number;
  sm2_repetitions: number;
  sm2_easiness: number;
  sm2_next_review: string;
  created_at: string;
  updated_at: string;
}

export function saveFlashcard(input: {
  id: string;
  userId?: string;
  quizId?: string;
  front: string;
  back: string;
  topic?: string;
  sm2NextReview: string;
}): void {
  const d = getDb();
  if (!d) return;
  const now = new Date().toISOString();
  d.prepare(
    `INSERT OR REPLACE INTO flashcards
      (id, user_id, quiz_id, front, back, topic, sm2_interval, sm2_repetitions, sm2_easiness, sm2_next_review, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 0, 2.5, ?, ?, ?)`,
  ).run(
    input.id, input.userId ?? null, input.quizId ?? null,
    input.front, input.back, input.topic ?? null,
    input.sm2NextReview, now, now,
  );
}

export function getFlashcards(userId?: string, limit = 50): FlashcardRow[] {
  const d = getDb();
  if (!d) return [];
  if (userId) {
    return d.prepare(
      `SELECT * FROM flashcards WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
    ).all(userId, limit) as FlashcardRow[];
  }
  return d.prepare(
    `SELECT * FROM flashcards ORDER BY created_at DESC LIMIT ?`,
  ).all(limit) as FlashcardRow[];
}

export function getDueFlashcards(userId?: string): FlashcardRow[] {
  const d = getDb();
  if (!d) return [];
  const now = new Date().toISOString();
  if (userId) {
    return d.prepare(
      `SELECT * FROM flashcards WHERE user_id = ? AND sm2_next_review <= ? ORDER BY sm2_next_review ASC`,
    ).all(userId, now) as FlashcardRow[];
  }
  return d.prepare(
    `SELECT * FROM flashcards WHERE sm2_next_review <= ? ORDER BY sm2_next_review ASC`,
  ).all(now) as FlashcardRow[];
}

export function updateFlashcardSM2(
  cardId: string,
  interval: number,
  repetitions: number,
  easiness: number,
  nextReview: string,
): void {
  const d = getDb();
  if (!d) return;
  d.prepare(
    `UPDATE flashcards SET sm2_interval = ?, sm2_repetitions = ?, sm2_easiness = ?, sm2_next_review = ?, updated_at = ? WHERE id = ?`,
  ).run(interval, repetitions, easiness, nextReview, new Date().toISOString(), cardId);
}

/** Schedule TTL cleanup every hour (best-effort, dev/preview). */
export function startTtlCleanup(): NodeJS.Timeout | null {
  if (!config.usePersistence) return null;
  return setInterval(() => {
    try {
      cleanupExpired();
    } catch (e) {
      logger.error(e, 'ttl cleanup failed');
    }
  }, 60 * 60 * 1000);
}

/** Stop TTL cleanup interval (for graceful shutdown). */
export function stopTtlCleanup(): void {
  // Called during graceful shutdown — interval handle is not stored globally,
  // but clearInterval on the returned handle is handled by the caller.
  // In production with persistence off, this is a no-op.
  logger.info('TTL cleanup stopped');
}
