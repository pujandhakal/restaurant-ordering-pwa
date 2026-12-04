# 0004. Host on Netlify

- **Status:** Superseded by [0005](0005-hosting-railway.md) (the owner chose Railway)
- **Date:** 2026-12-03

## Context

The brief requires a publicly accessible live URL. A PWA needs HTTPS, an SPA fallback rewrite, `no-cache` on
`index.html`/`ngsw.json`/`ngsw-worker.js`, and custom security headers (CSP, HSTS …).

## Decision

Deploy to **Netlify** from GitHub: production from `main`, and preview deploys for pull requests.
Netlify builds the site itself (`netlify.toml`: `npm run build` on Node 18.20.8). Response headers and
the SPA fallback ship with the build as `src/_headers` and `src/_redirects`, so the same files are
applied locally by `npm run serve:prod` and by the e2e tests (added in Phase 9).

Netlify's default `Cache-Control: public, max-age=0, must-revalidate` (revalidated with ETags) is kept
for every file, including `index.html`, `ngsw.json` and `ngsw-worker.js`. Repeat visits are served by
the service worker, so long-lived caching of hashed files would add little.

## Consequences

- Free HTTPS, per-PR previews and file-based headers/redirects in the repository.
- Netlify builds independently of GitHub Actions. `main` only changes through commits that pass CI
  locally (`npm run verify`) and are then checked again in CI with the e2e tests. A failed CI run
  after a deploy is fixed forward or rolled back in the Netlify UI (one click).
- Alternatives (Vercel, Firebase Hosting) remain viable. Only `netlify.toml` would need replacing.
- GitHub Pages was rejected because it cannot set custom response headers, such as CSP and cache control for the service worker.
