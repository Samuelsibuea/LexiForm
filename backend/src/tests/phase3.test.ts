import request from 'supertest';
import { createApp } from '../app';
import { v4 as uuidv4 } from 'uuid';
import { saveQuiz, saveQuizAttempt, addToLeaderboard, grantAchievement } from '../lib/db';

const app = createApp();

async function authUser() {
  const email = `p3-${Date.now()}-${Math.random().toString(36).slice(2)}@lexiform.test`;
  const password = 'TestPass123!';
  const reg = await request(app)
    .post('/api/auth/register')
    .send({ email, password, name: 'P3' });
  return { token: reg.body.token as string, userId: reg.body.user.id as string };
}

function seedQuizId() {
  const id = uuidv4();
  const quiz = {
    id,
    questions: [
      {
        type: 'multiple-choice',
        id: uuidv4(),
        prompt: 'P?',
        explanation: 'e',
        options: ['a', 'b', 'c', 'd'],
        correctIndex: 0,
      },
    ],
    generatedAt: new Date().toISOString(),
    generator: 'mock' as const,
  };
  const created = new Date();
  saveQuiz({
    id,
    payload: JSON.stringify(quiz),
    generator: 'mock',
    created_at: created.toISOString(),
    expires_at: new Date(created.getTime() + 864e5 * 7).toISOString(),
  });
  return id;
}

describe('Phase 3 routes', () => {
  it('PDF upload: no file → 400', async () => {
    const res = await request(app).post('/api/quiz/upload-pdf');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('NO_FILE');
  });

  it('PDF upload: non-pdf rejected by multer → error path', async () => {
    const res = await request(app)
      .post('/api/quiz/upload-pdf')
      .attach('pdf', Buffer.from('hello'), { filename: 'x.txt', contentType: 'text/plain' });
    // multer fileFilter error → errorHandler 500-ish or 500
    expect([400, 500]).toContain(res.status);
  });

  it('share link create + get + 404', async () => {
    const quizId = seedQuizId();
    const create = await request(app)
      .post('/api/quiz/share')
      .send({ quizId, expiresInHours: 2, maxViews: 5 });
    expect(create.status).toBe(201);
    expect(create.body.slug).toBeDefined();

    const got = await request(app).get(`/api/quiz/shared/${create.body.slug}`);
    expect(got.status).toBe(200);
    expect(got.body.quizId).toBe(quizId);

    const miss = await request(app).get('/api/quiz/shared/does-not-exist');
    expect(miss.status).toBe(404);
  });

  it('leaderboard + achievements', async () => {
    const { token, userId } = await authUser();
    const quizId = seedQuizId();
    addToLeaderboard({
      quizId,
      userId,
      userName: 'P3',
      score: 0.9,
      correctCount: 9,
      totalQuestions: 10,
    });
    grantAchievement(userId, 'first_quiz');

    const lb = await request(app).get(`/api/quiz/leaderboard/${quizId}?limit=5`);
    expect(lb.status).toBe(200);
    expect(lb.body.count).toBeGreaterThanOrEqual(1);

    const ach = await request(app)
      .get('/api/achievements')
      .set('Authorization', `Bearer ${token}`);
    expect(ach.status).toBe(200);
    expect(ach.body.count).toBeGreaterThanOrEqual(1);
  });

  it('export csv + json + empty 404', async () => {
    const { token, userId } = await authUser();
    const empty = await request(app)
      .get('/api/quiz/export')
      .set('Authorization', `Bearer ${token}`);
    expect(empty.status).toBe(404);

    saveQuizAttempt({
      id: uuidv4(),
      userId,
      quizId: uuidv4(),
      topic: 'bio',
      difficulty: 'medium',
      score: 0.8,
      totalQuestions: 5,
      correctCount: 4,
      answers: '[]',
    });

    const csv = await request(app)
      .get('/api/quiz/export?format=csv')
      .set('Authorization', `Bearer ${token}`);
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toMatch(/csv/);
    expect(csv.text).toContain('attempt_id');

    const json = await request(app)
      .get('/api/quiz/export?format=json')
      .set('Authorization', `Bearer ${token}`);
    expect(json.status).toBe(200);
    expect(json.body.count).toBeGreaterThanOrEqual(1);
  });

  it('multi-lang generate → 503 without Gemini', async () => {
    const res = await request(app).post('/api/generate-quiz-multi-lang').send({
      topic: 'Python lists',
      difficulty: 'easy',
      count: 3,
      questionTypes: ['multiple-choice'],
      language: 'id',
    });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('AI_NOT_CONFIGURED');
  });

  it('question pool returns seed', async () => {
    const res = await request(app)
      .post('/api/quiz/pool')
      .send({ quizId: uuidv4(), serveCount: 5 });
    expect(res.status).toBe(200);
    expect(res.body.randomized).toBe(true);
    expect(typeof res.body.seed).toBe('number');
  });

  it('webhooks CRUD', async () => {
    const { token } = await authUser();
    const create = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        url: 'https://example.com/hook',
        event: 'quiz.completed',
        secret: 'supersecret',
      });
    expect(create.status).toBe(201);
    expect(create.body.id).toBeDefined();

    const list = await request(app)
      .get('/api/webhooks')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.count).toBeGreaterThanOrEqual(1);

    const del = await request(app)
      .delete(`/api/webhooks/${create.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    const delMiss = await request(app)
      .delete(`/api/webhooks/${uuidv4()}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delMiss.status).toBe(404);
  });

  it('GET /quiz/:id success path', async () => {
    const id = seedQuizId();
    const res = await request(app).get(`/api/quiz/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
  });

  it('generate-quiz-from-topic → 503 without Gemini', async () => {
    const res = await request(app).post('/api/generate-quiz-from-topic').send({
      topic: 'Algebra basics',
      difficulty: 'medium',
      count: 3,
      questionTypes: ['multiple-choice'],
    });
    expect(res.status).toBe(503);
  });

  it('generate with generator=llm → 503 when not configured', async () => {
    const res = await request(app)
      .post('/api/generate-quiz')
      .send({
        content: 'Photosynthesis converts light energy into chemical energy stored as sugar.',
        options: { generator: 'llm', questionCount: 3 },
      });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('LLM_UNAVAILABLE');
  });

  it('404 notFound handler', async () => {
    const res = await request(app).get('/api/definitely-missing-route-xyz');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });
});
