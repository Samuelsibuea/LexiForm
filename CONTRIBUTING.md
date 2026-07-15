# Contributing to LexiForm

Thanks for your interest. Here's how to get started.

## Development Setup

1. Fork and clone the repo
2. Install dependencies:

```bash
cd backend && npm install
cd ../frontend && npm install
```

3. Copy environment file and generate secrets:

```bash
cd backend
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output as `JWT_SECRET` in `.env`.

4. Start both servers:

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

## Code Style

**Backend**: TypeScript with ESLint. Run `npm run lint` in `backend/`.

**Frontend**: ESLint + Next.js config. Run `npm run lint` in `frontend/`.

General guidelines:

- Use `const` over `let` when possible
- Prefer async/await over raw promises
- Keep functions small and focused
- Add JSDoc comments for public APIs
- Write tests for new features

## Running Tests

```bash
# Backend (Jest, ~147 tests)
cd backend && npm test

# Frontend unit (Vitest)
cd frontend && npm test

# Frontend E2E (Playwright)
cd frontend && npm run e2e
```

Backend tests require no external services. They use an in-memory SQLite setup.

## Pull Request Process

1. Create a feature branch from `main`
2. Make your changes
3. Run tests and lint: `npm test && npm run lint`
4. Push and open a PR against `main`
5. Ensure CI passes (lint, typecheck, test, build)

PR titles should be concise (under 70 characters). Describe what changed and why in the body.

## Commit Messages

Follow conventional commits:

- `feat:` new feature
- `fix:` bug fix
- `docs:` documentation
- `test:` tests
- `chore:` maintenance

Example: `feat: add quiz retry functionality`

## Project Structure

```
backend/
├── src/
│   ├── routes/      # Express route handlers
│   ├── lib/         # Core logic (DB, auth, Gemini, adaptive)
│   ├── middleware/  # Express middleware
│   └── tests/       # Jest test files
└── openapi.yaml     # API spec

frontend/
└── src/
    ├── app/         # Next.js app router pages
    ├── components/  # React components
    ├── lib/         # Utilities, API client
    └── store/       # Zustand state
```

## Questions?

Open an issue or check existing ones before creating a new one.
