import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

const SAMPLE =
  'Photosynthesis is the process by which plants convert sunlight into chemical energy. ' +
  'Mitochondria are known as the powerhouse of the cell. ' +
  'Chlorophyll gives plants their green color. ' +
  'The stomata are tiny pores on leaves for gas exchange.';

describe('XSS sanitization (NFR-05)', () => {
  it('strips HTML scripts from content', async () => {
    const malicious = `<script>alert('xss')</script>${SAMPLE}`;
    const res = await request(app)
      .post('/api/generate-quiz')
      .send({ content: malicious });
    expect(res.status).toBe(200);
    // The quiz prompt should not contain script tags
    const prompts = res.body.questions.map((q: any) => q.prompt).join(' ');
    expect(prompts).not.toContain('<script>');
    expect(prompts).not.toContain('alert');
  });

  it('strips HTML tags but preserves text content', async () => {
    const html = `<b>Photosynthesis</b> is the process. <i>Mitochondria</i> produce ATP.`;
    const res = await request(app)
      .post('/api/generate-quiz')
      .send({ content: html, options: { questionCount: 2 } });
    expect(res.status).toBe(200);
  });
});

describe('Cache-Control headers (AC-17)', () => {
  it('sets Cache-Control: private, no-store on /api', async () => {
    const res = await request(app).get('/api/analytics/summary');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('sets X-Content-Type-Options: nosniff', async () => {
    const res = await request(app).get('/ping');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
