import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

describe('Metrics: GET /api/metrics', () => {
  it('returns 200 with prometheus text format', async () => {
    const res = await request(app).get('/api/metrics');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    // Prometheus exposition format
    expect(res.text).toContain('# HELP');
    expect(res.text).toContain('# TYPE');
  });

  it('exposes http_requests_total counter', async () => {
    // Make a request first to generate metrics
    await request(app).get('/ping');

    const res = await request(app).get('/api/metrics');
    expect(res.text).toContain('http_requests_total');
  });

  it('exposes http_request_duration_seconds histogram', async () => {
    await request(app).get('/ping');

    const res = await request(app).get('/api/metrics');
    expect(res.text).toContain('http_request_duration_seconds');
    expect(res.text).toContain('http_request_duration_seconds_bucket');
  });

  it('exposes default nodejs metrics', async () => {
    const res = await request(app).get('/api/metrics');
    expect(res.text).toContain('nodejs_');
    expect(res.text).toContain('process_');
  });

  it('tracks metrics across multiple endpoints', async () => {
    // Generate traffic
    await request(app).get('/ping');
    await request(app).get('/api/analytics/summary');
    await request(app).post('/api/generate-quiz').send({ content: 'x'.repeat(100) });

    const res = await request(app).get('/api/metrics');
    expect(res.status).toBe(200);
    // Should have multiple route labels
    expect(res.text).toContain('method="GET"');
    expect(res.text).toContain('method="POST"');
  });
});
