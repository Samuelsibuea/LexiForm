# LexiForm Backend — Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.x     | ✅         |

## Reporting a Vulnerability

Kami menghargai disclosure yang bertanggung jawab. Jika Anda menemukan kerentanan keamanan:

1. **JANGAN** buat public GitHub issue.
2. Email: security@lexiform.app (placeholder — ganti dengan email tim).
3. Sertakan: deskripsi bug, langkah reproduksi, dan impact assessment.
4. Response time: ≤ 48 jam untuk acknowledgment, ≤ 7 hari untuk fix atau mitigation.

## Security Measures (Implemented)

### Authentication & Authorization
- **JWT-based auth** dengan `bcryptjs` password hashing (10 rounds).
- Token expiry: 7 hari (configurable via `JWT_EXPIRES_IN`).
- `optionalAuth` middleware untuk endpoint publik, `requireAuth` untuk endpoint terproteksi.
- Password tidak pernah di-log atau di-return di response.

### Rate Limiting
- Per-user rate limiting: authenticated users keyed by `userId`, anonymous by IP.
- Default: 30 req/menit/IP (configurable via `RATE_LIMIT_MAX`).
- Headers: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.

### Input Validation
- **Zod schema validation** untuk semua API input.
- **XSS sanitization** middleware (`sanitizeContent`) untuk `body.content`.
- Body size limit: 256KB.
- Parameterized SQL queries (better-sqlite3) — no SQL injection.

### Security Headers
- **Helmet** middleware: CSP, X-Frame-Options, X-Content-Type-Options, dll.
- `Cache-Control: private, no-store` untuk semua `/api` responses.
- `Referrer-Policy: strict-origin-when-cross-origin`.

### CORS
- Default: permissive (dev mode). Production: set `CORS_ORIGIN` whitelist.

### Dependency Scanning
- `npm audit` di CI/CD pipeline (`.github/workflows/ci.yml`).
- **Dependabot** weekly PRs untuk dependency updates (`.github/dependabot.yml`).
- Snyk/Trivy scan di CI (optional, recommended untuk production).

## Environment Variables (Production Checklist)

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | ✅ | Min 32 chars, generate via `openssl rand -base64 32` |
| `JWT_EXPIRES_IN` | ❌ | Default: `7d` |
| `CORS_ORIGIN` | ✅ | Comma-separated whitelist (production only) |
| `DB_PATH` | ✅ | SQLite file path (e.g., `/data/lexiform.db`) |
| `WEB_PUSH_VAPID_PUBLIC_KEY` | ❌ | Web Push VAPID keys |
| `WEB_PUSH_VAPID_PRIVATE_KEY` | ❌ | Web Push VAPID keys |
| `WEB_PUSH_VAPID_SUBJECT` | ❌ | `mailto:` or `https://` URL |

## OWASP Top 10 Coverage

| Risk | Status |
|------|--------|
| A01: Broken Access Control | ✅ JWT auth + requireAuth middleware |
| A02: Cryptographic Failures | ✅ bcrypt password hashing, JWT signing |
| A03: Injection | ✅ Parameterized SQL (better-sqlite3), Zod validation |
| A04: Insecure Design | ✅ Rate limiting, input validation, security headers |
| A05: Security Misconfiguration | ✅ Helmet, CORS whitelist, env-based config |
| A06: Vulnerable Components | ✅ Dependabot + npm audit in CI |
| A07: Auth Failures | ✅ bcrypt, JWT expiry, optional auth for public routes |
| A08: Data Integrity Failures | ✅ Zod schema validation on all inputs |
| A09: Logging Failures | ✅ Structured JSON logs (pino) with request IDs |
| A10: SSRF | N/A — no outbound URL fetching from user input |

## Incident Response

1. **Detect**: Monitor `/api/metrics` (Prometheus) + structured logs.
2. **Contain**: Disable affected endpoint via feature flag or route comment.
3. **Eradicate**: Patch + redeploy via CI/CD (blue-green or rolling).
4. **Recover**: Restore DB from backup if needed (`src/scripts/backup.ts`).
5. **Postmortem**: Blameless doc dalam 48 jam.
