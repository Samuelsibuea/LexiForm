jest.mock('../lib/llm');
jest.mock('../lib/gemini.service');

import request from 'supertest';
import { createApp } from '../app';
import { v4 as uuidv4 } from 'uuid';
import * as llm from '../lib/llm';
import * as gemini from '../lib/gemini.service';

const app = createApp();

function mockQuiz(overrides?: any) {
  return {
    id: uuidv4(),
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
    generator: 'gemini',
    model: 'gemini-flash-lite-latest',
    ...overrides,
  };
}

describe('generate route branches', () => {
  it('generator=llm falls back to mock on non-config error', async () => {
    (llm.generateWithLLM as jest.Mock).mockRejectedValue(new Error('LLM_HTTP_500'));
    const res = await request(app)
      .post('/api/generate-quiz')
      .send({
        content: 'Mitochondria produce ATP inside the cell through cellular respiration.',
        options: { generator: 'llm', questionCount: 3 },
      });
    expect(res.status).toBe(200);
    expect(res.body.generator).toBe('mock');
  });

  it('generator=llm → 503 when provider not configured', async () => {
    (llm.generateWithLLM as jest.Mock).mockRejectedValue(
      new Error('LLM_PROVIDER_NOT_CONFIGURED'),
    );
    const res = await request(app)
      .post('/api/generate-quiz')
      .send({
        content: 'Photosynthesis converts light into chemical energy stored as sugar.',
        options: { generator: 'llm' },
      });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('LLM_UNAVAILABLE');
  });

  it('from-topic success path persists + tracks', async () => {
    const quiz = mockQuiz();
    (gemini.generateQuizFromTopic as jest.Mock).mockResolvedValue(quiz);
    const res = await request(app)
      .post('/api/generate-quiz-from-topic')
      .send({ topic: 'Cell Biology', difficulty: 'medium', count: 3, questionTypes: ['multiple-choice'] });
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(quiz.id);
    expect(res.body.generator).toBe('gemini');
  });

  it('from-topic GEMINI_HTTP → 502', async () => {
    (gemini.generateQuizFromTopic as jest.Mock).mockRejectedValue(new Error('GEMINI_HTTP_500'));
    const res = await request(app)
      .post('/api/generate-quiz-from-topic')
      .send({ topic: 'TopicX', difficulty: 'easy', count: 1, questionTypes: ['multiple-choice'] });
    expect(res.status).toBe(502);
    expect(res.body.error).toBe('AI_GENERATION_FAILED');
  });

  it('from-topic GEMINI_NOT_CONFIGURED → 503', async () => {
    (gemini.generateQuizFromTopic as jest.Mock).mockRejectedValue(new Error('GEMINI_NOT_CONFIGURED'));
    const res = await request(app)
      .post('/api/generate-quiz-from-topic')
      .send({ topic: 'TopicX', difficulty: 'easy', count: 1, questionTypes: ['multiple-choice'] });
    expect(res.status).toBe(503);
  });

  it('from-topic unknown GEMINI_ error → 502', async () => {
    (gemini.generateQuizFromTopic as jest.Mock).mockRejectedValue(new Error('GEMINI_WEIRD'));
    const res = await request(app)
      .post('/api/generate-quiz-from-topic')
      .send({ topic: 'TopicX', difficulty: 'easy', count: 1, questionTypes: ['multiple-choice'] });
    expect(res.status).toBe(502);
  });
});
