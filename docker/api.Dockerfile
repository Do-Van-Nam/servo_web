# syntax=docker/dockerfile:1.7
# Multi-stage image for the NestJS API (and its BullMQ worker / migrator).
# Build from the repo root:  docker build -f docker/api.Dockerfile -t servo-api .

ARG NODE_VERSION=24-alpine
ARG PNPM_VERSION=12.26.0

FROM node:${NODE_VERSION} AS base
ARG PNPM_VERSION
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true
RUN npm install -g pnpm@${PNPM_VERSION} && apk add --no-cache libc6-compat
WORKDIR /repo

FROM base AS builder
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter @servo/api...
RUN pnpm --filter @servo/api db:generate \
 && pnpm turbo run build --filter=@servo/api \
 && pnpm --filter @servo/api deploy --legacy --prod /out/api \
 && cp -r apps/api/dist /out/api/dist \
 && cp -r apps/api/prisma /out/api/prisma

# One-off migration job: `docker run --rm servo-api-migrator` before rolling out a release.
FROM builder AS migrator
WORKDIR /repo/apps/api
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

FROM node:${NODE_VERSION} AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache libc6-compat tini
COPY --from=builder --chown=node:node /out/api ./
USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=5 \
  CMD wget -qO- http://127.0.0.1:4000/health/live || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
