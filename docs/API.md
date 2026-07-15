# LexiForm API Reference

Base URL: `http://localhost:3000/api` (development)

Full OpenAPI spec: `backend/openapi.yaml`

## Authentication

Most endpoints are public. Authenticated endpoints require:

```
Authorization: Bearer <jwt_token>
```

Get a token via `/auth/register` or `/auth/login`.

## Endpoints

### Quiz Generation

#### POST /generate-quiz

Generate quiz from pasted text.

**Request:**

```json
{
  "content": "Photosynthesis is the process plants use...",
  "options": {
    "questionCount": 7,
    "generator": "mock"
  }
}
```

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `content` | string | required | Source text (max 2000 chars) |
| `options.questionCount` | int | 7 | Number of questions (1-20) |
| `options.generator` | string | "mock" | "mock" or "llm" |
| `options.typeRatios` | object | - | Question type distribution |

**Response:**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "questions": [
    {
      "type": "multiple-choice",
      "id": "...",
      "prompt": "What is photosynthesis?",
      "options": ["A process...", "A type of...", "..."],
      "correctIndex": 0,
      "explanation": "Photosynthesis is..."
    }
  ],
  "generatedAt": "2024-12-20T10:00:00.000Z",
  "generator": "mock"
}
```

**Errors:**

- `400` - Invalid request body
- `429` - Rate limit exceeded
- `503` - LLM not configured (when `generator: "llm"`)

---

#### POST /generate-quiz-from-topic

Generate quiz from a topic using Google Gemini AI.

**Request:**

```json
{
  "topic": "French Revolution",
  "difficulty": "medium",
  "count": 5,
  "questionTypes": ["multiple-choice", "true-false"]
}
```

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `topic` | string | required | Topic (2-200 chars) |
| `difficulty` | string | "medium" | "easy", "medium", "hard" |
| `count` | int | 5 | Questions (1-15) |
| `questionTypes` | array | all | Types to include |

**Response:** Same as `/generate-quiz`

**Errors:**

- `503` - Gemini not configured (`GEMINI_API_KEY` missing)
- `502` - Gemini API error

---

#### POST /quiz/upload-pdf

Upload PDF, extract text, generate quiz.

**Request:** `multipart/form-data`

| Field | Type | Description |
|-------|------|-------------|
| `pdf` | file | PDF file (max 5MB) |
| `difficulty` | string | Optional: "easy", "medium", "hard" |
| `count` | int | Optional: question count |

**Response:** Same as `/generate-quiz`

**Errors:**

- `400` - No file uploaded
- `415` - Not a PDF
- `422` - PDF text too short (< 50 chars)

---

### Quiz Retrieval

#### GET /quiz/:id

Retrieve a stored quiz by ID.

**Response:** Same as `/generate-quiz`

**Errors:**

- `404` - Quiz not found or expired

---

### Quiz Submission

#### POST /quiz/submit

Submit answers and get scored.

**Request:**

```json
{
  "quizId": "550e8400-e29b-41d4-a716-446655440000",
  "topic": "optional topic name",
  "difficulty": "medium",
  "answers": [
    { "questionId": "...", "selectedIndex": 0 },
    { "questionId": "...", "textAnswer": "Paris" }
  ]
}
```

**Response:**

```json
{
  "score": 0.85,
  "totalQuestions": 7,
  "correctCount": 6,
  "results": [
    {
      "questionId": "...",
      "correct": true,
      "userAnswer": "A process...",
      "correctAnswer": "A process..."
    }
  ],
  "adaptive": {
    "nextDifficulty": "hard",
    "questionCount": 12
  }
}
```

---

### Authentication

#### POST /auth/register

Create account.

**Request:**

```json
{
  "email": "user@example.com",
  "password": "securepass123",
  "name": "Optional Name"
}
```

**Response:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "email": "user@example.com",
    "name": "Optional Name"
  }
}
```

**Errors:**

- `409` - Email already registered

---

#### POST /auth/login

**Request:**

```json
{
  "email": "user@example.com",
  "password": "securepass123"
}
```

**Response:** Same as register

**Errors:**

- `401` - Invalid credentials

---

#### GET /auth/me

Get current user. Requires auth.

**Response:**

```json
{
  "id": "...",
  "email": "user@example.com",
  "name": "User Name",
  "created_at": "2024-12-20T10:00:00.000Z"
}
```

---

### Flashcards

#### GET /flashcards

List user's flashcards. Requires auth.

**Query params:**

- `due` - If "true", only return due cards

---

#### POST /flashcards

Create flashcard. Requires auth.

**Request:**

```json
{
  "front": "What is the capital of France?",
  "back": "Paris"
}
```

---

#### POST /flashcards/:id/review

Review card with SM-2 algorithm.

**Request:**

```json
{
  "quality": 3
}
```

Quality: 0=Again, 1=Hard, 2=Good, 3=Easy

**Response:**

```json
{
  "cardId": "...",
  "sm2_interval": 6,
  "sm2_repetitions": 2,
  "sm2_easiness": 2.5,
  "sm2_next_review": "2024-12-26T10:00:00.000Z"
}
```

---

### Explanation

#### POST /explain

Get AI explanation for a question.

**Request:**

```json
{
  "questionId": "...",
  "question": "What is photosynthesis?",
  "correctAnswer": "A process...",
  "userAnswer": "A type of..."
}
```

**Response:**

```json
{
  "explanation": "Photosynthesis is the process..."
}
```

---

### Sharing

#### POST /share

Create shareable link. Requires auth.

**Request:**

```json
{
  "quizId": "...",
  "slug": "my-quiz"
}
```

**Response:**

```json
{
  "id": "...",
  "slug": "my-quiz",
  "quizId": "...",
  "viewCount": 0
}
```

---

#### GET /share/:slug

Get quiz by share slug.

---

### Leaderboard

#### GET /leaderboard/:quizId

Get top scores for a quiz.

**Response:**

```json
{
  "entries": [
    { "name": "Alice", "score": 0.95, "completedAt": "..." },
    { "name": "Bob", "score": 0.85, "completedAt": "..." }
  ]
}
```

---

### Web Push

#### POST /push/subscribe

Subscribe to push notifications.

**Request:**

```json
{
  "endpoint": "https://fcm.googleapis.com/...",
  "keys": {
    "p256dh": "...",
    "auth": "..."
  }
}
```

---

#### POST /push/unsubscribe

Unsubscribe.

---

### Webhooks

#### POST /api/webhooks

Register webhook. Requires auth.

**Request:**

```json
{
  "url": "https://your-server.com/webhook",
  "event": "quiz.completed",
  "secret": "optional-secret"
}
```

Events: `quiz.completed`, `quiz.generated`, `flashcard.due`

---

#### GET /api/webhooks

List user's webhooks.

---

#### DELETE /api/webhooks/:id

Delete webhook.

---

### Metrics

#### GET /metrics

Prometheus metrics endpoint.

---

### Health

#### GET /health

Health check.

**Response:**

```json
{
  "status": "ok"
}
```

---

## Error Format

All errors follow this structure:

```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable message",
  "timestamp": "2024-12-20T10:00:00.000Z"
}
```

Common error codes:

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `BAD_REQUEST` | 400 | Invalid request body |
| `UNAUTHORIZED` | 401 | Auth required or invalid token |
| `FORBIDDEN` | 403 | Not allowed |
| `NOT_FOUND` | 404 | Resource not found |
| `EMAIL_TAKEN` | 409 | Email already registered |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `AI_NOT_CONFIGURED` | 503 | Gemini API key missing |
| `AI_GENERATION_FAILED` | 502 | Gemini API error |

---

## Rate Limiting

Default: 30 requests per 60 seconds.

- Authenticated: keyed by user ID
- Anonymous: keyed by IP

Response headers:

- `RateLimit-Limit`: Max requests
- `RateLimit-Remaining`: Remaining in window
- `RateLimit-Reset`: Unix timestamp when window resets

---

## OpenAPI Spec

Full spec available at `backend/openapi.yaml` (740 lines, OpenAPI 3.0.3).

Import into Postman, Insomnia, or generate client SDKs.
