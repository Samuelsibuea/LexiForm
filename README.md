# LexiForm

> AI-powered quiz platform — generate, play, and share interactive quizzes from text or topics.

![Status](https://img.shields.io/badge/status-active-green)
![License](https://img.shields.io/badge/license-MIT-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)
![Backend](https://img.shields.io/badge/backend-Express-success)
![Frontend](https://img.shields.io/badge/frontend-Next.js%2016-black)

## Screenshots

### 🏠 Home — Quiz Generator
*Generate quiz dari teks, topik AI, atau PDF. Pilih tipe soal, difficulty, dan bahasa.*

![Home Light](docs/screenshots/home-light.png)
![Home Dark](docs/screenshots/home-dark.png)

### 📝 Quiz Generator (Form Filled)
*Form diisi topik + konfigurasi siap generate.*

![Generator Form](docs/screenshots/home-form-filled.png)

### 🎯 Quiz Player
*Soal MCQ, True/False, Fill-in-the-blank, dan Matcher dengan animasi bounce antar soal.*

![Quiz Error State](docs/screenshots/quiz-error-state.png)

### 🔐 Auth — Login & Register
*Login dan register dengan desain Playful Geometric.*

![Login](docs/screenshots/login.png)
![Register](docs/screenshots/register.png)

### 🏆 Leaderboard
*Podium top-3 (🥇🥈🥉) + ranked list semua user. Highlight current user.*

![Leaderboard](docs/screenshots/leaderboard.png)

### 🃏 Flashcards (SM-2 Review)
*Review kartu dengan rating Again / Hard / Good / Easy. SM-2 algorithm scheduling.*

![Flashcards](docs/screenshots/flashcards.png)

### 📱 Mobile Responsive
*Semua halaman responsive — stack layout, reduced shadows, hidden dekorasi.*

![Mobile View](docs/screenshots/home-mobile.png)

### 🔗 Share Quiz
*Share link dengan TTL expiry. Preview card + invalid/expired state handling.*

![Share Invalid](docs/screenshots/share-invalid.png)

> Screenshots diambil via Playwright automated testing suite.

---

## Features

### AI Quiz Generation
- Generate quiz questions from any topic using Google Gemini API
- Supports multiple-choice, true-false, and fill-in-the-blank question types
- Adjustable difficulty (easy / medium / hard) and question count (1–15)

### Adaptive Difficulty
- Score ≥ 80% → next quiz is harder
- Score ≥ 50% → same difficulty
- Score < 50% → next quiz is easier
- Automatic difficulty recommendation after each submission

### Step-by-Step Explanations
- Wrong answer? Get AI-generated step-by-step explanation
- Powered by Gemini — explains *why* the correct answer is correct

### Spaced Repetition (SM-2)
- Wrong answers auto-generate flashcards
- SM-2 algorithm schedules review intervals
- Quality ratings: Again / Hard / Good / Easy
- Due-date tracking for efficient study sessions

### Quiz Persistence & Progress Tracking
- Quiz attempts saved to SQLite
- Per-user history and aggregate statistics
- Shareable quiz links with TTL expiry

### Security
- JWT authentication with bcrypt password hashing
- Zod schema validation on all request bodies
- Rate limiting (30 req/min/IP)
- Helmet security headers + CORS
- XSS prevention via sanitize-html
- Input sanitization on all user content

---

## Tech Stack

### Backend
- **Runtime:** Node.js + Express + TypeScript
- **Database:** SQLite (better-sqlite3) with versioned migrations
- **AI:** Google Gemini API (gemini-flash-lite-latest)
- **Auth:** JWT + bcrypt
- **Validation:** Zod
- **Security:** Helmet, CORS, express-rate-limit, sanitize-html
- **Observability:** Pino structured logging, Prometheus metrics
- **Testing:** Jest (8 test suites)

### Frontend
- **Framework:** Next.js 16 (App Router)
- **Styling:** Tailwind CSS + Radix UI
- **State:** Zustand + localStorage persistence
- **Testing:** Vitest (17 unit tests) + Playwright (7 E2E tests)
- **Design:** Playful Geometric design system with dark/light mode

---

## Architecture

```
lexiform/
├── backend/                 # Express + TypeScript API
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   │   ├── generate.ts       # POST /generate-quiz, /generate-quiz-from-topic
│   │   │   ├── quiz.ts           # GET /quiz/:id
│   │   │   ├── phase2bc.ts       # /quiz/submit, /quiz/explain, /quiz/history, /quiz/stats, /flashcards
│   │   │   ├── auth.ts           # /auth/register, /auth/login, /auth/me
│   │   │   ├── health.ts         # /ping
│   │   │   └── ...
│   │   ├── lib/
│   │   │   ├── gemini.service.ts # Gemini AI integration
│   │   │   ├── generator.ts      # Mock/LLM quiz generator
│   │   │   ├── adaptive.ts       # Adaptive difficulty + SM-2 algorithm
│   │   │   ├── db.ts             # SQLite operations
│   │   │   ├── migrations.ts     # Versioned schema migrations
│   │   │   ├── auth.ts           # JWT + bcrypt
│   │   │   ├── prompt-templates.ts # AI prompt engineering
│   │   │   └── ...
│   │   ├── middleware/
│   │   │   ├── validate.ts       # Zod validation
│   │   │   └── auth.ts           # JWT auth (require/optional)
│   │   ├── config.ts             # Env config
│   │   └── quiz-types.ts         # Zod schemas + types
│   ├── API.md                    # API reference
│   ├── openapi.yaml              # OpenAPI 3.0 spec
│   ├── docs/                     # ADR, Security, Deployment docs
│   └── .env.example
│
├── frontend/                # Next.js 16 app
│   ├── src/
│   │   ├── app/             # App Router pages
│   │   ├── components/      # Quiz components (MCQ, Matcher, FillIn, TrueFalse)
│   │   ├── lib/             # API client, Zustand store
│   │   └── tests/           # Vitest + Playwright
│   └── package.json
│
├── .gitignore
├── LICENSE
└── README.md
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- npm or pnpm
- Google AI Studio API key (free — [get one here](https://aistudio.google.com))

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env: set GEMINI_API_KEY and JWT_SECRET
npm run dev    # Starts on http://localhost:3000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # Set NEXT_PUBLIC_API_URL=http://localhost:3000
npm run dev    # Starts on http://localhost:3001
```

### Environment Variables

**Backend (`backend/.env`):**
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-secret-here
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-flash-lite-latest
USE_PERSISTENCE=true
DB_PATH=./data/lexiform.sqlite
```

---

## API Overview

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/generate-quiz` | Generate quiz from text | — |
| POST | `/api/generate-quiz-from-topic` | Generate quiz from topic (AI) | — |
| GET | `/api/quiz/:id` | Retrieve quiz by ID | — |
| POST | `/api/quiz/submit` | Submit answers + get score | Optional |
| POST | `/api/quiz/explain` | Step-by-step explanation (AI) | Optional |
| GET | `/api/quiz/history` | User attempt history | Required |
| GET | `/api/quiz/stats` | User aggregate stats | Required |
| GET | `/api/flashcards` | List / due flashcards | Optional |
| POST | `/api/flashcards/review` | Review flashcard (SM-2) | Optional |
| POST | `/api/auth/register` | Register | — |
| POST | `/api/auth/login` | Login | — |
| GET | `/api/auth/me` | Current user | Required |

Full spec: [`backend/API.md`](backend/API.md) | OpenAPI: [`backend/openapi.yaml`](backend/openapi.yaml)

---

## Testing

### Backend
```bash
cd backend
npm test              # Run all Jest suites
npm run typecheck     # TypeScript check
npm run build         # Compile
```

### Frontend
```bash
cd frontend
npm run lint          # ESLint
npm run typecheck     # TypeScript check
npm run build         # Production build
npm run test          # Vitest unit tests (17)
npm run e2e           # Playwright E2E tests (7)
```

---

## Key Algorithms

### Adaptive Difficulty
```
score ≥ 0.8 → hard (12 questions, varied types)
score ≥ 0.5 → medium (8 questions, balanced)
score < 0.5 → easy (5 questions, MCQ-heavy)
```

### SM-2 Spaced Repetition
```
Quality 0 (Again) → reset, interval = 1 day
Quality 1 (Hard)  → interval × EF, EF -= 0.2
Quality 2 (Good)  → interval × EF (rep 1: 1d, rep 2: 6d, rep 3+: interval × EF)
Quality 3 (Easy)  → interval × EF, EF += bonus

EF (Easiness Factor): min 1.3, default 2.5
```

---

## Documentation

- [API Reference](backend/API.md)
- [OpenAPI Spec](backend/openapi.yaml)
- [Architecture Decisions](backend/docs/ADR.md)
- [Security Policy](backend/docs/SECURITY.md)
- [Deployment Guide](backend/docs/DEPLOYMENT.md)

---

## License

MIT — see [LICENSE](LICENSE)
