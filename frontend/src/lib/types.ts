// ── LexiForm Types — aligned with backend API.md ──

// Question types (backend uses kebab-case)
export type QuestionType = 'multiple-choice' | 'true-false' | 'matcher' | 'fill-blank';

// ── Base ──
export interface BaseQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  explanation?: string;
}

// ── Multiple Choice ──
export interface MCQQuestion extends BaseQuestion {
  type: 'multiple-choice';
  options: string[];
  correctIndex: number;
}

// ── True/False ──
export interface TrueFalseQuestion extends BaseQuestion {
  type: 'true-false';
  correctAnswer: boolean;
}

// ── Matcher (Drag & Drop) ──
export interface MatcherQuestion extends BaseQuestion {
  type: 'matcher';
  leftItems: string[];
  rightItems: string[];
  matches: { leftIndex: number; rightIndex: number }[];
}

// ── Fill in the Blank ──
export interface FillBlank {
  index: number;
  answer: string;
}
export interface FillInQuestion extends BaseQuestion {
  type: 'fill-blank';
  template: string;
  blanks: FillBlank[];
}

export type Question = MCQQuestion | TrueFalseQuestion | MatcherQuestion | FillInQuestion;

// ── Quiz ──
export interface QuizResponse {
  id: string;
  title?: string;
  generator?: string;
  questions: Question[];
  createdAt?: string;
  shareLink?: string;
}

// ── Generate Request ──
export interface GenerateQuizRequest {
  content: string;
  topic?: string;
  options?: {
    questionCount?: number;
    questionTypes?: QuestionType[];
    generator?: 'mock' | 'llm';
  };
}

// ── Auth ──
export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

// ── Analytics ──
export interface AnalyticsSummary {
  generated: number;
  completed: number;
  shared: number;
}

export interface AnalyticsCompleteRequest {
  quizId: string;
  score: number;
}

// ── Push Notifications ──
export interface PushSubscriptionRequest {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushNotifyRequest {
  userId: string;
  title: string;
  body: string;
  url?: string;
}

// ── Adaptive ──
export interface AdaptiveResponse {
  difficulty: 'easy' | 'medium' | 'hard';
  recommendation: string;
}

// ── Error (RFC 7807-like) ──
export interface ApiError {
  error: string;
  message: string;
  timestamp?: string;
}

// ── Rate Limit Info ──
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number;
}

// ── Topic Generation ──
export interface TopicGenerateRequest {
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  count: number;
  questionTypes: QuestionType[];
  language: 'en' | 'id' | 'es' | 'fr' | 'de' | 'ja' | 'zh';
}

// ── Quiz Submit ──
export interface SubmitAnswer {
  questionId: string;
  selectedIndex?: number;
  textAnswer?: string;
}

export interface SubmitQuizRequest {
  quizId: string;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  answers: SubmitAnswer[];
}

export interface SubmitResult {
  questionId: string;
  correct: boolean;
  correctIndex?: number;
  correctAnswer?: string;
  userAnswer?: string;
}

export interface SubmitQuizResponse {
  attemptId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  results: SubmitResult[];
  nextDifficulty: 'easy' | 'medium' | 'hard';
  explanationsRequested: false;
}

// ── Explain ──
export interface ExplainRequest {
  question: string;
  correctAnswer: string;
  userAnswer: string;
}

export interface ExplainResponse {
  steps: string[];
  summary: string;
}

// ── Quiz History ──
export interface QuizAttempt {
  attempt_id: string;
  quiz_id: string;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  score: number;
  correct_count: number;
  total_questions: number;
  created_at: string;
}

export interface QuizHistoryResponse {
  attempts: QuizAttempt[];
  count: number;
}

// ── Quiz Stats ──
export interface QuizStats {
  totalAttempts: number;
  avgScore: number;
  streak: number;
  bestScore?: number;
  totalCorrect?: number;
  totalQuestions?: number;
}

// ── Flashcard ──
export interface Flashcard {
  id: string;
  front: string;
  back: string;
  sm2_interval: number;
  sm2_repetitions: number;
  sm2_easiness: number;
  sm2_next_review: string;
  created_at: string;
}

export interface FlashcardReviewRequest {
  cardId: string;
  quality: 0 | 1 | 2 | 3;
}

export interface FlashcardReviewResponse {
  cardId: string;
  sm2_interval: number;
  sm2_repetitions: number;
  sm2_easiness: number;
  sm2_next_review: string;
}

export interface FlashcardsResponse {
  flashcards: Flashcard[];
  count: number;
}

// ── Share ──
export interface CreateShareRequest {
  quizId: string;
  expiresInHours: number;
  maxViews?: number;
}

export interface ShareLinkResponse {
  slug: string;
  url: string;
  expiresAt: string;
  maxViews: number | null;
}

export interface SharedQuizResponse {
  quizId: string;
  viewCount: number;
  maxViews: number | null;
  expiresAt: string;
}

// ── Leaderboard ──
export interface LeaderboardEntry {
  id: string;
  user_id?: string;
  quiz_id: string;
  score: number;
  correct_count: number;
  total_questions: number;
  username?: string;
  created_at: string;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  count: number;
}

// ── Achievement ──
export interface Achievement {
  id: string;
  type: string;
  title: string;
  description: string;
  earned_at: string;
}

export interface AchievementsResponse {
  achievements: Achievement[];
  count: number;
}

// ── AdaptiveResponse extended ──
export interface AdaptiveResponseExtended {
  difficulty: 'easy' | 'medium' | 'hard';
  recommendation: string;
  questionCount: number;
  typeRatios: { mcq: number; matcher: number; fill: number };
}
