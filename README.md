# Ember & Thyme: Restaurant Online Ordering PWA

[![CI](https://github.com/pujandhakal/restaurant-ordering-pwa/actions/workflows/ci.yml/badge.svg)](https://github.com/pujandhakal/restaurant-ordering-pwa/actions/workflows/ci.yml)

A modern, **mobile-first** restaurant ordering Progressive Web App built with **Angular 15** and **PrimeNG**.
Customers can browse the menu, search dishes, manage a cart, choose delivery or pickup, and place an order.
No backend is needed: data comes from mock JSON and state persists in LocalStorage.

> **Live demo:** <https://restaurant-ordering-pwa.up.railway.app>

"Ember & Thyme" is a fictional restaurant used for demonstration.

<p align="center">
  <img src="docs/screenshots/mobile-home.jpg" alt="Home page on a phone: illustrated headline, opening status, search, categories and popular dishes" width="200" />
  <img src="docs/screenshots/mobile-menu.jpg" alt="Menu on a phone: category filter with food photos and dish cards in each dish's colour" width="200" />
  <img src="docs/screenshots/mobile-item.jpg" alt="Dish page on a phone: photo on a plate with drawings of its ingredients, price, calories and delivery time" width="200" />
  <img src="docs/screenshots/mobile-confirmation.jpg" alt="Order confirmation: order number, arrival time and details" width="200" />
</p>
<p align="center">
  <img src="docs/screenshots/desktop-menu.jpg" alt="Menu on a desktop screen: four-column grid of dishes" width="820" />
</p>

---

## Features

The whole user journey from the brief (15 steps), on phones first and on every screen size:

- **Home:** an illustrated, gently animated headline, search, categories, popular dishes, "New on the menu" and an install card.
  Phones show live opening status with the delivery time and fee, and a restaurant info page (hours, address, call button) one tap
  away; desktops show the details on the page.
- **Menu:** category filter with food photos, debounced search over names, descriptions, tags and categories (matches highlighted),
  filters kept in the URL (shareable, back button works), dietary badges and a sold-out state. On phones, search opens from the app
  bar.
- **Dish pages:** the photo on a stage in the dish's own colour, illustrated main ingredients, calories and delivery time, quantity
  and a note for the kitchen.
- **Cart:** quantity steppers, remove with **Undo**, order summary (subtotal, 8 % tax, delivery fee, free
  delivery from $35), minimum order, persisted in LocalStorage and synced across tabs.
- **Checkout:** step by step, one page each (details, delivery or pickup, payment, review); typed reactive form with inline validation, **Delivery or Pickup** (ASAP or a scheduled
  slot), cash on delivery / pay at pickup, draft saved on reload, double-submit protection.
- **Confirmation:** order number with copy, arrival window, full summary, **order history** and "order again".
- **App-like on phones:** fixed, frosted app bar with the screen name, floating bottom navigation, and a food pattern behind every
  page that stays still while scrolling.
- **PWA:** installable (maskable icons, screenshots, shortcuts), works **offline** after the first visit,
  including placing an order; update prompt; iOS "Add to Home Screen" help.
- **Accessible:** WCAG 2.1 AA (axe: 0 violations), full keyboard journey, skip link, focus management,
  live announcements, 44 px touch targets, reduced-motion support.
- **Secure by default:** strict Content-Security-Policy with Trusted Types, security headers, every stored
  value validated, prices always taken from the menu (never from storage).

## Screenshots

| Cart                                      | Checkout                                          |
| ----------------------------------------- | ------------------------------------------------- |
| ![Cart](docs/screenshots/mobile-cart.jpg) | ![Checkout](docs/screenshots/mobile-checkout.jpg) |

Desktop: [home](docs/screenshots/desktop-home.jpg) · [menu](docs/screenshots/desktop-menu.jpg) ·
[dish](docs/screenshots/desktop-item.jpg). The food photos are licensed third-party works (see [Image credits](docs/IMAGE_CREDITS.md)).

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    direction LR
    F["features/<br/>home · menu · cart · checkout · order-confirmation<br/>(lazy routes, OnPush pages)"]
    S["shared/<br/>stateless UI: cards, steppers, dialogs, pipes"]
    D["domain/<br/>models · pricing · validation<br/>RxJS stores: Menu, Cart, Order"]
    C["core/<br/>shell · storage · notifications · PWA services"]
    F --> S
    F --> D
    F --> C
    D --> C
  end
  D -- HttpClient --> J[("assets/data/*.json<br/>mock catalogue")]
  C -- validated read/write --> L[("LocalStorage<br/>cart · orders · draft")]
  SW["Angular service worker"] -. caches app shell and data .-> J
```

- **Layers** (enforced by ESLint): `features` may use `shared`, `domain` and `core`; features never import
  each other; `shared` holds no state.
- **State:** small RxJS stores (`BehaviorSubject` + selectors) instead of NgRx (ADR-0003). Money is integer
  minor units; prices are always recalculated from the catalogue.
- **Routing:** each feature is one lazy chunk, preloaded when the browser is idle; guards for an empty cart
  and unknown orders.

### Key decisions and trade-offs

| Decision                                             | Why                                                                                          | Trade-off                                                                                                                                  |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Angular 15 + standalone components (ADR-0002)        | Required by the brief (Angular 13–15); standalone APIs keep features self-contained          | Node 18 only; Angular 15 advisories with no 15.x fix are reviewed and allowlisted                                                          |
| PrimeNG for form controls, native elements elsewhere | PrimeNG theming for inputs and buttons; native `<dialog>` and a small toast host are lighter | Toast and dialog are maintained in this repo                                                                                               |
| RxJS stores over NgRx (ADR-0003)                     | Three small stores do not need actions, reducers and effects                                 | Fewer dev tools                                                                                                                            |
| Mock JSON + LocalStorage                             | No backend in scope; a `MenuRepository` interface makes a real API a drop-in change          | Orders exist only in the browser that placed them                                                                                          |
| Client-side rendering                                | Simple static hosting; the whole app works offline                                           | Lighthouse performance 86 (home) and 74 (menu) on a slow phone profile, measured before the latest redesign; prerendering is the next step |
| Railway + a small Node server (ADR-0005)             | Chosen host; one server for production, local runs and e2e tests                             | The server (about 200 lines) is maintained in this repo; no CDN                                                                            |

### Future work

Prerender `/` and `/menu` (Angular Universal) for a faster first paint · a CDN in front of Railway · a real ordering API and payment ·
item options (sizes, add-ons) · accounts and order tracking · dark mode · i18n.

## Testing and quality

- **Unit:** 357 Jasmine specs, 97.7 % statement coverage (CI enforces 80 % overall and 90 % per `domain/` file).
- **End-to-end:** Playwright on Pixel 7 (Chromium), iPhone 14 (WebKit), desktop Chrome and Firefox: the
  15-step journey, guards, delivery vs pickup totals, LocalStorage tampering, security headers, axe on every
  page, a keyboard-only run, 13 viewports from 320 px to 1920 px, and an offline order.
- **CI** (GitHub Actions): format, generated-file checks, lint, unit tests with coverage, production build
  with bundle budgets, CSP check, dependency audit, then the e2e suite against the built artifact.
- Full results, Lighthouse numbers and known limitations: [QA report](docs/QA_REPORT.md).

## Deployment

The app runs on [Railway](https://railway.com) from the [`Dockerfile`](Dockerfile) (ADR-0005):

1. **Build stage:** `npm ci`, `npm run build` and `npm run csp:check` on Node 18.20.8.
2. **Run stage:** Node 18 Alpine with only the build and [`scripts/serve-dist.mjs`](scripts/serve-dist.mjs), a
   small server (Node built-ins only) that applies [`src/_headers`](src/_headers), serves deep links,
   compresses responses, and caches hashed files for a year.

[`railway.json`](railway.json) selects the Dockerfile and a health check on `/`; Railway sets `PORT` and
provides HTTPS.

The live site is <https://restaurant-ordering-pwa.up.railway.app>. To deploy the current folder with the
[Railway CLI](https://docs.railway.com/guides/cli):

```bash
railway login
railway link     # once: choose the project and the "web" service
railway up
```

To deploy every push instead, connect this repository in the service settings and turn on **Wait for CI**, so
`main` goes live only after the GitHub Actions checks pass.

To run the production build locally exactly as in production: `npm run build && npm run serve:prod`.

## Tech Stack

| Concern   | Choice                                                               |
| --------- | -------------------------------------------------------------------- |
| Framework | Angular 15.2 (standalone components, strict mode)                    |
| UI        | PrimeNG 15.4 + PrimeIcons 6, custom SCSS design tokens               |
| State     | RxJS stores (`BehaviorSubject` + selectors)                          |
| PWA       | `@angular/service-worker`, Web App Manifest                          |
| Testing   | Jasmine + Karma (unit), Playwright + axe-core (e2e, accessibility)   |
| Quality   | ESLint (`@angular-eslint`), Prettier, Husky, lint-staged, commitlint |
| CI        | GitHub Actions                                                       |

## Prerequisites

- **Node.js 18.20.x.** Angular 15 does **not** support Node ≥ 20. The version is pinned in [`.nvmrc`](.nvmrc), and `engine-strict` blocks installs on other versions.
- npm ≥ 9

Using [fnm](https://github.com/Schniz/fnm) (or nvm):

```bash
fnm install      # reads .nvmrc
fnm use
```

## Getting Started

```bash
npm ci           # install exact locked dependencies
npm start        # dev server at http://localhost:4200
```

## Scripts

| Script               | Purpose                                                                          |
| -------------------- | -------------------------------------------------------------------------------- |
| `npm start`          | Dev server with live reload                                                      |
| `npm run build`      | Production build (with service worker and bundle budgets) → `dist/`              |
| `npm run serve:prod` | Serve the production build at `http://127.0.0.1:8080` with the production server |
| `npm test`           | Unit tests in watch mode                                                         |
| `npm run test:ci`    | Headless unit tests with coverage thresholds                                     |
| `npm run e2e`        | Playwright tests against the production build (run `npm run build` first)        |
| `npm run e2e:report` | Open the last Playwright HTML report                                             |
| `npm run lint`       | ESLint (TS + templates, layer-boundary rules, e2e tests)                         |
| `npm run format`     | Format all files with Prettier                                                   |
| `npm run audit:ci`   | Production dependency audit (fails on new high/critical advisories)              |
| `npm run csp:check`  | Built `index.html` matches the Content-Security-Policy in `src/_headers`         |
| `npm run lcp:check`  | LCP image preloads in `index.html` match the menu data                           |
| `npm run verify`     | Everything the CI `verify` job runs: format, checks, lint, unit tests, build     |

Before the first `npm run e2e`, install the browsers once: `npx playwright install chromium firefox webkit`.

## Project Structure

```
src/app/
├── core/       # app-wide singletons: config, storage, logging, error handling, PWA, layout shell
├── domain/     # business logic: models, repositories, RxJS stores, pricing
├── shared/     # reusable stateless UI: components, pipes, directives, validators
└── features/   # lazy-loaded routes: home, menu, cart, checkout, order-confirmation
```

Dependency rules (`features → shared/domain/core`, never feature → feature) are enforced by ESLint.
See [`docs/engineering_requirement.md`](docs/engineering_requirement.md) for the full standards.

## Documentation

- [Roadmap](docs/ROADMAP.md): phases, requirement traceability, risks
- [Engineering requirements](docs/engineering_requirement.md): architecture, coding, security and testing standards
- [QA report](docs/QA_REPORT.md): test results, audits, known limitations
- [Architecture Decision Records](docs/adr/README.md)
- [Image credits](docs/IMAGE_CREDITS.md): source, author and licence of every food photo

## Contributing

Use trunk-based development with short-lived branches and [Conventional Commits](https://www.conventionalcommits.org/),
which are enforced by commitlint. Pre-commit hooks run ESLint and Prettier on staged files.

## License

[MIT](LICENSE) for the code. Food photos are third-party works under their own licences (CC0 or CC BY); see
[Image credits](docs/IMAGE_CREDITS.md).
