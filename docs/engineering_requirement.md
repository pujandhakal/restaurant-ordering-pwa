# Engineering Requirements & Standards

> **Applies to:** every line of code, config and documentation in this repository.
> **Keywords:** **MUST** / **MUST NOT** are hard rules, and PRs that break them are not merged. **SHOULD** / **SHOULD NOT** are strong
> defaults, and departing from one needs a justification in the PR description. **MAY** is optional.
> **Companion:** [`ROADMAP.md`](./ROADMAP.md)

---

## Table of Contents

1. [Purpose & Principles](#1-purpose--principles)
2. [Technology Baseline](#2-technology-baseline)
3. [Architecture Rules](#3-architecture-rules)
4. [Folder Structure & Module Boundaries](#4-folder-structure--module-boundaries)
5. [TypeScript Standards](#5-typescript-standards)
6. [Angular Standards](#6-angular-standards)
7. [State Management](#7-state-management)
8. [Styling & Mobile-First UI](#8-styling--mobile-first-ui)
9. [Accessibility](#9-accessibility)
10. [Performance](#10-performance)
11. [Security](#11-security)
12. [PWA](#12-pwa)
13. [Error Handling & Logging](#13-error-handling--logging)
14. [Testing](#14-testing)
15. [Code Style, Linting & Naming](#15-code-style-linting--naming)
16. [Git Workflow & Code Review](#16-git-workflow--code-review)
17. [Documentation](#17-documentation)
18. [Definition of Done](#18-definition-of-done)

---

## 1. Purpose & Principles

The application is a production-grade, mobile-first restaurant ordering PWA. These standards keep the code
**readable, testable, secure and easy to extend**. Examples of later changes include swapping mock JSON for a real API, or adding a feature
without touching existing ones.

Guiding principles:

| Principle                       | What it means here                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Single Responsibility (S)**   | One reason to change per class/component/function. Pages orchestrate; presentational components render; services hold logic.          |
| **Open/Closed (O)**             | Extend through composition, inputs and injection tokens rather than by editing shared code for one feature.                           |
| **Liskov (L)**                  | Implementations of an abstraction (e.g. `MenuRepository`) are fully interchangeable.                                                  |
| **Interface Segregation (I)**   | Small, focused interfaces and component APIs. No "god" services.                                                                      |
| **Dependency Inversion (D)**    | Features depend on abstractions (abstract classes / `InjectionToken`s), never on concrete data sources.                               |
| **DRY / KISS / YAGNI**          | Extract duplication on the third occurrence. Prefer the simplest design that meets the requirement. Don't build speculative features. |
| **Separation of concerns**      | UI ↔ state ↔ domain logic ↔ infrastructure are separate layers (§3).                                                               |
| **Unidirectional data flow**    | State flows down (inputs / observables) and events flow up (outputs / store methods).                                                 |
| **Immutability**                | State is never mutated in place. Every update produces a new object.                                                                  |
| **Fail safe, fail loud in dev** | Recover gracefully for users. Log clearly for developers.                                                                             |

---

## 2. Technology Baseline

| Item            | Requirement                                                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Node.js         | **MUST** be `18.20.x` (Angular 15 does not support Node ≥ 20). Pinned in `.nvmrc` and `package.json#engines`.                      |
| Package manager | **MUST** use `npm` with a committed `package-lock.json`. CI **MUST** use `npm ci`.                                                 |
| Angular         | `15.2.x`, all `@angular/*` packages on the **same** version.                                                                       |
| PrimeNG         | `15.4.x`, PrimeIcons `6.0.x`. PrimeFlex is **not** used, because of its bundle size (ROADMAP §2).                                  |
| TypeScript      | `~4.9.5`, `strict: true`.                                                                                                          |
| Dependencies    | Versions **MUST** be pinned (exact or `~`). New runtime dependencies **MUST** be justified in the PR (size, maintenance, licence). |
| Browser support | Last 2 versions of Chrome, Edge, Firefox, Safari; iOS Safari ≥ 15; Android Chrome ≥ 100.                                           |

---

## 3. Architecture Rules

### 3.1 Layers

| Layer       | Responsibility                                                                                                             | May import from                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `core/`     | App-wide singletons & infrastructure: config, storage, logging, error handling, PWA/network services, layout shell, guards | `@env`, Angular/3rd-party (never `domain/`)   |
| `domain/`   | Business models, repositories (data access), stores (state), pure business logic (pricing, order rules)                    | `core/`                                       |
| `shared/`   | Reusable, **stateless** presentational components, pipes, directives, validators, generic utils                            | Angular/PrimeNG, `domain/models` (types only) |
| `features/` | Route-level, lazy-loaded slices: pages (smart) + feature-specific components                                               | `core/`, `domain/`, `shared/`                 |

### 3.2 Dependency rules (enforced by ESLint `no-restricted-imports`)

- **MUST NOT** import one feature from another (`features/menu` ✗→ `features/cart`). Cross-feature needs go into `domain/` or `shared/`.
- `shared/` **MUST NOT** import from `core/`, `features/`, or `domain/` stores/repositories. Model **types** are allowed.
- `domain/` **MUST NOT** import from `features/` or `shared/` and **MUST NOT** contain UI code (components, templates, PrimeNG).
- `core/` **MUST NOT** import from `features/` or `domain/`. When infrastructure needs domain data, `core/` declares an
  `InjectionToken` and `domain/` provides it (e.g. `CART_ITEM_COUNT`, provided in `provideDomain()`). This keeps the
  dependency graph acyclic: `features → domain → core`.
- Imports across layers **MUST** use path aliases (`@core/…`, `@domain/…`, `@shared/…`, `@features/…`, `@env/…`). Relative imports are only allowed **within** the same folder subtree, and never `../../../`.

### 3.3 Component roles

| Role                                   | Location                   | Rules                                                                                               |
| -------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------- |
| **Page (smart / container)**           | `features/<f>/pages/`      | Injects stores/services, maps state to view models, handles navigation. Minimal markup and styling. |
| **Feature component (presentational)** | `features/<f>/components/` | Used only by this feature. Inputs/outputs only, with no injected stores.                            |
| **Shared component (presentational)**  | `shared/components/`       | Used by ≥ 2 features. Inputs/outputs only. Fully generic, with no business words in its API.        |
| **Layout component**                   | `core/layout/`             | App shell (header, bottom nav, footer). Reads the cart count via the `CART_ITEM_COUNT` token only.  |

A component **MUST** be promoted from a feature to `shared/` only once a second feature needs it.

### 3.4 Data access

- All data **MUST** be read through a **repository** abstraction (`abstract class MenuRepository`), with the mock JSON
  implementation provided in the app config. Replacing it with an HTTP API **MUST NOT** require changes in features.
- Data from JSON or storage **MUST** be treated as untrusted and validated or narrowed with type guards at the boundary before it enters state.

---

## 4. Folder Structure & Module Boundaries

```
.
├── .github/
│   └── workflows/                 # CI/CD pipelines (ci.yml, deploy.yml)
├── docs/
│   ├── ROADMAP.md
│   ├── engineering_requirement.md
│   └── adr/                       # Architecture Decision Records (NNNN-title.md)
├── e2e/
│   ├── fixtures/                  # test data, helpers
│   ├── pages/                     # Page Object Models
│   └── specs/                     # Playwright specs (journey.spec.ts …)
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── config/            # APP_CONFIG token, app-wide constants, providers
│   │   │   ├── error-handling/    # GlobalErrorHandler, HTTP error interceptor
│   │   │   ├── guards/            # functional route guards (cartNotEmptyGuard …)
│   │   │   ├── layout/            # shell, top-bar, bottom-nav, footer, offline-banner
│   │   │   └── services/          # storage, logger, network-status, pwa-update, install-prompt
│   │   ├── domain/
│   │   │   ├── models/            # interfaces & union types (MenuItem, CartLine, Order …)
│   │   │   ├── repositories/      # abstract repos + mock-JSON implementations
│   │   │   ├── state/             # RxJS stores: menu.store, cart.store, order.store
│   │   │   └── utils/             # pure logic: pricing, money, id generation
│   │   ├── shared/
│   │   │   ├── components/        # price, quantity-stepper, empty-state, skeleton-card …
│   │   │   ├── directives/        # e.g. auto-focus, scroll-into-view
│   │   │   ├── pipes/             # money, highlight
│   │   │   ├── utils/             # generic helpers (no business logic)
│   │   │   └── validators/        # phone, trimmed-required …
│   │   ├── features/
│   │   │   ├── home/
│   │   │   │   ├── components/    # hero, category-rail, popular-items
│   │   │   │   └── pages/         # home-page
│   │   │   ├── menu/
│   │   │   │   ├── components/    # category-tabs, menu-search, menu-item-card, view-cart-bar
│   │   │   │   └── pages/         # menu-page, menu-item-detail-page
│   │   │   ├── cart/
│   │   │   │   ├── components/    # cart-line, order-summary
│   │   │   │   └── pages/         # cart-page
│   │   │   ├── checkout/
│   │   │   │   ├── components/    # customer-details-form, fulfilment-selector, address-form, order-review
│   │   │   │   ├── forms/         # typed form models & builders
│   │   │   │   └── pages/         # checkout-page
│   │   │   ├── order-confirmation/
│   │   │   │   ├── components/
│   │   │   │   └── pages/
│   │   │   └── not-found/
│   │   │       └── pages/
│   │   ├── app.component.ts       # root: <app-shell> + <router-outlet>
│   │   ├── app.config.ts          # providers (router, http, animations, SW, repos)
│   │   └── app.routes.ts          # top-level lazy routes
│   ├── assets/
│   │   ├── data/                  # mock JSON (restaurant, categories, menu-items)
│   │   ├── fonts/                 # self-hosted woff2
│   │   ├── icons/                 # PWA icons (incl. maskable) & favicons
│   │   └── images/
│   │       ├── brand/             # logo, hero
│   │       └── menu/              # menu item images (WebP)
│   ├── environments/              # environment.ts / environment.development.ts
│   ├── styles/
│   │   ├── abstracts/             # _tokens, _breakpoints, _mixins, _functions (no CSS output)
│   │   ├── base/                  # _reset, _typography, _global
│   │   ├── themes/                # PrimeNG theme mapping & overrides
│   │   └── utilities/             # small utility classes (visually-hidden …)
│   ├── index.html
│   ├── main.ts
│   ├── manifest.webmanifest
│   └── styles.scss                # entry: @use the partials above
├── .editorconfig · .eslintrc.json · .prettierrc · .nvmrc · .gitignore
├── angular.json · tsconfig*.json · ngsw-config.json · Dockerfile · railway.json
└── package.json · package-lock.json · README.md
```

Each feature folder **MUST** expose a single `<feature>.routes.ts`, which is the only entry point referenced by `app.routes.ts`.
Barrel files (`index.ts`) **MAY** be used at layer level (`@domain/models`). They **MUST NOT** re-export across layers or create cycles.

---

## 5. TypeScript Standards

- `strict: true`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noPropertyAccessFromIndexSignature`, and Angular `strictTemplates` **MUST** stay on.
- **MUST NOT** use `any`. Use `unknown` + type guards. `// eslint-disable` needs a comment explaining why.
- **MUST NOT** use non-null assertions (`!`) except for `@ViewChild` with `{ static: true }`.
- **SHOULD** prefer string-literal unions + `as const` objects over `enum` (`type FulfilmentType = 'delivery' | 'pickup'`).
- Models **MUST** be `interface`s / types with `readonly` properties. Collections exposed from stores **MUST** be `readonly T[]`.
- Public methods of services and stores **MUST** declare explicit return types.
- **Money MUST be integer minor units** (`priceMinor: number`). Formatting happens only at the view layer (`MoneyPipe` → `Intl.NumberFormat`). Floating-point currency arithmetic is forbidden.
- Magic numbers and strings **MUST** be named constants or come from `APP_CONFIG`.
- Functions **SHOULD** be ≤ 40 lines and files ≤ 300 lines. Exceeding either is a signal to split.

---

## 6. Angular Standards

### 6.1 Components

- **MUST** be **standalone** components (`standalone: true`). No new `NgModule`s, except PrimeNG's own modules, which are imported into components.
- **MUST** use `changeDetection: ChangeDetectionStrategy.OnPush`.
- **MUST** use `inject()` for dependency injection in new code (consistent, works in functional guards).
- Templates **MUST NOT** call methods that compute values (except pure pipes / trackBy). Derive view models in the class or via `map()`.
- Every `*ngFor` **MUST** have a `trackBy`.
- Subscriptions: **MUST** prefer the `async` pipe. Manual subscriptions **MUST** be torn down (`takeUntil(this.destroy$)` or `take(1)`), so that no subscription leaks.
- Use a **single `vm$`** observable per page (`combineLatest` → view model) where practical.
- Inputs **MUST** be typed. Outputs **MUST** be named for events (`quantityChange`, `addToCart`) and not prefixed with `on`.
- **MUST NOT** manipulate the DOM directly (`document.querySelector`, `nativeElement.innerHTML`). Use templates, `Renderer2`, or CDK.
- Component selector prefix: **`app-`** (kebab-case). Directive prefix: **`app`** (camelCase).

### 6.2 Routing

- Every feature **MUST** be lazy-loaded (`loadChildren` → `<feature>.routes.ts`, or `loadComponent`).
- Guards and resolvers **MUST** be **functional** (`CanActivateFn`, `ResolveFn`).
- Filter and search state that affects what is shown (category, query) **MUST** live in the URL (query params).
- Route `title` **MUST** be set for every route (document title / a11y).
- Use `PreloadAllModules` (or a custom network-aware strategy) after first render.

### 6.3 Forms

- **MUST** use **typed reactive forms** (`FormGroup<{…}>`, `NonNullableFormBuilder`). Template-driven forms are not allowed.
- Validation rules live in `shared/validators` or in the feature's `forms/`, never inline in templates.
- Conditional validators (e.g. address only for delivery) **MUST** be added or removed in one place, followed by `updateValueAndValidity()`.
- Submit buttons **MUST** guard against double submission.

### 6.4 Services

- `providedIn: 'root'` for singletons. Feature-scoped services are provided in the route's `providers`.
- Services **MUST NOT** hold UI concerns (toasts, dialogs) unless they live in `core/` specifically for that purpose (e.g. `NotificationService`).

---

## 7. State Management

- State lives in **domain stores** (`domain/state/*.store.ts`) implemented with a private `BehaviorSubject<State>`, which is exposed as
  `readonly state$` and memoised selectors (`map` + `distinctUntilChanged` + `shareReplay({ bufferSize: 1, refCount: true })`).
- State **MUST** be updated only through store methods (commands), always **immutably** (spread / `map` / `filter`).
- Components **MUST NOT** hold copies of domain state that can drift. They subscribe and render.
- **Persisted state** (cart, orders, checkout draft) **MUST** go through `StorageService`, which:
  - namespaces and versions keys (`roa:v1:cart`),
  - wraps every access in `try/catch` (private mode, quota exceeded) and falls back to memory,
  - validates parsed data with type guards, discards invalid data, and logs a warning.
- The cart **MUST** persist only `{ itemId, quantity, note? }`. Prices, names and images **MUST** be re-derived from the catalogue
  at read time, so totals can never be manipulated through LocalStorage.
- Placed orders **MUST** snapshot prices at the moment of placement (an immutable record).

---

## 8. Styling & Mobile-First UI

- **Mobile-first:** base styles target the smallest screen (≥ 320 px). Larger screens are added **only** with `min-width` media queries
  through the `respond-to($bp)` mixin. `max-width` queries need a justification.
- Breakpoints: `sm 576px · md 768px · lg 992px · xl 1200px`. These are defined once in `styles/abstracts/_breakpoints.scss`.
- All colours, spacing, radii, shadows, font sizes and durations **MUST** come from **design tokens** (CSS custom properties).
  Hard-coded hex values or pixel spacing in component styles are not allowed.
- Component styles are encapsulated (default `ViewEncapsulation.Emulated`). Use BEM-style class names within a component.
- PrimeNG customisation **MUST** happen in `styles/themes/` through CSS variables or scoped overrides. **MUST NOT** use `::ng-deep` except
  inside `:host` with a comment explaining why.
- **MUST NOT** use `!important` (exception: utility classes in `styles/utilities`).
- Layout: Flexbox/Grid through the project SCSS mixins (`styles/abstracts`). No fixed widths that can overflow. Test at 320 px.
- **Touch:** interactive targets ≥ **44×44 px**; primary actions within thumb reach (sticky bottom bars); respect
  `env(safe-area-inset-*)`; no hover-only interactions.
- Use `rem` for type and spacing and `dvh`/`svh` with a `vh` fallback for full-height mobile layouts.
- Motion **MUST** respect `prefers-reduced-motion`.

---

## 9. Accessibility

Target: **WCAG 2.1 AA**.

- Semantic HTML first (`<button>`, `<nav>`, `<main>`, `<header>`, headings in order). Use ARIA only to fill gaps.
- Every interactive element is keyboard reachable and operable, with a visible focus style (`:focus-visible`).
- On route change, focus moves to the main heading (or the `<main>` landmark), and a skip-link is provided.
- Images have meaningful `alt` text (or `alt=""` if decorative). Icon-only buttons have `aria-label`.
- Form fields have associated `<label>`s. Errors are linked with `aria-describedby` and announced (`aria-live="polite"`).
- Colour contrast ≥ 4.5:1 (text) / 3:1 (large text & UI). Meaning is never conveyed by colour alone (e.g. veg/spicy badges also have text or an icon label).
- Cart count changes and order status are announced through a live region.

---

## 10. Performance

| Metric (Lighthouse mobile, simulated 4G) | Target   |
| ---------------------------------------- | -------- |
| Performance score                        | ≥ 90     |
| LCP                                      | < 2.5 s  |
| CLS                                      | < 0.1    |
| TBT (lab proxy for INP)                  | < 200 ms |

**Angular budgets (`angular.json`, production, raw/uncompressed sizes):**

| Type                    | Warning | Error  |
| ----------------------- | ------- | ------ |
| initial                 | 650 kB  | 800 kB |
| anyComponentStyle       | 4 kB    | 8 kB   |
| anyScript (any JS file) | 420 kB  | 500 kB |

The **transfer** (gzip) size of the initial load **SHOULD** stay ≤ 170 kB. The baseline is about 130 kB after Phase 1.
Most of the raw size comes from Angular + router + `@angular/animations` (required by PrimeNG overlays such as
Toast and Dialog) and the PrimeNG theme CSS. Raising a budget requires a justification in the PR.

Rules:

- Lazy-load every feature. Import PrimeNG **per component module**, never everything.
- Use `NgOptimizedImage` for content images: explicit `width`/`height` (no CLS), `priority` on the LCP image, lazy loading for the rest.
- Images **MUST** be WebP/AVIF, sized for their slot (≤ 60 KB menu thumbnails), with `srcset` where useful.
- `OnPush` + `trackBy` everywhere. Debounce user input that triggers work (search: 300 ms).
- No heavy libraries for trivial tasks (e.g. no moment/lodash: use `Intl` and native APIs).
- Fonts are self-hosted `woff2`, subset, with `font-display: swap`, and preloaded when critical.

---

## 11. Security

Even without a backend, the app is public and handles personal data (name, phone, address).

- **XSS:** rely on Angular's built-in sanitisation. **MUST NOT** use `bypassSecurityTrust*`, `[innerHTML]` with untrusted content,
  `eval`, `new Function`, or string-built templates.
- **Content Security Policy** (served through hosting headers):
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests`
  (`'unsafe-inline'` for styles is needed for Angular/PrimeNG inline styles. Scripts stay strict.)
- **Security headers:** `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (deny camera, mic, geolocation unless used), `Cross-Origin-Opener-Policy: same-origin`.
- **HTTPS only**, because service workers require it.
- **No secrets** in the repository or in `environment*.ts`. Everything shipped to the browser is public. `.env*` files are git-ignored.
- **Input validation:** every form field has length limits (`maxlength`), pattern validators, and trimming. Treat all
  LocalStorage and JSON input as untrusted (§7).
- **Payments:** **MUST NOT** collect card or bank details. Only "Cash on Delivery" or "Pay at Pickup".
- **PII minimisation:** store only what the order needs. Provide a way to clear stored data (e.g. on order history, "Clear my data").
- **External links** use `rel="noopener noreferrer"`.
- **Supply chain:** `npm run audit:ci` (`audit-ci`, production deps) fails CI on any high or critical advisory that is not in the reviewed allowlist (`audit-ci.jsonc`, justified in ADR-0002). Adding an allowlist entry requires an ADR update. Commit the lockfile, review new dependencies, and enable Dependabot alerts.
- **Self-host** all assets (fonts, images, icons). No third-party CDNs or trackers.

---

## 12. PWA

- `@angular/service-worker` is enabled in production only, registered with `registerWhenStable:30000`.
- `manifest.webmanifest` **MUST** include: `name`, `short_name`, `id`, `start_url`, `scope`, `display: standalone`, `theme_color`,
  `background_color`, icons 192 & 512 (+ `purpose: maskable`), and `screenshots` for the rich install UI.
- `ngsw-config.json`: the app shell and fonts are **prefetched**, images are **lazy**, and `assets/data/**` is **prefetched** (offline menu).
- New versions **MUST** be surfaced to the user (update toast → reload). They are never activated silently mid-checkout.
- An offline state **MUST** be visible (banner) and the full order flow **MUST** work offline after the first load.
- iOS meta tags (`apple-touch-icon`, `apple-mobile-web-app-*`) **MUST** be present.
- Hosting **MUST** serve `index.html`, `ngsw.json` and `ngsw-worker.js` with `Cache-Control: no-cache`, and hashed bundles with
  `max-age=31536000, immutable`.

---

## 13. Error Handling & Logging

- A `GlobalErrorHandler` (`ErrorHandler`) **MUST** catch unhandled errors, log them through `LoggerService`, and show a friendly toast. No stack traces are shown to users.
- Every async UI flow has explicit **loading / empty / error** states. A blank screen is never an acceptable state.
- RxJS streams that can fail **MUST** handle errors (`catchError`) without completing long-lived store streams.
- `LoggerService` levels: `debug | info | warn | error`. `debug`/`info` are suppressed in production. **MUST NOT** log PII.
- `console.*` **MUST NOT** be used directly outside `LoggerService` (ESLint `no-console`).

---

## 14. Testing

| Level     | Tool            | Scope                                                                                                | Coverage target                                            |
| --------- | --------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Unit      | Jasmine + Karma | `domain/` (stores, pricing, repos), `core/` services, pipes, validators                              | **≥ 90 %** for `domain/`, ≥ 80 % for `core/` and `shared/` |
| Component | Angular TestBed | Presentational components (inputs → DOM, events → outputs), forms                                    | Key components                                             |
| E2E       | Playwright      | Full 15-step journey on mobile (Pixel 7, iPhone 14) and desktop; guards; delivery vs pickup; offline | All journey steps                                          |

- Tests are co-located (`*.spec.ts` next to the source file). E2E tests live in `/e2e`.
- Follow **Arrange-Act-Assert**, with one behaviour per test and descriptive names (`should remove the line when quantity reaches 0`).
- Test behaviour, not implementation details. Mock only at boundaries (repositories, storage, time).
- Use `data-testid` attributes for e2e selectors. Never select by CSS classes or text that may change.
- Bug fixes **MUST** include a regression test.
- CI **MUST** fail when tests fail or coverage drops below thresholds (`karma.conf.js` `check` thresholds).

---

## 15. Code Style, Linting & Naming

- **Prettier** formats everything: 2 spaces, single quotes, `printWidth: 100`, trailing commas.
- **ESLint** (`@angular-eslint` recommended + template accessibility rules + `no-console` + `no-restricted-imports` for layer boundaries + `@typescript-eslint/explicit-function-return-type` for services).
- Pre-commit hook runs lint-staged (ESLint `--fix` + Prettier). PRs with lint errors are not merged.

**Naming**

| Thing                 | Convention                     | Example                                                                                    |
| --------------------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| Files                 | kebab-case + type suffix       | `menu-item-card.component.ts`, `cart.store.ts`, `money.pipe.ts`, `cart-not-empty.guard.ts` |
| Classes / interfaces  | PascalCase, no `I` prefix      | `CartStore`, `MenuItem`                                                                    |
| Variables / functions | camelCase, verbs for functions | `calculateSubtotal()`                                                                      |
| Observables           | `$` suffix                     | `cartLines$`, `vm$`                                                                        |
| Constants             | UPPER_SNAKE_CASE               | `MAX_ITEM_QUANTITY`                                                                        |
| Injection tokens      | UPPER_SNAKE_CASE               | `APP_CONFIG`                                                                               |
| Booleans              | `is/has/can/should` prefix     | `isAvailable`, `hasItems`                                                                  |
| Test ids              | kebab-case                     | `data-testid="add-to-cart-btn"`                                                            |

- Comments explain **why**, not what. Remove dead code. No commented-out blocks.
- TODOs **MUST** reference an issue: `// TODO(#12): …`.

---

## 16. Git Workflow & Code Review

- **Branching:** trunk-based. `main` is always deployable. Short-lived branches: `feat/<scope>-<desc>`, `fix/…`, `chore/…`, `docs/…`, `test/…`, `refactor/…`.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint.
  `feat(cart): add quantity stepper with bounds` · `fix(checkout): require address only for delivery`.
  Commits are small and atomic, and each one builds.
- **Pull requests:** one concern per PR, ideally < 400 changed lines, with a description of _what / why / how tested_ and screenshots
  (mobile + desktop) for UI changes. CI (lint, test, build, e2e) **MUST** be green before merge. Squash-merge into `main`.
- **Versioning:** SemVer tags (`v1.0.0`) with a `CHANGELOG.md` generated from commits.
- **Never commit:** secrets, `.env*`, build output (`dist/`), coverage, `node_modules`, IDE-specific files (except shared `.vscode/extensions.json`).

**Review checklist (reviewer and author)**

- [ ] Follows layer boundaries and folder conventions (§3, §4)
- [ ] OnPush, `trackBy`, async pipe, no leaks (§6)
- [ ] Immutable state updates through store methods (§7)
- [ ] Mobile-first styles, tokens only, checked at 320 px (§8)
- [ ] Keyboard and screen-reader friendly (§9)
- [ ] No security regressions (§11)
- [ ] Loading, empty and error states handled (§13)
- [ ] Tests added or updated, coverage is not reduced (§14)

---

## 17. Documentation

- `README.md`: overview, live URL, screenshots, features, tech stack, setup (`nvm use && npm ci && npm start`), scripts,
  architecture summary, folder structure, testing, deployment, trade-offs and future work.
- **ADRs** (`docs/adr/NNNN-kebab-title.md`, Context → Decision → Consequences) for every significant or irreversible decision.
- TSDoc on all public APIs in `domain/` and `core/` (stores, services, repositories, utilities).
- `docs/ROADMAP.md` checkboxes are updated as work lands.

---

## 18. Definition of Done

A task or feature is **done** only when **all** of the following hold:

1. Acceptance criteria from `ROADMAP.md` are met.
2. Code follows this document. Lint and format pass with zero warnings.
3. Unit and component tests are written and passing, and coverage thresholds are met. E2E is updated if the journey is affected.
4. Verified at **320 / 390 / 768 / 1280 px** and with the keyboard only.
5. Loading, empty, error and offline states are handled.
6. No new console errors or warnings. No bundle budget violations.
7. Docs updated (README, ADR, TSDoc) where relevant.
8. The PR is reviewed against the checklist (§16), CI is green, and it is merged to `main` and deployed to preview or production.
