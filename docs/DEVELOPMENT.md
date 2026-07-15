# LexiForm Development Guide

## Prerequisites

- Node.js 20+ (check: `node --version`)
- npm 9+ (check: `npm --version`)
- Git

## Initial Setup

### 1. Clone and Install

```bash
git clone https://github.com/your-org/lexiform.git
cd lexiform

# Backend
cd backend && npm install

# Frontend (separate terminal)
cd ../frontend && npm install
```

### 2. Environment Configuration

Backend requires a `.env` file:

```bash
cd backend
cp .env.example .env
```

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit `.env` and set:

```
JWT_SECRET=<paste-generated-secret>
```

Optional: Add `GEMINI_API_KEY` for AI quiz generation. Get a free key at https://aistudio.google.com.

### 3. Start Development Servers

Two terminals needed:

```bash
# Terminal 1 - Backend
cd backend
npm run dev
# Runs on http://localhost:3000

# Terminal 2 - Frontend
cd frontend
npm run dev
# Runs on http://localhost:3001
```

The frontend proxies API calls to the backend automatically in development.

## Environment Variables

### Backend (`backend/.env.example`)

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `PORT` | 3000 | No | Server port |
| `NODE_ENV` | development | No | Environment mode |
| `USE_PERSISTENCE` | true | No | Enable SQLite storage |
| `DB_PATH` | `./data/lexiform.sqlite` | No | Database file path |
| `QUIZ_TTL_DAYS` | 7 | No | Days before quiz expires |
| `RATE_LIMIT_MAX` | 30 | No | Max requests per window |
| `RATE_LIMIT_WINDOW_MS` | 60000 | No | Rate limit window (ms) |
| `JWT_SECRET` | - | **Yes** | Token signing secret |
| `GEMINI_API_KEY` | - | No | Google Gemini API key |
| `GEMINI_MODEL` | gemini-flash-lite-latest | No | Gemini model |
| `LTI_CONSUMER_KEY` | - | No | LTI 1.3 integration |
| `LTI_SHARED_SECRET` | - | No | LTI 1.3 integration |
| `VAPID_PUBLIC_KEY` | - | No | Web Push public key |
| `VAPID_PRIVATE_KEY` | - | No | Web Push private key |
| `VAPID_SUBJECT` | mailto:noreply@lexiform.app | No | Web Push subject |

### Frontend

Frontend uses Next.js built-in env handling. API base URL configured in `src/lib/api.ts`.

## Running Tests

### Backend (Jest)

```bash
cd backend

# Run all tests
npm test

# Run specific test file
npx jest src/tests/quiz.test.ts

# Run with coverage
npx jest --coverage
```

Coverage thresholds: 92% statements, 72% branches, 97% functions, 94% lines.

Tests use an in-memory SQLite setup (`src/tests/setup.ts`) and clean up automatically.

### Frontend (Vitest)

```bash
cd frontend

# Run unit tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### E2E Tests (Playwright)

```bash
cd frontend

# First time: install browsers
npx playwright install

# Run E2E tests
npm run e2e
```

## Debugging

### Backend

Logs go to stdout via Pino. In development, logs are pretty-printed.

```bash
# See all logs
npm run dev

# Filter logs (example: only quiz events)
npm run dev 2>&1 | grep "quiz"
```

Request IDs are in every log line (`req.id`). Find related logs by grepping the ID.

### Frontend

React Developer Tools and Redux DevTools work. Zustand state visible in React DevTools.

For API debugging, check browser Network tab. Requests include `X-Request-ID` header for tracing.

### Database Inspection

```bash
cd backend

# Open SQLite CLI
sqlite3 data/lexiform.sqlite

# Useful queries
.tables
.schema quizzes
SELECT * FROM quizzes LIMIT 5;
```

## Code Navigation

### Backend Entry Points

| File | Purpose |
|------|---------|
| `src/index.ts` | Server startup |
| `src/app.ts` | Express app setup, middleware stack |
| `src/config.ts` | Environment config |
| `src/lib/db.ts` | Database operations |
| `src/lib/auth.ts` | Password hashing, JWT signing |
| `src/routes/*.ts` | API endpoints |

### Frontend Entry Points

| File | Purpose |
|------|---------|
| `src/app/layout.tsx` | Root layout, providers |
| `src/app/page.tsx` | Home page with quiz generator |
| `src/store/quizStore.ts` | Global state |
| `src/lib/api.ts` | API client |
| `src/lib/types.ts` | TypeScript types |

## Common Tasks

### Add a New API Endpoint

1. Create route handler in `backend/src/routes/`
2. Add Zod schema for validation in `backend/src/quiz-types.ts`
3. Register router in `backend/src/app.ts`
4. Update `backend/openapi.yaml`
5. Add tests in `backend/src/tests/`

### Add a New Frontend Page

1. Create `frontend/src/app/<route>/page.tsx`
2. Add any components in `frontend/src/components/`
3. Update navigation if needed (`Header.tsx`)

### Add a New Environment Variable

1. Add to `backend/.env.example`
2. Read in `backend/src/config.ts`
3. Document in this file

## Troubleshooting

### "JWT_SECRET is required"

Generate a secret and add to `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### "Module not found" errors

Clean install:

```bash
rm -rf node_modules package-lock.json
npm install
```

### Tests fail with database errors

Tests use in-memory DB. If you see file-based DB errors, check that `USE_PERSISTENCE` is not overriding test config.

### Port already in use

```bash
# Find and kill process on port 3000
lsof -i :3000
kill -9 <PID>
```
