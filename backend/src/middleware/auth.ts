import { Request, Response, NextFunction } from 'express';
import { verifyToken, extractBearerToken, JwtPayload } from '../lib/auth';

// Extend Express Request to carry optional user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Require a valid JWT. 401 if missing/invalid.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Missing or malformed Authorization header.',
      timestamp: new Date().toISOString(),
    });
    return;
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({
      error: 'INVALID_TOKEN',
      message: 'Token is expired or invalid.',
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * Optional auth — populate req.user if token present, but don't block.
 */
export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (token) {
    try {
      req.user = verifyToken(token);
    } catch {
      // Swallow — optional
    }
  }
  next();
}
