import { Router, Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  QuizSubmitRequestSchema,
  QuizSubmitResponse,
  ExplanationRequestSchema,
  FlashcardReviewSchema,
  Question,
  QuizResponseSchema,
} from '../quiz-types';
import { validateBody } from '../middleware/validate';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { generateExplanation } from '../lib/gemini.service';
import { recommendDifficulty, sm2 } from '../lib/adaptive';
import {
  getQuiz,
  saveQuizAttempt,
  getQuizAttempts,
  getUserStats,
  saveFlashcard,
  getFlashcards,
  getDueFlashcards,
  updateFlashcardSM2,
  addToLeaderboard,
  grantAchievement,
} from '../lib/db';
import { config } from '../config';
import { trackEvent } from '../lib/analytics';
import logger from '../lib/logger';

const router = Router();

// ─ Phase 2B: Quiz Submit + Score + Adaptive Difficulty ─────────

router.post(
  '/quiz/submit',
  optionalAuth,
  validateBody(QuizSubmitRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { quizId, topic, difficulty, answers } = req.body;
      const userId = req.user?.sub;

      // Load quiz from DB
      const payload = getQuiz(quizId);
      if (!payload) {
        return res.status(404).json({
          error: 'QUIZ_NOT_FOUND',
          message: 'Quiz not found or expired.',
          timestamp: new Date().toISOString(),
        });
      }

      const quiz = QuizResponseSchema.parse(JSON.parse(payload));
      const questions = quiz.questions;
      const totalQuestions = questions.length;

      // Score each answer
      const results: QuizSubmitResponse['results'] = [];
      let correctCount = 0;

      for (const answer of answers) {
        const question = questions.find((q: Question) => q.id === answer.questionId);
        if (!question) {
          results.push({
            questionId: answer.questionId,
            correct: false,
            userAnswer: answer.textAnswer || String(answer.selectedIndex ?? ''),
          });
          continue;
        }

        let isCorrect = false;
        let correctIndex: number | undefined;
        let correctAnswer: string | undefined;
        let userAnswer: string | undefined;

        if (question.type === 'multiple-choice') {
          correctIndex = question.correctIndex;
          correctAnswer = question.options[question.correctIndex];
          userAnswer = answer.selectedIndex !== undefined
            ? question.options[answer.selectedIndex] || String(answer.selectedIndex)
            : 'no answer';
          isCorrect = answer.selectedIndex === question.correctIndex;
        } else if (question.type === 'fill-blank') {
          correctAnswer = question.blanks.map((b: any) => b.answer).join(', ');
          userAnswer = answer.textAnswer || 'no answer';
          // Case-insensitive match
          isCorrect = question.blanks.some(
            (b: any) => answer.textAnswer?.trim().toLowerCase() === b.answer.trim().toLowerCase(),
          );
        } else if (question.type === 'matcher') {
          // For matcher, userAnswer is JSON of their matches
          correctAnswer = JSON.stringify(question.matches);
          userAnswer = answer.textAnswer || 'no answer';
          try {
            const userMatches = JSON.parse(answer.textAnswer || '[]');
            isCorrect = JSON.stringify(userMatches) === correctAnswer;
          } catch {
            isCorrect = false;
          }
        }

        if (isCorrect) correctCount++;
        results.push({ questionId: answer.questionId, correct: isCorrect, correctIndex, correctAnswer, userAnswer });
      }

      const score = totalQuestions > 0 ? correctCount / totalQuestions : 0;
      const { difficulty: nextDifficulty } = recommendDifficulty(score);

      // Persist attempt
      const attemptId = uuidv4();
      saveQuizAttempt({
        id: attemptId,
        userId,
        quizId,
        topic,
        difficulty: difficulty || 'medium',
        score,
        totalQuestions,
        correctCount,
        answers: JSON.stringify(answers),
      });

      // Auto-generate flashcards from incorrect answers (Phase 2C)
      if (config.usePersistence) {
        for (const result of results) {
          if (!result.correct) {
            const question = questions.find((q: Question) => q.id === result.questionId);
            if (question) {
              const cardId = uuidv4();
              saveFlashcard({
                id: cardId,
                userId,
                quizId,
                front: question.prompt,
                back: question.explanation || result.correctAnswer || 'N/A',
                topic,
                sm2NextReview: new Date().toISOString(),
              });
            }
          }
        }

        // ─ Leaderboard entry (Phase 3 #3) ─
        if (userId) {
          addToLeaderboard({
            quizId,
            userId,
            userName: req.user?.email || 'Anonymous',
            score,
            correctCount,
            totalQuestions,
          });
        }

        // ─ Achievement grants (Phase 3 #3) ─
        if (userId) {
          const priorAttempts = getQuizAttempts(userId, 1000);
          // This attempt already saved → if length === 1, it's the first
          if (priorAttempts.length === 1) {
            grantAchievement(userId, 'first_quiz');
          }
          if (score >= 1) {
            grantAchievement(userId, 'perfect_score');
          } else if (score >= 0.8) {
            grantAchievement(userId, 'high_score');
          }
        }
      }

      trackEvent({
        type: 'quiz_completed',
        quizId,
        score,
        questionCount: totalQuestions,
      });

      logger.info(
        { attemptId, quizId, userId, score, correctCount, totalQuestions, nextDifficulty },
        'quiz submitted',
      );

      const response: QuizSubmitResponse = {
        attemptId,
        score: Math.round(score * 100) / 100,
        correctCount,
        totalQuestions,
        results,
        nextDifficulty,
        explanationsRequested: false,
      };

      res.status(200).json(response);
    } catch (e) {
      next(e);
    }
  },
);

// ─ Phase 2B: Step-by-Step Explanation ──────────

router.post(
  '/quiz/explain',
  optionalAuth,
  validateBody(ExplanationRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { question, correctAnswer, userAnswer } = req.body;

      try {
        const explanation = await generateExplanation(question, correctAnswer, userAnswer);
        logger.info({ questionLen: question.length }, 'explanation generated');
        res.status(200).json(explanation);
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

// ─ Phase 2C: Quiz History ─────────────

router.get('/quiz/history', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const limit = parseInt(req.query.limit as string) || 20;
    const attempts = getQuizAttempts(userId, Math.min(limit, 100));
    res.status(200).json({ attempts, count: attempts.length });
  } catch (e) {
    next(e);
  }
});

// ─ Phase 2C: User Stats ───────────────

router.get('/quiz/stats', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.sub;
    const stats = getUserStats(userId);
    res.status(200).json(stats);
  } catch (e) {
    next(e);
  }
});

// ─ Phase 2C: Flashcards ───────────────

router.get('/flashcards', optionalAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.sub;
    const dueOnly = req.query.due === 'true';
    const limit = parseInt(req.query.limit as string) || 50;

    const cards = dueOnly
      ? getDueFlashcards(userId)
      : getFlashcards(userId, Math.min(limit, 200));

    res.status(200).json({ flashcards: cards, count: cards.length });
  } catch (e) {
    next(e);
  }
});

// ─ Phase 2C: Flashcard Review (SM-2 update) ───────────

router.post(
  '/flashcards/review',
  optionalAuth,
  validateBody(FlashcardReviewSchema),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cardId, quality } = req.body;

      // Fetch current card state
      const allCards = getFlashcards(req.user?.sub, 10000);
      const card = allCards.find((c) => c.id === cardId);

      if (!card) {
        return res.status(404).json({
          error: 'FLASHCARD_NOT_FOUND',
          message: 'Flashcard not found.',
          timestamp: new Date().toISOString(),
        });
      }

      // Calculate next SM-2 state
      const result = sm2(
        quality,
        card.sm2_interval,
        card.sm2_repetitions,
        card.sm2_easiness,
      );

      updateFlashcardSM2(cardId, result.interval, result.repetitions, result.easiness, result.nextReview);

      logger.info(
        { cardId, quality, interval: result.interval, nextReview: result.nextReview },
        'flashcard reviewed (SM-2)',
      );

      res.status(200).json({
        cardId,
        sm2_interval: result.interval,
        sm2_repetitions: result.repetitions,
        sm2_easiness: result.easiness,
        sm2_next_review: result.nextReview,
      });
    } catch (e) {
      next(e);
    }
  },
);

export default router;
