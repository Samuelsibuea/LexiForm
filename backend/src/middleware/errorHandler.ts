import { Request, Response, NextFunction } from 'express';
import logger from '../lib/logger';
import { ErrorResponse } from '../quiz-types';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = err.status || (err.code === 'P2025' ? 404 : 500);
  if (status >= 500) logger.error(err, 'unhandled error');
  const body: ErrorResponse = {
    error: err.error || 'INTERNAL_SERVER_ERROR',
    message: err.message || 'Unexpected condition',
    timestamp: new Date().toISOString(),
  };
  res.status(status).json(body);
}

export function notFound(_req: Request, res: Response) {
  const body: ErrorResponse = {
    error: 'NOT_FOUND',
    message: 'Resource not found',
    timestamp: new Date().toISOString(),
  };
  res.status(404).json(body);
}
