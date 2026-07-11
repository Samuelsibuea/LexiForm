# Contributing — LexiForm Backend

## Style Guide
- **TypeScript strict mode** — no `any` unless unavoidable (document why).
- **Imports**: `require()` for CommonJS-incompatible packages (sanitize-html), `import` for everything else.
- **Naming**: camelCase for variables/functions, PascalCase for types/classes, UPPER_SNAKE for constants.
- **Error handling**: always use the `errorHandler` middleware. Throw `Error` with `.status` and `.error` code.

## PR Process
1. Branch from `main`: `feat/xxx` or `fix/xxx`.
2. Ensure:
   - `npm run build` passes (tsc, zero errors).
   - `npm test -- --coverage` passes (≥ 80% statements, ≥ 70% branches).
   - No new `npm audit` high vulnerabilities.
3. Squash merge. PR title = conventional commit (`feat:`, `fix:`, `docs:`, `chore:`).

## Testing Expectations
- **Unit**: all lib/ functions must have tests (generator, analytics, adaptive, LTI).
- **Integration**: API routes tested via Supertest (request → response, including error cases).
- **Coverage gate**: enforced in `jest.config.js` + CI. PR fails if below threshold.

## Local Dev
```bash
cp .env.example .env
npm install
npm run dev   # auto-reload on save
```

## Adding New Endpoints
1. Define zod schema in `quiz-types.ts` or inline.
2. Create route file in `routes/`.
3. Mount in `app.ts` under `/api`.
4. Add tests in `tests/`.
5. Update `openapi.yaml` + `API.md`.

## Security Checklist (for new code)
- [ ] Input validated via zod
- [ ] User content sanitized (sanitize-html or equivalent)
- [ ] No secrets in code — use `.env`
- [ ] Rate-limited if public endpoint
- [ ] Error responses follow `ErrorResponse` format
- [ ] No `console.log` — use `logger`
