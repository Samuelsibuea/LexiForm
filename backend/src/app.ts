import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import logger from './lib/logger';
import { config } from './config';
import { errorHandler, notFound } from './middleware/errorHandler';
import { sanitizeContent } from './middleware/sanitize';
import { optionalAuth } from './middleware/auth';
import { requestId } from './middleware/requestId';
import { metricsMiddleware } from './lib/metrics';
import generateRouter from './routes/generate';
import quizRouter from './routes/quiz';
import healthRouter from './routes/health';
import phase2Router from './routes/phase2';
import phase2bcRouter from './routes/phase2bc';
import phase3Router from './routes/phase3';
import ltiRouter from './routes/lti';
import authRouter from './routes/auth';
import pushRouter from './routes/push';
import metricsRouter from './routes/metricsRoute';

export function createApp(): Application {
  const app = express();

  // Security headers (NFR-05, AC-17)
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  // Cache-Control: private, no-store for API responses (AC-17)
  app.use('/api', (_req: Request, res: Response, next) => {
    res.set('Cache-Control', 'private, no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    pinoHttp({
      logger: logger as any,
      customLogLevel: (_req, res) => (res.statusCode >= 500 ? 'error' : 'info'),
      // NFR-10: Include request ID in every log line
      genReqId: (req: any) => (req.headers['x-request-id'] as string) || Math.random().toString(36).slice(2),
    })
  );

  // NFR-10: Request ID middleware — generates/propagates X-Request-ID
  app.use(requestId);

  // Prometheus metrics middleware (before routes, after logging)
  app.use(metricsMiddleware);

  // XSS sanitization for body.content (NFR-05, FR-10)
  app.use('/api', sanitizeContent);

  // Optional auth — populate req.user if token present (enables per-user rate limiting)
  app.use('/api', optionalAuth);

  // Per-user rate limiting: authenticated users keyed by userId, anonymous by IP.
  // This prevents a single user from bypassing limits by rotating IPs.
  const limiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request): string => {
      // Authenticated user → rate limit per user ID
      if (req.user?.sub) return `user:${req.user.sub}`;
      // Anonymous → fall back to IP
      return req.ip || 'unknown';
    },
    message: {
      error: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please slow down.',
      timestamp: new Date().toISOString(),
    },
  });
  app.use('/api', limiter);

  // Routes — static /quiz/* paths (history, stats, submit, share, …) MUST mount
  // before parameterized GET /quiz/:id, else Express treats "history" as an id.
  app.use('/api', authRouter);
  app.use('/api', generateRouter);
  app.use('/api', phase3Router);
  app.use('/api', phase2Router);
  app.use('/api', phase2bcRouter);
  app.use('/api', quizRouter);
  app.use('/api', ltiRouter);
  app.use('/api', pushRouter);
  app.use('/api', metricsRouter);
  app.use('/', healthRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
