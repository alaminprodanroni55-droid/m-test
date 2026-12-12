# MAISON — Luxury E-Commerce & Atelier Management System 

[![Next.js](https://img.shields.io/badge/Next.js-15.5-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Version](https://img.shields.io/badge/Version-1.3.27-gold?style=flat-square)](#changelog)
[![License](https://img.shields.io/badge/License-Commercial-blue?style=flat-square)](#license)

**MAISON** is a full-stack, enterprise-grade luxury e-commerce and boutique management platform engineered with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM (PostgreSQL)**, **Supabase Storage & Realtime**, and **NextAuth.js**. It is built for buyers such as luxury fashion retailers, boutique labels and atelier brands who need a storefront with private client services plus a complete back-office management console.

**License & terms:** sold under Regular/Extended commercial licences — see [`LICENSE-NOTE.md`](./LICENSE-NOTE.md).

## 🌐 Live Demo & Demo Credentials

A fully seeded live demo is deployed and kept in working order:

- **Live demo URL:** https://maison-luxury-fashion-launchpad.vercel.app/ — the marketplace listing and audit runs point here.
- **Alternate deployment:** https://maison-luxury-fashion-one.vercel.app/ — a second instance of the same demo app.
- **One-click demo login:** on a demo deployment (`DEMO_MODE=true`), the sign-in screen at [`/login`](https://maison-luxury-fashion-launchpad.vercel.app/login) shows **Login as Admin** and **Login as Customer** buttons — no typing required. Manual credentials below are kept as a fallback.
- **Admin account:** `admin@maison-demo.com` / `Maison@Demo` — sign in at `/account`, then open `/admin`
- **Customer account:** `customer@maison-demo.com` / `Customer@Demo` — sign in at `/account` to see profile, wallet, addresses and seeded order history
- **Demo-account protection:** in demo mode (`DEMO_MODE=true`) the two seeded demo accounts cannot have their passwords changed, be suspended, or be deleted — the API returns 403 and the UI hides the controls, so visitors can't break the demo login for later reviewers. Every other account behaves normally, and buyer production deployments (`DEMO_MODE` unset) are completely unaffected.

### 🛠️ Post-Purchase Configuration (No Code Changes)

Every integration a buyer needs is configurable from **Admin → Settings**:

- **Email (Resend or generic SMTP):** provider, credentials, sender identity — with a **Send Test Email** button.
- **Payment gateway (Stripe):** publishable / secret / webhook-signing keys with a **Test Connection** button and TEST/LIVE mode indicator.
- **Branding:** store name, light & dark logos, PWA icon.
- **Currency:** base ISO code, symbol, live forex auto-conversion.
- **Languages:** enable/disable English, Bengali and Arabic and set the default locale for first-time visitors.
- **Analytics & integrations:** GA4, Facebook Pixel, Google Tag Manager.
- **Telegram alerts:** bot token + chat id with a **Send Test Message** button — the admin receives an instant Telegram alert for every new order, contact message and product question.

Credentials entered in the admin panel are stored AES-256-GCM encrypted and take priority over environment variables (which remain as fallbacks), so no redeploy is needed to rotate a key.

Both accounts are demo-only credentials (bcrypt-hashed, seeded via `npm run seed`) and are valid **only on the public demo deployment**. On the demo, payments run in **Stripe test mode** — use the standard test card `4242 4242 4242 4242` with any future expiry and any CVC.

> **⚠️ Production warning — never seed demo accounts on a real store:** the demo accounts above and the sample data from `npm run seed` are for demos and local evaluation only. **Never run the demo seeders against a production database** — they create publicly documented admin/customer logins and would overwrite catalog data (`POST /api/admin/seed` wipes production tables). A buyer production seed only needs `ADMIN_EMAIL` and `ADMIN_PASSWORD`: with `DEMO_MODE` unset, `npm run seed` creates only the real administrator account and refuses to seed demo logins. Demo mode is additionally hard-disabled in production builds unless `ALLOW_DEMO_IN_PRODUCTION=true` is set explicitly.

## 📱 Mobile Offering (PWA)

There is no separate native mobile app. The **integrated PWA is the mobile offering**: the app ships an installable web app manifest (`app/manifest.ts`) and a service worker (`public/sw.js`), so visitors on mobile can **install MAISON to the home screen** and browse the storefront **offline** through the cached shell.

## ✨ Five Verified Differentiators

Each capability below is implemented in this codebase and reachable through the UI:

1. **Stripe checkout + webhook settlement** — server-calculated checkout session and webhook-driven payments: `app/api/checkout/stripe/route.ts`, `app/api/webhooks/stripe/route.ts` (test-mode keys only)
2. **Multilingual i18n (EN / BN / AR with RTL)** — locale dictionaries with per-language routing and cookie/localStorage sync: `locales/en.json`, `locales/bn.json`, `locales/ar.json`, `lib/server-i18n.ts`, `context/LanguageContext.tsx`, `components/LanguageSelector.tsx`
3. **PWA install + offline shell** — manifest, service worker and installable home-screen experience: `app/manifest.ts`, `public/sw.js`
4. **Full admin product & order management** — 30+ tab dashboard covering catalog, orders, coupons, content and store config with role-gated APIs: `app/admin/`, `components/admin/`, role checks in `app/api/**`
5. **Order status workflow with cashback wallet** — Ordered → Processing → Shipped → Delivered transitions; reaching *Delivered* credits the patron's wallet automatically: `types/admin.ts`, `app/api/orders/[id]/route.ts`, `components/admin/order-invoice/`

---

## 📋 System Requirements & Hosting Compatibility

### Minimum Environment Requirements:
- **Node.js:** `v18.17.0` or higher (Recommended: Node.js `20.x` LTS)
- **Package Manager:** `npm` (v9+), `yarn`, or `pnpm`
- **Database:** PostgreSQL `14.0+` (Compatible with Supabase, Neon, AWS RDS, Railway, ElephantSQL, or self-hosted PostgreSQL)

### Hosting Compatibility Matrix:
| Hosting Platform | Compatibility | Recommended Setup |
| :--- | :---: | :--- |
| **Vercel** | ⭐⭐⭐⭐⭐ (Native) | Zero-config automatic deployment with Serverless API routes |
| **Node.js VPS (Ubuntu / Debian)** | ⭐⭐⭐⭐⭐ (Full) | Managed via PM2, Docker, or standalone Node server with Nginx reverse proxy |
| **Docker / Kubernetes** | ⭐⭐⭐⭐⭐ (Full) | Containerized deployment using standard Node.js Dockerfile |
| **AWS / GCP / DigitalOcean** | ⭐⭐⭐⭐⭐ (Full) | AWS Amplify, App Runner, ECS, or GCP Cloud Run |
| **Traditional Shared Hosting (cPanel)** | ⚠️ Limited | Supported only if cPanel has **Node.js App Manager (v18+)** enabled; pure PHP/Apache static hosting is not supported |

---

## 🔑 Environment Variables: Required vs Optional

| Variable Key | Type | Description | Required? |
| :--- | :--- | :--- | :---: |
| `DATABASE_URL` | String | Connection string for PostgreSQL database with connection pooling | **Required** |
| `DIRECT_URL` | String | Direct connection string for Prisma migrations & schema push | **Required** |
| `NEXTAUTH_SECRET` | String | 32-character random key for cryptographic session JWT signing | **Required** |
| `NEXTAUTH_URL` | String | Canonical URL of your store (e.g. `https://yourdomain.com` or `http://localhost:3000`) | **Required** |
| `NEXT_PUBLIC_SUPABASE_URL` | String | Supabase project URL for WebP media storage & real-time sockets | **Required** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | String | Public anonymous key for client-side storage bucket reads | **Required** |
| `SUPABASE_SERVICE_ROLE_KEY` | String | Administrative secret key for secure backend asset uploads | **Required** |
| `ADMIN_EMAIL` | String | Email address for the first administrator account | **Required** |
| `ADMIN_PASSWORD` | String | Strong password (8+ characters) for the first administrator account | **Required** |
| `STRIPE_SECRET_KEY` | String | Stripe secret key (`sk_live_...` or `sk_test_...`) for card & EMI checkout | *Optional* |
| `STRIPE_WEBHOOK_SECRET` | String | Stripe signing secret (`whsec_...`) for background order settlement | *Optional* |
| `GOOGLE_CLIENT_ID` | String | Google Cloud OAuth Client ID for 1-click Google Sign-in | *Optional* |
| `GOOGLE_CLIENT_SECRET` | String | Google Cloud OAuth Client Secret | *Optional* |
| `RESEND_API_KEY` | String | Resend API key for automated HTML order confirmation emails | *Optional* |
| `EMAIL_FROM` | String | Verified sender email address (e.g. `Maison <orders@yourdomain.com>`) | *Optional* |
| `TELEGRAM_BOT_TOKEN` | String | Telegram bot token for instant admin push notifications on new orders | *Optional* |
| `TELEGRAM_CHAT_ID` | String | Telegram group or admin channel chat ID | *Optional* |
| `ALLOW_DEMO_RESEED` | String | Set to `true` to enable the dashboard **Import Demo Content** button (and `POST /api/admin/seed`) in **production**. The button is always available in development without it. Only turn this on while you actually need a demo reset — it lets an admin wipe all products, blogs, size charts, outlets, shipping zones, reviews and Q&A in one click — then remove the variable and redeploy | *Optional* |
| `DEMO_MODE` | String | Set to `true` only on public demo deployments: enables the one-click demo login provider (`/login` → `/account`) | *Optional* |
| `NEXT_PUBLIC_DEMO_MODE` | String | Set to `true` alongside `DEMO_MODE` to render the demo login buttons in the browser | *Optional* |
| `DEMO_ADMIN_EMAIL` | String | Overrides the demo admin account email (default `admin@maison-demo.com`) | *Optional* |
| `DEMO_CUSTOMER_EMAIL` | String | Overrides the demo customer account email (default `customer@maison-demo.com`) | *Optional* |
| `SETTINGS_ENCRYPTION_KEY` | String | 32+ character key used to encrypt admin-panel API credentials in the database (falls back to `NEXTAUTH_SECRET`) | *Optional* |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` | String | Legacy SMTP fallbacks; configure email delivery from the admin panel instead (Settings → Email) | *Optional* |
| `UPSTASH_REDIS_REST_URL` | String | Upstash Redis URL for distributed edge rate limiting | *Optional* |
| `UPSTASH_REDIS_REST_TOKEN` | String | Upstash Redis authorization token | *Optional* |

> ⚠️ **Note:** `ADMIN_EMAIL` and `ADMIN_PASSWORD` are required starting from this version. There is **no default admin account** — `npm run seed` and `npm run create-admin` will refuse to run until both are set in your `.env` file. This prevents any store from ever going live with a predictable admin login.

---

## 🛠️ Step-by-Step Installation Guide

### 1. Extract & Open Project
```bash
cd MAISON
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Environment Variables

Create `.env.local` in the root directory and populate your keys according to `.env.example`:

```bash
DATABASE_URL="postgresql://username:password@your-db-host:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://username:password@your-db-host:5432/postgres"
NEXTAUTH_SECRET="generate-a-strong-32-char-secret-key"
NEXTAUTH_URL="http://localhost:3000"
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
ADMIN_EMAIL="admin@yourdomain.com"
ADMIN_PASSWORD="ChooseAStrongPassword123!"
```

`ADMIN_EMAIL` and `ADMIN_PASSWORD` are mandatory — pick your own real values here. There is no built-in default account.

### 4. Database Schema Sync (Native PostgreSQL Jsonb)
```bash
npx prisma generate
npx prisma db push
```

### 5. Seed Initial Administrator & Demo Content
```bash
npm run seed
```
This creates your administrator account using the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set in step 3, plus demo catalog, blog, size chart, coupon, and outlet content. If either variable is missing or the password is too short, the seeder will stop and tell you what to fix — it will not create a fallback account.

### 6. Start Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

### 🔐 Administrator Login Flow

There is a single login entry point for **all** users, customers and administrators alike:

1. Go to **`/account`** and sign in with the email/password you set as `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. Because this account has the `admin` role, you'll see a link to the **Admin Dashboard** in your account menu. Clicking it (or visiting **`/admin`** directly while logged in) takes you to the full management console.
3. If you visit `/admin` without being logged in, or while logged in as a non-admin user, you'll be redirected — to `/account` to log in, or back to the homepage if your account doesn't have admin privileges.

In short: **always log in at `/account`**; `/admin` is reached *from* there once your account's role allows it, not a separate login page.

⚠️ **SECURITY NOTICE:** Since there is no default password, make sure whoever sets up the store chooses a strong, unique `ADMIN_PASSWORD` before running `npm run seed`. If you ever need to rotate it, use `npm run create-admin` with updated `ADMIN_EMAIL` / `ADMIN_PASSWORD` values, or change it from **My Account → Security & Change Password** once logged in.

---

## 🔐 API Security Matrix

Every mutating endpoint (`POST`/`PUT`/`PATCH`/`DELETE`) is accounted for; read-only endpoints are public by design. The enforcement test `__tests__/unit/apiAuthMatrix.test.ts` fails the build if a new mutating handler appears without a guard.

| `/api/admin/homepage-sections` | PATCH | requireAdmin (session + role, independent of middleware) |
| `/api/admin/patrons` | PATCH, DELETE | requireAdmin (session + role, independent of middleware) |
| `/api/admin/products/import` | POST | requireAdmin (session + role, independent of middleware) |
| `/api/admin/seed` | GET, POST | requireAdmin; `GET` reports whether reseeding is enabled (drives the dashboard button state); `POST` additionally requires the production guard (`ALLOW_DEMO_RESEED=true`) and the `{ "confirm": true }` flag |
| `/api/admin/settings` | PATCH | requireAdmin (session + role, independent of middleware) |
| `/api/admin/settings/test-email` | POST | requireAdmin (session + role, independent of middleware) |
| `/api/admin/settings/test-stripe` | POST | requireAdmin (session + role, independent of middleware) |
| `/api/admin/settings/test-telegram` | POST | requireAdmin (session + role, independent of middleware) |
| `/api/admin/theme-settings` | PATCH | requireAdmin (session + role, independent of middleware) |
| `/api/admin/translations` | PUT | requireAdmin (session + role, independent of middleware) |
| `/api/auth/register` | POST | public by design, rate-limited (public registration) |
| `/api/blog` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/checkout/stripe` | POST | public by design, rate-limited (guest checkout) |
| `/api/contact` | POST, DELETE | public by design, rate-limited (public contact form) |
| `/api/coupons` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/coupons/validate` | POST | public by design, rate-limited (coupon check) |
| `/api/custom-payment-methods` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/faq` | POST, DELETE | getServerSession + admin role |
| `/api/hero-slides` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/lookbook` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/newsletter` | POST | public by design, rate-limited (public subscribe) |
| `/api/orders` | POST | session or guest checkout, rate-limited, server-side price validation |
| `/api/orders/[id]` | PATCH, DELETE | getServerSession + admin role |
| `/api/outlets` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/patron` | POST, PUT, DELETE | session user via getAuthenticatedPatron() (ownership enforced) |
| `/api/press-logos` | POST, DELETE | getServerSession + admin role |
| `/api/products` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/questions` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/reviews` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/shipping-zones` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/size-charts` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/stats` | PATCH | getServerSession + admin role |
| `/api/testimonials` | POST, PATCH, DELETE | getServerSession + admin role |
| `/api/ugc` | POST, DELETE | getServerSession + admin role |
| `/api/upload` | POST | getServerSession + admin role |
| `/api/waitlist` | POST, PATCH, DELETE | public by design, rate-limited (public restock signup) |
| `/api/webhooks/stripe` | POST | Stripe webhook signature |

## 📜 Credits & Third-Party Asset Licensing

All third-party assets, libraries, photography, and fonts utilized in this theme are 100% compliant with commercial redistribution guidelines:

1. Stock Photography: Unsplash (Unsplash Commercial License)
2. Video Footage: Mixkit (Mixkit Free Commercial License)
3. Typography: Inter & Playfair Display (SIL Open Font License 1.1)
4. Icons: Lucide Icons (ISC / MIT License)
5. Maps & 3D WebGL: Leaflet.js (BSD-2-Clause) & Google Model-Viewer (Apache-2.0)
6. Backend Packages: Next.js, Prisma, NextAuth, Stripe Node SDK, Supabase, Tailwind CSS, Zod, Bcryptjs (Permissive MIT / Apache 2.0 Licenses)

Note: All stock photography and footage are for demonstration purposes only. Store owners can easily upload their own product imagery via the built-in Admin Media Uploader.

## 📌 Known Architecture Notes

- **Server-Side Authoritative Pricing:** The checkout engine recalculates item subtotals, active database coupons, regional VAT/tax, and wallet deductions on the server to prevent client-side price tampering.
- **Background Webhook Settlement:** Online card orders are settled asynchronously via verified Stripe webhooks to prevent dropped orders if a customer closes their browser early.
- **No Default Admin Account:** Unlike many themes, MAISON will not boot an admin account with a known password. `ADMIN_EMAIL` / `ADMIN_PASSWORD` must be explicitly set before seeding.
- **Protected Upload Endpoint:** `/api/upload` distinguishes administrators from visitors. Admins may upload images, SVG, MP4/WebM and 3D models (GLB, GLTF, USDZ) up to 50MB. Visitors and customers (payment slips, review photos, profile pictures) may upload only JPEG, PNG, WebP or GIF images up to 5MB; these are re-encoded to WebP, stored in a fixed folder and rate limited per IP. HEIC/HEIF photos are not supported, and Vercel serverless functions limit request bodies to about 4.5MB.
- **Admin-Only Order Listing:** `GET /api/orders` requires an administrator session. Customers place orders through `POST /api/orders` (checkout) and read their own orders through their account.

## 🔄 Version History & Changelog

### Version 1.3.27 — Audit Hardening (Completeness, Structure)

- **Version surfaced from package.json**: the admin support modal / PWA version string is inlined from `package.json` at build time (`NEXT_PUBLIC_APP_VERSION`) instead of a hardcoded literal.
- **Reference docs & Compose**: `docs/api-reference.md` (checkout/webhook reference incl. the Stripe success ownership binding), `docs/deployment.md`, `docs/erd.md` (28 models, 9 enforced FKs, trigram indexes), root `CLAUDE.md` for AI coding tools, and a `docker-compose.yml` stack (app + PostgreSQL 16, DB port bound to `127.0.0.1` only).
- **SQL demo seed** `database/seed.sql`: idempotent plain-SQL demo seed (demo accounts as bcrypt hashes, 6 products, sample order history) guarded by an enforcement test that blocks plaintext credentials, unknown columns or wrong FK insert order; DEMO ONLY — never for production databases.
- **Per-section settings hooks**: `SettingsTab` is now a composition shell — the 41 section-level `useState` hooks and their hydration moved into `hooks/admin/settings/` (`useEmailSettings`, `usePaymentSettings`, `useTelegramSettings`, plus one hook per settings block), each owning its state, hydration and payload slice; save orchestration lives in `useSettingsSave`.
- **API Security Matrix**: README now documents the guard on every one of the 44 mutating endpoints (admin `requireAdmin`, session-user self-service, or rate-limited public-by-design).
- **Enforcement test** `__tests__/unit/apiAuthMatrix.test.ts`: fails the build if any new `POST`/`PUT`/`PATCH`/`DELETE` handler appears without an auth guard, a rate limit, or an allow-list entry — the requirement "authentication and roles on every mutating endpoint" is now continuously verified, not just audited once.
- **Clean-machine restore verified end-to-end**: CI applies `prisma/migrations` and `database/schema.sql` to empty PostgreSQL 16 databases and runs lint + tests + a full build on every push.
- **Live demo probe**: the entered demo URL (`maison-luxury-fashion-launchpad.vercel.app`) matches the README primary URL and serves the landing page with one-click demo access; the interactive demo remains one click away.
- Package bumped to **1.3.27**.

### Version 1.3.26 — Audit Hardening (Security, AuthZ, Dependencies, Build)

- **Shared `requireAdmin()` guard**: every `/api/admin` route handler now re-checks `getServerSession` + role independently of the middleware (defence in depth) — `lib/api/requireAdmin.ts`.
- **Session role refresh**: the NextAuth session callback now reads role/status/image from the database (30s TTL cache) so demoted or suspended admins lose access without waiting for JWT expiry; session reads no longer hit the database on every request.
- **Demo mode hard-guards**: the passwordless demo provider is disabled in production builds unless `ALLOW_DEMO_IN_PRODUCTION=true`; the seeder only creates demo accounts when `DEMO_MODE=true`, refuses to resolve the demo admin to the real `ADMIN_EMAIL`, and generates random passwords when `DEMO_*_PASSWORD` is unset.
- **`.env.example`**: demo passwords no longer ship as defaults (empty placeholders).
- **Password change re-authentication**: `/api/patron` PUT now requires the current password before setting a new one; the account profile UI collects it.
- **Table-driven secret handling**: `lib/secret-fields.ts` is the single source of truth for secret fields — the settings UI omits masked/empty values via `pickSecretFields()` and the settings API encrypts them via a shared `encryptSecretSection()` (also fixes a duplicated `const value` that broke the paymentConfig branch).
- **Dependency hygiene**: Prisma pinned to exact 5.22.0 (client + CLI), Stripe upgraded 16 → 23 (`apiVersion` now tracks the SDK default), zod/sharp/resend exact-pinned to lockfile-verified versions, bcryptjs 3, ESLint 8 → 9 with a new `eslint.config.mjs` flat config.
- **Build reproducibility**: committed `prisma/migrations/` init migration + `database/schema.sql`, restored `.nvmrc` (Node 20) and `.dockerignore`, README demo URLs aligned (app demo vs. landing page) and an explicit never-seed-demo-accounts production warning.
- Package bumped to **1.3.26**.

### Version 1.3.24 — Digital Passport & GPS Sourcing Map i18n

- **New `passport` locale group (45 keys × 3 locales en/bn/ar)** covering the Digital Product Passport, its authenticity certificate modal + printable PDF certificate, and the Heritage Live GPS Sourcing Map.
- **AtelierProductPassport fully wired**: KineticTitle, blockchain protocol kicker, block number, provenance description (`{brand}`), hash panel (SHA-256 label, ConsenSys ledger badge, copy tooltip), made/atelier labels, verification stepper (3 crypto steps), verified state (badge, certificate-issued heading, master craftsman x3, certified origin), verify button, toasts (verified on `{brand}` ledger, hash copied), lock note, and the full certificate modal + printable certificate (ateliers motto line, authenticity title, subtitle, masterpiece title, registration code, manufacturing date, ledger hash label, curator signature, block-verified badge, print/PDF and close buttons).
- **AtelierSourcingMap fully wired**: KineticTitle, `{brand}` provenance kicker, connected-route-nodes badge, lifecycle intro, satellite-map loading state, zoom tooltips, realtime-tiles note, stage steppers (`{n}`), current-lifecycle-stage heading, region & country and master-artisan card labels.
- Admin-configurable stage data (phase, location, artisan, carbon offset, details) intentionally left dynamic, matching the per-language DB content strategy.

### Version 1.3.23 — Header i18n Completion

- **New `header` locale keys (49 × 3 locales en/bn/ar)** — the header group grew from 4 keys to 49 via in-place merge.
- **Voice-search engine fully translated**: unsupported-browser info toast, listening toast, recognized-speech success toast (`{speech}`), microphone error and initialization-error toasts.
- **Fallback navigation translated**: "Contact Us" and "FAQs & Care" now use `header.contact` / `header.faqs_care`.
- **Accessibility pass**: skip-to-content link, mobile-menu opener, slide arrows, main-navigation landmark, brand home aria (`{brand}`), close-search, voice-search, user-avatar alt, and per-user account title (`{name}`) all localized.
- **Icon tooltips translated**: theme toggle, search (Ctrl+K), wishlist, shopping bag.
- **Mini-cart popover translated**: preview badge, item/items count switch, quantity-and-color line (`{qty}` + `{color}`), subtotal, "View Bag" and "Checkout ➔" actions.
- **Search modal translated**: banner, keyboard help, listening placeholder and stop/search-by-voice titles, microphone-active indicator, recent searches, clear history, popular categories, matching-results count (`{count}`) and no-match message (`{query}`).
- **Dropdown directory label** (`{label}`) and **mobile drawer** (member-active, private access, sign-in/register, language) localized; store names, patron names and product-category chips intentionally left dynamic.

### Version 1.3.22 — PDP Community Components i18n

- **New `pdpComm` locale group (228 keys × 3 locales en/bn/ar)** covering four PDP community surfaces: ProductReviews, ProductQA, AtelierCoShopping and AtelierMadeToMeasure.
- **ProductReviews fully wired**: header/sidebar, rating distribution, search + media-only filter + sort dropdown, review form (labels, placeholders, VIP reward banner, media attachment, video link panel), review cards (verified badge, atelier response, helpful votes), lightbox preview (aria-labels/alt text) and 12 toast messages.
- **Locale-aware relative time & dates** in Reviews and Q&A: "just now / Xm / Xh / Xd" through `pdpComm` keys; dates >30 days render via `toLocaleDateString` with `bn-BD`/`ar-EG`/`en-US` locales.
- **ProductQA fully wired**: inquiry directory sidebar (with `{brand}` parameterized trust note), search + found-count, topic filter pills introduced as a display-only `topicLabels` lookup decoupled from the English-value `TOPIC_FILTERS` filter logic, inquiry form, Q&A stream badges (Atelier Official / Community), community answer form and 9 toast messages.
- **AtelierCoShopping fully wired**: AI stylist response templates (size/style/material/price/care/fallback) with `{title}`/`{items}`/`{currency}`/`{amount}` parameters, stylist welcome + arrival toast, realtime system messages (join/leave/encrypted room/timeout/socket failure), sender name resolution (member/friend/guest/host/system), shared-bag actions and sync toasts, room creation/join UI, typing indicators, chat placeholders and session controls.
- **AtelierMadeToMeasure fully wired**: SVG body-foot diagram labels (`t` prop), saved-profile loader, silhouette fit buttons, unit toggle, all 7 measurement field labels + guides, placeholders, active-target/guidelines panel, validated banner (+premium amount) and profile save actions. The internal `"Pending Specs"` sentinel remains untranslated by design (it participates in `ProductDetailClient` literal comparisons).
- Package bumped to **1.3.22**.

### Version 1.3.21 — PDP Sub-Component i18n

- **New `pdpMod` locale group (192 keys × 3 locales en/bn/ar)** covering all PDP sub-components: waitlist modal, share modal (native share text, WhatsApp/Twitter/email share links, QR download toasts), AR viewer (orbit tag, model alt, drag hint, QR/scan, android GLB / iOS USDZ downloads), BNPL/EMI modal, private consultation booking, AI sizing advisor, and store stock checker.
- **Ten PDP components wired to the translation system**: Waitlist, Share, AR, BNPL, Consultation, Sizing, StoreStock modals plus RecentlyViewed, BundleBuilder (tier labels, slot rows, price summary, max/duo discount banners, add-to-bag CTA) and MixAndMatch (tagline, kinetic heading, curations counter, stock badges, attribute/size options, unlock and applied-discount banners).
- **Locale-aware BNPL schedule dates**: instalment day names render via Intl (`bn-BD`/`ar-EG`/`en-US`); Klarna ordinal labels ("1st/2nd/3rd") are English-only with a clean `{n} ({date})` fallback in bn/ar.
- **Mix & Match config-default guard** (v1.3.8 pattern): admin-unset English defaults "Complete the Look" and the look quote now resolve through `pdpMod.mix.lookTitleDefault` / `lookQuoteDefault` instead of always rendering English.
- Attribute/size option labels ("Color: X", "Name: Value", "Size: X"), stock badges ("Stock: N", "Out of stock", "Fully Reserved", "Low Stock (N)", "In Stock (N)") and discount celebrate banners are fully parameterized across locales.

### Version 1.3.20 — PDP i18n

- **Fully translated product detail page (120 new `pdp.*` keys × 3 locales)**: the buy panel (SKUCopy "Click to copy / Copied!", "Top Rated", "Verified Reviews ({count})", "−{percent}% OFF" and "Save {amount}" badges, wishlist/share actions with "✓ Added to Bag", "Notify Me When Available" waitlist CTA), trust badges (English-match guard so admin-configured English defaults resolve to the locale), EMI/BNPL banner ("EMI from {currency}{amount}/mo", details links), live social proof ({count} customers viewing, joined/left deltas, "Live" realtime pulse, reserved pieces, batch reservations, "Claimed" demand progress), stock alerts ("Critical Stock", "Low Stock — Only X pieces left" with singular/plural + "Almost Sold Out" / "Selling Fast" flags).
- **Personalization translated**: gift wrap ("Silk Ribbon Gift Wrapping" desc, ribbon steps with locale ribbon names — Signature Gold / Crimson Red / Royal Navy / Emerald Green, printed card message step + placeholder + gift card preview with {brand}, gift note preview), monogramming (title, desc, all three steps, typography labels Serif/Script/Block/Mono, foil finishes 24k Gold/Silver/Rose Gold/Blind Deboss, initials fallback + placeholder) and the live preview modal.
- **Shipping estimator translated**: locale-aware weekday names (bn-BD/ar-EG/en-US via Intl), cutoff time, "Order within … for dispatch today/tomorrow/on {day}" countdown, "Estimated Arrival", zip checker placeholder + "Check Speed" button + zone/verified/default result toasts.
- **Gallery, related products and private services translated**: gallery title with {count} Views, hint, angle ARIA labels, 360° View / View in AR / 4K Ultra-HD / Magnified / Pinch-Zoom badges, lightbox header + close + angle alts, "Curated Recommendations" + "You May Also Like" carousel with scroll ARIA, and the {brand} Private Services block.
- **Sticky bar + key-meaning fix**: sticky add-to-bag now uses `product.added` for "✓ Added" and the waitlist/sold-out paths use the semantically correct `pdp.waitlistCta` / `pdp.soldOutCta` keys instead of reusing `product.out_of_stock`.

### Version 1.3.19 — Shop Page i18n

- **Fully translated shop page**: the "Elegance Curated" tagline, "The {brand} Shop" heading, the "Curated Category Showcase" hero (heading, description with {category} interpolation, "View All Categories"), the toolbar (Filters button, "Showing {shown} of {total} masterpieces", per-page selector, all six sort options — Featured Collection, Price: Low to High, Price: High to Low, Top Rated Only, Alphabetically (A-Z), Newest Arrivals — and grid/list view titles), the active filter chips ("Active Filters:" label, "{rating}★ & Up" chip, "Clear All"), the "Boutique Filters" sidebar titles, pagination ARIA labels ("Previous Page" / "Next Page"), and the "Apply Filters ({count} Results)" mobile-drawer CTA now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- **Translated filter sidebar and list view**: "Live Search" header + "Search products, SKUs..." placeholder, "Categories", "Price Range" with translated Min/Max labels, "Minimum Rating" with "& Up ({rating}.0+)", "Clear All Filters"; list-view rows now translate the "Save {percent}%" badge, "Add to wishlist" title, "Add to Bag" / "Added" quick-add labels; the empty state ("No Masterpieces Found" + description + "Reset Boutique Filters") is translated.
- **ProductCard extras**: wishlist button titles ("Add to Wishlist" / "Remove from Wishlist"), "Toggle Wishlist" aria, "Select {color}" variant aria, and the "✓ Added" confirmation now resolve per language.
- Locale dictionary integrity tests cover the new 40-key `shop.*` group and 5 new `product.*` keys across en/bn/ar.

### Version 1.3.18 — Footer i18n

- **Fully translated footer**: the brand description and copyright fallbacks, the default navigation columns ("Explore" / "Services") and their links (Our Story, Shop Collection, "{brand} Journal" with brand placeholder, My Member Account, Contact Support, FAQs & Support, Refund & Return Policy), the newsletter column (heading, copy, email label/placeholder, "Join" CTA and all four toasts — invalid email, welcome voucher granted with {code}/{discount} interpolation, subscription failure, connection error), the SSL payment strip aria/labels, the secure-gateway title ({name} interpolated), the legal links (Privacy Policy, Terms & Conditions, Refund & Return Policy), and all accessibility ARIA labels (footer, social channels, per-channel visit labels, per-column navigation labels, legal navigation) now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Admin-configured footer values (brand description, copyright, footerNavConfig) still take precedence; only the fallback paths are translated.
- **Translated trust strip defaults**: "Guaranteed Checkout", "Insured Delivery" and "Easy Returns" badges — labels and descriptions — resolve via an English-match guard, so admin-customized badges remain untouched while the seeded defaults translate.
- Locale dictionary integrity tests cover the new 38-key `footer.*` group across en/bn/ar.

### Version 1.3.17 — VIP Newsletter Section i18n

- **Fully translated VIP newsletter**: the "Unlock {discount} Off Your First Order" headline (discount value interpolated), the "{brand} VIP Privilege" badge, the description copy, the "Claim Discount" CTA, inline validation and all toasts (invalid email, welcome voucher granted, promo code copied, subscription/connection failures), the complete voucher grant card ("Your Exclusive Welcome Voucher", "Use Promo Code:", "Copy Code" / "Copied & Saved!", the discount grant note, "Shop Collection Now"), the email field labels/placeholder/aria, "Processing..." state, and the trust badges ("Instant Voucher", "Priority Drops", "100% Privacy Protected") now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Admin-configured newsletter copy (title/subtitle/description/CTA) still takes precedence; seeded English defaults and untouched placeholders are treated as unset (v1.3.8 guard pattern) so the locale dictionary can translate.
- Locale dictionary integrity tests cover the new `home.vipNewsletter.*` keys across en/bn/ar.

### Version 1.3.16 — FAQ Section i18n

- **Fully translated FAQ section**: the "Quick Answers & Support" header, the "Frequently Asked Questions" tagline, the loading state, the search placeholder, the "No matching questions found" empty state (query interpolated), the concierge callout ("Still have questions about our {brand} collections?" — brand placeholder resolved), and the "Chat with our concierge desk" link now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Section ARIA label, search behaviour (client-side question/answer matching over localized admin content), and the SEO FAQPage JSON-LD remain unchanged.
- Locale dictionary integrity tests cover the new `home.faq.*` keys across en/bn/ar.

### Version 1.3.15 — Journal Section i18n

- **Fully translated journal section**: the "The {brand} Journal" header and "{brand} Editorial" tagline (brand placeholder resolved), the "{count} min read" reading-time estimate, the "Recent" date fallback, the "Read Full Article" card CTA, and the "Explore All Journal Articles" archive link now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Post titles, excerpts (from v1.2.0), and card image alt text continue to resolve through the per-language DB content resolver (`localizeText`); dates keep the established en-US formatting used across the app.
- Locale dictionary integrity tests cover the new `home.journal.*` keys across en/bn/ar.

### Version 1.3.14 — Testimonials Section i18n

- **Fully translated testimonials section**: the "{brand} Stories & Testimonials" header (brand placeholder resolved), the "Verified Patron Feedback" tagline, the "Retrieving Patron Stories..." loading state, carousel ARIA labels ("Previous story", "Next story", slider track region), the "Verified Patron" badge and per-story fallback attribution, "Watch Video Story", the photo thumbnail tooltip, attachment image alts, and the media lightbox ("Close Lightbox", localized YouTube/Vimeo iframe titles) now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- The universal media renderer now receives the active translator so lightbox alts and embedded player titles translate with the rest of the section.
- Locale dictionary integrity tests cover the new `home.testimonials.*` keys across en/bn/ar.

### Version 1.3.13 — Instagram UGC Gallery Section i18n

- **Fully translated Instagram UGC gallery**: the "As Seen on Instagram" header, the "Tag @{brand} to be featured" tagline (brand placeholder resolved), the "Retrieving Instagram Gallery..." loading state, hover quick-add overlay ("Quick Add" / "Added", "View on Instagram", localized product label), and the complete shoppable-look modal (close ARIA, "{username} · {likes} likes", "{category} · Shoppable Look", localized product title & details excerpt, "Color:", "Select Size:", "Size: {size}", "Add to Bag • {amount}", localized "not available" state) now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- UGC product titles and details excerpts resolve through the per-language DB content resolver (`localizeText`); add-to-bag toasts reuse the established `home.trending.addedToast` / `home.dealOfDay.addedToast` keys.
- Locale dictionary integrity tests cover the new `home.ugc.*` keys across en/bn/ar.

### Version 1.1.0 — Per-Language Content System

- **Per-language DB content**: hero slides, products (title/details/care), and journal posts (title/excerpt) now store Bengali & Arabic overrides in a new `translations` Jsonb column; English base content remains the source of truth and the fallback.
- **Content Translations admin module**: new "Content Translations" tab for managing overrides per entity with language-specific text direction (RTL for Arabic), served through a new admin-guarded `PUT /api/admin/translations` endpoint with model/field whitelisting.

### Version 1.3.12 — New Collection Section i18n

- **Fully translated new collection section**: the header ("New Collection" / "Curated Selection"), "All Pieces" filter pill, "Curating next batch..." progressive-load spinner, the end-of-catalog counter ("Showing all {count} curated {category}"), and the "Explore Entire Boutique Collection" link now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Category pill names still display the raw category value (per-language category naming remains a future enhancement).
- Locale dictionary integrity tests cover the new `home.newCollection.*` keys across en/bn/ar.

### Version 1.3.11 — Lookbook Section i18n

- **Fully translated lookbook section**: the header ("The {brand} Lookbook" / "Curated Styling Editorials"), loading state, "Tagged Pieces: {count}", "Look {count}", "Inspect Outfit Set", scroll/nav ARIA labels, and the complete outfit-set modal (category curation line, "Included Pieces ({count})", "Customize color & size below:", "Out of Stock" / "{count} In Stock", "Size: {size}", "+ Add" / "Added" / "Unavailable", add-to-cart ARIA, "Complete Outfit Set Total:", stock warning, "Complete Set Unavailable", "Shop Complete Outfit Set ({count} Pieces • {amount})") plus all three toasts now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Lookbook product titles (links, image alt, ARIA, toasts) now resolve through the per-language DB content resolver (`localizeText`), matching ProductCard behaviour. The home layout no longer passes hard-coded English title/subtitle props, so the section now actually translates; explicit props and admin `lookbookTitle`/`lookbookSubtitle` (when set) still take precedence.
- Locale dictionary integrity tests cover the new `home.lookbook.*` keys across en/bn/ar.

### Version 1.3.10 — Bestsellers Section i18n

- **Fully translated bestsellers section**: the section title ("{brand} Bestsellers"), subtitle ("High Demand Selection"), "Explore All Bestsellers" / "Explore {category} Drops" link, "All Masterpieces" filter pill, and the ranking badges ("#{rank} Best Seller" / "#{rank} in {category}") now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Category filter pill names still display the raw category value (per-language category naming remains a future enhancement).
- Locale dictionary integrity tests cover the new `home.bestSellers.*` keys across en/bn/ar.

### Version 1.3.9 — Craftsmanship Video Banner i18n

- **Fully translated video banner section**: the title, subtitle, CTA label, section ARIA label, embedded-video title, and the mute/unmute toggle (title attribute + ARIA) now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Admin-configured craftsmanship text is honored only when it is genuinely custom — empty or English default values (from the admin seed and demo data) are treated as unset so the locale dictionaries apply, matching the section config fix in v1.3.8.
- Locale dictionary integrity tests cover the new `home.videoBanner.*` keys across en/bn/ar.

### Version 1.3.8 — Section Config i18n Fallback Fix

- **Fix**: the admin section config ("Trending Now" title/badge and equivalent Flash Sale / Deal of the Day fields) is seeded with English defaults and always saved to store settings, so the storefront `config || t(...)` fallbacks never reached the locale dictionaries and "Store Favorites" / "Trending Now" stayed in English. Empty or default-English config values are now treated as unset, letting the Bengali / Arabic translations apply, while genuine admin-custom text still takes precedence. Applied consistently to Trending Now (title + badge), Flash Sale (title + badge), and Deal of the Day (badge).

### Version 1.3.7 — Trending Now Section i18n

- **Fully translated trending now section**: the badge ("Store Favorites"), title ("Trending Now"), "−{count}% OFF" discount tag, "Quick View" overlay, "Selected Masterpiece" flag, quick-add button ("+ Bag" / "Added"), "View" link, wishlist ARIA labels, and the add-to-cart toast now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Trending product titles (heading, image alt, toast) now resolve through the per-language DB content resolver (`localizeText`), matching ProductCard behaviour; explicit section `title`/`subtitle` props and admin-configured `trendingTitle`/`trendingBadge` still take precedence.
- Locale dictionary integrity tests cover the new `home.trending.*` keys across en/bn/ar.

### Version 1.3.6 — Deal of the Day Section i18n

- **Fully translated deal of the day section**: the badge ("Deal of the Day"), fallback description, "−{count}% OFF" discount tag, "🎉 Instant Savings: {amount} ({count}% Off)" line, Color / Select Size labels, "Add to Bag" / "Added to Bag" / "Sold Out" / "Fully Reserved" / "Buy It Now" actions, stock status ("This Variant is Out of Stock", "Low Stock: Only {count} Left in {color}!", "In Stock ({count} Available)"), "Complimentary Insured Shipping", the add-to-cart toast, countdown unit labels (Days / Hours / Mins / Secs), and ARIA labels now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- The deal product's title and details now resolve through the per-language DB content resolver (`localizeText`), matching ProductCard behaviour; admin-configured `dealBadge` still takes precedence over the translated default.
- Locale dictionary integrity tests cover the new `home.dealOfDay.*` keys across en/bn/ar.

### Version 1.3.5 — Flash Sale Timer 8-Hour Rotation Fix

- **Fix**: the rotating countdown used `Math.ceil(hours / 8) * 8`, which resolved to a past slot during 00:00–00:59, 08:00–08:59 and 16:00–16:59, freezing the timer at `00:00:00` for up to a full hour. The next-slot computation now uses `Math.floor(hours / 8) * 8 + 8` (rolling over to the next day at 24:00), so the target is always strictly in the future.
- The countdown now resets seamlessly into a fresh 8-hour cycle at each slot boundary (08:00, 16:00, 00:00 local) and never displays zero. Admin-configured `endDate` still takes precedence while it remains in the future.

### Version 1.3.4 — Flash Sale i18n Key-Path Fix

- **Fix**: the 16 flash sale strings were stored under a top-level `flashSale` group in the locale dictionaries, while the section resolves `home.flashSale.*`, so every lookup missed and fell back to English. The group now lives under `home.flashSale` in en/bn/ar, making badge, title, description, countdown labels, claimed-stock labels, and ARIA strings translate correctly.

### Version 1.3.3 — Flash Sale Section i18n

- **Fully translated flash sale section**: the section title ("Flash Sale"), badge ("Limited Private Selection"), description, "{count} Items on Private Sale" counter, out-of-stock overlay ("Fully Reserved"), claimed-stock progress labels ("Limited Batch" / "Stock Depleted" / "{count}% Claimed"), countdown unit labels ("Days / Hours / Mins / Secs"), and all carousel ARIA labels now resolve in Bengali and Arabic from the locale dictionaries, with English fallbacks.
- Admin-configured flash sale title/badge text (`flashSaleConfig`) still takes precedence over the translated defaults; product cards inside the section were already per-language.
- Locale dictionary integrity tests cover the new `home.flashSale.*` keys across en/bn/ar.

### Version 1.3.2 — Homepage Categories Section i18n

- **Translated categories section**: the homepage categories header ("Curated Categories" / "বাংলা: নির্বাচিত ক্যাটাগরি" / "فئات مختارة") and its subtitle ("Lifestyle & Collections") now resolve from the locale dictionaries in Bengali and Arabic.
- Section chrome localized end-to-end: the "All Main Categories" pill, the "subs" count chip, card badges ("Sub-Categories" / "Main Collection" / "{name} Collection"), and card subtitles ("N Masterpieces") all translate per language with graceful English fallbacks.
- Locale dictionary integrity tests cover the new `home.*` keys across en/bn/ar.

### Version 1.3.1 — CI Modernization

- **Node 24 in CI**: runners upgraded from Node.js 20 to the current LTS (24), removing the "Node.js 20 is deprecated" annotations on every workflow run.
- **actions v5**: `actions/checkout` and `actions/setup-node` bumped to v5 (targeting the Node 24 action runtime).

### Version 1.3.0 — Full Product Translations

- **Complete product overrides**: per-language translations now cover the whole product presentation — Title, short description/summary (Details), Artisanal Care, the **Premium Specs layout blocks**, and **admin-defined Custom & Dynamic Tabs** (tab titles and their content).
- **Block- and tab-aware product editor**: the Content Translations admin tab now renders each product spec block as an individual editable field per language, and each custom tab with its own title + content inputs. Block order, tab order, and media URLs (images/videos) are frozen from the base product so layout never shifts between languages; only display text is translated.
- **Storefront rendering**: `/product/[id]` resolves the localized premium specs blocks and localized custom tabs from the LanguageContext on the client render path, with graceful fallback to English base content.
- New tested helpers in `lib/richBlockTranslations.ts`: `toRichBlocks`, `localizeRichDetailBlocks`, `toCustomTabs`, `localizeProductTabs`, `cloneBaseTabs`, `translateTabText` — full unit coverage for payload validation, per-language resolution, malformed-override fallback, and media freezing.
- Version bump to **1.3.0**, changelog entry added.

### Version 1.2.0 — Full Article Translations

- **Complete journal article overrides**: per-language translations now cover the whole article — Title, Short excerpt, Editorial layout blocks, and the Article body — not just the card text.
- **Block-aware article editor**: the Content Translations admin tab renders each editorial layout block (section titles, paragraphs, quotes, bullet lists) as an individual editable field per language. Block order, types, and media URLs (images/videos) are frozen from the base article so layout never shifts between languages; only display text is translated.
- **Plain-body support**: articles stored as a plain text body get a full-body textarea per language instead.
- **Storefront rendering**: `/blog/[id]` resolves the localized article content (body or serialized blocks) from the `maison_language` cookie, so cover-to-coverage reading is fully per-language with graceful fallback to English base content.
- Unit-tested block parse/serialize helpers (`lib/richBlockTranslations.ts`) covering payload validation, deep cloning, media freezing, and full-article round trips.
- Storefront resolution is language-aware everywhere the dictionaries already were: hero banner, product cards, product detail (title, specifications, care), and journal listings — on both client (LanguageContext) and server (cookie-based) render paths.
- Hardened infrastructure from our CI pipeline: TypeScript gate, Jest suite (unit + component + locale dictionary parity), and production build verification on every push and pull request.
- Security hardening: Content-Security-Policy enforced in production with `'unsafe-eval'` removed from `script-src` (kept in development only).

### Version 1.0.0 — Initial Official Release

- Initial release with Next.js 14 App Router, TypeScript, and Tailwind CSS.
- Native PostgreSQL Jsonb data layer with Prisma ORM.
- 360° Interactive Studio, Web-AR Viewer (USDZ/GLB), and simulated Digital Product Passport (demo of a provenance ledger, not a live blockchain).
- Supabase Realtime Co-Shopping Lounge with live chat and synchronized variant previews.
- Multi-method checkout: Stripe card payments (with EMI), plus manual payment methods (mobile banking with transaction-ID proof, bank wire, cash on delivery) confirmed by the store admin. PayPal and other gateways need their own integration.
- Full Admin Dashboard featuring 25+ real-time management modules.
- Multi-Language i18n support (English, Bengali, Arabic with RTL).
- Mandatory `ADMIN_EMAIL` / `ADMIN_PASSWORD` — no default admin credentials shipped.
- Hardened upload endpoint (type, size and folder restrictions, per-IP rate limiting) and admin-only order listing.

## 🛡️ License & Support

- **License:** Regular License (one End Product) or Extended License (multiple Client End Products). Full terms are in [`LICENSE-NOTE.md`](./LICENSE-NOTE.md). Reselling, redistributing the source code or running it as a multi-tenant "store builder" service is not allowed under either license.
- **Support:** 6 months from the date of purchase through the marketplace support desk or support.maisontheme@gmail.com. Customisation work and third-party service set-up are not included.
- **Updates:** Free updates through the marketplace where you purchased this item.
- **Demo media:** Demo photography and video are for preview only; replace them with your own licensed content before going live.
- **Third-party credits:** See Part B of [`LICENSE-NOTE.md`](./LICENSE-NOTE.md).
- Copyright © 2026 Md Al Amin Prodan Roni. All rights reserved.
