jest.mock('../lib/gemini.service');
jest.mock('pdf-parse', () => jest.fn());

import request from 'supertest';
import { createApp } from '../app';
import { v4 as uuidv4 } from 'uuid';
import * as gemini from '../lib/gemini.service';
import * as db from '../lib/db';

const app = createApp();

function mockQuiz() {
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
  };
}

describe('phase3 extended branches', () => {
  it('PDF upload happy path → quiz', async () => {
    const pdfParse = require('pdf-parse');
    pdfParse.mockResolvedValueOnce({ text: 'x'.repeat(80), numpages: 1 });
    (gemini.generateQuizFromTopic as jest.Mock).mockResolvedValueOnce(mockQuiz());

    const res = await request(app)
      .post('/api/quiz/upload-pdf')
      .attach('pdf', Buffer.from('%PDF-1.4 fake pdf bytes'), {
        filename: 'doc.pdf',
        contentType: 'application/pdf',
      });
    expect(res.status).toBe(200);
    expect(res.body.id).toBeDefined();
  });

  it('PDF too short → 422', async () => {
    const pdfParse = require('pdf-parse');
    pdfParse.mockResolvedValueOnce({ text: 'short', numpages: 1 });
    const res = await request(app)
      .post('/api/quiz/upload-pdf')
      .attach('pdf', Buffer.from('%PDF-1.4'), {
        filename: 'doc.pdf',
        contentType: 'application/pdf',
      });
    expect(res.status).toBe(422);
    expect(res.body.error).toBe('PDF_TOO_SHORT');
  });

  it('multi-lang generate success', async () => {
    (gemini.generateQuizFromTopic as jest.Mock).mockResolvedValueOnce(mockQuiz());
    const res = await request(app)
      .post('/api/generate-quiz-multi-lang')
      .send({
        topic: 'Sistem respirasi',
        difficulty: 'easy',
        count: 2,
        questionTypes: ['multiple-choice'],
        language: 'id',
      });
    expect(res.status).toBe(200);
    expect(res.body.language).toBe('id');
  });

  it('webhook creation error → 500', async () => {
    const email = `wh-err-${Date.now()}@lexiform.test`;
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email, password: 'TestPass123!' });
    const token = reg.body.token;

    jest.spyOn(db, 'createWebhook').mockImplementationOnce(() => {
      throw new Error('db constraint');
    });

    const res = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://example.com/hook', event: 'quiz.completed', secret: 'supersecret' });
    expect(res.status).toBe(500);
  });
});
