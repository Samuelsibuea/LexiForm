import { Router, Request, Response, NextFunction } from 'express';
import { getQuiz } from '../lib/db';
import { QuizResponseSchema } from '../quiz-types';
import { config } from '../config';
import { trackEvent } from '../lib/analytics';
import logger from '../lib/logger';

const router = Router();

router.get('/quiz/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!config.usePersistence) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Persistence is disabled; this quiz is not stored server-side.',
        timestamp: new Date().toISOString(),
      });
    }
    const payload = getQuiz(req.params.id);
    if (!payload) {
      return res.status(404).json({
        error: 'NOT_FOUND',
        message: 'Quiz not found or expired.',
        timestamp: new Date().toISOString(),
      });
    }
    const quiz = QuizResponseSchema.parse(JSON.parse(payload));
    trackEvent({ type: 'quiz_played', quizId: quiz.id, generator: quiz.generator });
    logger.info({ quizId: quiz.id }, 'quiz retrieved');
    res.status(200).json(quiz);
  } catch (e) {
    next(e);
  }
});

export default router;
