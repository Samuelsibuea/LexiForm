import request from 'supertest';
import { createApp } from '../app';
import { v4 as uuidv4 } from 'uuid';
import { saveQuiz, saveFlashcard } from '../lib/db';

const app = createApp();

const SAMPLE =
  'Photosynthesis is the process by which plants convert sunlight into chemical energy. ' +
  'Mitochondria are the powerhouses of the cell and produce ATP.';

async function registerAndLogin() {
  const email = `p2bc-${Date.now()}-${Math.random().toString(36).slice(2)}@lexiform.test`;
  const password = 'TestPass123!';
  const reg = await request(app)
    .post('/api/auth/register')
    .send({ email, password, name: 'P2BC' });
  return { token: reg.body.token as string, userId: reg.body.user.id as string, email };
}

function seedQuiz(overrides?: Partial<any>) {
  const id = uuidv4();
  const qMcq = {
    type: 'multiple-choice',
    id: uuidv4(),
    prompt: 'MCQ?',
    explanation: 'because A',
    options: ['A', 'B', 'C', 'D'],
    correctIndex: 0,
  };
  const qFill = {
    type: 'fill-blank',
    id: uuidv4(),
    prompt: 'Fill?',
    explanation: 'ATP',
    template: 'Power is {0}',
    blanks: [{ index: 0, answer: 'ATP' }],
  };
  const qMatch = {
    type: 'matcher',
    id: uuidv4(),
    prompt: 'Match?',
    explanation: 'pairs',
    leftItems: ['mito', 'chloro'],
    rightItems: ['ATP', 'sugar'],
    matches: [
      { leftIndex: 0, rightIndex: 0 },
      { leftIndex: 1, rightIndex: 1 },
    ],
  };
  const quiz = {
    id,
    questions: [qMcq, qFill, qMatch],
    generatedAt: new Date().toISOString(),
    generator: 'mock' as const,
    ...overrides,
  };
  const created = new Date();
  const expires = new Date(created.getTime() + 7 * 864e5);
  saveQuiz({
    id,
    payload: JSON.stringify(quiz),
    generator: 'mock',
    created_at: created.toISOString(),
    expires_at: expires.toISOString(),
  });
  return { quiz, qMcq, qFill, qMatch };
}

describe('Phase 2B/2C routes', () => {
  it('POST /quiz/submit 404 when quiz missing', async () => {
    const res = await request(app)
      .post('/api/quiz/submit')
      .send({
        quizId: uuidv4(),
        topic: 'bio',
        difficulty: 'medium',
        answers: [{ questionId: uuidv4(), selectedIndex: 0 }],
      });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('QUIZ_NOT_FOUND');
  });

  it('scores mcq/fill/matcher + grants achievements + flashcards', async () => {
    const { token } = await registerAndLogin();
    const { quiz, qMcq, qFill, qMatch } = seedQuiz();

    // perfect score path
    const res = await request(app)
      .post('/api/quiz/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        quizId: quiz.id,
        topic: 'cell-bio',
        difficulty: 'medium',
        answers: [
          { questionId: qMcq.id, selectedIndex: 0 },
          { questionId: qFill.id, textAnswer: 'atp' },
          {
            questionId: qMatch.id,
            textAnswer: JSON.stringify([
              { leftIndex: 0, rightIndex: 0 },
              { leftIndex: 1, rightIndex: 1 },
            ]),
          },
          { questionId: uuidv4(), selectedIndex: 9 }, // unknown q
        ],
      });
    expect(res.status).toBe(200);
    expect(res.body.score).toBe(1);
    expect(res.body.nextDifficulty).toBe('hard');
    expect(res.body.results.length).toBe(4);

    // history + stats
    const hist = await request(app)
      .get('/api/quiz/history')
      .set('Authorization', `Bearer ${token}`);
    expect(hist.status).toBe(200);
    expect(hist.body.count).toBeGreaterThanOrEqual(1);

    const stats = await request(app)
      .get('/api/quiz/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(stats.status).toBe(200);
    expect(stats.body.totalAttempts).toBeGreaterThanOrEqual(1);

    // wrong answers → flashcards
    const { quiz: q2, qMcq: m2 } = seedQuiz();
    const bad = await request(app)
      .post('/api/quiz/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        quizId: q2.id,
        topic: 'cell-bio',
        difficulty: 'easy',
        answers: [
          { questionId: m2.id, selectedIndex: 2 },
          { questionId: uuidv4(), textAnswer: 'x' },
        ],
      });
    expect(bad.status).toBe(200);
    expect(bad.body.score).toBeLessThan(1);

    const cards = await request(app)
      .get('/api/flashcards')
      .set('Authorization', `Bearer ${token}`);
    expect(cards.status).toBe(200);
    expect(cards.body.count).toBeGreaterThanOrEqual(1);

    const due = await request(app)
      .get('/api/flashcards?due=true')
      .set('Authorization', `Bearer ${token}`);
    expect(due.status).toBe(200);

    // review SM-2
    const cardId = cards.body.flashcards[0].id;
    const review = await request(app)
      .post('/api/flashcards/review')
      .set('Authorization', `Bearer ${token}`)
      .send({ cardId, quality: 3 });
    expect(review.status).toBe(200);
    expect(review.body.sm2_interval).toBeDefined();

    const miss = await request(app)
      .post('/api/flashcards/review')
      .set('Authorization', `Bearer ${token}`)
      .send({ cardId: uuidv4(), quality: 1 });
    expect(miss.status).toBe(404);
  });

  it('matcher bad JSON + fill wrong + high_score branch', async () => {
    const { token } = await registerAndLogin();
    const { quiz, qMcq, qFill, qMatch } = seedQuiz();
    const res = await request(app)
      .post('/api/quiz/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        quizId: quiz.id,
        topic: 't',
        difficulty: 'hard',
        answers: [
          { questionId: qMcq.id, selectedIndex: 0 },
          { questionId: qFill.id, textAnswer: 'wrong' },
          { questionId: qMatch.id, textAnswer: 'not-json' },
        ],
      });
    // 1/3 correct ≈ 0.33 → easy next
    expect(res.status).toBe(200);
    expect(res.body.correctCount).toBe(1);
    expect(res.body.nextDifficulty).toBe('easy');
  });

  it('POST /quiz/explain → 503 without Gemini', async () => {
    const res = await request(app).post('/api/quiz/explain').send({
      question: 'What is ATP?',
      correctAnswer: 'energy currency',
      userAnswer: 'sugar',
    });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('AI_NOT_CONFIGURED');
  });

  it('flashcards without auth still works (optionalAuth)', async () => {
    const cardId = uuidv4();
    saveFlashcard({
      id: cardId,
      front: 'front',
      back: 'back',
      topic: 't',
      sm2NextReview: new Date(Date.now() - 1000).toISOString(),
    });
    const res = await request(app).get('/api/flashcards?due=true');
    expect(res.status).toBe(200);
  });
});
