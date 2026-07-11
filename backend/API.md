# LexiForm API Reference

> Full OpenAPI spec: `openapi.yaml` | Data schema: `DATA_MODEL.json`

## Base URL
- Dev: `http://localhost:3000/api`
- Prod: `<BE_DOMAIN>/api`

## MVP Endpoints

### POST /api/generate-quiz
Generate a quiz from text.

**Request:**
```json
{
  "content": "Photosynthesis converts sunlight into energy. Mitochondria produce ATP.",
  "options": {
    "questionCount": 7,
    "typeRatios": { "mcq": 0.5, "matcher": 0.25, "fill": 0.25 },
    "generator": "mock"
  }
}
```
- `content`: required, 1–2000 chars (HTML stripped via sanitize-html)
- `options`: optional
  - `questionCount`: 1–20 (default 7)
  - `generator`: `"mock"` (default) | `"llm"`

**Response 200:**
```json
{
  "id": "uuid-v4",
  "questions": [ ... ],
  "generatedAt": "2026-07-09T08:00:00.000Z",
  "generator": "mock"
}
```

**Errors:**
| Code | Error | Cause |
|------|-------|-------|
| 400 | VALIDATION_ERROR | Empty content, >2000 chars, or invalid options |
| 429 | RATE_LIMIT_EXCEEDED | >30 req/min/IP |
| 503 | LLM_UNAVAILABLE | `generator=llm` but no LLM_API_KEY |

### GET /api/quiz/:id
Retrieve a stored quiz (share-link).

**Response 200:** Same `QuizResponse` shape as generate.
**Response 404:** Quiz not found or expired (TTL 7 days).

### GET /ping
Health check → `{ "status": "ok", "service": "lexiform-backend", "time": "..." }`

---

## Phase 2A — AI Quiz Generation

### POST /api/generate-quiz-from-topic
Generate quiz questions from a topic using Google Gemini AI.

**Request:**
```json
{
  "topic": "Python variables",
  "difficulty": "easy",
  "count": 5,
  "questionTypes": ["multiple-choice"]
}
```
- `topic`: required, 2–200 chars
- `difficulty`: `"easy"` | `"medium"` | `"hard"` (default: `"medium"`)
- `count`: 1–15 (default: 5)
- `questionTypes`: array of `"multiple-choice"` | `"true-false"` | `"fill-blank"`

**Response 200:**
```json
{
  "id": "uuid-v4",
  "questions": [
    {
      "type": "multiple-choice",
      "id": "uuid-v4",
      "prompt": "Which of the following is a valid variable name in Python?",
      "explanation": "Variable names cannot start with a digit.",
      "options": ["my_var", "_value", "2nd_place", "count"],
      "correctIndex": 2
    }
  ],
  "generatedAt": "2026-07-11T...",
  "generator": "llm",
  "model": "gemini-flash-lite-latest"
}
```

**Errors:**
| Code | Error | Cause |
|------|-------|-------|
| 400 | VALIDATION_ERROR | Invalid topic, count out of range, invalid types |
| 503 | AI_NOT_CONFIGURED | `GEMINI_API_KEY` not set in env |
| 502 | AI_GENERATION_FAILED | Gemini API error (quota, network, malformed response) |

---

## Phase 2B — Quiz Submission + Adaptive Difficulty

### POST /api/quiz/submit
Submit quiz answers, get score, track attempt, auto-generate flashcards from wrong answers.

**Auth:** Optional (Bearer token). If authenticated, attempt is linked to user account.

**Request:**
```json
{
  "quizId": "uuid-v4",
  "topic": "JavaScript basics",
  "difficulty": "easy",
  "answers": [
    { "questionId": "uuid-v4", "selectedIndex": 1 },
    { "questionId": "uuid-v4", "selectedIndex": 0 }
  ]
}
```
- `quizId`: required, must exist in DB
- `answers[].questionId`: required, must belong to quiz
- `answers[].selectedIndex`: for multiple-choice questions
- `answers[].textAnswer`: for fill-blank questions

**Response 200:**
```json
{
  "attemptId": "uuid-v4",
  "score": 0.5,
  "correctCount": 1,
  "totalQuestions": 2,
  "results": [
    {
      "questionId": "uuid-v4",
      "correct": true,
      "correctIndex": 1,
      "correctAnswer": "let",
      "userAnswer": "let"
    },
    {
      "questionId": "uuid-v4",
      "correct": false,
      "correctIndex": 2,
      "correctAnswer": "// This is a comment",
      "userAnswer": "<!-- This is a comment -->"
    }
  ],
  "nextDifficulty": "medium",
  "explanationsRequested": false
}
```

**Adaptive logic:**
- Score ≥ 0.8 → next difficulty: `hard`, 12 questions
- Score ≥ 0.5 → next difficulty: `medium`, 8 questions
- Score < 0.5 → next difficulty: `easy`, 5 questions

**Side effects:**
- Attempt saved to `quiz_attempts` table
- Wrong answers auto-create flashcards with SM-2 schedule
- Analytics event tracked

---

### POST /api/quiz/explain
Get step-by-step explanation for a wrong answer using Gemini AI.

**Auth:** Optional.

**Request:**
```json
{
  "question": "Which of the following is the correct way to write a single-line comment in JavaScript?",
  "correctAnswer": "// This is a comment",
  "userAnswer": "<!-- This is a comment -->"
}
```

**Response 200:**
```json
{
  "steps": [
    "Identify the programming language context: JavaScript.",
    "Recognize that '<!-- -->' is HTML comment syntax, not JavaScript.",
    "In JavaScript, single-line comments use double forward slashes (//).",
    "Any text after // on the same line is ignored by the JS engine."
  ],
  "summary": "In JavaScript, use // for single-line comments, whereas HTML uses <!-- -->."
}
```

**Errors:**
| Code | Error | Cause |
|------|-------|-------|
| 503 | AI_NOT_CONFIGURED | `GEMINI_API_KEY` not set |
| 502 | AI_GENERATION_FAILED | Gemini API error |

---

## Phase 2C — Quiz History, Stats & Flashcards

### GET /api/quiz/history
Get authenticated user's quiz attempt history.

**Auth:** Required (Bearer token).

**Query params:**
- `limit`: number of attempts (default: 20, max: 100)

**Response 200:**
```json
{
  "attempts": [
    {
      "id": "uuid-v4",
      "user_id": "uuid-v4",
      "quiz_id": "uuid-v4",
      "topic": "JavaScript basics",
      "difficulty": "easy",
      "score": 0.5,
      "total_questions": 2,
      "correct_count": 1,
      "answers": "[...]",
      "created_at": "2026-07-11T..."
    }
  ],
  "count": 1
}
```

---

### GET /api/quiz/stats
Get aggregate statistics for authenticated user.

**Auth:** Required (Bearer token).

**Response 200:**
```json
{
  "totalAttempts": 5,
  "avgScore": 0.72,
  "totalQuestions": 40,
  "totalCorrect": 29
}
```

---

### GET /api/flashcards
List flashcards (auto-generated from wrong quiz answers).

**Auth:** Optional. If authenticated, returns only user's cards.

**Query params:**
- `limit`: max cards (default: 50, max: 200)
- `due`: `"true"` to get only cards due for review

**Response 200:**
```json
{
  "flashcards": [
    {
      "id": "uuid-v4",
      "user_id": null,
      "quiz_id": "uuid-v4",
      "front": "What is the correct way to write a single-line comment in JavaScript?",
      "back": "Use double forward slashes: // comment",
      "topic": "JavaScript basics",
      "sm2_interval": 6,
      "sm2_repetitions": 2,
      "sm2_easiness": 2.6,
      "sm2_next_review": "2026-07-17T...",
      "created_at": "2026-07-11T...",
      "updated_at": "2026-07-11T..."
    }
  ],
  "count": 1
}
```

---

### POST /api/flashcards/review
Review a flashcard and update its SM-2 spaced repetition schedule.

**Auth:** Optional.

**Request:**
```json
{
  "cardId": "uuid-v4",
  "quality": 2
}
```
- `quality`: `0` = Again (forgot) | `1` = Hard | `2` = Good | `3` = Easy

**Response 200:**
```json
{
  "cardId": "uuid-v4",
  "sm2_interval": 6,
  "sm2_repetitions": 2,
  "sm2_easiness": 2.6,
  "sm2_next_review": "2026-07-17T..."
}
```

**SM-2 algorithm:**
- Quality < 3: reset to interval 1 day, decrease easiness
- Quality ≥ 3: advance repetitions, increase interval exponentially
- Easiness factor: min 1.3, default 2.5, adjusted by response quality

---

## Phase 2 — Analytics & Adaptive (Legacy)

### POST /api/analytics/complete
```json
{ "quizId": "uuid", "score": 0.85 }
```
→ `{ "ok": true }`

### GET /api/analytics/summary
→ `{ "generated": N, "completed": N, "shared": N }`

### POST /api/adaptive
```json
{ "score": 0.85 }
```
→ `{ "difficulty": "hard", "questionCount": 10, "typeRatios": { ... }`

---

## LTI 1.3 Endpoints

### POST /api/lti/launch
```json
{ "id_token": "jwt-string" }
```
→ `{ "ok": true, "user": { ... }, "roles": [ ... ], "resource": { ... }`

### POST /api/lti/test-token
→ `{ "token": "jwt-string" }` (dev only, HS256)

### POST /api/lti/grade
```json
{ "userId": "student-001", "score": 0.85 }
```
→ `{ "ok": true, "status": "accepted" }` (AGS stub)

---

## Authentication

### POST /api/auth/register
```json
{ "email": "user@example.com", "password": "securepass", "name": "Samuel" }
```
→ `{ "token": "jwt", "user": { "id", "email", "name" }`

### POST /api/auth/login
```json
{ "email": "user@example.com", "password": "securepass" }
```
→ `{ "token": "jwt", "user": { "id", "email", "name" }`

### GET /api/auth/me
**Auth:** Required.
→ `{ "user": { "id", "email", "name" }`

---

## Phase 3 — Sharing, Leaderboard, PDF, Webhooks

### POST /api/quiz/upload-pdf
**Auth:** Optional. **Content-Type:** `multipart/form-data`.
Upload PDF → extract text → AI-generated quiz.
- Field: `pdf` (file, max 10MB)
- Body: `difficulty` (easy|medium|hard), `count` (1-15), `questionTypes[]`
→ 200: `{ ...QuizResponse, source: "pdf" }`
→ 422: PDF has no extractable text (< 50 chars)
→ 500: AI not configured

### POST /api/quiz/share
**Auth:** Optional. Create shareable link for a quiz.
```json
{ "quizId": "uuid", "expiresInHours": 48, "maxViews": 100 }
```
→ 201: `{ "id", "slug", "url": "/api/quiz/shared/:slug", "expiresAt", "maxViews" }`

### GET /api/quiz/shared/:slug
**Auth:** None. Retrieve quiz via share link (increments viewCount, enforces expiry/maxViews).
→ 200: `{ "quizId", "viewCount", "maxViews", "expiresAt" }`
→ 410: Link expired or max views reached

### GET /api/quiz/leaderboard/:quizId
**Auth:** None. Top scores for a quiz.
→ 200: `{ "leaderboard": [{ "user_name", "score", "correct_count", "total_questions", "created_at" }], "count" }`

### GET /api/achievements
**Auth:** Required. User's earned achievements.
→ 200: `{ "achievements": [{ "type", "earned_at", "meta" }], "count" }`
Types: `first_quiz`, `perfect_score`, `high_score`

### GET /api/quiz/export
**Auth:** Required. Export attempt history.
- Query: `format=csv|json`, `quizId` (optional filter)
→ 200: CSV attachment `lexiform-history-:userId.csv` OR JSON

### POST /api/generate-quiz-multi-lang
**Auth:** Optional. Generate quiz in target language.
```json
{ "topic": "Photosynthesis", "difficulty": "easy", "count": 5, "questionTypes": ["multiple-choice"], "language": "id" }
```
`language`: en|id|es|fr|de|ja|zh
→ 200: `{ ...QuizResponse, language }`

### POST /api/quiz/pool
**Auth:** Optional. Generate question pool seed for client-side shuffling.
```json
{ "quizId": "uuid", "serveCount": 10 }
```
→ 200: `{ "quizId", "serveCount", "seed", "randomized": true }`

### POST /api/webhooks
**Auth:** Required. Register webhook for events.
```json
{ "url": "https://...", "event": "quiz.completed", "secret": "optional" }
```
→ 201: `{ "id", "url", "event", "active" }`

### GET /api/webhooks
**Auth:** Required. List user's webhooks.
→ 200: `{ "webhooks": [...], "count" }`

### DELETE /api/webhooks/:id
**Auth:** Required. Delete webhook.
→ 204: No Content

---

## Error Format (all errors)
```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable message",
  "timestamp": "ISO-8601"
}
```

## Security
- Rate limit: 30 req/min/IP (header `Retry-After` on 429)
- XSS: `content` stripped of all HTML tags
- Headers: CSP, X-Frame-Options: DENY, nosniff, Referrer-Policy
- Cache-Control: private, no-store on API routes
- JWT auth with bcrypt password hashing
- Zod schema validation on all request bodies
- Helmet security headers

## Environment Variables
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-secret
USE_PERSISTENCE=true
DB_PATH=./data/lexiform.sqlite
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-flash-lite-latest
```
