# syntax=docker/dockerfile:1

# ── Stage 1: build the frontend ──────────────────────────────
FROM node:22.22-alpine3.24 AS web
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build

# ── Stage 2: production dependencies only ────────────────────
FROM node:22.22-alpine3.24 AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# ── Stage 3: minimal runtime ─────────────────────────────────
FROM node:22.22-alpine3.24 AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080

# Bring the base image OS packages (openssl, musl, zlib, ...) up to the latest
# patch level so freshly disclosed fixes are picked up between base-image
# publishes.
RUN apk --no-cache upgrade

# Non-root user (least privilege).
RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nodejs -G nodejs

# The runtime only executes `node`; drop npm/npx/corepack to shrink the image
# and remove npm's bundled dependency tree from the attack surface (it ships
# its own copies of packages such as tar, cross-spawn and pacote).
RUN rm -rf \
    /usr/local/lib/node_modules/npm \
    /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm \
    /usr/local/bin/npx \
    /usr/local/bin/corepack

COPY --from=deps  /app/node_modules ./node_modules
COPY package.json ./
COPY src/app ./src/app
COPY api ./api
COPY --from=web /app/dist ./dist

USER nodejs
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health >/dev/null 2>&1 || exit 1

CMD ["node", "src/app/index.js"]
