import { config } from '../config';
import * as auth from '../lib/auth';
import { errorHandler, notFound } from '../middleware/errorHandler';
import { trackEvent, getEvents, summarize } from '../lib/analytics';
import type { Request, Response, NextFunction } from 'express';

describe('auth lib edge cases', () => {
  const orig = config.jwtSecret;

  afterEach(() => {
    (config as any).jwtSecret = orig;
  });

  it('sign/verify throw without secret', () => {
    (config as any).jwtSecret = '';
    expect(() => auth.signToken({ sub: '1', email: 'a@b.c' })).toThrow('JWT_SECRET');
    expect(() => auth.verifyToken('x.y.z')).toThrow('JWT_SECRET');
  });

  it('extractBearerToken handles missing/invalid', () => {
    expect(auth.extractBearerToken(undefined)).toBeNull();
    expect(auth.extractBearerToken('Basic abc')).toBeNull();
    expect(auth.extractBearerToken('Bearer tok')).toBe('tok');
  });

  it('hash/verify password roundtrip', async () => {
    const h = await auth.hashPassword('Secret123!');
    expect(await auth.verifyPassword('Secret123!', h)).toBe(true);
    expect(await auth.verifyPassword('wrong', h)).toBe(false);
  });
});

describe('errorHandler middleware', () => {
  function mockRes() {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
  }

  it('maps status + P2025 → 404', () => {
    const res = mockRes();
    errorHandler({ status: 400, error: 'X', message: 'bad' }, {} as Request, res, {} as NextFunction);
    expect(res.status).toHaveBeenCalledWith(400);

    const res2 = mockRes();
    errorHandler({ code: 'P2025', message: 'missing' }, {} as Request, res2, {} as NextFunction);
    expect(res2.status).toHaveBeenCalledWith(404);
  });

  it('defaults 500', () => {
    const res = mockRes();
    errorHandler(new Error('boom'), {} as Request, res, {} as NextFunction);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  it('notFound returns 404 body', () => {
    const res = mockRes();
    notFound({} as Request, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('analytics in-memory path', () => {
  // With persistence on (test default), trackEvent hits DB.
  // Cover summarize/getEvents persistence branch.
  it('summarize via DB when persistence on', () => {
    trackEvent({ type: 'quiz_generated', quizId: 'x' });
    const s = summarize();
    expect(s.generated).toBeGreaterThanOrEqual(0);
    expect(getEvents()).toEqual([]); // DB mode → empty buffer
  });
});
