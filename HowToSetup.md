# HowToSetup — MAISON

End-to-end setup from a clean machine to a running store. Follow the steps in
order; every step before "Run" is required.

## 1. Prerequisites

| Tool    | Version                                    | Check                |
| ------- | ------------------------------------------ | -------------------- |
| Node.js | **20.9+** (pinned in `.nvmrc`)             | `node -v`            |
| npm     | 10+ (ships with Node 20; Docker image uses node:20-slim) | `npm -v` |
| PostgreSQL | 14+ (local, Docker, or Supabase)        | `psql --version`     |
| Git     | any recent                                 | `git --version`      |

nvm users: `nvm use` inside the project reads `.nvmrc` automatically.

## 2. Install dependencies

```bash
git clone <your-repo-url> maison
cd maison
npm ci            # reproducible install from package-lock.json (use in deploys)
```

`postinstall` runs `prisma generate` automatically. If it fails because
`DATABASE_URL` is missing, that is expected — complete step 3 and re-run
`npx prisma generate`.

## 3. Configure the environment

```bash
cp .env.example .env
```

Edit `.env` and set at minimum:

- `DATABASE_URL` — pooled Postgres connection string (**required**)
- `DIRECT_URL` — direct (non-pooled) connection for migrations/schema push
  (**required**; on Supabase use port 5432)
- `NEXTAUTH_SECRET` — `openssl rand -base64 32`
- `NEXTAUTH_URL` — e.g. `http://localhost:3000`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — the first administrator account
  (**required for seeding**; password must be 8+ characters)

Buyer-facing integrations — **Stripe, Google OAuth, email (Resend/SMTP) and
Telegram** — are optional and can also be configured later from
**Admin → Settings** without a redeploy; database values take priority over
environment variables. The remaining values (Supabase storage, Upstash Redis,
`NEXTAUTH_*`, encryption keys) are deployment infrastructure and stay in
`.env` only.

> Never commit `.env`. The demo-mode variables stay unset on a real store.

## 4. Create the database

Either use a hosted Postgres (Supabase: create the project, copy both
connection strings) or start a local one:

```bash
docker run --name maison-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=maison -p 5432:5432 -d postgres:16
```

Then point `DATABASE_URL`/`DIRECT_URL` at it, e.g.
`postgresql://postgres:postgres@localhost:5432/maison`.

## 5. Apply the schema

Preferred (respects the committed `prisma/migrations/` history):

```bash
npx prisma migrate deploy
```

For rapid prototyping on a throwaway database you may instead use
`npm run db:push` (`prisma db push`). `database/schema.sql` mirrors the same
schema in plain SQL for DBAs: `psql "$DATABASE_URL" -f database/schema.sql`
(builds the full schema from an empty database).

## 6. Seed

```bash
npm run seed
```

This creates the administrator account from `ADMIN_EMAIL`/`ADMIN_PASSWORD`
(both mandatory — the seeder refuses to run without them) plus the demo
catalog. With `DEMO_MODE=true` it also creates the two demo accounts
(random passwords when `DEMO_*_PASSWORD` is unset). On production, keep
`DEMO_MODE` unset so only the real administrator is created.

Optional: `npm run create-admin` adds another administrator later.

### SQL demo seed (optional, demo deployments only)

`database/seed.sql` is an idempotent plain-SQL alternative that loads the demo
catalog, the two public demo accounts and sample order history straight into a
fresh database:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/seed.sql
```

⚠️ **DEMO ONLY** — unlike `npm run seed`, this file is not gated by
`DEMO_MODE`: it unconditionally creates the known-password demo accounts
documented in README.md and must never be run against a production database.

## 7. Run

```bash
npm run dev        # http://localhost:3000
```

Sign in at `/account` with the administrator credentials, then open `/admin`.

### Production build

```bash
npm run build      # wraps next build; tolerates a missing DB for compilation
npm start
```

`scripts/safe-build.js` supplies ephemeral placeholders for missing env vars so
`next build` can compile; they are never written anywhere and the app fails at
runtime without real values. On Vercel, `vercel-build` does the same.

## 8. Tests

```bash
npm test           # Jest unit tests
npm run lint       # ESLint 9 (flat config)
npm run test:e2e   # Playwright (needs a running dev server)
```

## 9. Docker

The repo ships a `Dockerfile` (multi-stage Node build; `.dockerignore` keeps
`node_modules`, `.next` and `.env*` out of the build context). Build and run:

```bash
docker build -t maison .
docker run -p 3000:3000 --env-file .env maison
```

Or run the whole stack (app + PostgreSQL 16) with Compose. Set
`POSTGRES_PASSWORD` in `.env` (compose refuses to start without it) and point
`DATABASE_URL` / `DIRECT_URL` at the `db` service:
`postgresql://maison:<POSTGRES_PASSWORD>@db:5432/maison`. Then:

```bash
docker compose up -d
```

The database port is published on the host bound to `127.0.0.1` only (host
port 5433) — never exposed publicly. Load the schema and demo data with
`docker compose exec db psql -U maison -d maison -f /maison-sql/schema.sql`
(then `seed.sql`), or apply the migrations from the app container with
`docker compose exec app npx prisma migrate deploy`.

## 10. Dependency policy

- **Installs and deploys use `npm ci`** — `package-lock.json` is committed and
  authoritative; never run a bare `npm install` on a deployment target.
- **Node is pinned** to the version in `.nvmrc` (20); the Docker image builds
  on `node:20-slim` and `engines` requires Node 20.9+.
- **Security-critical packages are exact-pinned**: `stripe`, `@prisma/client`,
  `prisma`, `zod`, `sharp`, `resend`, `bcryptjs`, `nodemailer` and the
  `@auth/core` override. Update them deliberately (review the changelog, run
  `npm test`, commit the lockfile together with the manifest change).
- **Run `npm audit --omit=dev` before every release** (currently 0
  vulnerabilities) and periodically thereafter; upgrade transitive packages
  through the lockfile only.
- **Planned upgrades**: the app is on the next-auth v4 line
  (`@auth/core` 0.41.x via override). The migration plan is Auth.js v5
  (`next-auth@5` / `@auth/core` v5) once the app moves to the Next.js 15
  App-Router-native auth pattern; bcryptjs is already on 3.x. Do not mix that
  migration with unrelated changes — it touches every auth touchpoint.

## Troubleshooting

- **`P1001: can't reach database`** — check `DATABASE_URL`/`DIRECT_URL`; on
  Supabase the pooled URL needs `?pgbouncer=true` and port 6543.
- **Seeder refuses to run** — `ADMIN_EMAIL`/`ADMIN_PASSWORD` are missing or the
  password is shorter than 8 characters.
- **`prisma generate` fails on install** — run `npx prisma generate` after
  completing step 3.
