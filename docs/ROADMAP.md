# Restaurant Online Ordering PWA — Delivery Roadmap

> **Source of truth:** `Software Engineer – Technical Assessment & Project Requirements.pdf` > **Engineering rules:** [`docs/engineering_requirement.md`](./engineering_requirement.md) — every phase below is subject to it.
> **Status legend:** ☐ not started · ◐ in progress · ☑ done

---

## Phases at a Glance

| Phase  | Name                                       | Brief § | Journey steps | Key deliverable                                         | Status |
| ------ | ------------------------------------------ | ------- | ------------- | ------------------------------------------------------- | ------ |
| **0**  | Environment, Repository & Tooling          | 1, 6    | —             | Angular 15 + PrimeNG + PWA workspace, lint/test/CI      | ◐      |
| **1**  | Foundation: Design System & App Shell      | 1, 3    | 1             | Tokens, PrimeNG theme, mobile shell + bottom nav        | ☑     |
| **2**  | Domain Layer: Models, Data, State, Pricing | 2C, 5   | (all)         | Mock JSON, repositories, Menu/Cart/Order stores, tests  | ☑     |
| **3**  | Home Page                                  | 2A      | 1–3           | Hero, restaurant info, categories, popular items        | ☑     |
| **4**  | Menu & Item Detail                         | 2B      | 3–7           | Category tabs, search, item cards, detail page          | ☑     |
| **5**  | Shopping Cart                              | 2C      | 8–9           | Quantity control, order summary, persisted cart         | ☑     |
| **6**  | Checkout                                   | 2D      | 10–14         | Customer form, Delivery/Pickup, review, place order     | ☑     |
| **7**  | Order Confirmation                         | 5       | 15            | Confirmation page with order number & summary           | ☑     |
| **8**  | PWA Hardening                              | 4       | 1             | Installable, offline ordering, update & install prompts | ☑     |
| **9**  | Quality Gate                               | 3, 5    | 1–15          | Responsive/a11y/perf/security audits, Playwright e2e    | ☑     |
| **10** | Deployment & Submission                    | 6, 7, 8 | —             | Live URL, public repo, README, submission               | ☐      |

Details for each phase (tasks, exit criteria) are in [§5 Phased Plan](#5-phased-plan).

---

## 1. Overview

### 1.1 Objective

Build a modern, **mobile-first** Restaurant Online Ordering **Progressive Web Application** in **Angular 15** with
**PrimeNG**, where a customer can browse a restaurant menu, explore food items, manage a cart and complete checkout,
ending with an order confirmation. The app must feel like a native food-ordering mobile app, not a desktop website.

### 1.2 Evaluation priorities (from the brief, in order of weight)

1. **Quality of the mobile experience.** Mobile responsiveness is stated as "one of the most important evaluation criteria".
2. **Code structure.** Clean Angular architecture and reusable components.
3. **Working functionality.** The full 15-step user journey works end to end.
4. PWA capabilities, performance, UI/UX polish.

### 1.3 In scope

| Area               | Scope                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------- |
| Home page          | Hero, restaurant info (hours, ETA, delivery fee), featured categories, popular items, CTA |
| Menu page          | Category navigation, debounced search, item cards, item detail view                       |
| Shopping cart      | Add, remove, increase/decrease quantity, persisted cart, order summary                    |
| Checkout           | Customer info, Delivery / Pickup, address (conditional), order review, place order        |
| Order confirmation | Order number, ETA, summary, fulfilment details, start-new-order                           |
| PWA                | Installable, offline-capable app shell + menu, update prompt, install prompt              |
| Persistence        | Mock JSON (`assets/data`), Angular services, LocalStorage                                 |
| Delivery           | Public GitHub repository, public live URL, CI pipeline                                    |

### 1.4 Out of scope (explicit non-goals)

- Real backend, authentication, or user accounts. The brief says it must work **without** a backend.
- **Real payment processing.** We will **never** collect card numbers. Payment options are "Cash on Delivery" or "Pay at Pickup" only.
- Admin or restaurant-side dashboards, real-time order tracking, push notifications.
- Multi-restaurant marketplace. This is a single restaurant.

---

## 2. Technology Decisions

| Concern          | Decision                                                                                        | Version (pinned)   | Rationale                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Framework        | Angular                                                                                         | `15.2.x`           | Newest version allowed by the brief (13–15). Standalone APIs, typed forms, functional guards, `NgOptimizedImage` all stable. |
| UI library       | PrimeNG + PrimeIcons                                                                            | `15.4.x` / `6.0.x` | Preferred by the brief. Major version matches Angular 15.                                                                    |
| Layout utilities | Custom SCSS mixins + CSS Grid/Flexbox (no PrimeFlex)                                            | n/a                | PrimeFlex 3 is 360 KB minified and would break the initial bundle budget; the few utilities needed are written in SCSS.      |
| Language         | TypeScript (strict)                                                                             | `~4.9.5`           | Angular 15 supports TS `>=4.8 <5.0`.                                                                                         |
| Reactive         | RxJS                                                                                            | `~7.8`             | Angular 15 has no Signals, so state is RxJS-based.                                                                           |
| State management | Lightweight RxJS stores (`BehaviorSubject` + selectors)                                         | n/a                | Domain is small (menu, cart, order). NgRx would add boilerplate the brief doesn't call for. See ADR-0003.                    |
| Styling          | SCSS, design tokens as CSS custom properties                                                    | n/a                | Mobile-first `min-width` media queries, themable PrimeNG.                                                                    |
| PWA              | `@angular/pwa` / `@angular/service-worker`                                                      | `15.2.x`           | First-party, config-driven caching (`ngsw-config.json`).                                                                     |
| Unit tests       | Jasmine + Karma (ChromeHeadless in CI)                                                          | Angular 15 default | Works with Angular 15 out of the box, with no extra config.                                                                  |
| E2E tests        | Playwright                                                                                      | latest 1.x         | Mobile device emulation (iPhone/Pixel), runs in CI, covers the 15-step journey.                                              |
| Lint / format    | `@angular-eslint` 15, ESLint 8, Prettier 3                                                      | pinned             | Enforces the rules in the engineering doc.                                                                                   |
| Git hooks        | Husky + lint-staged + commitlint                                                                | latest             | Conventional Commits, pre-commit lint/format.                                                                                |
| Runtime (dev/CI) | **Node.js 18 LTS** (`18.20.x`)                                                                  | `.nvmrc`           | Angular 15 supports Node `^14.20 \|\| ^16.13 \|\| ^18.10`. **Node 24 (installed locally) is NOT supported.**                 |
| Hosting          | **Railway** (Docker image + small Node server, ADR-0005); Netlify was the first plan (ADR-0004) | n/a                | HTTPS, health checks, deploys from `main` after CI passes, same server in production and e2e.                                |
| CI               | GitHub Actions                                                                                  | n/a                | Lint → unit test → build → e2e → deploy.                                                                                     |

> ⚠️ **Lifecycle note:** Angular 15 reached end of long-term support in May 2024, and Node 18 reached end of life in April 2025.
> The brief requires Angular ≤ 15, so we accept this. To limit the risk we keep dependencies few and run `audit-ci` in CI.
> Unfixable Angular 15 advisories are allowlisted after review (ADR-0002), and any new high or critical advisory fails the build.
> Node 18 is used only at **build time**. Neither runs in production, because the output is static files.

---

## 3. Architecture at a Glance

### 3.1 Layered, feature-based structure

```
┌───────────────────────────────────────────────────────────────┐
│ features/   home · menu · cart · checkout · order-confirmation │  ← smart pages, lazy-loaded per route
├───────────────────────────────────────────────────────────────┤
│ shared/     presentational components, pipes, directives,     │  ← reusable, stateless UI
│             validators, generic utils                         │
├───────────────────────────────────────────────────────────────┤
│ domain/     models · repositories · state (stores) · pricing  │  ← business logic, framework-light
├───────────────────────────────────────────────────────────────┤
│ core/       config · storage · error handling · PWA · layout  │  ← app-wide singletons & infrastructure
└───────────────────────────────────────────────────────────────┘
Dependency direction: features → shared, domain, core │ domain → core │ shared → (nothing app-specific)
Features NEVER import from other features.
```

The full folder tree and import rules are in [`engineering_requirement.md` §4](./engineering_requirement.md#4-folder-structure--module-boundaries).

### 3.2 Routes

| Path                           | Feature            | Guard                                    | Notes                                                                                                                          |
| ------------------------------ | ------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `/`                            | home               | none                                     | Landing page                                                                                                                   |
| `/menu`                        | menu               | none                                     | `?category=<slug>&q=<term>` are URL-synced (shareable, back-button safe)                                                       |
| `/menu/:itemSlug`              | menu (item detail) | resolver                                 | Deep-linkable; renders as a full page on mobile, dialog-like panel on desktop                                                  |
| `/cart`                        | cart               | none                                     | Empty state when cart has no items                                                                                             |
| `/info`                        | home               | none                                     | Address, hours, delivery facts, call button, image credits. Opened from the location on the phone home page                    |
| `/checkout/:step`              | checkout           | `cartNotEmptyGuard`, `checkoutStepGuard` | `details`, `fulfilment`, `payment`, `review`. An empty cart goes to `/cart`; a step opens once the ones before it are complete |
| `/order-confirmation/:orderId` | order-confirmation | `orderExistsGuard`                       | Reads the placed order from storage                                                                                            |
| `**`                           | not-found          | none                                     | 404 page with link home                                                                                                        |

### 3.3 Data flow

```
assets/data/*.json ──HttpClient──► MenuRepository ──► MenuStore ──async pipe──► Menu pages
                                                                  │
                         user action (add / +/-)                  ▼
LocalStorage ◄──StorageService──► CartStore ◄────────────── Cart / Menu / Checkout pages
                                     │  (lines = itemId + qty only; prices are always
                                     │   re-derived from the catalogue → tamper-proof totals)
                                     ▼
                              PricingService (pure) ──► subtotal · delivery fee · tax · total
                                     │
Checkout form ──► OrderService.placeOrder() (simulated latency, generated order ID)
                                     │
                                     ▼
                     OrderStore → LocalStorage → /order-confirmation/:orderId
```

### 3.4 Mock data contracts (final; validated by `domain/utils/model-guards.ts`)

| File                          | Shape (summary)                                                                                                                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assets/data/restaurant.json` | `{ id, name, tagline, description, cuisine, address{line1,city,region,postalCode}, phone, heroImage, openingHours[{day,opens,closes}], fees{deliveryFeeMinor, freeDeliveryThresholdMinor\|null, minimumOrderMinor, taxRateBasisPoints}, pickupMinutes{min,max}, deliveryMinutes{min,max} }` |
| `assets/data/categories.json` | `{ id, slug, name, description, icon, sortOrder }[]`                                                                                                                                                                                                                                        |
| `assets/data/menu-items.json` | `{ id, slug, categoryId, name, description, priceMinor, image{src,alt,width,height}, color?: '#rrggbb', ingredients?: {name,art}[], tags: ('vegetarian'\|'vegan'\|'spicy'\|'gluten-free'\|'popular'\|'new')[], isAvailable, calories\|null }[]`                                             |

Currency and locale come from `APP_CONFIG`, not the data. Tax is in **basis points** (800 = 8 %). Invalid records are
skipped with a warning; an invalid restaurant record fails the load. A Karma contract test (`catalog-data.contract.spec.ts`)
validates the shipped files.

All money is stored as **integer minor units** (e.g. cents/paisa) to avoid floating-point errors. See engineering rule §5.

---

## 4. Requirement Traceability Matrix

### 4.1 Brief sections → delivery

| Brief § | Requirement                               | Delivered in                                   |
| ------- | ----------------------------------------- | ---------------------------------------------- |
| 1       | Angular 13–15, PrimeNG, PWA, mobile-first | Phase 0, 1, 8                                  |
| 2A      | Home page                                 | Phase 3                                        |
| 2B      | Menu page                                 | Phase 4                                        |
| 2C      | Fully functional shopping cart            | Phase 2, 5                                     |
| 2D      | Checkout page                             | Phase 6                                        |
| 3       | Mobile-first, then tablet and desktop     | Phase 1 (system), all UI phases, Phase 9 audit |
| 4       | Configured as a PWA                       | Phase 0 (`ng add`), Phase 8 hardening          |
| 5       | 15-step journey, no backend               | Phases 2–7, verified in Phase 9 e2e            |
| 6       | Public GitHub repository                  | Phase 0, 10                                    |
| 7       | Public live URL                           | Phase 10                                       |
| 8       | Submission (name, repo URL, live URL)     | Phase 10                                       |

### 4.2 User journey (brief §5) → implementation → test

| #   | Journey step                     | Route / component                                      | Automated e2e check (`e2e/specs/`)              |
| --- | -------------------------------- | ------------------------------------------------------ | ----------------------------------------------- |
| 1   | Opens the application            | App shell, service worker registration                 | `journey.spec.ts` — app loads                   |
| 2   | Views restaurant home page       | `/` → `HomePageComponent`                              | hero + restaurant info visible                  |
| 3   | Navigates to the menu            | Bottom nav / CTA → `/menu`                             | URL is `/menu`                                  |
| 4   | Browses food categories          | `CategoryTabsComponent` (scroll-spy / filter)          | category selection filters list                 |
| 5   | Searches for a food item         | `MenuSearchComponent` (debounced, `?q=`)               | results match term; empty state                 |
| 6   | Views food item details          | `/menu/:itemSlug` → `MenuItemDetailPageComponent`      | name, price, description visible                |
| 7   | Adds food items to the cart      | `AddToCartButton` → `CartStore.add()`                  | cart badge count increments                     |
| 8   | Increases / decreases quantities | `QuantityStepperComponent` → `CartStore.setQty()`      | totals recalc; qty 0 removes line               |
| 9   | Views cart and order summary     | `/cart` → `CartPageComponent`, `OrderSummaryComponent` | subtotal/fees/tax/total correct                 |
| 10  | Proceeds to checkout             | `/checkout` (`cartNotEmptyGuard`)                      | guard blocks empty cart                         |
| 11  | Enters customer & delivery info  | `CustomerDetailsFormComponent` (typed reactive form)   | validation messages shown                       |
| 12  | Selects Delivery or Pickup       | `FulfilmentSelectorComponent`                          | address required only for Delivery; fee toggles |
| 13  | Reviews final order amount       | `OrderReviewComponent`                                 | total matches cart + fee + tax                  |
| 14  | Places the order                 | `OrderService.placeOrder()`                            | loading state, double-submit blocked            |
| 15  | Receives order confirmation      | `/order-confirmation/:orderId`                         | order number shown, cart cleared                |

---

## 5. Phased Plan

Each phase ends with a **merge to `main`**, a green CI run and (from Phase 3 onwards) a preview deploy.
A phase is complete only when its **exit criteria** and the global **Definition of Done**
([engineering doc §18](./engineering_requirement.md#18-definition-of-done)) are met.

### Phase 0 — Environment, Repository & Tooling ◐

**Goal:** A reproducible, enforced, CI-checked Angular 15 workspace.

- [x] Install **Node 18.20.8** side by side with Node 24 using **fnm**, with `.nvmrc`, `engines` and `.npmrc` `engine-strict=true`
- [x] `git init` (branch `main`); assessment PDF git-ignored
- [ ] Create the **public** GitHub repository, push, and protect `main` (PR + green CI required)
- [x] Scaffold into the existing folder: `npx @angular/cli@15 new restaurant-ordering-pwa --directory . --routing --style=scss --strict --skip-git --package-manager=npm`
- [x] Convert to **standalone bootstrap** (`bootstrapApplication`, `provideRouter`, `provideHttpClient`, `provideAnimations`). Angular 15 has no `provideServiceWorker`, so `importProvidersFrom(ServiceWorkerModule.register(...))` is used. `AppModule` removed
- [x] `ng add @angular/pwa@15` (manifest, placeholder icons, `ngsw-config.json` with offline `menu-data` and `fonts` groups)
- [x] Install PrimeNG 15.4.1 and PrimeIcons 6.0.1 and register the theme and core CSS. **PrimeFlex dropped** (360 KB minified, which would break the initial budget); small custom SCSS mixins are used instead
- [x] `ng add @angular-eslint/schematics@15` with rules from the engineering doc: layer boundaries through `no-restricted-imports`, OnPush, no `any`, no enums, a11y template rules, no template calls
- [x] Prettier + `.editorconfig` + Husky (`pre-commit`: lint-staged; `commit-msg`: commitlint with project scopes)
- [x] TS path aliases: `@core/*`, `@domain/*`, `@shared/*`, `@features/*`, `@env/*`; extra strictness (`noUnusedLocals/Parameters`, extended diagnostics as errors)
- [x] Create `src/environments` (typed `Environment` model) and add `fileReplacements`
- [x] Set Angular **budgets** (see engineering doc §10) and Karma **coverage thresholds** (global 80 %, `domain/` 90 %)
- [x] GitHub Actions `ci.yml`: `npm ci` → format check → lint → test (headless + coverage) → build (prod) → `audit-ci`
- [x] `audit-ci` gate with a reviewed allowlist of unfixable Angular 15 advisories (ADR-0002)
- [x] `README.md` (setup, scripts, structure), `LICENSE` (MIT), PR template
- [x] ADRs: 0001 record architecture decisions, 0002 Angular 15 + standalone (+ accepted security risk), 0003 RxJS stores over NgRx, 0004 Netlify hosting (superseded by 0005 Railway in Phase 10)

**Exit criteria:** `npm run lint`, `npm run test:ci`, `npm run build` and `npm run audit:ci` pass locally ✅ and in CI (pending the GitHub push).
The app runs on `localhost:4200`, and the production build emits `ngsw-worker.js`/`ngsw.json`. Service worker registration is checked in the browser through `npm run serve:prod`.

---

### Phase 1 — Foundation: Design System & App Shell ☑

**Goal:** A mobile-first visual language and the navigation frame every page lives in.

- [x] **Design tokens** (`styles/abstracts/_tokens.scss` → CSS custom properties in `base/_root.scss`): colour palette (brand, surface, text, feedback), 4-pt spacing, radius, elevation, z-index, motion, type scale, layout sizes
- [x] **Breakpoints and mixins**: `sm 576`, `md 768`, `lg 992`, `xl 1200` through `respond-to()` (`min-width` only), plus `focus-ring`, `touch-target`, `visually-hidden`, `container`, `scroll-x`, `line-clamp`, `motion-safe`
- [x] **PrimeNG theme**: Lara Light Indigo is re-branded by `scripts/generate-primeng-theme.mjs` (`npm run theme:build`), which outputs the committed `styles/themes/primeng-ember-theme.css`. CI fails if it is stale (`theme:check`). Small overrides live in `themes/_primeng-overrides.scss`
- [x] Self-hosted **Varela Round** font (latin `woff2`, 16 KB, OFL), preloaded with `font-display: swap`
- [x] **App shell** (`core/layout`):
  - Mobile/tablet: sticky top bar (logo + name) + **bottom navigation** (Home · Menu · Cart with badge) + safe-area insets
  - Desktop (`lg+`): top navigation with an emphasised Cart button, centred max-width container
  - Skip link, focus moved to `<main>` after each navigation, offline banner, global `p-toast`, scroll restoration, page entrance animation (reduced-motion aware)
  - ~~Restaurant ETA in the mobile top bar~~ → moved to Phase 3 (needs restaurant data). ~~Cart drawer on `lg+`~~ → decided in Phase 5 (the desktop Cart button currently links to `/cart`)
- [x] **Core services**: `StorageService` (namespaced/versioned keys, type-guarded reads, memory fallback, cross-tab `externalChanges`), `LoggerService`, `NotificationService`, `NetworkStatusService`, `AppTitleStrategy`, `GlobalErrorHandler` (throttled toasts, stale-chunk detection)
- [x] **Config**: `APP_CONFIG` token (app name, locale, currency, storage namespace/version, limits), fed into Angular's `LOCALE_ID` / `DEFAULT_CURRENCY_CODE`. `provideCore()` registers infrastructure providers
- [x] Shared primitives: `MoneyPipe` (minor units → localised currency), `EmptyStateComponent`, `SkeletonCardComponent`, `QuantityStepperComponent`
- [x] Not-found page (lazy-loaded `features/not-found`)
- [x] Wire the shell's cart badge to `CartStore` (done in Phase 2 via the `CART_ITEM_COUNT` token, so `core/` never imports `domain/`)

**Exit criteria:** ✅ Shell verified at 360, 390, 768, 1024 and 1440 px with no horizontal overflow and no console errors.
✅ Lighthouse (mobile): **Accessibility 100**, Best Practices 100, CLS 0. ✅ 49 unit tests, 91.7 % statement coverage.
Performance is 66 locally because `http-server` serves uncompressed files; it was re-measured with compression in Phase 9 (see the QA report).

---

### Phase 2 — Domain Layer: Models, Data, State, Pricing ☑

**Goal:** All business logic is implemented and unit-tested **before** UI depends on it.

- [x] **Models** (`domain/models`): `Restaurant`, `Category`, `MenuItem`, `Catalog`, `CartLine`/`CartState`/`CartLineView`, `FulfilmentType`, `PaymentMethod`, `CustomerDetails`, `DeliveryAddress`, `Fulfilment`, `CheckoutDetails`, `Order`, `PriceBreakdown`, `MinorUnits`/`BasisPoints`
- [x] **Mock JSON** (`assets/data`): 1 restaurant, 6 categories, 30 menu items (one sold out, to exercise that path)
- [x] **Images**: one photo per item plus a hero, sourced through Openverse (CC0 / CC BY only, no people or brand logos), cropped to 4:3 (hero 16:9), WebP ≤ 60 KB each (1.37 MB total, lazy-loaded). Credits in [`IMAGE_CREDITS.md`](IMAGE_CREDITS.md)
- [x] **`MenuRepository`** (abstract, DIP) → `JsonMenuRepository`: loads the three files through `HttpClient`, validates every record with type guards, skips bad/orphaned/duplicate items with a warning, drops empty categories, sorts categories
- [x] **`MenuStore`**: `status$` (`idle`/`loading`/`loaded`/`error`), `restaurant$`, `categories$`, `items$`, `itemsById$`, `popularItems$`, `selectItemBySlug`, `selectCategoryBySlug`; idempotent `load()` + `reload()`, started at app start-up by `provideDomain()`. Search is the pure `filterMenuItems()` (case- and accent-insensitive, all words across name, description, tags and category)
- [x] **`CartStore`**: `add` (merges, refuses sold-out items), `setQuantity` (bounded 1–`maxItemQuantity`, 0 removes), `increment`, `decrement`, `setNote` (≤ 200 chars), `remove`, `setFulfilmentType`, `clear`; persists only `{itemId, quantity, note}`; **cross-tab sync** via the `storage` event; unknown/sold-out items pruned once the catalogue loads
- [x] **Pricing** (pure functions, `domain/utils/pricing.ts`): subtotal, delivery fee (delivery only, free above a threshold), tax (basis points, rounded half-up), total, minimum-order gap, free-delivery gap. **Prices always come from the catalogue, never from storage.**
- [x] **`OrderStore`**: `placeOrder(details)` sanitises input, validates business rules (`validateOrder` → typed `OrderPlacementError`), simulates ~800 ms latency, generates an unbiased ID such as `ORD-7K3F9Q` (rejection sampling, bounded retries on collision), snapshots lines and prices, keeps the 10 most recent orders and clears the cart. Rejects a second submit while one is in flight
- [x] Also: `getOpenStatus()` (opening hours, including past-midnight and split shifts), `CLOCK` and `RANDOM_SOURCE` tokens for deterministic tests, `CART_ITEM_COUNT` token feeding the nav badge
- [x] Unit tests: edge cases covered (quantity bounds, empty cart, tampered storage, removed items, rounding, ID collisions)

**Exit criteria:** ✅ 136 specs green. ✅ Coverage 96.2 % statements / 95.3 % branches overall; every `domain/` file ≥ 90 % (enforced per file in Karma).
✅ No UI code in `domain/` (ESLint). ✅ TSDoc on public APIs. ✅ Production build loads all three data files with no console errors.

---

### Phase 3 — Home Page (Brief §2A, journey steps 1–3) ☑

- [x] Hero: brand image (`NgOptimizedImage` `priority` + `<link rel="preload">` in `index.html`), restaurant name and tagline, open/closed status (live from opening hours), delivery and pickup ETAs, delivery fee and free-delivery threshold
- [x] Primary CTA "Order now" → `/menu`; secondary "View cart (n items)" when the cart has items
- [x] Horizontal-scroll **category chips** → `/menu?category=<slug>` (wraps on `lg+`)
- [x] **Popular items** rail (swipeable on phones, grid from tablets) using the shared `MenuItemCardComponent`, with quick "Add" and an inline stepper once added
- [x] Info section: address, opening hours grouped by day ("Every day 11:00 AM – 10:00 PM"), `tel:` link
- [x] **Image credits**: `/credits` page (lazy) plus links from the info section and a new site-wide footer
- [x] Loading skeletons (`aria-busy`) and an error state with "Try again"
- [x] Home route loads its component directly (one round trip); catalogue JSON preloaded from `index.html`; `<main>` reserves the viewport height so the footer never shifts

**Exit criteria:** ✅ CLS **0** (was 0.25 before reserving `<main>` height). ✅ No horizontal overflow at 320, 390, 768 and 1280 px; no console errors.
✅ Lighthouse mobile: Accessibility 100, Best Practices 100, SEO 100. ⚠️ **LCP 3.6 s** simulated (target 2.5 s; Performance 74–77).
Unthrottled LCP is 0.9 s. The simulated critical path is dominated by the 139 KB (brotli) initial bundle, of which `@angular/animations`
and PrimeNG are ~110 KB raw: bundle reduction is carried into **Phase 9**.

---

### Phase 4 — Menu & Item Detail (Brief §2B, journey steps 3–7) ☑

- [x] **Sticky category tabs** (scrollable on mobile, wrapping on desktop). Each tab is a link to `?category=`, so the back button steps through filters and the active tab scrolls into view
- [x] **Search** with a 300 ms debounce, `distinctUntilChanged`, synced to `?q`, clear button, "no results" empty state, and accent-insensitive results highlighting (no `innerHTML`). Starting a search pushes a history entry; refining it replaces the entry, so "back" undoes a search rather than each keystroke
- [x] **`MenuItemCardComponent`** (presentational): image, name, short description, price, diet/spice badges, unavailable state, add / stepper control; `adaptive` layout (row on phones, card from `md`)
- [x] **Item detail** `/menu/:itemSlug`: large image, full description, tags, calories, quantity stepper, optional special-instructions note with counter, sticky "Add to cart · <total>" button; not-found, loading and error states; the document title is the dish name (resolver)
- [x] **Floating "View cart" bar** on phones and tablets when the cart is not empty (count + subtotal)
- [x] Toast feedback on add; a short vibration on supporting devices (`HapticsService`, skipped with reduced motion)
- [x] `trackBy` rendering; images lazy-loaded with fixed dimensions (`ngSrc`); the first two cards and the detail image get `priority`

**Exit criteria:** ✅ Journey steps 3–7 work by touch and by keyboard (scripted in Chrome at 390 px: order now → category tab → search → back → add by keyboard → detail → add with quantity → back at the menu; no console errors). ✅ No horizontal overflow at 320/390/768/1280 on menu, filtered search, detail, sold-out and not-found pages. Focus no longer jumps to `<main>` on query-parameter changes, so typing in search keeps focus. Also fixed: on phones the toast was pushed off-screen (the `top-center` transform was kept when pinning it to the edges).

---

### Phase 5 — Shopping Cart (Brief §2C, journey steps 8–9) ☑

- [x] Cart lines: thumbnail, name (links to the dish), unit price, note, **quantity stepper**, line total, remove with an "Undo" toast that puts the line back in place (`CartStore.restore`); focus moves to the page heading after a removal
- [x] **Order summary** component (`shared/`, reused in checkout): subtotal, delivery fee or "Free", pickup, tax with its rate, total, free-delivery hint
- [x] Minimum order warning, which disables checkout until it is met (also shown in the sticky footer)
- [x] Empty-cart state with CTA back to the menu; loading and error states while prices are unknown
- [x] "Clear cart" with confirmation (PrimeNG `ConfirmDialog`, focus starts on "Keep items", Escape cancels)
- [x] Sticky "Checkout" footer (total + button) below `lg`; two-column layout (lines | sticky summary) on `lg+`
- [x] Badge count in the navigation stays in sync everywhere (header, bottom nav, menu bar)

**Exit criteria:** ✅ Totals come only from `calculatePriceBreakdown` (component specs assert subtotal, fee, tax and total). ✅ The cart survives reloads (scripted in Chrome); cross-tab sync and tamper-proof restore are covered by `CartStore` specs. ✅ No overflow or clipped content at 320/390/768/1280; the check script now also flags elements clipped by overflow hiding, which caught a 320 px cart layout bug.

Also fixed along the way: the PrimeNG theme's toast and message colours failed WCAG AA (2.7–3.5:1); the generator now maps them to ≥ 5.4:1. Toasts are opaque and support one action button. Programmatic focus targets no longer show a focus box-shadow. The hero image is preloaded only on the home page (other entry pages wasted the request and logged a warning).

---

### Phase 6 — Checkout (Brief §2D, journey steps 10–14) ☑

- [x] **Typed reactive form** (`forms/checkout-form.ts`), one page per step (`/checkout/details`, `/fulfilment`, `/payment`, `/review`) with a step indicator. The steps share one route, so the form lives across them; each step is validated before the next opens, and the review links back to every answer:
  1. **Customer details:** full name, phone (7–15 digits, common separators), email (optional, validated)
  2. **Fulfilment:** Delivery / Pickup segmented control. Built from native radio buttons instead of `p-selectButton`: PrimeNG 15.4's version sets `aria-labelledby` to the option text (an invalid ID reference), never renders its `ariaLabelledBy` input, and ignores Space. Native radios give arrow keys, Space and a single tab stop for free. The cart owns the fulfilment type, so fees update everywhere
  3. **Delivery address** (only for delivery; the inactive section is disabled, so its validators do not apply): street, area, city, landmark, delivery instructions
  4. **Pickup:** restaurant address, "As soon as possible" (only while open) or a scheduled time within opening hours (`getPickupSlots`, today and tomorrow, 15-minute grid, after the prep time)
  5. **Payment:** follows from the fulfilment type: Cash on delivery / Pay at pickup (**no card data collected**)
- [x] **Order review:** line items with notes, "Edit cart", fees recalculated live when the fulfilment type changes, final total
- [x] Inline validation on blur and submit (`fieldError` pipe), focus and scroll to the first error, error count announced, `aria-invalid` and `aria-describedby` (hint + error)
- [x] Correct mobile keyboards: `type`/`inputmode`, `autocomplete` (`name`, `tel`, `email`, `address-line1`, `address-line2`, `address-level2`), `enterkeyhint`
- [x] "Place order": loading state, **double-submit protection** (component and store), error toast with "Try again" only for unexpected failures; an expired pickup time refreshes the slots
- [x] Checkout draft persisted (debounced) and cleared after the order; it holds no payment data
- [x] `cartNotEmptyGuard` (empty cart → `/cart`); the confirmation replaces checkout in history, so "back" cannot resubmit

**Exit criteria:** ✅ Invalid forms cannot submit (specs and a scripted Chrome run). ✅ Switching Delivery/Pickup updates validation, payment method and totals (specs). ✅ axe-core reports no WCAG 2.1 A/AA or best-practice violations on checkout (pristine, with errors, pickup). ✅ Keyboard-only run at 390 px: Tab order, arrow keys in the fulfilment control, focus never hidden behind the sticky bar (`scroll-padding-bottom` reserves its height while it is shown). ⚠️ A manual screen-reader pass (NVDA / TalkBack) is still to do; it is part of the Phase 9 accessibility audit.

---

### Phase 7 — Order Confirmation (journey step 15) ☑

- [x] Success mark (drawn with SVG; static with reduced motion), **order number** with "Copy", estimated time: a delivery window, an ASAP pickup window or the chosen pickup time (`getOrderEta`; an order placed while closed counts from the next opening)
- [x] Order summary snapshot (prices as charged, not current menu prices), customer and fulfilment details, payment method
- [x] "Order again" (re-adds the dishes still on the menu, with their notes), "Back to home", "All your orders"; checkout is replaced in history, so browser back cannot resubmit
- [x] `orderExistsGuard`: a malformed or unknown reference goes to `/orders`, which says the order is not on this device (orders live only in this browser)
- [x] "Your orders" page (`/orders`, linked from the footer): newest first, opens each confirmation, "Clear history" with confirmation

**Exit criteria:** ✅ The confirmation survives a page reload (scripted Chrome run). ✅ The cart is empty after the order. ✅ axe reports no violations on the confirmation and order pages; this also caught a contrast failure in PrimeNG's danger colour (3.6:1, also on "Clear cart"), now darkened in the theme generator. ⚠️ The 15-step journey on a real phone is still to do; it is part of the Phase 9 device pass.

---

### Phase 8 — PWA Hardening (Brief §4) ☑

- [x] **Manifest:** name, short_name, description, `display: standalone`, `orientation: portrait`, theme/background colours (background matches the page, so the splash does not flash), `start_url`, `scope`, `id`, icons 72–512 px plus **maskable** 192/512, narrow and wide screenshots for the rich install dialog, shortcuts (Menu, Cart)
- [x] Icons drawn from the brand mark (`scripts/icons/*.svg`) by `scripts/generate-icons.mjs` (headless Chrome via `playwright-core`), replacing Angular's defaults; `favicon.ico` (16/32/48) plus `favicon.svg`
- [x] **iOS:** 180 px opaque `apple-touch-icon`, `apple-mobile-web-app-capable`, title, status-bar style. Not done: `apple-touch-startup-image` splash screens (one image per device size), so iOS shows a plain splash
- [x] **`ngsw-config.json`:** `app` (prefetch: shell, JS, CSS, favicons, manifest), `fonts` (prefetch), `menu-data` (prefetch, so the menu works offline after the first visit), `assets` (lazy, images and screenshots)
- [x] **Update flow** (`AppUpdateService`): `VERSION_READY` shows a sticky "A new version is available — Reload" toast; the app never reloads itself (that could interrupt checkout). Checks again when a tab becomes visible. `unrecoverable` asks for a reload; failed installs are logged
- [x] **Install prompt** (`InstallPromptService`, started at boot because `beforeinstallprompt` fires early and once): "Get the app" card on the home page with "Install app"; on iOS, Share → Add to Home Screen steps instead. "Not now" hides it for 30 days. Hidden when already running as an installed app
- [x] **Offline UX:** offline banner; ordering works offline (the backend is mocked)
- [x] Themed loading screen inside `<app-root>` (brand mark, reduced-motion aware) and a `<noscript>` message that replaces it

**Exit criteria:** ✅ Chrome (`Page.getAppManifest` / `Page.getInstallabilityErrors` in a normal profile) reports no manifest or installability errors; all 17 icon and screenshot URLs resolve. ✅ After one visit, with the network off, the app loads and a full pickup order completes (scripted Chrome run). ✅ After a redeploy (new `ngsw.json`), the update toast appears, stays past the normal 8 s, and "Reload" loads the new version. ⚠️ Still to check by hand: installing on a real Android phone and adding to the Home Screen on an iPhone (Phase 9 device pass).

---

### Phase 9 — Quality Gate: Responsive, A11y, Performance, Security, E2E ☑

Results and evidence: [`docs/QA_REPORT.md`](QA_REPORT.md).

- [x] **Responsive matrix** (Playwright, every main page): 320, 360, 390, 414 · 768, 820 · 1024, 1280, 1440, 1920, plus landscape 667×375, 844×390 and 1180×820. No horizontal overflow; controls ≥ 44 px below `lg` (touch), ≥ 24 px above. Fixed: overflow at 320 px on the item page and on menu cards with a quantity stepper (new `xs` 360 px breakpoint)
- [ ] **Real devices:** Android Chrome, iOS Safari (installed PWA mode as well). Not done: emulated only (Pixel 7 in Chromium, iPhone 14 in WebKit); to repeat on the live URL in Phase 10
- [x] **Accessibility (WCAG 2.1 AA):** axe (`@axe-core/playwright`) reports 0 violations on every page and state, in Chromium, WebKit and Firefox. Keyboard-only run of the whole journey (Chrome, Firefox, Edge). Focus moves to `main` on route change. Fixed: radio groups had no `name`, so arrow keys did nothing in Firefox. Screen readers (NVDA, VoiceOver, TalkBack) not tested by hand
- [ ] **Performance:** Lighthouse mobile, median of 3 on a local Brotli server: home 86, menu 74, item 84, cart 93, orders 92 (from 66–71). Accessibility, Best Practices and SEO 100 on every page. ⚠️ Performance ≥ 90 is met on cart and orders only: home and menu are held back by client-side rendering on a 4× slower CPU (LCP 3.7 s and 5.6 s simulated; under 1 s unthrottled). Prerendering is the next step (QA report §4). `main` 420 → 309 kB (PrimeNG Toast/ConfirmDialog and `@angular/animations` replaced by native elements)
- [x] **Security:** CSP and security headers in `src/_headers` (`script-src 'self'` + hash, Trusted Types, `frame-ancestors 'none'`, HSTS, `nosniff`, Permissions-Policy); `npm run csp:check` in CI; e2e tests check the headers and that injected scripts are blocked. `npm audit --omit=dev`: only the reviewed Angular 15 advisories (ADR-0002). No `bypassSecurityTrust*`. LocalStorage tamper tests (corrupt JSON, wrong shapes, unknown items, huge quantities, markup). Fixed: tampered quantities were not capped. securityheaders.com grade: after deploy (Phase 10)
- [x] **Playwright e2e:** 15-step journey on Pixel 7, iPhone 14 (WebKit), desktop Chrome and Firefox; empty-cart guard; minimum order; delivery vs pickup totals; offline reload and offline order (Chromium); CI job `e2e`
- [x] Cross-browser: Chrome, Firefox and WebKit (Safari engine) in CI; Microsoft Edge locally (`E2E_EDGE=1`). Real Safari on macOS/iOS not tested
- [x] Bug bash: 7 issues found and fixed (QA report §6); no open P0/P1 issues

**Exit criteria:** ✅ 303 unit tests (97.8 % statements, 93.7 % branches) and 113 e2e tests pass in CI. ⚠️ Documented exceptions in `docs/QA_REPORT.md`: Performance ≥ 90 on home/menu/item, real devices and screen readers.

---

### Phase 10 — Deployment & Submission (Brief §6–8) ☐

- [x] Hosting moved to **Railway** at the owner's request (ADR-0005): two-stage `Dockerfile` (build on Node 18, run Node 18 Alpine as a non-root user), `railway.json` (health check, restart policy), `.dockerignore`
- [x] Production server `scripts/serve-dist.mjs`: `_headers`, SPA fallback, 404 for missing files, Brotli/gzip, ETag/304, one-year cache for hashed files and `no-cache` for the rest, GET/HEAD only, graceful shutdown; covered by `e2e/specs/server.spec.ts`
- [ ] Railway project connected to GitHub: production deploy from `main` with **Wait for CI**; public domain generated (needs the owner's Railway account)
- [x] Final **README**: screenshots (mobile and desktop), features, architecture diagram, tech decisions, run/test/build instructions, folder structure, trade-offs and future work. Live URL to add after the first deploy
- [ ] Repository hygiene: description, topics, license, no secrets, clean history with Conventional Commits, tagged `v1.0.0` release
- [ ] Verify the live URL in an incognito window on mobile data: install the PWA and place an order
- [ ] **Submission:** full name · GitHub public repository URL · live application URL

**Exit criteria:** Both URLs are publicly reachable without login. A fresh clone runs with `npm ci && npm start` on Node 18.

---

## 6. Milestones & Indicative Timeline

| Milestone | Phases | Outcome                                             | Est. effort            |
| --------- | ------ | --------------------------------------------------- | ---------------------- |
| M1        | 0–1    | Tooling + design system + app shell                 | 1.5 days               |
| M2        | 2      | Tested domain layer (data, cart, pricing, orders)   | 1 day                  |
| M3        | 3–5    | Home, Menu, Item detail, Cart                       | 2.5 days               |
| M4        | 6–7    | Checkout + Confirmation, so the journey is complete | 1.5 days               |
| M5        | 8–9    | PWA hardening + quality gate                        | 1.5 days               |
| M6        | 10     | Live deploy + submission                            | 0.5 day                |
| **Total** |        |                                                     | **≈ 8.5 working days** |

---

## 7. Risks & Mitigations

| Risk                                                             | Impact              | Mitigation                                                                                                                  |
| ---------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Node 24 installed, but Angular 15 requires Node ≤ 18             | High                | `nvm-windows`/Volta with Node 18.20.x; `.nvmrc` + `engines` + CI pinned to Node 18                                          |
| Angular 15 / Node 18 are past end of life                        | Medium              | Static output only, few dependencies, `npm audit` in CI, documented in README & ADR-0002                                    |
| PrimeNG bundle bloat                                             | Medium              | Import only the per-component modules used; budgets in CI; prefer native elements for simple UI                             |
| PrimeNG looks "desktop/enterprise" by default                    | High (UX is graded) | Token-driven theme overrides, custom mobile components where PrimeNG doesn't fit (bottom nav, sticky bars)                  |
| iOS PWA limitations (no `beforeinstallprompt`, storage eviction) | Medium              | iOS install hint; graceful storage fallback; tested on a real iPhone                                                        |
| LocalStorage unavailable, full or tampered with                  | Medium              | Guarded `StorageService` (try/catch, schema validation, versioned keys, in-memory fallback); prices never read from storage |
| Service worker serving stale builds                              | Medium              | `no-cache` headers on `ngsw.json`/`index.html`; update toast; versioned deploys                                             |
| Image licensing for food photos                                  | Low                 | Use only royalty-free (e.g. Unsplash licence) or self-made images; credits in README                                        |
| Scope creep (item customisation, accounts, tracking)             | Medium              | Listed as stretch goals; only built after M5 is green                                                                       |

---

## 8. Decisions (placeholder values, easy to change)

These were open decisions. They now have **dummy values** so work can continue. Each one is a single
config/data change (`APP_CONFIG` or `assets/data/restaurant.json`) and can be revised at any time.

| #   | Decision                 | Placeholder value                                                                                                                | Where it lives                            |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | Restaurant brand         | **Ember & Thyme**, a fictional wood-fired kitchen (pizza, burgers, bowls, sides, desserts, drinks). Brand colour `#111111` (ink) | `restaurant.json`, manifest, `index.html` |
| 2   | Currency & locale        | **USD**, `en-US`                                                                                                                 | `APP_CONFIG`                              |
| 3   | Tax & fees               | Tax **8 %** · delivery fee **$2.99** · free delivery from **$35.00** · minimum order **$10.00** · pickup fee $0                  | `restaurant.json` (minor units)           |
| 4   | Hosting                  | **Railway** (ADR-0005; Netlify in ADR-0004 superseded)                                                                           | `Dockerfile`, `railway.json`              |
| 5   | Item detail presentation | Full page on mobile/tablet, centred panel layout on `lg+` (same route `/menu/:itemSlug`)                                         | `features/menu`                           |
| 6   | Restaurant timings       | Prep 15–20 min (pickup), delivery 30–40 min; open daily 11:00–22:00                                                              | `restaurant.json`                         |
| 7   | Food imagery             | **Licensed stock photos** (CC0 / CC BY via Openverse), one per item + hero; replace with the restaurant's own photos later       | `assets/images`, `IMAGE_CREDITS.md`       |

## 9. Stretch Goals (only after M5)

- Item customisation (size and add-ons), where the cart line key = `itemId + optionsHash`
- Dark mode (tokens already support it)
- Recent orders / re-order
- i18n (`@angular/localize`)
- Favourite items
- Web Share API for menu items

## 10. Submission Checklist

- [ ] Full name
- [ ] GitHub public repository URL (README complete, CI badge green)
- [ ] Live application URL (HTTPS, installable PWA, full journey works)
