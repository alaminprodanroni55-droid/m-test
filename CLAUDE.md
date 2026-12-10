# CLAUDE.md

Guide for AI coding tools (Claude Code, Cursor, Copilot, Codex) working in this repository.

**MAISON** is a full-stack luxury e-commerce platform: Next.js 15 (App Router, TypeScript), Tailwind CSS, Prisma ORM on PostgreSQL, NextAuth.js, Stripe, Supabase Storage. Storefront + 30-tab admin dashboard + 44 API route handlers.

## Where things live

```
app/                     App Router — one folder per page/section
  api/                   44 route handlers (route.ts) under app/api/<domain>/
  admin/                 Admin dashboard (session + role gated; no separate login page)
  account/               Unified login + customer self-service (4 tabs under account/tabs/)
  product/ shop/         Storefront catalog routes
  checkout/              Checkout flow (components under app/checkout/checkout/)
components/              UI, grouped by feature
  admin/                 Admin tabs; decomposed modules under product-form/, settings/,
                         dashboard/, translations/, order-invoice/
  header/ cart/          Navigation and cart (self-contained sub-components)
  product/               Product detail pieces (360 viewer, mix&match, bundle builder…)
lib/                     Pure server/shared logic (no JSX unless suffixed .tsx)
  prisma.ts              PrismaClient singleton
  auth.ts                NextAuth config — Credentials (bcrypt) + Google providers
  password.ts            bcryptjs hashing/verification (10 rounds) — the ONLY place hashes are made/checked
  validations.ts         Zod schemas shared by API routes and clients
  api/schemas.ts         Request/response contracts for lib/api/client.ts (apiFetch)
  rate-limit.ts          IP rate limiter (reads x-forwarded-for)
  error-handler.ts       handleApiError() used by every route catch block
  stripe.ts              Stripe client; stripeSettlement.ts webhook settlement logic
  productSerializer.ts   JSON-string ⇄ object conversion for Prisma Json fields
  cachedData.ts          unstable_cache wrappers (tag invalidation on writes)
  server-i18n.ts         Server-side translation lookup
  demo/                  Demo dataset modules; demoData.ts is a re-export barrel
hooks/ stores/           Client hooks (admin/, product/) and zustand stores (useCheckoutStore…)
context/                 React providers (Cart, Products, Language, Theme, Feedback)
prisma/schema.prisma     28 models — schema source of truth (PostgreSQL; committed
                         migration history in prisma/migrations/)
database/                schema.sql (reference DDL, kept in sync with the migrations
                         and drift-checked in CI) + seed.sql (demo data) for manual setup
locales/                 en.json / bn.json / ar.json — UI dictionaries (dotted paths)
types/                   Shared types (admin.ts, ecommerce.ts; next-auth.d.ts augments session)
__tests__/               Jest unit + component tests (unit/, components/)
e2e/                     Playwright specs (excluded from jest)
scripts/                 seed.ts (npm run seed), create-admin.ts, safe-build.js (build preflight), package-zip.js (npm run package:zip)
middleware.ts            Auth gate + rate limiting for protected routes
docker-compose.yml       App + PostgreSQL 16 stack for local/demo runs
```

## Conventions

- Every file starts with a `// path` comment plus a short description of its job.
- `"use client"` is declared explicitly on every client component; server components default.
- **API route pattern** (follow it exactly for new routes):
  1. `export const dynamic = "force-dynamic";`
  2. `getServerSession(authOptions)` — writes require a session; admin writes require `role === "admin"`
  3. Order/account reads filter by the logged-in user's email — never by a client-supplied id alone
  4. Parse the body with the matching Zod schema (`Schema.parse(await request.json())`)
  5. `handleApiError(error, "Context")` in the catch block
  6. Writes that affect cached reads call `revalidateTag(...)`
- **Zod schemas** live in `lib/validations.ts` (or inline when route-specific). zod v4 note: `z.record(z.string(), z.unknown())`.
- **Prisma Json fields** default to `"[]"`; always round-trip through `lib/productSerializer.ts` helpers instead of hand-rolling JSON.parse.
- **Mega-file rule:** no component file over a few hundred lines. Split into small modules under a feature folder (`components/admin/<feature>/`), with the parent reduced to composition. Typed hook bundles (`ReturnType<typeof useX>`) pass data into panels instead of prop threading.
- **i18n:** every user-visible string resolves through `useTranslation()` (client) or `getServerTranslation()` (server), dotted-path keys, English fallback. Add new keys to **all three** locale files. Default language comes from the `maison_language` cookie + localStorage.
- **Auth/passwords:** only `lib/password.ts` touches bcrypt. No default credentials exist — `npm run seed` / `npm run create-admin` require `ADMIN_EMAIL` / `ADMIN_PASSWORD` env values. (`database/seed.sql` is the documented exception for demo deployments only — see its DEMO ONLY header.)
- **Secrets:** placeholders only. Never commit real Stripe keys (`sk_live_`, real `whsec_`), database URLs or auth secrets.
- Demo SQL files (`database/*.sql`) are idempotent (ON CONFLICT upserts) and must accept explicit ids vs serial sequences (`setval` after explicit-id product inserts; note `@updatedAt` columns have no DB-level default — provide them in raw INSERTs).

## Commands

```bash
npm run dev            # dev server
npm run build          # production build (wraps next build with scripts/safe-build.js preflight)
npm start              # serve the production build
npm run lint           # eslint, zero warnings allowed
npx tsc --noEmit       # typecheck
npm test               # jest unit/component suite
npm run test:watch     # jest watch
npm run test:coverage  # jest with the configured coverage thresholds
npm run test:e2e       # playwright (needs a reachable env; e2e/ specs)
npm run seed           # Prisma seeder: catalog, store config, reviews… + env-based admin
npm run create-admin   # create/reset an admin from ADMIN_EMAIL / ADMIN_PASSWORD
npx prisma migrate deploy   # apply the committed prisma/migrations/ history (preferred)
npx prisma db push     # apply prisma/schema.prisma without a migration record (throwaway DBs only)
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script
                       # regenerate database/schema.sql after schema changes
```

Local `npm install` may need `--legacy-peer-deps`; CI uses `npm ci` on the Node version pinned in `.nvmrc` (20).

## Testing notes

- Jest: `jest.config.js` (next/jest, jsdom, `@/` alias). Coverage thresholds (50/45/40/52 — statements/branches/functions/lines) are configured over the unit-testable shared-logic surface (`lib/**`, `context/**`, minus server-only runtime clients) and enforced by `npm run test:coverage`; plain `npm test` (what CI runs) skips coverage collection.
- Playwright configs are at `playwright.config.ts`, specs in `e2e/` — they hit a running server, not mocked APIs. Run `npm run test:e2e` against a locally started (`next start`) server with a seeded PostgreSQL database.
- The build emits expected placeholder warnings when env vars are missing (no real DB at build time); "zero errors" is the success signal. `prisma:error` noise during sitemap generation without a DB is normal.
- **Storefront images** go through `components/ui/SmartImage.tsx` — `next/image` optimization for hosts in `next.config.js` `remotePatterns`, native lazy `<img>` fallback for arbitrary admin-supplied URLs (trust badges, payment logos, QR codes). Admin preview panels intentionally render native `<img>` to preview exactly what the admin entered.
- **Order ledger dual-write**: every order-creation transaction also persists normalized `OrderItem` + `Payment` rows (built with `lib/orderRecords.ts`) alongside the legacy `Order.items` text + `Order.orderItems` JSONB — keep both in sync when touching checkout or Stripe settlement.
