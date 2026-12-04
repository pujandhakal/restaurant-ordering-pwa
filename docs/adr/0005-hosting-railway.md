# 0005. Host on Railway

- **Status:** Accepted (supersedes [0004](0004-hosting-netlify.md))
- **Date:** 2026-12-04

## Context

The owner chose Railway for hosting. Railway runs containers rather than hosting static files, so
the app needs a small web server. The requirements from ADR-0004 still apply: HTTPS, deep links that
return the app (SPA fallback), `no-cache` on `index.html`, `ngsw.json` and `ngsw-worker.js`, and the
security headers (CSP, HSTS …).

## Decision

- **Image:** a two-stage [`Dockerfile`](../../Dockerfile). The first stage runs `npm ci` and
  `npm run build` on Node 18.20.8 (the newest Node that Angular 15 supports), then `npm run csp:check`.
  The second stage is `node:18.20.8-alpine` with only the build and
  [`scripts/serve-dist.mjs`](../../scripts/serve-dist.mjs): no npm packages at run time, and it runs
  as the unprivileged `node` user.
- **Server** (`serve-dist.mjs`, Node built-ins only): headers from `src/_headers` (kept in Netlify's
  simple text format); SPA fallback for paths without a file extension, 404 for missing files;
  Brotli/gzip; ETags with 304; files with a content hash in their name cached for a year
  (`immutable`), everything else `no-cache`; GET and HEAD only; graceful shutdown on `SIGTERM`.
  The same server runs `npm run serve:prod` and the e2e tests, so production behaviour is tested
  in CI.
- **Railway settings** in [`railway.json`](../../railway.json): Dockerfile builder, health check on `/`,
  restart on failure. Railway provides `PORT` and HTTPS.
- **Deploys:** Railway deploys `main` from GitHub. Turn on **"Wait for CI"** in the service settings
  so a deploy starts only after the GitHub Actions checks (unit, build, e2e) pass. Pull-request
  environments can be turned on in the project settings for previews.

## Consequences

- One server for production, local testing and e2e: what CI tests is what users get.
- Railway's free trial and usage-based plans apply; the image is small (Node Alpine + about 2 MB of app).
- The server is ours to maintain (about 200 lines). A CDN is not included; for this app's size
  that is acceptable, and Railway can sit behind one later.
- Moving to another container host (Fly.io, Render, Cloud Run) needs no code changes: the
  Dockerfile is standard. Moving back to static hosting needs only the headers file, which is
  already in Netlify's format.
