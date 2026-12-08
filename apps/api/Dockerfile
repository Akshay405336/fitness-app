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
COPY apps/api/package.json ./apps/api/
RUN pnpm install --frozen-lockfile --filter @fitness/api...

FROM deps AS builder
COPY packages/ ./packages/
COPY apps/api/ ./apps/api/
RUN pnpm --filter @fitness/contracts build
RUN pnpm --filter @fitness/api db:generate
RUN pnpm --filter @fitness/api build
RUN pnpm --filter @fitness/api --prod deploy /app/pruned-api

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nestjs && adduser --system --uid 1001 nestjs

COPY --from=builder --chown=nestjs:nestjs /app/pruned-api ./
COPY --from=builder --chown=nestjs:nestjs /app/apps/api/dist ./dist
COPY --from=builder --chown=nestjs:nestjs /app/apps/api/src/generated ./dist/generated
COPY --from=builder --chown=nestjs:nestjs /app/apps/api/prisma ./prisma
COPY --from=builder --chown=nestjs:nestjs /app/apps/api/prisma.config.ts ./prisma.config.ts

USER nestjs
EXPOSE 4000

CMD ["node", "dist/main.js"]
