# LexiForm Backend

Quiz generation API with mock + LLM generators, SQLite persistence, JWT auth, push notifications, and Prometheus metrics.

## Quick Start

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set JWT_SECRET (required)
# Generate: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

npm run dev    # Development with ts-node-dev
npm run build  # Production build → dist/
npm start      # Run production build
npm test       # Run tests (50 tests, 8 suites)
```

## Environment Variables

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `PORT` | `3000` | No | Server port |
| `NODE_ENV` | `development` | No | Environment |
| `USE_PERSISTENCE` | `true` | No | Enable SQLite persistence |
| `DB_PATH` | `./data/lexiform.sqlite` | No | SQLite file path |
| `QUIZ_TTL_DAYS` | `7` | No | Quiz TTL before auto-cleanup |
| `RATE_LIMIT_MAX` | `30` | No | Max requests per window |
| `RATE_LIMIT_WINDOW_MS` | `60000` | No | Rate limit window (ms) |
| `JWT_SECRET` | — | **Yes** | JWT signing secret (min 32 chars) |
| `VAPID_PUBLIC_KEY` | — | No | Web Push VAPID public key |
| `VAPID_PRIVATE_KEY` | — | No | Web Push VAPID private key |
| `VAPID_SUBJECT` | `mailto:noreply@lexiform.app` | No | VAPID subject |
| `LLM_PROVIDER` | `none` | No | LLM provider (`openai` or `none`) |
| `LLM_API_KEY` | — | No | LLM API key |
| `LTI_CONSUMER_KEY` | — | No | LTI 1.3 consumer key |
| `LTI_SHARED_SECRET` | — | No | LTI 1.3 shared secret |

### Generate VAPID Keys

```bash
npx web-push generate-vapid-keys
```

## Database Migrations

Versioned migration system. Migrations run automatically on startup.

```bash
# Check migration status
npx ts-node src/scripts/migrate.ts --status

# Run pending migrations (also runs on server startup)
npx ts-node src/scripts/migrate.ts
```

Current migrations:
- v1 `initial_schema` — quizzes + analytics_events tables
- v2 `users_table` — users table with email/password_hash
- v3 `push_subscriptions` — push subscription storage

## API Endpoints

### Auth
- `POST /api/auth/register` — Register new user → `{ token, user }`
- `POST /api/auth/login` — Login → `{ token, user }`
- `GET /api/auth/me` — Get current user (requires Bearer token)

### Quiz
- `POST /api/generate-quiz` — Generate quiz from content (mock or LLM)
- `GET /api/quiz/:id` — Retrieve stored quiz by ID
- `POST /api/quiz/:id/submit` — Submit quiz answers

### Push Notifications
- `POST /api/push/subscribe` — Subscribe to push notifications (auth required)
- `POST /api/push/unsubscribe` — Unsubscribe (auth required)
- `POST /api/push/notify` — Send push notification (auth required)

### Analytics
- `GET /api/analytics/summary` — Get analytics summary
- `POST /api/analytics/complete` — Record quiz completion

### Phase 2
- `POST /api/lti/test-token` — Generate LTI test token
- `POST /api/lti/launch` — LTI 1.3 launch endpoint
- `POST /api/lti/grade` — LTI grade passback
- `POST /api/adaptive` — Adaptive difficulty recommendation

### Observability
- `GET /api/metrics` — Prometheus metrics endpoint
- `GET /ping` — Health check

## Architecture

```
src/
├── config.ts              # Environment configuration
├── app.ts                 # Express app setup (middleware, routes)
├── index.ts               # Server entrypoint
├── lib/
│   ├── auth.ts            # JWT + bcrypt utilities
│   ├── db.ts              # SQLite operations (quizzes, users, push)
│   ├── migrations.ts      # Versioned migration system
│   ├── metrics.ts         # Prometheus metrics (prom-client)
│   ├── push.ts            # Web Push notification (web-push)
│   ├── generator.ts       # Mock quiz generator
│   ├── llm.ts             # LLM quiz generator (OpenAI)
│   ├── analytics.ts       # Event tracking
│   ├── adaptive.ts        # Adaptive difficulty engine
│   ├── lti.ts             # LTI 1.3 utilities
│   └── logger.ts          # Pino structured logging
├── middleware/
│   ├── auth.ts            # requireAuth + optionalAuth
│   ├── errorHandler.ts    # RFC 7807-style error responses
│   ├── sanitize.ts        # XSS sanitization
│   └── validate.ts        # Zod request validation
├── routes/
│   ├── auth.ts            # /auth/register, /auth/login, /auth/me
│   ├── generate.ts        # /generate-quiz
│   ├── quiz.ts            # /quiz/:id, /quiz/:id/submit
│   ├── push.ts            # /push/subscribe, /push/unsubscribe, /push/notify
│   ├── metricsRoute.ts    # /metrics
│   ├── phase2.ts          # /adaptive, /analytics/*
│   ├── lti.ts             # /lti/*
│   └── health.ts          # /ping
├── scripts/
│   └── migrate.ts         # Migration CLI
└── tests/
    ├── setup.ts           # Jest setup
    ├── api.test.ts        # API contract tests
    ├── auth.test.ts       # Auth endpoint tests
    ├── push.test.ts       # Push notification tests
    ├── metrics.test.ts    # Prometheus metrics tests
    ├── migration.test.ts  # Database migration tests
    ├── security.test.ts   # XSS + security header tests
    ├── phase2.test.ts     # LTI + analytics tests
    └── generator.test.ts  # Mock generator tests
```

## Security

- **Auth**: JWT (7-day TTL) + bcrypt (12 rounds) password hashing
- **Rate Limiting**: Per-user (authenticated) or per-IP (anonymous)
- **XSS**: Content sanitization via DOMPurify
- **Headers**: Helmet + Cache-Control: no-store + X-Content-Type-Options: nosniff
- **Validation**: Zod schema validation on all request bodies
- **Secrets**: Never logged or returned in responses

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`):
1. Install dependencies (`npm ci`)
2. Lint
3. Type check (`tsc --noEmit`)
4. Migration dry-run
5. Run tests
6. Build
7. Security audit (`npm audit`)

## Tech Stack

- **Runtime**: Node.js 20+
- **Framework**: Express 4
- **Language**: TypeScript 5
- **Database**: SQLite (better-sqlite3)
- **Auth**: jsonwebtoken + bcryptjs
- **Push**: web-push (VAPID)
- **Metrics**: prom-client (Prometheus)
- **Logging**: pino + pino-http
- **Validation**: zod
- **Testing**: jest + supertest
- **Security**: helmet, express-rate-limit, DOMPurify
