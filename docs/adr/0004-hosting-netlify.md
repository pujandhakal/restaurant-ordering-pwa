# 0004. Host on Netlify

- **Status:** Accepted
- **Date:** 2026-12-03

## Context

The brief requires a publicly accessible live URL. A PWA needs HTTPS, an SPA fallback rewrite, `no-cache` on
`index.html`/`ngsw.json`/`ngsw-worker.js`, and custom security headers (CSP, HSTS …).

## Decision

Deploy to **Netlify** from GitHub: production from `main`, and preview deploys for pull requests.
Configuration lives in `netlify.toml` (added in Phase 10).

## Consequences

- Free HTTPS, per-PR previews and file-based headers/redirects in the repository.
- Alternatives (Vercel, Firebase Hosting) remain viable. Only `netlify.toml` would need replacing.
- GitHub Pages was rejected because it cannot set custom response headers, such as CSP and cache control for the service worker.
