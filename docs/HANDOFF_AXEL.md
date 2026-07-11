# LexiForm — Frontend Handoff

## Objectives
- Make frontend portfolio-ready by 2026-07-12.
- Keep code quality gates: ESLint/Prettier/TS strict, Vitest + RTL, Playwright E2E, WCAG AA.

## Critical Actions (Must Do Before Push)

### 1. Replace boilerplate README
Edit `frontend/README.md`. Current content is still `create-next-app` template.
Add:
- Project description (1-2 sentences)
- Tech stack badges
- Screenshot / GIF demo
- Component structure
- How to run + test

### 2. Add `.env.example`
Frontend currently has no `.env.example`. Add `frontend/.env.example`:
```
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

### 3. Fix hardcoded token key
In `src/lib/api.ts`, line:
```ts
const TOKEN_KEY='***';
```
Replace with:
```ts
const TOKEN_KEY = process.env.NEXT_PUBLIC_TOKEN_KEY || 'lexiform:token';
```

### 4. Document frontend ADR
Create `frontend/docs/ADR.md` explaining:
- Next.js 16 instead of 14
- Zustand instead of Context
- Custom Tailwind + Radix instead of Shadcn

### 5. Add README assets
- `docs/demo.gif` — 10-15s screen recording
- `docs/screenshot-home.png`
- `docs/screenshot-quiz.png`

### 6. Version consistency check
- Confirm `next` version: currently `16.2.10` in package.json
- Confirm React `19.2.4` is intended
- Update README badges to match actual versions

## Non-blocking (Nice to Have)
- Add `src/test/` directory with Playwright smoke tests passing
- Add Storybook MCP skill config if using Storybook
- Accessibility audit with Lighthouse CI
