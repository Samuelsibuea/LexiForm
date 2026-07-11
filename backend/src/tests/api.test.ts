import request from 'supertest';
import { createApp } from '../app';
import { config } from '../config';

const app = createApp();

const SAMPLE =
  'Photosynthesis is the process by which plants convert sunlight into chemical energy. ' +
  'Mitochondria are the powerhouses of the cell and produce ATP.';

describe('API contract', () => {
  it('POST /api/generate-quiz returns 200 + valid quiz (mock)', async () => {
    const res = await request(app)
      .post('/api/generate-quiz')
      .send({ content: SAMPLE, options: { questionCount: 6 } });
    expect(res.status).toBe(200);
    expect(res.body.id).toBeDefined();
    expect(res.body.questions.length).toBe(6);
    expect(res.body.generator).toBe('mock');
  });

  it('rejects content over 2000 chars with 400', async () => {
    const res = await request(app)
      .post('/api/generate-quiz')
      .send({ content: 'x'.repeat(2001) });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('rejects empty content with 400', async () => {
    const res = await request(app).post('/api/generate-quiz').send({ content: '' });
    expect(res.status).toBe(400);
  });

  it('GET /api/quiz/:id returns 404 when persistence disabled', async () => {
    if (config.usePersistence) return; // only meaningful when off
    const res = await request(app).get(`/api/quiz/${'123e4567-e89b-12d3-a456-426614174000'}`);
    expect(res.status).toBe(404);
  });

  it('GET /ping returns ok', async () => {
    const res = await request(app).get('/ping');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('phase2 adaptive recommends harder profile for high score', async () => {
    const res = await request(app).post('/api/adaptive').send({ score: 0.9 });
    expect(res.status).toBe(200);
    expect(res.body.difficulty).toBe('hard');
  });
});
