# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@10.28.2 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/prettier-config/package.json ./packages/prettier-config/
COPY packages/contracts/package.json ./packages/contracts/
COPY apps/admin-web/package.json ./apps/admin-web/
RUN pnpm install --frozen-lockfile --filter @fitness/admin-web...

FROM deps AS builder
COPY packages/ ./packages/
COPY apps/admin-web/ ./apps/admin-web/

ARG NEXT_PUBLIC_APP_NAME="Fitness Platform"
ARG NEXT_PUBLIC_API_BASE_URL="http://localhost:4000/api/v1"
ENV NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL

RUN pnpm --filter @fitness/contracts build
RUN pnpm --filter @fitness/admin-web build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nextjs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nextjs /app/apps/admin-web/.next/standalone ./
COPY --from=builder --chown=nextjs:nextjs /app/apps/admin-web/.next/static ./apps/admin-web/.next/static
COPY --from=builder --chown=nextjs:nextjs /app/apps/admin-web/public ./apps/admin-web/public

USER nextjs
EXPOSE 3000

CMD ["node", "apps/admin-web/server.js"]
