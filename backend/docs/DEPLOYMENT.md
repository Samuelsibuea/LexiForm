# LexiForm Backend — Deployment Guide

## Quick Start (Local)

```bash
cd backend
npm install
cp .env.example .env
# Edit .env: set JWT_SECRET, DB_PATH, CORS_ORIGIN
npm run migrate        # Run database migrations
npm run dev            # Start dev server (hot reload)
```

## Production Deployment

### Option A: Render.com (Recommended)

1. **Create Web Service**:
   - Build Command: `npm ci && npm run build`
   - Start Command: `npm start`
   - Health Check: `GET /ping`

2. **Environment Variables** (Render Dashboard → Environment):
   ```
   NODE_ENV=production
   JWT_SECRET=<openssl rand -base64 32>
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=https://lexiform.vercel.app
   DB_PATH=/data/lexiform.db
   USE_PERSISTENCE=true
   LOG_LEVEL=info
   RATE_LIMIT_MAX=30
   RATE_LIMIT_WINDOW_MS=60000
   WEB_PUSH_VAPID_PUBLIC_KEY=<your-key>
   WEB_PUSH_VAPID_PRIVATE_KEY=<your-key>
   WEB_PUSH_VAPID_SUBJECT=https://lexiform.app
   ```

3. **Persistent Disk** (Render):
   - Mount point: `/data`
   - Size: 1GB (SQLite is compact)
   - DB_PATH: `/data/lexiform.db`

4. **Daily Backup** (Render Cron Job):
   - Schedule: `0 2 * * *` (daily 2 AM UTC)
   - Command: `cd /app && npx ts-node src/scripts/backup.ts --dest /data/backups --keep 7`

### Option B: Fly.io

```bash
fly launch          # Auto-detects Dockerfile
fly secrets set JWT_SECRET=$(openssl rand -base64 32)
fly secrets set CORS_ORIGIN=https://lexiform.vercel.app
fly volumes create lexiform_data --size 1
fly deploy
```

`fly.toml` (auto-generated, verify):
```toml
[http_service]
  internal_port = 3000
  [http_service.concurrency]
    type = "requests"
    hard_limit = 50
    soft_limit = 25

[[mounts]]
  source = "lexiform_data"
  destination = "/data"
```

### Option C: Docker (Self-hosted)

```bash
docker build -t lexiform-backend .
docker run -d \
  -p 3000:3000 \
  -e JWT_SECRET=$(openssl rand -base64 32) \
  -e CORS_ORIGIN=https://lexiform.vercel.app \
  -e DB_PATH=/data/lexiform.db \
  -e USE_PERSISTENCE=true \
  -v lexiform-data:/data \
  --name lexiform-backend \
  lexiform-backend
```

## Zero-Downtime Strategy (NFR-12)

### Render.com: Blue-Green Deploy
- Render auto-deploys on git push to `main`.
- New instance starts → health check passes → traffic switches → old instance terminates.
- Rollback: click "Rollback" in Render dashboard → redeploys previous commit.

### Fly.io: Rolling Deploy
- `fly deploy` creates new machines, drains old ones.
- `fly scale` untuk multi-region failover.
- Rollback: `fly deploy -i <previous-image-sha>`.

### Self-hosted (Docker): Blue-Green
```bash
# Green: start new container on different port
docker run -d -p 3001:3000 --name lexiform-green -v lexiform-data:/data lexiform-backend
# Health check
curl http://localhost:3001/ping
# Switch traffic (nginx/caddy reload)
# Blue: stop old container
docker stop lexiform-blue && docker rm lexiform-blue
docker rename lexiform-green lexiform-blue
```

## Health Checks

- **Liveness**: `GET /ping` → `200 { status: "ok" }`
- **Readiness**: `GET /ping` (same endpoint, enough untuk MVP)
- **Metrics**: `GET /api/metrics` → Prometheus format

## Database Migrations (Zero-Downtime)

```bash
# Check pending migrations
npx ts-node src/scripts/migrate.ts pending

# Apply migrations
npx ts-node src/scripts/migrate.ts up

# Rollback last migration
npx ts-node src/scripts/migrate.ts down
```

**Strategy**: Migrations use expand-and-contract pattern:
1. **Expand**: Add new table/column (backward compatible).
2. **Deploy**: New code reads from both old and new schema.
3. **Contract**: Remove old schema after verification.

## Monitoring & Observability

| Layer | Tool | Endpoint |
|-------|------|----------|
| Metrics | Prometheus + Grafana | `GET /api/metrics` |
| Logs | pino → stdout (structured JSON) | Docker logs / Render logs |
| Tracing | Request IDs (X-Request-ID header) | Per-request correlation |
| Alerts | Grafana alerts on Prometheus metrics | Configured in Grafana |

### Log Retention (NFR-10)
- Render: 7-day log retention (default).
- Fly.io: `fly logs` retains 7 days.
- Self-hosted: `docker logs` + logrotate (7-day rotation).

## Scaling

| Concern | Strategy |
|---------|----------|
| Vertical | Upgrade Render/Fly instance size |
| Horizontal | Multiple instances behind load balancer (sticky sessions not needed — stateless) |
| DB | SQLite → PostgreSQL migration path documented in ADR.md |
| Cache | Add Redis if read-heavy (not needed untuk MVP) |

## Pre-Deployment Checklist

- [ ] `JWT_SECRET` set (≥32 chars)
- [ ] `CORS_ORIGIN` whitelist set
- [ ] `npm run build` passes
- [ ] `npm test` passes (50+ tests)
- [ ] `npx tsc --noEmit` passes
- [ ] Migrations applied (`npm run migrate`)
- [ ] Health check `/ping` returns 200
- [ ] `/api/metrics` returns Prometheus format
- [ ] Backup cron job configured
- [ ] Log retention set to 7 days
