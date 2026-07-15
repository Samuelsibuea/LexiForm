# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.2.0] - 2025-01-15

### Added

- AI-powered quiz generation from topic keywords via Google Gemini API
- PDF upload with text extraction and quiz generation
- Multi-language support (EN, ID, ES, FR, DE, JA, ZH)
- Shareable quiz links with custom slugs
- Leaderboards per quiz
- Achievement system
- Webhook notifications for quiz events
- Question pool seeding for randomized quiz attempts
- Prometheus metrics endpoint at `/metrics`
- Request ID tracking (`X-Request-ID`) in all logs

### Changed

- Raised backend test coverage from 49% to 92%
- Improved error handling for Gemini API failures
- Added per-user rate limiting (authenticated users keyed by user ID)

### Fixed

- Route ordering issue where static `/quiz/*` paths conflicted with `/quiz/:id`
- Flashcard SM-2 scheduling edge cases
- Migration tests for v3 to v5 schema upgrade

## [0.1.0] - 2024-12-20

### Added

- Initial release
- Quiz generation from pasted text (mock generator)
- Multiple question types: multiple choice, true/false, fill-in-blank, matching
- SQLite persistence with TTL-based cleanup
- JWT-based user authentication
- Adaptive difficulty recommendations
- SM-2 spaced repetition for flashcards
- Quiz history and user statistics
- Push notification subscriptions (Web Push)
- LTI 1.3 framework (integration scaffolding)
- OpenAPI 3.0.3 specification
- CI pipeline (GitHub Actions)

### Security

- Helmet for security headers
- XSS sanitization on input content
- Rate limiting per IP/user
- Bcrypt password hashing
- Input validation with Zod
