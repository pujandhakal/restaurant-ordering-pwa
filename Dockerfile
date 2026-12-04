# Production image for Railway (docs/adr/0005-hosting-railway.md).
# Stage 1 builds the app on Node 18 (Angular 15 supports nothing newer).
# Stage 2 serves the static build with scripts/serve-dist.mjs (Node built-ins only, no npm packages).

FROM node:18.20.8-bookworm-slim AS build
WORKDIR /app
# No git hooks and no Playwright browsers in the image.
ENV HUSKY=0 \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 \
    NG_CLI_ANALYTICS=false
COPY package.json package-lock.json .npmrc .nvmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm run csp:check

FROM node:18.20.8-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    DIST_DIR=/app/dist
COPY --from=build /app/dist/restaurant-ordering-pwa ./dist
COPY scripts/serve-dist.mjs ./serve-dist.mjs
USER node
EXPOSE 8080
CMD ["node", "serve-dist.mjs"]
