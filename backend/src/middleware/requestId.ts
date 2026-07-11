import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

/**
 * NFR-10: Request ID middleware.
 * Generates a unique correlation ID per request, attaches it to:
 * - req.headers['x-request-id']
 * - res header X-Request-ID
 * - req.id (for downstream logging)
 *
 * If client sends X-Request-ID, we honor it (for distributed tracing).
 */
export function requestId(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.headers['x-request-id'] as string | undefined;
  const id = incomingId || randomUUID();

  req.headers['x-request-id'] = id;
  (req as any).id = id;
  res.setHeader('X-Request-ID', id);

  next();
}
