import { z } from 'zod';

/**
 * LexiForm Quiz Data Model — single source of truth.
 * Mirrors the OpenAPI contract (20_api_contract.md) and replaces the
 * missing DATA_MODEL.md. Backend validates generator output & requests
 * against these schemas.
 */

export const QuestionTypeSchema = z.enum(['multiple-choice', 'true-false', 'matcher', 'fill-blank']);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const MCQQuestionSchema = z.object({
  type: z.literal('multiple-choice'),
  id: z.string().uuid(),
  prompt: z.string().min(1),
  explanation: z.string(),
  options: z.array(z.string().min(1)).min(2),
  correctIndex: z.number().int().min(0),
});
export type MCQQuestion = z.infer<typeof MCQQuestionSchema>;

export const MatcherQuestionSchema = z.object({
  type: z.literal('matcher'),
  id: z.string().uuid(),
  prompt: z.string().min(1),
  explanation: z.string(),
  leftItems: z.array(z.string().min(1)).min(2),
  rightItems: z.array(z.string().min(1)).min(2),
  matches: z
    .array(z.object({ leftIndex: z.number().int().min(0), rightIndex: z.number().int().min(0) }))
    .min(1),
});
export type MatcherQuestion = z.infer<typeof MatcherQuestionSchema>;

export const FillInBlankSchema = z.object({
  type: z.literal('fill-blank'),
  id: z.string().uuid(),
  prompt: z.string().min(1),
  explanation: z.string(),
  template: z.string().min(1),
  blanks: z
    .array(z.object({ index: z.number().int().min(0), answer: z.string().min(1) }))
    .min(1),
});
export type FillInQuestion = z.infer<typeof FillInBlankSchema>;

export const QuestionSchema = z.discriminatedUnion('type', [
  MCQQuestionSchema,
  MatcherQuestionSchema,
  FillInBlankSchema,
]);
export type Question = z.infer<typeof QuestionSchema>;

export const QuizResponseSchema = z.object({
  id: z.string().uuid(),
  questions: z.array(QuestionSchema).min(1),
  generatedAt: z.string().datetime(),
  generator: z.enum(['mock', 'llm']).default('mock'),
  model: z.string().optional(),
});
export type QuizResponse = z.infer<typeof QuizResponseSchema>;

export const GenerateQuizRequestSchema = z.object({
  content: z.string().min(1).max(2000),
  options: z
    .object({
      questionCount: z.number().int().min(1).max(20).default(7),
      typeRatios: z
        .record(z.enum(['multiple-choice', 'matcher', 'fill-blank']), z.number().min(0).max(1))
        .optional(),
      generator: z.enum(['mock', 'llm']).optional(),
    })
    .optional(),
});
export type GenerateQuizRequest = z.infer<typeof GenerateQuizRequestSchema>;

/**
 * Phase 2A — AI topic-based quiz generation.
 * User provides a topic (e.g. "Python variables") instead of pasting text.
 * Backend calls Gemini to generate questions about that topic.
 */
export const DifficultySchema = z.enum(['easy', 'medium', 'hard']);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const TopicGenerateRequestSchema = z.object({
  topic: z.string().min(2).max(200),
  difficulty: DifficultySchema.default('medium'),
  count: z.number().int().min(1).max(15).default(5),
  questionTypes: z
    .array(z.enum(['multiple-choice', 'true-false', 'fill-blank']))
    .min(1)
    .default(['multiple-choice']),
});
export type TopicGenerateRequest = z.infer<typeof TopicGenerateRequestSchema>;

/**
 * Phase 2B — Quiz submission + scoring.
 */
export const AnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedIndex: z.number().int().min(0).optional(),
  textAnswer: z.string().optional(),
});
export type Answer = z.infer<typeof AnswerSchema>;

export const QuizSubmitRequestSchema = z.object({
  quizId: z.string().uuid(),
  topic: z.string().optional(),
  difficulty: DifficultySchema.optional(),
  answers: z.array(AnswerSchema).min(1),
});
export type QuizSubmitRequest = z.infer<typeof QuizSubmitRequestSchema>;

export const QuizSubmitResponseSchema = z.object({
  attemptId: z.string().uuid(),
  score: z.number().min(0).max(1),
  correctCount: z.number().int().min(0),
  totalQuestions: z.number().int().min(1),
  results: z.array(
    z.object({
      questionId: z.string().uuid(),
      correct: z.boolean(),
      correctIndex: z.number().int().optional(),
      correctAnswer: z.string().optional(),
      userAnswer: z.string().optional(),
    }),
  ),
  nextDifficulty: DifficultySchema,
  explanationsRequested: z.boolean().default(false),
});
export type QuizSubmitResponse = z.infer<typeof QuizSubmitResponseSchema>;

/**
 * Phase 2B — Step-by-step explanation request.
 */
export const ExplanationRequestSchema = z.object({
  question: z.string().min(1),
  correctAnswer: z.string().min(1),
  userAnswer: z.string().min(1),
});
export type ExplanationRequest = z.infer<typeof ExplanationRequestSchema>;

export const ExplanationResponseSchema = z.object({
  steps: z.array(z.string()),
  summary: z.string(),
});
export type ExplanationResponse = z.infer<typeof ExplanationResponseSchema>;

/**
 * Phase 2C — Flashcard schema.
 */
export const FlashcardSchema = z.object({
  id: z.string().uuid(),
  front: z.string().min(1),
  back: z.string().min(1),
  topic: z.string().optional(),
  sm2_interval: z.number().int(),
  sm2_repetitions: z.number().int(),
  sm2_easiness: z.number(),
  sm2_next_review: z.string().datetime(),
});
export type Flashcard = z.infer<typeof FlashcardSchema>;

/**
 * Phase 2C — Flashcard review (SM-2 update).
 */
export const FlashcardReviewSchema = z.object({
  cardId: z.string().uuid(),
  /** Quality of response: 0=again, 1=hard, 2=good, 3=easy */
  quality: z.number().int().min(0).max(3),
});
export type FlashcardReview = z.infer<typeof FlashcardReviewSchema>;

export const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
  timestamp: z.string().datetime(),
  requestId: z.string().optional(),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

/** Persisted quiz record (sqlite row shape). */
export const QuizRecordSchema = z.object({
  id: z.string().uuid(),
  payload: z.string(), // JSON-stringified QuizResponse
  generator: z.string(),
  created_at: z.string(),
  expires_at: z.string(),
});
export type QuizRecord = z.infer<typeof QuizRecordSchema>;
