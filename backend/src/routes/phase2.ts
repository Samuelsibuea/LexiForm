import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate';
import { summarize, trackEvent } from '../lib/analytics';
import { recommendDifficulty } from '../lib/adaptive';

const router = Router();

const ScoreSchema = z.object({
  quizId: z.string().uuid().optional(),
  score: z.number().min(0).max(1),
});

router.post('/analytics/complete', validateBody(ScoreSchema), (req: Request, res: Response) => {
  const { quizId, score } = req.body;
  trackEvent({ type: 'quiz_completed', quizId, score });
  trackEvent({ type: 'quiz_shared', quizId });
  res.status(200).json({ ok: true });
});

router.get('/analytics/summary', (_req: Request, res: Response) => {
  res.status(200).json(summarize());
});

router.post('/adaptive', validateBody(ScoreSchema), (req: Request, res: Response) => {
  const { score } = req.body;
  res.status(200).json(recommendDifficulty(score));
});

export default router;
