import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

const TEST_EMAIL = `push-${Date.now()}@lexiform.test`;
const TEST_PASS = 'TestPass123!';
let cachedToken: string | null = null;

async function getAuthToken(): Promise<string> {
  if (cachedToken) return cachedToken;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: TEST_EMAIL, password: TEST_PASS });
  if (res.status === 409) {
    // Already registered — login instead
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASS });
    cachedToken = login.body.token;
  } else {
    cachedToken = res.body.token;
  }
  return cachedToken!;
}

const VALID_SUB = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/fake-endpoint-123',
  keys: {
    p256dh: 'BExMk3XlO8qR0k3qJ3YqL3pXvK2rN9mQ4wZ5sR8tU7vW1xY2zA3bC4dE5fG6hI7jK8',
    auth: 'aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789',
  },
};

describe('Push: POST /api/push/subscribe', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app)
      .post('/api/push/subscribe')
      .send(VALID_SUB);
    expect(res.status).toBe(401);
  });

  it('subscribes with valid token → 201', async () => {
    const token = await getAuthToken();
    const res = await request(app)
      .post('/api/push/subscribe')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_SUB);
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
  });

  it('rejects invalid subscription → 400', async () => {
    const token = await getAuthToken();
    const res = await request(app)
      .post('/api/push/subscribe')
      .set('Authorization', `Bearer ${token}`)
      .send({ endpoint: 'not-a-url', keys: { p256dh: '', auth: '' } });
    expect(res.status).toBe(400);
  });
});

describe('Push: POST /api/push/unsubscribe', () => {
  it('unsubscribes with valid token → 200', async () => {
    const token = await getAuthToken();
    await request(app)
      .post('/api/push/subscribe')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_SUB);

    const res = await request(app)
      .post('/api/push/unsubscribe')
      .set('Authorization', `Bearer ${token}`)
      .send({ endpoint: VALID_SUB.endpoint });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('returns 401 without auth', async () => {
    const res = await request(app)
      .post('/api/push/unsubscribe')
      .send({ endpoint: VALID_SUB.endpoint });
    expect(res.status).toBe(401);
  });
});

describe('Push: POST /api/push/notify', () => {
  it('returns 503 when VAPID not configured', async () => {
    const token = await getAuthToken();
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASS });

    const res = await request(app)
      .post('/api/push/notify')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({
        userId: login.body.user.id,
        title: 'Test Notification',
        body: 'This is a test push notification.',
      });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('PUSH_NOT_CONFIGURED');
  });

  it('returns 401 without auth', async () => {
    const res = await request(app)
      .post('/api/push/notify')
      .send({ userId: '00000000-0000-0000-0000-000000000000', title: 'T', body: 'B' });
    expect(res.status).toBe(401);
  });
});
