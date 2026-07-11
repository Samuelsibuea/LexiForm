import logger from './logger';
import { getDb, saveAnalyticsEvent, getAnalyticsSummary } from './db';

export type AnalyticsEvent = {
  type: 'quiz_generated' | 'quiz_played' | 'quiz_shared' | 'quiz_completed' | 'user_registered' | 'user_login' | 'push_subscribed';
  quizId?: string;
  generator?: string;
  questionCount?: number;
  score?: number;
  meta?: Record<string, unknown>;
};

// In-memory fallback only when persistence is disabled.
const buffer: AnalyticsEvent[] = [];
const MAX = 1000;

export function trackEvent(e: AnalyticsEvent): void {
  const db = getDb();
  if (db) {
    saveAnalyticsEvent(e);
  } else {
    buffer.push(e);
    if (buffer.length > MAX) buffer.shift();
  }
  logger.info({ event: e.type, quizId: e.quizId }, 'analytics');
}

export function getEvents(): AnalyticsEvent[] {
  if (getDb()) return []; // persisted; not buffered in memory
  return [...buffer];
}

export function summarize(): { generated: number; completed: number; shared: number } {
  if (getDb()) return getAnalyticsSummary();
  return {
    generated: buffer.filter((e) => e.type === 'quiz_generated').length,
    completed: buffer.filter((e) => e.type === 'quiz_completed').length,
    shared: buffer.filter((e) => e.type === 'quiz_shared').length,
  };
}
