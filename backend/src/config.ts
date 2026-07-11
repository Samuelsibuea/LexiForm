import path from 'path';

function bool(v: string | undefined, def = false): boolean {
  if (v === undefined) return def;
  return v === 'true' || v === '1';
}

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  /** Enable sqlite persistence. If false, GET /quiz/:id always 404. */
  usePersistence: bool(process.env.USE_PERSISTENCE, true),
  /** sqlite file location (absolute or relative to cwd). */
  dbPath: process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'lexiform.sqlite'),
  /** TTL in days for stored quizzes. */
  quizTtlDays: parseInt(process.env.QUIZ_TTL_DAYS || '7', 10),
  /** Rate limit: max requests per window per IP. */
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '30', 10),
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  /** LLM provider (phase 2). */
  llmProvider: process.env.LLM_PROVIDER || 'none',
  llmApiKey: process.env.LLM_API_KEY || '',
  llmModel: process.env.LLM_MODEL || 'gpt-4o-mini',
  /** Gemini-specific config (Google AI Studio). */
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-flash-lite-latest',
  /** LTI (phase 2). */
  ltiConsumerKey: process.env.LTI_CONSUMER_KEY || '',
  ltiSharedSecret: process.env.LTI_SHARED_SECRET || '',
  /** Auth */
  jwtSecret: process.env.JWT_SECRET || '',
  /** Web Push (VAPID keys) */
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '',
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || '',
  vapidSubject: process.env.VAPID_SUBJECT || 'mailto:noreply@lexiform.app',
};

export type AppConfig = typeof config;
