import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { subscribe, unsubscribe, sendNotification, isPushConfigured } from '../lib/push';
import { trackEvent } from '../lib/analytics';
import logger from '../lib/logger';

const router = Router();

const SubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

const NotifySchema = z.object({
  userId: z.string().uuid(),
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(500),
  url: z.string().url().optional(),
});

router.post('/push/subscribe', requireAuth, validateBody(SubscriptionSchema), (req: Request, res: Response, next: NextFunction) => {
  try {
    subscribe(req.user!.sub, req.body);
    trackEvent({ type: 'push_subscribed', meta: { userId: req.user!.sub } });
    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.post('/push/unsubscribe', requireAuth, validateBody(z.object({ endpoint: z.string().url() })), (req: Request, res: Response, next: NextFunction) => {
  try {
    unsubscribe(req.user!.sub, req.body.endpoint);
    res.status(200).json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/**
 * Send push notification to a user's devices.
 * In production, this would be restricted to admin/service accounts.
 */
router.post('/push/notify', requireAuth, validateBody(NotifySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!isPushConfigured()) {
      return res.status(503).json({
        error: 'PUSH_NOT_CONFIGURED',
        message: 'VAPID keys not set. Configure VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.',
        timestamp: new Date().toISOString(),
      });
    }
    const { userId, title, body, url } = req.body;
    const result = await sendNotification(userId, { title, body, url });
    logger.info({ userId, sent: result.sent, failed: result.failed }, 'push notification sent');
    res.status(200).json({ ok: true, ...result });
  } catch (e) {
    next(e);
  }
});

export default router;
