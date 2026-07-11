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
