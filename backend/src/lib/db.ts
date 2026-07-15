import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import logger from './logger';
import { config } from '../config';
import { runMigrations } from './migrations';

let db: Database.Database | null = null;

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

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
  logger.info('TTL cleanup stopped');
}

// ─ Share link operations (Phase 3) ───────────

export interface ShareLinkRow {
  id: string;
  quiz_id: string;
  slug: string;
  creator_id: string | null;
  expires_at: string;
  view_count: number;
  max_views: number | null;
  created_at: string;
}

export function createShareLink(input: {
  quizId: string;
  slug: string;
  creatorId?: string;
  expiresAt: string;
  maxViews?: number;
}): ShareLinkRow {
  const d = getDb();
  if (!d) throw new Error('Persistence disabled');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  d.prepare(
    `INSERT INTO share_links (id, quiz_id, slug, creator_id, expires_at, view_count, max_views, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
  ).run(id, input.quizId, input.slug, input.creatorId ?? null, input.expiresAt, input.maxViews ?? null, now);
  return { id, quiz_id: input.quizId, slug: input.slug, creator_id: input.creatorId ?? null, expires_at: input.expiresAt, view_count: 0, max_views: input.maxViews ?? null, created_at: now };
}

export function getShareLink(slug: string): ShareLinkRow | null {
  const d = getDb();
  if (!d) return null;
  const row = d.prepare(`SELECT * FROM share_links WHERE slug = ?`).get(slug) as ShareLinkRow | undefined;
  if (!row) return null;
  if (row.expires_at < new Date().toISOString()) return null;
  if (row.max_views !== null && row.view_count >= row.max_views) return null;
  return row;
}

export function incrementShareView(slug: string): void {
  const d = getDb();
  if (!d) return;
  d.prepare(`UPDATE share_links SET view_count = view_count + 1 WHERE slug = ?`).run(slug);
}

// ─ Leaderboard operations (Phase 3) ──────────

export interface LeaderboardRow {
  id: string;
  quiz_id: string;
  user_id: string | null;
  user_name: string | null;
  score: number;
  correct_count: number;
  total_questions: number;
  created_at: string;
}

export function addToLeaderboard(input: {
  quizId: string;
  userId?: string;
  userName?: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
}): void {
  const d = getDb();
  if (!d) return;
  const id = crypto.randomUUID();
  d.prepare(
    `INSERT INTO leaderboard (id, quiz_id, user_id, user_name, score, correct_count, total_questions, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, input.quizId, input.userId ?? null, input.userName ?? null, input.score, input.correctCount, input.totalQuestions, new Date().toISOString());
}

export function getLeaderboard(quizId: string, limit = 10): LeaderboardRow[] {
  const d = getDb();
  if (!d) return [];
  return d.prepare(
    `SELECT * FROM leaderboard WHERE quiz_id = ? ORDER BY score DESC, created_at ASC LIMIT ?`,
  ).all(quizId, limit) as LeaderboardRow[];
}

// ─ Achievement operations (Phase 3) ──────────

export interface AchievementRow {
  id: string;
  user_id: string;
  type: string;
  earned_at: string;
  meta: string | null;
}

export function grantAchievement(userId: string, type: string, meta?: Record<string, unknown>): boolean {
  const d = getDb();
  if (!d) return false;
  const id = crypto.randomUUID();
  try {
    d.prepare(
      `INSERT OR IGNORE INTO achievements (id, user_id, type, earned_at, meta) VALUES (?, ?, ?, ?, ?)`,
    ).run(id, userId, type, new Date().toISOString(), meta ? JSON.stringify(meta) : null);
    const changes = d.prepare(`SELECT changes() as c`).get() as { c: number };
    return changes.c > 0;
  } catch {
    return false;
  }
}

export function getAchievements(userId: string): AchievementRow[] {
  const d = getDb();
  if (!d) return [];
  return d.prepare(`SELECT * FROM achievements WHERE user_id = ? ORDER BY earned_at DESC`).all(userId) as AchievementRow[];
}

// ─ Webhook operations (Phase 3) ──────────────

export interface WebhookRow {
  id: string;
  user_id: string;
  url: string;
  event: string;
  secret: string | null;
  active: number;
  created_at: string;
}

export function createWebhook(input: { userId: string; url: string; event?: string; secret?: string }): WebhookRow {
  const d = getDb();
  if (!d) throw new Error('Persistence disabled');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  d.prepare(
    `INSERT INTO webhooks (id, user_id, url, event, secret, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)`,
  ).run(id, input.userId, input.url, input.event ?? 'quiz.completed', input.secret ?? null, now);
  return { id, user_id: input.userId, url: input.url, event: input.event ?? 'quiz.completed', secret: input.secret ?? null, active: 1, created_at: now };
}

export function getWebhooks(userId: string): WebhookRow[] {
  const d = getDb();
  if (!d) return [];
  return d.prepare(`SELECT * FROM webhooks WHERE user_id = ? AND active = 1`).all(userId) as WebhookRow[];
}

export function getActiveWebhooks(event: string): WebhookRow[] {
  const d = getDb();
  if (!d) return [];
  return d.prepare(`SELECT * FROM webhooks WHERE event = ? AND active = 1`).all(event) as WebhookRow[];
}

export function deleteWebhook(id: string, userId: string): boolean {
  const d = getDb();
  if (!d) return false;
  const info = d.prepare(`DELETE FROM webhooks WHERE id = ? AND user_id = ?`).run(id, userId);
  return info.changes > 0;
}
