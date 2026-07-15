import request from 'supertest';
import { createApp } from '../app';
import { config } from '../config';
import { v4 as uuidv4 } from 'uuid';

const app = createApp();

describe('GET /quiz/:id branches', () => {
  it('404 when quiz not found', async () => {
    const res = await request(app).get(`/api/quiz/${uuidv4()}`);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });

  it('404 when persistence disabled', async () => {
    const orig = config.usePersistence;
    (config as any).usePersistence = false;
    const res = await request(app).get(`/api/quiz/${uuidv4()}`);
    (config as any).usePersistence = orig;
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });
});
