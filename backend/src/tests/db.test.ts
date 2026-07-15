import {
  getDb,
  saveQuiz,
  getQuiz,
  cleanupExpired,
  saveAnalyticsEvent,
  getAnalyticsSummary,
  createUser,
  findUserByEmail,
  getUserById,
  savePushSubscription,
  removePushSubscription,
  getPushSubscriptions,
  saveQuizAttempt,
  getQuizAttempts,
  getUserStats,
  saveFlashcard,
  getFlashcards,
  getDueFlashcards,
  updateFlashcardSM2,
  startTtlCleanup,
  stopTtlCleanup,
  createShareLink,
  getShareLink,
  incrementShareView,
  addToLeaderboard,
  getLeaderboard,
  grantAchievement,
  getAchievements,
  createWebhook,
  getWebhooks,
  getActiveWebhooks,
  deleteWebhook,
} from '../lib/db';
import { v4 as uuidv4 } from 'uuid';

describe('db layer', () => {
  it('getDb returns live sqlite in test', () => {
    const d = getDb();
    expect(d).not.toBeNull();
  });

  it('quiz save/get/cleanupExpired', () => {
    const id = uuidv4();
    const now = new Date();
    saveQuiz({
      id,
      payload: JSON.stringify({ id, questions: [{ type: 'multiple-choice' }] }),
      generator: 'mock',
      created_at: now.toISOString(),
      expires_at: new Date(now.getTime() + 864e5).toISOString(),
    });
    expect(getQuiz(id)).toBeTruthy();

    const expiredId = uuidv4();
    saveQuiz({
      id: expiredId,
      payload: '{}',
      generator: 'mock',
      created_at: new Date(0).toISOString(),
      expires_at: new Date(Date.now() - 1000).toISOString(),
    });
    expect(getQuiz(expiredId)).toBeNull();
    const n = cleanupExpired();
    expect(n).toBeGreaterThanOrEqual(1);
  });

  it('analytics events + summary', () => {
    saveAnalyticsEvent({ type: 'quiz_generated', quizId: uuidv4(), generator: 'mock', questionCount: 3 });
    saveAnalyticsEvent({ type: 'quiz_completed', quizId: uuidv4(), score: 0.5 });
    saveAnalyticsEvent({ type: 'quiz_shared', quizId: uuidv4(), meta: { via: 'link' } });
    const s = getAnalyticsSummary();
    expect(s.generated).toBeGreaterThanOrEqual(1);
    expect(s.completed).toBeGreaterThanOrEqual(1);
    expect(s.shared).toBeGreaterThanOrEqual(1);
  });

  it('users create/find', () => {
    const email = `db-${Date.now()}@t.test`;
    const u = createUser({ email, passwordHash: 'hash', name: 'N' });
    expect(u.id).toBeDefined();
    expect(findUserByEmail(email)?.id).toBe(u.id);
    expect(getUserById(u.id)?.email).toBe(email);
    expect(findUserByEmail('nope@x.com')).toBeNull();
  });

  it('push subscriptions', () => {
    const user = createUser({
      email: `push-${Date.now()}@t.test`,
      passwordHash: 'h',
    });
    const userId = user.id;
    savePushSubscription({
      userId,
      endpoint: 'https://push.example/1',
      keysP256dh: 'p',
      keysAuth: 'a',
    });
    expect(getPushSubscriptions(userId)).toHaveLength(1);
    removePushSubscription(userId, 'https://push.example/1');
    expect(getPushSubscriptions(userId)).toHaveLength(0);
  });

  it('quiz attempts + stats', () => {
    const userId = uuidv4();
    saveQuizAttempt({
      id: uuidv4(),
      userId,
      quizId: uuidv4(),
      topic: 't',
      difficulty: 'easy',
      score: 0.75,
      totalQuestions: 4,
      correctCount: 3,
      answers: '[]',
    });
    expect(getQuizAttempts(userId).length).toBe(1);
    const stats = getUserStats(userId);
    expect(stats.totalAttempts).toBe(1);
    expect(stats.avgScore).toBe(0.75);
  });

  it('flashcards due/all + sm2 update', () => {
    const userId = uuidv4();
    const id = uuidv4();
    saveFlashcard({
      id,
      userId,
      quizId: uuidv4(),
      front: 'f',
      back: 'b',
      topic: 'bio',
      sm2NextReview: new Date(Date.now() - 5000).toISOString(),
    });
    expect(getFlashcards(userId).length).toBeGreaterThanOrEqual(1);
    expect(getDueFlashcards(userId).some((c) => c.id === id)).toBe(true);
    expect(getFlashcards(undefined, 5).length).toBeGreaterThanOrEqual(1);
    expect(getDueFlashcards(undefined).length).toBeGreaterThanOrEqual(1);
    updateFlashcardSM2(id, 6, 2, 2.6, new Date(Date.now() + 864e5).toISOString());
    const updated = getFlashcards(userId).find((c) => c.id === id)!;
    expect(updated.sm2_interval).toBe(6);
  });

  it('share links + expiry/max views', () => {
    const slug = `s-${Date.now()}`;
    const link = createShareLink({
      quizId: uuidv4(),
      slug,
      creatorId: uuidv4(),
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      maxViews: 1,
    });
    expect(link.slug).toBe(slug);
    expect(getShareLink(slug)).toBeTruthy();
    incrementShareView(slug);
    // max views reached
    expect(getShareLink(slug)).toBeNull();

    const expiredSlug = `e-${Date.now()}`;
    createShareLink({
      quizId: uuidv4(),
      slug: expiredSlug,
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    expect(getShareLink(expiredSlug)).toBeNull();
    expect(getShareLink('missing')).toBeNull();
  });

  it('leaderboard + achievements + webhooks', () => {
    const quizId = uuidv4();
    const userId = uuidv4();
    addToLeaderboard({
      quizId,
      userId,
      userName: 'U',
      score: 1,
      correctCount: 5,
      totalQuestions: 5,
    });
    expect(getLeaderboard(quizId, 3).length).toBe(1);

    expect(grantAchievement(userId, 'perfect_score', { n: 1 })).toBe(true);
    // second grant same type may be ignored depending on unique constraints
    grantAchievement(userId, 'perfect_score');
    expect(getAchievements(userId).length).toBeGreaterThanOrEqual(1);

    const wh = createWebhook({
      userId,
      url: 'https://hooks.example/x',
      event: 'quiz.completed',
      secret: 'sec12345',
    });
    expect(getWebhooks(userId).some((w) => w.id === wh.id)).toBe(true);
    expect(getActiveWebhooks('quiz.completed').length).toBeGreaterThanOrEqual(1);
    expect(deleteWebhook(wh.id, userId)).toBe(true);
    expect(deleteWebhook(wh.id, userId)).toBe(false);
  });

  it('ttl cleanup start/stop', () => {
    const t = startTtlCleanup();
    expect(t).not.toBeNull();
    if (t) clearInterval(t);
    stopTtlCleanup();
  });
});
