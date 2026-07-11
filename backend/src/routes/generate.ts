import { Router, Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { GenerateQuizRequestSchema, QuizResponse, TopicGenerateRequestSchema } from '../quiz-types';
import { validateBody } from '../middleware/validate';
import { generateMockQuiz } from '../lib/generator';
import { generateWithLLM } from '../lib/llm';
import { generateQuizFromTopic } from '../lib/gemini.service';
import { saveQuiz } from '../lib/db';
import { trackEvent } from '../lib/analytics';
import { config } from '../config';
import logger from '../lib/logger';

const router = Router();

router.post(
  '/generate-quiz',
  validateBody(GenerateQuizRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body;
      const generator = body.options?.generator ?? 'mock';
      let quiz: QuizResponse;
      if (generator === 'llm') {
        try {
          quiz = await generateWithLLM(body);
        } catch (e: any) {
          if (e.message === 'LLM_PROVIDER_NOT_CONFIGURED') {
            return res.status(503).json({
              error: 'LLM_UNAVAILABLE',
              message: 'LLM generator not configured; use generator=mock.',
              timestamp: new Date().toISOString(),
            });
          }
          logger.warn({ err: e.message }, 'LLM generation failed, falling back to mock');
          const { questions } = generateMockQuiz(body);
          quiz = {
            id: uuidv4(),
            questions,
            generatedAt: new Date().toISOString(),
            generator: 'mock',
          };
        }
      } else {
        const { questions } = generateMockQuiz(body);
        quiz = {
          id: uuidv4(),
          questions,
          generatedAt: new Date().toISOString(),
          generator: 'mock',
        };
      }

      if (config.usePersistence) {
        const created = new Date();
        const expires = new Date(created.getTime() + config.quizTtlDays * 864e5);
        saveQuiz({
          id: quiz.id,
          payload: JSON.stringify(quiz),
          generator: quiz.generator,
          created_at: created.toISOString(),
          expires_at: expires.toISOString(),
        });
      }

      trackEvent({
        type: 'quiz_generated',
        quizId: quiz.id,
        generator: quiz.generator,
        questionCount: quiz.questions.length,
      });
      logger.info({ quizId: quiz.id, generator: quiz.generator }, 'quiz generated');
      res.status(200).json(quiz);
    } catch (e) {
      next(e);
    }
  }
);

/**
 * Phase 2A — AI topic-based quiz generation via Gemini.
 * POST /api/generate-quiz-from-topic
 * Body: { topic: string, difficulty: "easy"|"medium"|"hard", count: 1-15, questionTypes: string[] }
 */
router.post(
  '/generate-quiz-from-topic',
  validateBody(TopicGenerateRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body;

      try {
        const quiz = await generateQuizFromTopic(body);

        if (config.usePersistence) {
          const created = new Date();
          const expires = new Date(created.getTime() + config.quizTtlDays * 864e5);
          saveQuiz({
            id: quiz.id,
            payload: JSON.stringify(quiz),
            generator: quiz.generator,
            created_at: created.toISOString(),
            expires_at: expires.toISOString(),
          });
        }

        trackEvent({
          type: 'quiz_generated',
          quizId: quiz.id,
          generator: 'gemini',
          questionCount: quiz.questions.length,
        });
        logger.info(
          { quizId: quiz.id, topic: body.topic, difficulty: body.difficulty },
          'ai quiz generated from topic',
        );
        res.status(200).json(quiz);
      } catch (e: any) {
        if (e.message === 'GEMINI_NOT_CONFIGURED') {
          return res.status(503).json({
            error: 'AI_NOT_CONFIGURED',
            message: 'Gemini API key not set. Add GEMINI_API_KEY to .env',
            timestamp: new Date().toISOString(),
          });
        }
        if (e.message.startsWith('GEMINI_')) {
          logger.error({ err: e.message, topic: body.topic }, 'gemini generation failed');
          return res.status(502).json({
            error: 'AI_GENERATION_FAILED',
            message: `AI service error: ${e.message}`,
            timestamp: new Date().toISOString(),
          });
        }
        throw e;
      }
    } catch (e) {
      next(e);
    }
  }
);

export default router;
