# QA Report — Phase 9 Quality Gate

Date: 4 December 2026 · Build: production (`npm run build`), Angular 15.2, served by
`scripts/serve-dist.mjs`, the production server (Railway), with the real headers (`src/_headers`) and
Brotli compression.

## 1. Summary

| Area                         | Result                                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| Unit tests                   | ✅ 303 passing · 97.8 % statements · 93.7 % branches (thresholds: 80 % overall, 90 % per `domain/` file) |
| End-to-end tests             | ✅ 113 passing on 4 browser projects (2 skips by design: offline test runs in Chromium only)             |
| Accessibility (axe)          | ✅ 0 violations (WCAG 2.1 A/AA) on every page and state, in Chromium, WebKit and Firefox                 |
| Keyboard-only journey        | ✅ Chrome, Firefox, Edge                                                                                 |
| Responsive                   | ✅ 13 viewports from 320 px to 1920 px, portrait and landscape: no overflow, targets ≥ 44 px on touch    |
| Lighthouse a11y / BP / SEO   | ✅ 100 / 100 / 100 on every page measured                                                                |
| Lighthouse performance       | ⚠️ 74–93 (target 90: met on cart and orders, not on home, menu and item; see §4)                         |
| Security headers / CSP       | ✅ Strict CSP with Trusted Types, checked in CI and e2e                                                  |
| Dependency audit             | ✅ Only the reviewed Angular 15 advisories (ADR-0002)                                                    |
| Bug bash                     | ✅ 7 issues found and fixed (§6); no open P0/P1                                                          |
| Real devices, screen readers | ⚠️ Not done in this phase (§7)                                                                           |

## 2. Test environments

| Project (Playwright) | Engine             | Emulation                             | Runs in              |
| -------------------- | ------------------ | ------------------------------------- | -------------------- |
| `mobile-chrome`      | Chromium 149       | Pixel 7 (touch, 412 × 839, DPR 2.625) | CI, local            |
| `mobile-safari`      | WebKit 26.5        | iPhone 14 (touch, 390 × 664, DPR 3)   | CI, local            |
| `desktop-chrome`     | Chromium 149       | 1280 × 720                            | CI, local            |
| `desktop-firefox`    | Firefox 151        | 1280 × 720                            | CI, local            |
| `desktop-edge`       | Microsoft Edge 158 | 1280 × 720                            | local (`E2E_EDGE=1`) |

Every test fixes the browser clock at Thursday 12:00 (UTC), when the restaurant is open, so
opening hours and pickup slots do not depend on when the suite runs. Every test fails on any
console error, which includes Content-Security-Policy and Trusted Types violations.

## 3. Automated tests

### Unit (Jasmine + Karma, `npm run test:ci`)

303 specs. Domain logic (pricing, validation, opening hours, stores, storage guards) is covered
per file at ≥ 90 %.

### End-to-end (Playwright, `npm run e2e`, CI job `e2e`)

| Spec                 | What it proves                                                                                                                                | Projects                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `journey.spec.ts`    | The brief's 15 steps: home → category, search → item with quantity and note → cart (change, remove, undo) → checkout → confirmation → history | all four                     |
| `guards.spec.ts`     | Empty cart cannot check out; minimum order blocks checkout; unknown order, dish and page                                                      | all four                     |
| `pricing.spec.ts`    | Delivery adds $2.99, pickup does not; totals include 8 % tax; free delivery from $35                                                          | all four                     |
| `storage.spec.ts`    | Tampered LocalStorage: corrupt JSON, wrong shapes, unknown dishes, huge quantities, markup in notes                                           | all four                     |
| `security.spec.ts`   | Security headers on pages and SPA routes; an injected inline script does not run                                                              | all four                     |
| `a11y.spec.ts`       | axe on 7 routes plus filled cart, checkout with errors and confirmation                                                                       | all four                     |
| `offline.spec.ts`    | After one visit: reload with the network off, add to cart, place a pickup order; offline banner                                               | Chromium (DevTools protocol) |
| `keyboard.spec.ts`   | The whole journey with Tab, Shift+Tab, Enter and arrow keys; skip link; focus after navigation                                                | desktop Chrome, Firefox      |
| `responsive.spec.ts` | 6 pages × 13 viewports: no horizontal overflow; target sizes                                                                                  | desktop Chrome (resizes)     |

## 4. Performance

Lighthouse 12.8 mobile preset (simulated slow 4G, 4× CPU slowdown), median of 3 runs, production
build on a local server with Brotli:

| Page               | Phase 7 | Now    | FCP   | LCP   | TBT    | CLS |
| ------------------ | ------- | ------ | ----- | ----- | ------ | --- |
| `/` home           | 66      | **86** | 1.6 s | 3.7 s | 167 ms | 0   |
| `/menu`            | 67      | **74** | 1.8 s | 5.6 s | 227 ms | 0   |
| `/menu/margherita` | —       | **84** | 1.6 s | 3.3 s | 334 ms | 0   |
| `/cart`            | 71      | **93** | 1.6 s | 2.5 s | 209 ms | 0   |
| `/orders`          | —       | **92** | 1.6 s | 2.7 s | 218 ms | 0   |

Unthrottled in desktop Chrome, LCP is under 1 s on every page (home 0.87 s, menu 0.78 s, cart 0.63 s).

**What changed in this phase**

- `main` bundle 420 kB → 309 kB (84 kB Brotli): PrimeNG Toast and ConfirmDialog replaced by a small
  toast host and a native `<dialog>`, which removed `@angular/animations` from the bundle.
- Lazy routes are preloaded when the browser is idle, not during start-up.
- Bootstrap waits for the first frame, so the loading screen paints at once.
- One chunk per feature (pages imported statically by each feature's routes).
- The LCP image is preloaded for `/` and `/menu` (`npm run lcp:check` keeps the paths in sync).
- No entrance animation on the first page (it delayed the LCP paint).

**Why home and menu stay below 90.** The content is rendered by JavaScript. On the simulated
4× slower CPU, starting Angular takes about 2–3 s after the scripts arrive, and the LCP element
(hero image, first dish) can only paint after that. Things that were tried and measured, but not
kept because they did not move the simulated LCP: rendering the menu in two passes, and putting
the home page in the main bundle. The remaining lever is **prerendering** `/` and `/menu` to static
HTML at build time (Angular Universal prerender), so the first paint does not wait for
JavaScript. That needs server-safe code (no direct `window`/`localStorage` at start-up), so it is
left as future work rather than rushed into this phase.

## 5. Accessibility, responsive and security details

**Accessibility.** axe-core 4.13 (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`): 0 violations.
Keyboard: skip link, visible focus, logical order, arrow keys in radio groups, Enter on every
control, focus moved to `main` after navigation, focus kept on the page after removing a cart line.
Colour contrast is part of the axe scan. Touch targets on a phone (Pixel 7): every control ≥ 44 px.

**Responsive.** Viewports: 320×640, 360×780, 390×844, 414×896, 768×1024, 820×1180, 1024×768,
1280×800, 1440×900, 1920×1080, and landscape 667×375, 844×390, 1180×820. Pages: home, menu, item,
cart (with long note), checkout, orders.

**Security.**

- Headers (`src/_headers`; applied by the production server, by `npm run serve:prod` and in e2e):
  - `Content-Security-Policy`: `default-src 'self'`, `script-src 'self'` plus the hash of the one
    inline script, no `unsafe-inline` or `unsafe-eval` for scripts, `object-src 'none'`, `base-uri
'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `require-trusted-types-for 'script'`.
    `style-src` allows inline styles, because Angular and PrimeNG set them.
  - Also `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
    `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`.
- Trusted Types: Angular's own policies, plus a `default` policy that accepts only the service
  worker URL (Angular 15 registers it with a plain string).
- `npm run csp:check` (CI, after the build) fails if an inline script is not hashed or an inline
  event handler appears.
- `npm audit --omit=dev`: 14 high and 8 moderate advisories, all in `@angular/*` 15 with fixes only
  in later majors. The CI gate fails on any new high or critical advisory. The 14 high ones are
  reviewed in ADR-0002 (SSR, hydration, i18n, XSRF and template-sanitisation issues that need
  features or data this static, same-origin app does not have). The moderate ones are the same
  kinds of issue, and the CSP plus Trusted Types limit the XSS ones further.
- No `bypassSecurityTrust*` and no `innerHTML` bindings in the code base.
- LocalStorage is treated as untrusted input: every value is checked against a schema, cart prices
  always come from the menu, and stored carts get the same limits as carts built in the app.

## 6. Bug bash: issues found and fixed

| #   | Severity | Issue                                                                                               | Fix                                                                                         |
| --- | -------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | P1       | Item page scrolled sideways at 320 px: the sticky "Add to cart" bar was 20 px too wide              | Grid columns `minmax(0, 1fr)`; below 360 px the button label may wrap (new `xs` breakpoint) |
| 2   | P1       | Menu scrolled sideways at 320 px once a dish was in the cart (card with quantity stepper)           | Card footer wraps; smaller card image below 360 px                                          |
| 3   | P1       | Arrow keys did not change Delivery/Pickup or the pickup time in Firefox: the radios had no `name`   | Radios named after their form control; unit test                                            |
| 4   | P2       | A cart edited in LocalStorage kept a quantity of 1,000,000, duplicate lines and 500-character notes | Stored carts are normalised on load and on cross-tab sync; unit and e2e tests               |
| 5   | P2       | Item page category link and checkout "Edit cart" link were 21 px tall                               | 44 px touch targets                                                                         |
| 6   | P1       | With the new CSP, Trusted Types blocked service worker registration (no offline support)            | Narrow `default` policy; it can never stop the app from starting                            |
| 7   | P1       | Critical-CSS inlining added an inline `onload` handler that the CSP blocks (page left unstyled)     | Inlining turned off (no measurable cost); `csp:check` guards it                             |

## 7. Not covered (manual checks still to do)

- **Real devices:** Android Chrome and iOS Safari, including the installed PWA. The tests use
  emulation (Chromium and WebKit with phone viewports and touch). To do on the live URL (Phase 10).
- **Screen readers:** NVDA, VoiceOver, TalkBack. Structure, names and live regions are checked by
  axe and unit tests, but nobody has listened to the journey yet.
- **Real Safari** (macOS/iOS). WebKit is the same engine, but not the same browser.
- **securityheaders.com grade and Lighthouse on the live Railway deploy** (Phase 10).

## 8. Known minor issues

- **Firefox downloads the menu data twice on a cold start.** `index.html` preloads the three JSON files
  with `<link rel="preload" as="fetch">`. Chrome reuses these responses for Angular's `HttpClient`
  requests (XMLHttpRequest); Firefox does not, and logs a "preload not used" warning. The cost is
  about 4 kB. Angular 15 has no `fetch` backend for `HttpClient` (added in Angular 16.1), which would
  let Firefox reuse the preloads.
- **Rare e2e stalls in Firefox when run locally with every core busy** (a `page.evaluate` call that
  does not return). Not seen in CI. Tests get one retry, and Playwright reports such a test as
  "flaky".

## 9. How to reproduce

```bash
npm ci
npx playwright install chromium firefox webkit   # once
npm run verify                                    # format, checks, lint, unit tests, build, CSP check
npm run e2e                                       # all browser projects
E2E_EDGE=1 npx playwright test --project=desktop-edge
npm run serve:prod                                # then Lighthouse against http://127.0.0.1:8080
```
