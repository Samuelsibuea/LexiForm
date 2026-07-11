# LexiForm — Backend Handoff

## Objectives
- Verify backend passes all CI gates before GitHub push.
- Keep code quality: ESLint/Prettier/TS strict, 80% statement / 70% branch coverage, OWASP, Prometheus metrics.

## Critical Actions (Must Do Before Push)

### 1. Run tests with coverage
```bash
cd backend
npm test -- --coverage
```
Ensure:
- All 8 suites pass
- Coverage ≥ 80% statement, ≥ 70% branch
- If below gate, add tests in `src/tests/` until passing

### 2. Security audit
```bash
cd backend
npm audit
```
- Fix `high`/`critical` vulnerabilities
- Document residual risks in `SECURITY.md` if any

### 3. Build verification
```bash
cd backend
npm run build
```
Ensure `dist/` compiles clean without errors.

### 4. Docker build test
```bash
cd backend
docker build -t lexiform-backend:test .
```
Must build successfully.

### 5. CI dry-run
- Push branch to GitHub and verify `.github/workflows/ci.yml` passes
- If GitHub Actions not available, run equivalent locally:
  ```bash
  npm run lint
  npm run build
  npm test -- --coverage
  ```

### 6. Document version compatibility
- Confirm Node.js `>=20.x` in README + CI
- Confirm SQLite file lock behavior under concurrency in `DEPLOYMENT.md`
- Confirm rate-limit values under load in `docs/DEPLOYMENT.md`

## Non-blocking (Nice to Have)
- Add OpenAPI spec validation step in CI
- Add dependency pinning review (`npm audit` + `npm outdated`)
- Add staging deploy script
