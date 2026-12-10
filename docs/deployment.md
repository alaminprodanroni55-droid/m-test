# Deployment Note

How MAISON runs in each supported target. Full step-by-step instructions live in [`HowToSetup.md`](../HowToSetup.md); this note summarises what deployment means operationally.

## Build pipeline

- `npm run build` wraps `next build` with `scripts/safe-build.js` — the build never hard-fails on missing optional env values; it runs with placeholder-safe warnings and reports "zero errors" on success.
- `postinstall` runs `prisma generate`, so any install path gets a fresh Prisma client.
- CI (`.github/workflows/ci.yml`, Node 20 via `.nvmrc`) gates every change: `eslint --max-warnings 0` → `jest` → `next build` (the Next build typechecks the project). A companion workflow (`.github/workflows/db-check.yml`) applies `prisma/migrations/` and `database/schema.sql` to empty PostgreSQL 16 databases and drift-checks them against the Prisma schema.

## Vercel (reference deployment)

The live demo runs on Vercel: zero-config App Router hosting with serverless API routes.

- Environment variables are configured in the Vercel project settings — the same set as `.env.example` (34 documented variables).
- `vercel-build` uses the same `safe-build.js` wrapper, so the hosted build matches local/CI builds.
- Vercel serverless request bodies cap near 4.5 MB — media uploads above that (up to 50 MB admin uploads: video, GLB/GLTF/USDZ) belong on a long-running host, where the upload route's restrictions behave identically.
- Database: any PostgreSQL reachable over TLS (Supabase recommended); `DATABASE_URL` may be pooled (PgBouncer) while `DIRECT_URL` must be direct for migrations.

## VPS

A standard managed process: build once, serve with `next start`, supervise with pm2 or systemd, terminate TLS at Nginx.

- Required env at runtime: `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`; everything else is optional (Stripe, Supabase, Google OAuth, Resend, Upstash).
- Nginx must forward `X-Forwarded-For` — the API rate limiter uses it as the client identity.
- Schema changes ship as `prisma/schema.prisma` changes plus a committed migration in `prisma/migrations/`; apply with `npx prisma migrate deploy`. CI's db-check workflow applies the same migration history to an empty database and drift-checks it against `database/schema.sql`, so the two can never silently diverge.

## Docker

- `docker compose up -d` starts PostgreSQL 16 (healthchecked, named volume, port bound to `127.0.0.1` only) and the app (built by the multi-stage `Dockerfile`, non-root runtime user). Set `POSTGRES_PASSWORD` in `.env` (compose refuses to start without it) and point `DATABASE_URL`/`DIRECT_URL` at the `db` service.
- All configuration flows through `.env` (`env_file`); `.env` never enters the image (`.dockerignore` blocks it).
- Schema + demo data inside the stack: `docker compose exec app npx prisma migrate deploy` then `docker compose exec app npm run seed` — or psql-load `/maison-sql/schema.sql` and `/maison-sql/seed.sql` inside the `db` container.

## Health / post-deploy checks

1. Storefront renders with seeded content (`/`, `/shop`).
2. Sign in at `/account` with the admin account and open `/admin` — the dashboard is completely role-gated, so this doubles as an auth check.
3. Rate limiting and guest checkout respond correctly (`POST /api/orders`), and with Stripe keys present a test-card order settles into an `Order` row via the webhook.
