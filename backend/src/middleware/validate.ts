import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { ErrorResponse } from '../quiz-types';

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const err: ErrorResponse = {
        error: 'VALIDATION_ERROR',
        message: result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
        timestamp: new Date().toISOString(),
      };
      return res.status(400).json(err);
    }
    req.body = result.data;
    next();
  };
}
