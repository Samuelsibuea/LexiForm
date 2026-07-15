# LexiForm Deployment Guide

## Backend

### Docker

Build and run:

```bash
cd backend
docker build -t lexiform-backend .
docker run -d \
  -p 3000:3000 \
  -e JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))") \
  -e GEMINI_API_KEY=your-key \
  -v lexiform-data:/app/data \
  --name lexiform \
  lexiform-backend
```

The Dockerfile is a two-stage build:

1. **Build stage**: Compiles TypeScript to `dist/`
2. **Runtime stage**: Node 20 Alpine with production dependencies

Key details:

- Uses `node:20-alpine` base
- Compiles better-sqlite3 native module
- Exposes port 3000
- Entrypoint: `node dist/index.js`

### Environment Variables (Production)

Required:

```bash
JWT_SECRET=<strong-random-32-byte-hex>
NODE_ENV=production
```

Recommended:

```bash
USE_PERSISTENCE=true
DB_PATH=/app/data/lexiform.sqlite
QUIZ_TTL_DAYS=7
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW_MS=60000
```

Optional (enables AI features):

```bash
GEMINI_API_KEY=<your-gemini-api-key>
GEMINI_MODEL=gemini-flash-lite-latest
```

### Persistence

SQLite database stored in `DB_PATH` (default: `./data/lexiform.sqlite`).

For Docker: Mount a volume at `/app/data` to persist data.

```bash
docker run -v lexiform-data:/app/data ...
```

### Health Check

Backend has a health endpoint:

```bash
curl http://localhost:3000/health
# Response: { "status": "ok" }
```

Use this for container health checks and load balancer probes.

### Graceful Shutdown

Backend handles SIGTERM gracefully. In-flight requests complete before exit.

## Frontend

### Build

```bash
cd frontend
npm run build
```

Output in `.next/` directory.

### Run

```bash
npm run start
# Runs on port 3000 by default
```

Or set custom port:

```bash
PORT=8080 npm run start
```

### Vercel Deployment

Frontend is Next.js, deploy directly to Vercel:

1. Connect GitHub repo
2. Set root directory to `frontend`
3. Configure environment variables (if any)
4. Deploy

### Static Export

For static hosting without Node.js:

```bash
cd frontend
npm run build
```

Note: Some features (API routes, SSR) require a Node.js server. Full static export not currently supported.

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`):

1. Checkout
2. Setup Node.js 20
3. `npm ci`
4. `npm run lint`
5. `npm run typecheck`
6. `npm run test`
7. `npm run build`

Runs on:
- Push to `main` or `develop`
- Pull requests to `main` or `develop`

### Adding Deployment

Extend the workflow:

```yaml
deploy:
  needs: quality
  runs-on: ubuntu-latest
  if: github.ref == 'refs/heads/main'
  steps:
    - name: Deploy to production
      run: your-deploy-command
```

## Monitoring

### Prometheus Metrics

Backend exposes `/metrics` endpoint:

```bash
curl http://localhost:3000/metrics
```

Metrics include:

- HTTP request duration
- Request counts by route
- Error rates
- Active connections

### Logging

Backend uses Pino. Structured JSON logs to stdout.

Fields include:

- `level`: info/warn/error
- `msg`: Log message
- `req.id`: Request ID
- `quizId`: Quiz context
- `err`: Error details

### Rate Limiting

Default: 30 requests per 60 seconds per client.

Authenticated users: keyed by user ID.
Anonymous: keyed by IP.

Adjust via environment:

```bash
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW_MS=60000
```

## Security Checklist

Before deploying to production:

- [ ] Set strong `JWT_SECRET` (32+ bytes random)
- [ ] Set `NODE_ENV=production`
- [ ] Configure CORS origins (don't use `*`)
- [ ] Set up HTTPS
- [ ] Review rate limit settings
- [ ] Enable persistent storage for database
- [ ] Set up log aggregation
- [ ] Configure health check endpoints
- [ ] Review `helmet()` headers
- [ ] Disable or protect `/metrics` endpoint

## Scaling Notes

LexiForm uses SQLite which is single-writer. For high-traffic deployments:

1. Use read replicas for quiz retrieval
2. Consider PostgreSQL for multi-writer scenarios
3. Cache generated quizzes (Redis) to reduce DB load
4. Scale frontend horizontally (stateless)

Current architecture handles low-to-medium traffic (thousands of users) on a single backend instance.
