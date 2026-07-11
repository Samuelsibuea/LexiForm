import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate';
import { hashPassword, verifyPassword, signToken } from '../lib/auth';
import { findUserByEmail, createUser, getUserById } from '../lib/db';
import { requireAuth } from '../middleware/auth';
import { trackEvent } from '../lib/analytics';
import logger from '../lib/logger';

const router = Router();

const RegisterSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(100).optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  '/auth/register',
  validateBody(RegisterSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, name } = req.body;
      const existing = findUserByEmail(email);
      if (existing) {
        return res.status(409).json({
          error: 'EMAIL_TAKEN',
          message: 'An account with this email already exists.',
          timestamp: new Date().toISOString(),
        });
      }
      const passwordHash = await hashPassword(password);
      const user = createUser({ email, passwordHash, name });
      const token = signToken({ sub: user.id, email: user.email });
      trackEvent({ type: 'user_registered', meta: { userId: user.id } });
      logger.info({ userId: user.id }, 'user registered');
      res.status(201).json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (e) {
      next(e);
    }
  },
);

router.post(
  '/auth/login',
  validateBody(LoginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const user = findUserByEmail(email);
      if (!user) {
        return res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'Email or password is incorrect.',
          timestamp: new Date().toISOString(),
        });
      }
      const ok = await verifyPassword(password, user.password_hash);
      if (!ok) {
        return res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'Email or password is incorrect.',
          timestamp: new Date().toISOString(),
        });
      }
      const token = signToken({ sub: user.id, email: user.email });
      trackEvent({ type: 'user_login', meta: { userId: user.id } });
      logger.info({ userId: user.id }, 'user login');
      res.status(200).json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (e) {
      next(e);
    }
  },
);

router.get('/auth/me', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getUserById(req.user!.sub);
    if (!user) {
      return res.status(404).json({
        error: 'USER_NOT_FOUND',
        message: 'User account no longer exists.',
        timestamp: new Date().toISOString(),
      });
    }
    res.status(200).json({
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.created_at,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
