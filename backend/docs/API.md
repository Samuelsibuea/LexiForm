# LexiForm API Specification

Base URL: `http://localhost:3000`

All API responses use JSON. Errors follow RFC 7807-style format:
```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable description",
  "timestamp": "2026-07-11T10:00:00.000Z"
}
```

## Authentication

### POST /api/auth/register
Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "min8chars",
  "name": "Optional Name"
}
```

**Response 201:**
```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "Optional Name"
  }
}
```

**Errors:** 400 (validation), 409 (EMAIL_TAKEN)

---

### POST /api/auth/login
Authenticate and receive JWT token.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "min8chars"
}
```

**Response 200:**
```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "Optional Name"
  }
}
```

**Errors:** 400 (validation), 401 (INVALID_CREDENTIALS)

---

### GET /api/auth/me
Get current authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Response 200:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "Optional Name",
  "created_at": "2026-07-11T10:00:00.000Z"
}
```

**Errors:** 401 (UNAUTHORIZED / INVALID_TOKEN), 404 (USER_NOT_FOUND)

---

## Quiz

### POST /api/generate-quiz
Generate a quiz from text content.

**Request:**
```json
{
  "content": "Text to generate quiz from (10-2000 chars)",
  "options": {
    "questionCount": 6,
    "generator": "mock"
  }
}
```

**Response 200:**
```json
{
  "id": "uuid",
  "generator": "mock",
  "questions": [
    {
      "id": "q1",
      "type": "multiple-choice",
      "prompt": "Question text?",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "Why A is correct"
    }
  ]
}
```

**Errors:** 400 (validation), 429 (rate limit)

---

### GET /api/quiz/:id
Retrieve a stored quiz by ID (requires persistence enabled).

**Response 200:** Same as generate-quiz response.

**Errors:** 404 (not found / expired)

---

## Push Notifications

### POST /api/push/subscribe
Subscribe to web push notifications. Requires authentication.

**Headers:** `Authorization: Bearer <token>`

**Request:**
```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/...",
  "keys": {
    "p256dh": "base64-encoded-key",
    "auth": "base64-encoded-auth"
  }
}
```

**Response 201:** `{ "ok": true }`

---

### POST /api/push/unsubscribe
Remove a push subscription. Requires authentication.

**Headers:** `Authorization: Bearer <token>`

**Request:**
```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/..."
}
```

**Response 200:** `{ "ok": true }`

---

### POST /api/push/notify
Send a push notification to a user's devices. Requires authentication.

**Headers:** `Authorization: Bearer <token>`

**Request:**
```json
{
  "userId": "uuid",
  "title": "Notification title",
  "body": "Notification body",
  "url": "https://optional-url.com"
}
```

**Response 200:**
```json
{
  "ok": true,
  "sent": 1,
  "failed": 0
}
```

**Errors:** 503 (PUSH_NOT_CONFIGURED — VAPID keys not set)

---

## Analytics

### GET /api/analytics/summary
Get aggregated analytics counts.

**Response 200:**
```json
{
  "generated": 42,
  "completed": 15,
  "shared": 3
}
```

---

### POST /api/analytics/complete
Record a quiz completion event.

**Request:**
```json
{
  "quizId": "uuid",
  "score": 0.85
}
```

**Response 200:** `{ "ok": true }`

---

## Phase 2 Endpoints

### POST /api/adaptive
Get adaptive difficulty recommendation based on score.

**Request:**
```json
{
  "score": 0.9
}
```

**Response 200:**
```json
{
  "difficulty": "hard",
  "recommendation": "next-quiz-harder"
}
```

---

### POST /api/lti/test-token
Generate a test LTI 1.3 JWT token.

**Response 200:**
```json
{
  "token": "eyJhbGciOi..."
}
```

---

### POST /api/lti/launch
LTI 1.3 launch endpoint — validates id_token.

**Request:**
```json
{
  "id_token": "eyJhbGciOi..."
}
```

**Response 200:**
```json
{
  "ok": true,
  "user": { "id": "student-001" }
}
```

**Errors:** 401 (invalid token)

---

### POST /api/lti/grade
LTI grade passback (stub — accepts payload, returns 202).

**Request:**
```json
{
  "userId": "student-001",
  "score": 0.85
}
```

**Response 202:** `{ "ok": true }`

---

## Observability

### GET /api/metrics
Prometheus metrics endpoint for scraping.

**Response 200:** `text/plain` — Prometheus exposition format.

Exposed metrics:
- `http_requests_total` — Counter (method, route, status)
- `http_request_duration_seconds` — Histogram (method, route, status)
- `quiz_generated_total` — Counter (generator)
- `quiz_generation_duration_seconds` — Histogram (generator)
- `auth_attempts_total` — Counter (action, result)
- `db_connections_active` — Gauge
- Default Node.js metrics (GC, event loop, memory, CPU)

---

### GET /ping
Health check endpoint.

**Response 200:**
```json
{
  "status": "ok",
  "timestamp": "2026-07-11T10:00:00.000Z"
}
```

---

## Rate Limiting

- **Window**: 60 seconds (configurable via `RATE_LIMIT_WINDOW_MS`)
- **Max requests**: 30 per window (configurable via `RATE_LIMIT_MAX`)
- **Key**: User ID (authenticated) or IP address (anonymous)
- **Headers**: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`

**429 Response:**
```json
{
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "Too many requests, please slow down.",
  "timestamp": "2026-07-11T10:00:00.000Z"
}
```
