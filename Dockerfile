# Dockerfile — production image for the MAISON Next.js app.
# Multi-stage: deps (install) → builder (compile) → runner (slim runtime).
# Prisma needs openssl; Debian slim ships without it, so it is installed
# explicitly in every stage that runs the Prisma engine.

# ─── Stage 1: dependencies ───────────────────────────────────────────────────
# Installs the exact dependency tree from package-lock.json and generates the
# Prisma client, which the build step and the runtime both require.
FROM node:20-slim AS deps
RUN apt-get update -qq && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci
RUN npx prisma generate

# ─── Stage 2: builder ────────────────────────────────────────────────────────
# Compiles the production bundle. No real credentials are needed here: the
# build only requires placeholder-safe env values, which scripts/safe-build.js
# handles by design.
FROM node:20-slim AS builder
RUN apt-get update -qq && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ─── Stage 3: runner ─────────────────────────────────────────────────────────
# Minimal runtime: app code, compiled bundle, full node_modules (needed for
# `next start`, Sharp and Prisma) and the SQL files for manual seeding.
FROM node:20-slim AS runner
RUN apt-get update -qq && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Run as the non-root "node" user that ships with the base image.
RUN chown -R node:node /app

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node prisma ./prisma
COPY --chown=node:node public ./public
COPY --chown=node:node locales ./locales
COPY --chown=node:node scripts ./scripts
COPY --chown=node:node next.config.js ./

USER node
EXPOSE 3000

CMD ["npm", "start"]
