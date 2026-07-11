import type {
  GenerateQuizRequest,
  QuizResponse,
  AuthResponse,
  RegisterRequest,
  LoginRequest,
  AuthUser,
  AnalyticsSummary,
  AnalyticsCompleteRequest,
  PushSubscriptionRequest,
  PushNotifyRequest,
  AdaptiveResponse,
  ApiError,
  RateLimitInfo,
} from './types';

const API_BASE = '/api';
const TOKEN_KEY = 'lexiform:token';

// ── Token management ──
export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// ── Rate limit tracking ──
let lastRateLimit: RateLimitInfo | null = null;

export function getRateLimitInfo(): RateLimitInfo | null {
  return lastRateLimit;
}

// ── Custom error class ──
export class ApiException extends Error {
  code: string;
  status: number;
  timestamp?: string;

  constructor(code: string, message: string, status: number, timestamp?: string) {
    super(message);
    this.name = 'ApiException';
    this.code = code;
    this.status = status;
    this.timestamp = timestamp;
  }
}

// ── Core fetch wrapper ──
async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  // Track rate limit
  const rlLimit = res.headers.get('RateLimit-Limit');
  const rlRemaining = res.headers.get('RateLimit-Remaining');
  const rlReset = res.headers.get('RateLimit-Reset');
  if (rlLimit) {
    lastRateLimit = {
      limit: Number(rlLimit),
      remaining: Number(rlRemaining || 0),
      reset: Number(rlReset || 0),
    };
  }

  if (!res.ok) {
    let errBody: ApiError;
    try {
      errBody = await res.json();
    } catch {
      errBody = {
        error: 'UNKNOWN',
        message: `Request failed with status ${res.status}`,
      };
    }

    if (res.status === 429) {
      throw new ApiException(
        'RATE_LIMIT_EXCEEDED',
        'Too many requests. Please wait a moment and try again.',
        429,
        errBody.timestamp
      );
    }

    throw new ApiException(
      errBody.error || 'UNKNOWN',
      errBody.message || 'Something went wrong.',
      res.status,
      errBody.timestamp
    );
  }

  return res.json();
}

// ── Quiz API ──
export function generateQuiz(req: GenerateQuizRequest, signal?: AbortSignal): Promise<QuizResponse> {
  return apiFetch<QuizResponse>('/generate-quiz', {
    method: 'POST',
    body: JSON.stringify(req),
    signal,
  });
}

export function getQuizById(id: string): Promise<QuizResponse> {
  return apiFetch<QuizResponse>(`/quiz/${id}`);
}

// ── Auth API ──
export function register(req: RegisterRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export function login(req: LoginRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export function getMe(): Promise<AuthUser> {
  return apiFetch<AuthUser>('/auth/me');
}

// ── Analytics API ──
export function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  return apiFetch<AnalyticsSummary>('/analytics/summary');
}

export function recordQuizCompletion(req: AnalyticsCompleteRequest): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>('/analytics/complete', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

// ── Push Notifications API ──
export function subscribePush(req: PushSubscriptionRequest): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>('/push/subscribe', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export function unsubscribePush(endpoint: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>('/push/unsubscribe', {
    method: 'POST',
    body: JSON.stringify({ endpoint }),
  });
}

export function sendPushNotification(req: PushNotifyRequest): Promise<{ ok: boolean; sent: number; failed: number }> {
  return apiFetch('/push/notify', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

// ── Adaptive API ──
export function getAdaptiveDifficulty(score: number): Promise<AdaptiveResponse> {
  return apiFetch<AdaptiveResponse>('/adaptive', {
    method: 'POST',
    body: JSON.stringify({ score }),
  });
}

// ── Health ──
export function ping(): Promise<{ status: string; timestamp: string }> {
  return fetch('/ping').then((r) => r.json());
}
