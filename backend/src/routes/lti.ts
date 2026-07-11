import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate';
import { verifyLtiToken, issueTestToken, ltiConfigured } from '../lib/lti';
import logger from '../lib/logger';

const router = Router();

const LaunchSchema = z.object({
  id_token: z.string().min(1),
  state: z.string().optional(),
});

const GradeSchema = z.object({
  userId: z.string().min(1),
  score: z.number().min(0).max(1),
  lineItemUrl: z.string().url().optional(),
  quizId: z.string().uuid().optional(),
});

router.post('/lti/launch', validateBody(LaunchSchema), (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!ltiConfigured()) {
      return res.status(503).json({
        error: 'LTI_NOT_CONFIGURED',
        message: 'Set LTI_CONSUMER_KEY + LTI_SHARED_SECRET (or LTI_PLATFORM_PUBLIC_KEY).',
        timestamp: new Date().toISOString(),
      });
    }
    const claims = verifyLtiToken(req.body.id_token);
    logger.info({ sub: claims.sub }, 'LTI launch verified');
    res.status(200).json({
      ok: true,
      user: { id: claims.sub, name: claims.name, email: claims.email },
      roles: claims['https://purl.imsglobal.org/spec/lti/claim/roles'] || [],
      resource: claims['https://purl.imsglobal.org/spec/lti/claim/resource_link'] || null,
    });
  } catch (e: any) {
    next(Object.assign(e, { status: 401, error: e.message || 'LTI_VERIFY_FAILED' }));
  }
});

// Dev/test helper: mint a valid HS256 token (only when secret configured).
router.post('/lti/test-token', (req: Request, res: Response) => {
  if (!ltiConfigured()) return res.status(503).json({ error: 'LTI_NOT_CONFIGURED' });
  const token = issueTestToken({
    sub: 'student-001',
    name: 'Test Student',
    email: 'student@example.com',
    'https://purl.imsglobal.org/spec/lti/claim/roles': ['http://purl.imsglobal.org/vocab/lis/v2/institution/person#Student'],
  });
  res.status(200).json({ token });
});

// Phase 2 grade pass-back (AGS) stub — validates shape, logs intent.
router.post('/lti/grade', validateBody(GradeSchema), (req: Request, res: Response) => {
  logger.info({ userId: req.body.userId, score: req.body.score }, 'LTI grade passback (stub)');
  res.status(202).json({ ok: true, status: 'accepted', note: 'AGS grade passback not yet wired to a platform.' });
});

export default router;
