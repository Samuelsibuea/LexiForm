# ADR: Backend Architecture Decisions

## ADR-001: SQLite as Primary Database

**Status:** Accepted
**Date:** 2026-07-11

### Context
LexiForm needs persistence for quizzes, user accounts, and analytics. The app targets educational use cases with moderate traffic (not high-throughput). Team is small (1-2 developers).

### Decision
Use SQLite (via better-sqlite3) as the primary database.

### Rationale
- Zero-configuration — no separate database server
- File-based — easy backups, easy dev/prod parity
- Synchronous API (better-sqlite3) — simpler code than async drivers
- WAL mode enables concurrent reads during writes
- Performance: <1ms for indexed queries on datasets <1M rows

### Trade-offs
- **Pro**: Simple ops, no connection pool management, trivial local dev
- **Con**: Single-writer bottleneck, no horizontal scaling at DB layer
- **When to revisit**: >100 concurrent writes/sec → migrate to PostgreSQL

---

## ADR-002: JWT for Authentication

**Status:** Accepted
**Date:** 2026-07-11

### Context
Need stateless authentication for API access. Frontend (Axel) and mobile teams need a token-based approach that works across platforms.

### Decision
Use JWT (HS256) with 7-day expiry. No refresh tokens in MVP.

### Rationale
- Stateless — no session store needed, works with horizontal scaling
- Standard — every platform has JWT libraries
- Simple for MVP — one token, one secret

### Trade-offs
- **Pro**: No server-side session state, easy to distribute
- **Con**: Cannot revoke tokens before expiry (no blacklist), 7-day window
- **Mitigation**: Short TTL can be configured, add refresh tokens in Phase 3
- **When to revisit**: If session revocation becomes a requirement → add Redis-based blacklist

---

## ADR-003: Versioned Migration System

**Status:** Accepted
**Date:** 2026-07-11

### Context
Database schema evolves over time. Need reproducible, tracked schema changes that run automatically on startup.

### Decision
Implement versioned migrations with a `schema_migrations` tracking table. Each migration has a version number, name, and SQL string. Migrations run in order within a transaction.

### Rationale
- Idempotent — safe to run on every startup
- Transactional — each migration is atomic
- Trackable — `schema_migrations` table records what was applied and when
- CLI tool — `npx ts-node src/scripts/migrate.ts --status` for inspection

### Trade-offs
- **Pro**: Simple, no external tool (no knex/sequelize-cli needed), language-native
- **Con**: No rollback (forward-only), no schema diffing
- **When to revisit**: If rollback becomes critical → add down migrations

---

## ADR-004: Per-User Rate Limiting

**Status:** Accepted
**Date:** 2026-07-11

### Context
IP-based rate limiting is insufficient — users behind NAT/shared IPs get unfairly limited, while users with multiple IPs can bypass limits.

### Decision
Rate limit by user ID when authenticated, by IP when anonymous. Implemented via `keyGenerator` in express-rate-limit.

### Rationale
- Authenticated users → consistent limit regardless of IP changes
- Anonymous users → IP-based fallback prevents abuse
- Single middleware — no separate rate limit stacks

### Trade-offs
- **Pro**: Fair limits per user, prevents IP-rotation bypass
- **Con**: Anonymous limits still IP-based (NAT issue remains for unauthenticated)
- **When to revisit**: If anonymous abuse is high → add CAPTCHA or stricter anonymous limits

---

## ADR-005: Prometheus Metrics via prom-client

**Status:** Accepted
**Date:** 2026-07-11

### Context
Need observability for production. Must track HTTP latency, error rates, and business metrics (quiz generation, auth attempts).

### Decision
Use prom-client with default Node.js metrics + custom business metrics. Expose via `/api/metrics` endpoint.

### Rationale
- Industry standard — Prometheus/Grafana ecosystem
- Pull-based — no agent needed, simple scrape config
- Low overhead — prom-client is lightweight
- Custom metrics — quiz generation, auth attempts, DB connections

### Trade-offs
- **Pro**: Rich ecosystem, Grafana dashboards, alerting
- **Con**: Pull-based requires network access from scraper
- **When to revisit**: If using serverless (no persistent endpoint) → switch to OpenTelemetry push

---

## ADR-006: Web Push via VAPID (web-push library)

**Status:** Accepted
**Date:** 2026-07-11

### Context
Need push notifications for quiz reminders and completion alerts. Must work across browsers without a third-party service (FCM-only would lock out Safari).

### Decision
Use the `web-push` npm package with VAPID keys. Store subscriptions per-user in SQLite.

### Rationale
- VAPID is the W3C Web Push standard
- Works across Chrome, Firefox, Safari, Edge
- No vendor lock-in (unlike FCM-only)
- Self-hosted — no per-notification cost

### Trade-offs
- **Pro**: Cross-browser, no vendor lock-in, self-hosted
- **Con**: VAPID keys must be generated and managed, no built-in analytics
- **When to revisit**: If push volume is very high → consider FCM for Android batching
