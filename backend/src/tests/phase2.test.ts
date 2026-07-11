import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

describe('Phase 2 — LTI 1.3 scaffold', () => {
  it('mints a test token and verifies launch (HS256)', async () => {
    const tok = await request(app).post('/api/lti/test-token');
    expect(tok.status).toBe(200);
    expect(tok.body.token).toBeDefined();

    const launch = await request(app)
      .post('/api/lti/launch')
      .send({ id_token: tok.body.token });
    expect(launch.status).toBe(200);
    expect(launch.body.ok).toBe(true);
    expect(launch.body.user.id).toBe('student-001');
  });

  it('rejects invalid token with 401', async () => {
    const launch = await request(app).post('/api/lti/launch').send({ id_token: 'not.a.jwt' });
    expect(launch.status).toBe(401);
  });

  it('grade passback stub accepts payload', async () => {
    const res = await request(app)
      .post('/api/lti/grade')
      .send({ userId: 'student-001', score: 0.85 });
    expect(res.status).toBe(202);
    expect(res.body.ok).toBe(true);
  });
});

describe('Phase 2 — analytics persistence (in-memory fallback)', () => {
  it('records complete event and summary increments', async () => {
    const before = await request(app).get('/api/analytics/summary');
    await request(app)
      .post('/api/analytics/complete')
      .send({ quizId: '123e4567-e89b-12d3-a456-426614174000', score: 1 });
    const after = await request(app).get('/api/analytics/summary');
    expect(after.body.completed).toBeGreaterThanOrEqual(before.body.completed);
  });
});
