import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { validateBody } from '../middleware/validate';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { generateQuizFromTopic, generateExplanation } from '../lib/gemini.service';
import { z } from 'zod';
import * as crypto from 'crypto';
// pdf-parse has no default export in types
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse');
import {
  createShareLink,
  getShareLink,
  incrementShareView,
  addToLeaderboard,
  getLeaderboard,
  grantAchievement,
  getAchievements,
  createWebhook,
  getWebhooks,
  getActiveWebhooks,
  deleteWebhook,
  getUserStats,
  getQuizAttempts,
} from '../lib/db';
import { config } from '../config';
import logger from '../lib/logger';
import { TopicGenerateRequestSchema } from '../quiz-types';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files allowed'));
  },
});

// ─ #1: PDF Upload → Quiz ───────────────────────────────────────

router.post(
  '/quiz/upload-pdf',
  upload.single('pdf'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: 'NO_FILE',
          message: 'Upload a PDF file.',
          timestamp: new Date().toISOString(),
        });
      }

      // Extract text from PDF
      const pdfData = await pdfParse(req.file.buffer);
      const text = pdfData.text.trim();

      if (text.length < 50) {
        return res.status(422).json({
          error: 'PDF_TOO_SHORT',
          message: 'PDF text too short for quiz generation.',
          timestamp: new Date().toISOString(),
        });
      }

      // Truncate to 2000 chars for Gemini
      const truncated = text.slice(0, 2000);

      // Generate quiz via Gemini
      const difficulty = (req.body.difficulty as string) || 'medium';
      const count = parseInt(req.body.count) || 5;

      try {
        const quiz = await generateQuizFromTopic({
          topic: truncated.slice(0, 200),
          difficulty: difficulty as 'easy' | 'medium' | 'hard',
          count,
          questionTypes: ['multiple-choice'],
        });
        logger.info({ pages: pdfData.numpages, textLen: text.length }, 'PDF quiz generated');
        res.status(200).json(quiz);
      } catch (e: any) {
        if (e.message === 'GEMINI_NOT_CONFIGURED') {
          return res.status(503).json({
            error: 'AI_NOT_CONFIGURED',
            message: 'Gemini API key not set.',
            timestamp: new Date().toISOString(),
          });
        }
        if (e.message.startsWith('GEMINI_')) {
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
  },
);

// ─ #2: Share Link ──────────────────────────────────────────────

const CreateShareLinkSchema = z.object({
  quizId: z.string().uuid(),
  expiresInHours: z.number().int().min(1).max(168).default(24),
  maxViews: z.number().int().min(1).max(1000).optional(),
});

router.post(
  '/quiz/share',
  optionalAuth,
  validateBody(CreateShareLinkSchema),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const { quizId, expiresInHours, maxViews } = req.body;
      const slug = crypto.randomBytes(6).toString('base64url');
      const expiresAt = new Date(Date.now() + expiresInHours * 3600_000).toISOString();

      const link = createShareLink({
        quizId,
        slug,
        creatorId: req.user?.sub,
        expiresAt,
        maxViews,
      });

      logger.info({ slug, quizId }, 'share link created');
      res.status(201).json({
        slug,
        url: `/api/quiz/shared/${slug}`,
        expiresAt,
        maxViews: maxViews ?? null,
      });
    } catch (e) {
      next(e);
    }
  },
);

router.get('/quiz/shared/:slug', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { slug } = req.params;
    const link = getShareLink(slug);

    if (!link) {
      return res.status(404).json({
        error: 'SHARE_LINK_NOT_FOUND',
        message: 'Link not found, expired, or view limit reached.',
        timestamp: new Date().toISOString(),
      });
    }

    incrementShareView(slug);

    // Return quiz ID — frontend fetches quiz via GET /quiz/:id
    res.status(200).json({
      quizId: link.quiz_id,
      viewCount: link.view_count + 1,
      maxViews: link.max_views,
      expiresAt: link.expires_at,
    });
  } catch (e) {
    next(e);
  }
});

// ─ #3: Leaderboard ─────────────────────────────────────────────

router.get('/quiz/leaderboard/:quizId', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { quizId } = req.params;
    const limit = parseInt(req.query.limit as string) || 10;
    const entries = getLeaderboard(quizId, Math.min(limit, 50));
    res.status(200).json({ leaderboard: entries, count: entries.length });
  } catch (e) {
    next(e);
  }
});

// ─ #3b: Achievements ───────────────────────────────────────────

router.get('/achievements', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const achievements = getAchievements(userId);
    res.status(200).json({ achievements, count: achievements.length });
  } catch (e) {
    next(e);
  }
});

// ─ #4: Export Quiz Results (CSV) ───────────────────────────────

router.get('/quiz/export', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const format = (req.query.format as string) || 'csv';
    const attempts = getQuizAttempts(userId, 1000);

    if (attempts.length === 0) {
      return res.status(404).json({
        error: 'NO_DATA',
        message: 'No quiz attempts to export.',
        timestamp: new Date().toISOString(),
      });
    }

    if (format === 'csv') {
      const header = 'attempt_id,quiz_id,topic,difficulty,score,correct_count,total_questions,created_at\n';
      const rows = attempts
        .map(
          (a) =>
            `${a.id},${a.quiz_id},"${a.topic ?? ''}",${a.difficulty},${a.score},${a.correct_count},${a.total_questions},${a.created_at}`,
        )
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="lexiform-history-${userId}.csv"`);
      return res.status(200).send(header + rows);
    }

    // JSON fallback
    res.status(200).json({ attempts, count: attempts.length });
  } catch (e) {
    next(e);
  }
});

// ─ #5: Multi-language quiz generation ──────────────────────────

const MultiLangGenerateSchema = z.object({
  topic: z.string().min(2).max(200),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  count: z.number().int().min(1).max(15).default(5),
  questionTypes: z
    .array(z.enum(['multiple-choice', 'true-false', 'fill-blank']))
    .min(1)
    .default(['multiple-choice']),
  language: z.enum(['en', 'id', 'es', 'fr', 'de', 'ja', 'zh']).default('en'),
});

router.post(
  '/generate-quiz-multi-lang',
  optionalAuth,
  validateBody(MultiLangGenerateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { topic, difficulty, count, questionTypes, language } = req.body;

      // Build enhanced prompt with language instruction
      const langMap: Record<string, string> = {
        en: 'English',
        id: 'Bahasa Indonesia',
        es: 'Spanish',
        fr: 'French',
        de: 'German',
        ja: 'Japanese',
        zh: 'Chinese',
      };

      try {
        const quiz = await generateQuizFromTopic({
          topic: `${topic} (Generate all questions and options in ${langMap[language]})`,
          difficulty,
          count,
          questionTypes,
        });
        res.status(200).json({ ...quiz, language });
      } catch (e: any) {
        if (e.message === 'GEMINI_NOT_CONFIGURED') {
          return res.status(503).json({
            error: 'AI_NOT_CONFIGURED',
            message: 'Gemini API key not set.',
            timestamp: new Date().toISOString(),
          });
        }
        if (e.message.startsWith('GEMINI_')) {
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
  },
);

// ─ #6: Question pool + randomization ───────────────────────────

const QuestionPoolSchema = z.object({
  quizId: z.string().uuid(),
  serveCount: z.number().int().min(1).max(20).default(10),
});

router.post(
  '/quiz/pool',
  optionalAuth,
  validateBody(QuestionPoolSchema),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const { quizId, serveCount } = req.body;

      // This endpoint returns a randomized subset of questions
      // Frontend calls GET /quiz/:id first, then sends full question IDs here
      // Backend shuffles and returns serveCount questions
      // For now, we accept question IDs in body and shuffle

      // Note: actual question retrieval is from frontend (GET /quiz/:id)
      // This endpoint signals "use randomization mode" and returns a seed
      const seed = crypto.randomInt(0, 2 ** 31);
      res.status(200).json({
        quizId,
        serveCount,
        seed,
        randomized: true,
        message: 'Use seed to shuffle questions client-side, or call GET /quiz/:id with ?shuffle=true&count=N',
      });
    } catch (e) {
      next(e);
    }
  },
);

// ─ #7: Webhook management ──────────────────────────────────────

const CreateWebhookSchema = z.object({
  url: z.string().url(),
  event: z.enum(['quiz.completed', 'quiz.generated', 'flashcard.due']).default('quiz.completed'),
  secret: z.string().min(8).max(100).optional(),
});

router.post(
  '/webhooks',
  requireAuth,
  validateBody(CreateWebhookSchema),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const { url, event, secret } = req.body;
      const webhook = createWebhook({ userId, url, event, secret });
      logger.info({ webhookId: webhook.id, userId, event }, 'webhook created');
      res.status(201).json({
        id: webhook.id,
        url: webhook.url,
        event: webhook.event,
        active: webhook.active === 1,
      });
    } catch (e) {
      next(e);
    }
  },
);

router.get('/webhooks', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const webhooks = getWebhooks(userId);
    res.status(200).json({
      webhooks: webhooks.map((w) => ({
        id: w.id,
        url: w.url,
        event: w.event,
        active: w.active === 1,
        created_at: w.created_at,
      })),
      count: webhooks.length,
    });
  } catch (e) {
    next(e);
  }
});

router.delete('/webhooks/:id', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const deleted = deleteWebhook(req.params.id, userId);
    if (!deleted) {
      return res.status(404).json({
        error: 'WEBHOOK_NOT_FOUND',
        message: 'Webhook not found or not owned by user.',
        timestamp: new Date().toISOString(),
      });
    }
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

export default router;
