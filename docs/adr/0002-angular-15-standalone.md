# 0002. Angular 15 with standalone components, on Node 18

- **Status:** Accepted
- **Date:** 2026-12-03

## Context

The assessment requires Angular 13, 14 or 15. Angular 15 is the newest of those. It has stable standalone APIs,
typed reactive forms, functional guards, `NgOptimizedImage` and `inject()`. Angular 15 supports Node
`^14.20 || ^16.13 || ^18.10` only.

## Decision

- Use **Angular 15.2.x** and bootstrap with `bootstrapApplication` and **standalone components**, with no `AppModule`.
- `provideServiceWorker()` does not exist in v15, so the service worker is registered through
  `importProvidersFrom(ServiceWorkerModule.register(...))`.
- Pin **Node 18.20.x** through `.nvmrc`, `package.json#engines` and `.npmrc` (`engine-strict=true`). CI reads `.nvmrc`.

## Consequences

- Standalone components remove NgModule boilerplate and make lazy loading per route simple. This also eases a future upgrade to Angular 16+.
- Angular 15 (LTS ended May 2024) and Node 18 (end of life April 2025) no longer receive security patches.
  Node 18 is a **build-time only** dependency, because the deliverable is static files.

## Accepted security risk

`npm audit` reports advisories in `@angular/*` that are fixed only in Angular 19+, which the brief does not allow.
Each was reviewed against how this app works:

| Advisory group                                    | Why it does not apply here                                                                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| SSR / hydration / `HttpTransferCache`             | Client-side rendering only. No SSR or hydration.                                                                                        |
| XSRF token leakage in `HttpClient`                | No backend, cookies or XSRF tokens.                                                                                                     |
| i18n XSS                                          | No `@angular/localize` and no untrusted translations.                                                                                   |
| Template / SVG / MathML sanitisation bypass (XSS) | All rendered data is static, bundled and same-origin. No user HTML is rendered. CSP `script-src 'self'` blocks inline script execution. |
| `formatDate` / `digitsInfo` DoS                   | Only fixed, developer-defined format strings are used.                                                                                  |
| Service worker credential/header handling         | No credentialed or cross-origin requests (`connect-src 'self'`).                                                                        |

These advisory IDs are allowlisted in `audit-ci.jsonc`. **Any new high or critical advisory still fails CI.**
The allowlist must be re-reviewed whenever dependencies change.
