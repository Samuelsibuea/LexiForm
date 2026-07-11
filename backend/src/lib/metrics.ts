import * as promClient from 'prom-client';

// Collect default Node.js metrics (GC, event loop, memory, CPU)
const collectDefault = promClient.collectDefaultMetrics;
collectDefault({ register: promClient.register });

// ── Custom metrics ───────────────────────────────────────────

export const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status'] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10] as const,
});

export const httpRequestsTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'] as const,
});

export const quizGeneratedTotal = new promClient.Counter({
  name: 'quiz_generated_total',
  help: 'Total quizzes generated',
  labelNames: ['generator'] as const,
});

export const quizGeneratedDuration = new promClient.Histogram({
  name: 'quiz_generation_duration_seconds',
  help: 'Quiz generation duration in seconds',
  labelNames: ['generator'] as const,
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10] as const,
});

export const authAttemptsTotal = new promClient.Counter({
  name: 'auth_attempts_total',
  help: 'Total auth attempts',
  labelNames: ['action', 'result'] as const,
});

export const activeDbConnections = new promClient.Gauge({
  name: 'db_connections_active',
  help: 'Active database connections',
});

export function metricsMiddleware(req: import('express').Request, res: import('express').Response, next: import('express').NextFunction): void {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route?.path || req.path || 'unknown';
    const labels = {
      method: req.method,
      route,
      status: String(res.statusCode),
    };
    httpRequestDuration.observe(labels, duration);
    httpRequestsTotal.inc(labels);
  });
  next();
}

export async function metricsHandler(_req: import('express').Request, res: import('express').Response): Promise<void> {
  res.set('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
}
