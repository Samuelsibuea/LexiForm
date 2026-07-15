# LexiForm Architecture

## Overview

LexiForm is a monorepo with two main components:

- **Backend**: Express.js API server (TypeScript, SQLite)
- **Frontend**: Next.js web app (React, Tailwind)

Both run independently. The frontend calls the backend API.

## System Diagram

```
┌─────────────────┐     HTTP REST      ┌──────────────────┐
│   Next.js App   │ ─────────────────▶ │   Express API    │
│   (port 3001)   │                    │   (port 3000)    │
└─────────────────┘                    └──────────────────┘
                                                │
                                                ▼
                                       ┌──────────────────┐
                                       │    SQLite DB     │
                                       │  (better-sqlite3)│
                                       └──────────────────┘
                                                │
                                                ▼
                                       ┌──────────────────┐
                                       │  Google Gemini   │
                                       │  (optional)      │
                                       └──────────────────┘
```

## Backend

### Entry Points

- `src/index.ts` - Server bootstrap
- `src/app.ts` - Express app factory (`createApp()`)

### Request Flow

1. Request hits Express
2. Helmet adds security headers
3. CORS headers
4. JSON body parsing (256kb limit)
5. Cache-Control headers for API routes
6. Pino HTTP logging
7. Request ID generation (`X-Request-ID`)
8. Prometheus metrics middleware
9. XSS sanitization on `/api` routes
10. Optional auth (JWT extraction)
11. Rate limiting (per-user or per-IP)
12. Route handlers

### Routes

All routes live under `/api`:

| Router | File | Endpoints |
|--------|------|-----------|
| auth | `routes/auth.ts` | `/auth/register`, `/auth/login`, `/auth/me` |
| generate | `routes/generate.ts` | `/generate-quiz`, `/generate-quiz-from-topic` |
| quiz | `routes/quiz.ts` | `/quiz/:id` |
| phase2bc | `routes/phase2bc.ts` | `/quiz/submit`, `/explain`, `/flashcards/*` |
| phase3 | `routes/phase3.ts` | `/quiz/upload-pdf`, `/share/*`, `/leaderboard/*`, `/webhooks/*` |
| push | `routes/push.ts` | `/push/subscribe`, `/push/unsubscribe` |
| metrics | `routes/metricsRoute.ts` | `/metrics` |

Route ordering matters: static paths like `/quiz/history` must mount before parameterized `/quiz/:id`.

### Data Layer

SQLite via better-sqlite3 with WAL mode. All persistence is optional (`USE_PERSISTENCE=false` disables it).

Tables (see `src/lib/migrations.ts`):

- `quizzes` - Generated quizzes with TTL
- `users` - User accounts
- `quiz_attempts` - Submission history
- `flashcards` - SM-2 spaced repetition cards
- `share_links` - Shareable quiz slugs
- `leaderboard` - Per-quiz scores
- `achievements` - User achievements
- `webhooks` - Event webhooks
- `push_subscriptions` - Web Push subscriptions
- `analytics_events` - Event tracking

### Authentication

JWT-based. Flow:

1. User registers/logs in
2. Backend issues JWT (HS256, signed with `JWT_SECRET`)
3. Client stores token (localStorage in frontend)
4. Requests include `Authorization: Bearer <token>`
5. Middleware extracts `req.user` (optional auth; missing token = anonymous)

### Rate Limiting

`express-rate-limit` with custom key generator:

- Authenticated users: rate limited by `user:<id>`
- Anonymous: rate limited by IP

Config: 30 requests per 60 seconds (default).

### Gemini Integration

Located in `src/lib/gemini.service.ts`. Requires `GEMINI_API_KEY` env var.

Two modes:

1. **Topic generation**: `generateQuizFromTopic()` - Send topic string, get structured quiz
2. **Explanation**: `generateExplanation()` - Explain a question/answer

If Gemini fails, the system falls back to mock generation (for text-based generation) or returns an error (502/503).

### Adaptive Difficulty

`src/lib/adaptive.ts`:

- `recommendDifficulty(score)` - Given recent score (0-1), recommend next quiz profile
- `sm2()` - SM-2 spaced repetition algorithm for flashcards

SM-2 implementation uses a simplified 0-3 quality scale mapped to the traditional 0-5 scale.

## Frontend

### Tech Stack

- Next.js 16 (App Router)
- React 19
- Tailwind CSS 4
- Zustand for state
- Radix UI primitives
- Framer Motion for animations

### State Management

Zustand store in `src/store/quizStore.ts`:

- Current quiz state
- Auth state (user, isAuthenticated)
- Local storage caching for quizzes

### Pages

| Path | Component | Purpose |
|------|-----------|---------|
| `/` | `page.tsx` | Home, quiz generator |
| `/quiz/[id]` | `app/quiz/[id]/page.tsx` | Play quiz |
| `/flashcards` | `app/flashcards/page.tsx` | Review flashcards |
| `/leaderboard` | `app/leaderboard/page.tsx` | Global leaderboard |
| `/share/[token]` | `app/share/[token]/page.tsx` | Shared quiz |
| `/login` | `app/login/page.tsx` | Login |
| `/register` | `app/register/page.tsx` | Register |
| `/profile` | `app/profile/page.tsx` | User profile |

### API Client

`src/lib/api.ts` wraps fetch calls to the backend. Handles:

- Base URL configuration
- Auth token injection
- Error parsing (`ApiException`)

## Security Considerations

- Helmet sets security headers
- CORS enabled (configure for production)
- XSS sanitization on user content
- Rate limiting prevents abuse
- Input validation with Zod schemas
- Passwords hashed with bcryptjs (10 rounds)
- JWT secrets must be strong (32+ bytes random)

## Integration Points

### LTI 1.3

Scaffolding exists in `src/routes/lti.ts` and `src/lib/lti.ts`. Not fully implemented. Requires `LTI_CONSUMER_KEY` and `LTI_SHARED_SECRET`.

### Web Push

VAPID keys required (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`). Generate with:

```bash
npx web-push generate-vapid-keys
```

Push subscriptions stored in `push_subscriptions` table.

### Webhooks

Users can register webhooks for events:

- `quiz.completed`
- `quiz.generated`
- `flashcard.due`

Webhook delivery is fire-and-forget (no retry mechanism currently).
