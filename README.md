# Ember & Thyme: Restaurant Online Ordering PWA

A modern, **mobile-first** restaurant ordering Progressive Web App built with **Angular 15** and **PrimeNG**.
Customers can browse the menu, search dishes, manage a cart, choose delivery or pickup, and place an order.
No backend is needed: data comes from mock JSON and state persists in LocalStorage.

> **Status:** 🚧 In development. See [`docs/ROADMAP.md`](docs/ROADMAP.md) for phase progress.
> **Live demo:** _coming in Phase 10_

"Ember & Thyme" is a fictional restaurant used for demonstration.

---

## Tech Stack

| Concern   | Choice                                                               |
| --------- | -------------------------------------------------------------------- |
| Framework | Angular 15.2 (standalone components, strict mode)                    |
| UI        | PrimeNG 15.4 + PrimeIcons 6, custom SCSS design tokens               |
| State     | RxJS stores (`BehaviorSubject` + selectors)                          |
| PWA       | `@angular/service-worker`, Web App Manifest                          |
| Testing   | Jasmine + Karma (unit), Playwright (e2e, Phase 9)                    |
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

| Script               | Purpose                                                                              |
| -------------------- | ------------------------------------------------------------------------------------ |
| `npm start`          | Dev server with live reload                                                          |
| `npm run build`      | Production build (with service worker and bundle budgets) → `dist/`                  |
| `npm run serve:prod` | Serve the production build at `http://localhost:8080` (tests the PWA/service worker) |
| `npm test`           | Unit tests in watch mode                                                             |
| `npm run test:ci`    | Headless unit tests with coverage thresholds                                         |
| `npm run lint`       | ESLint (TS + templates, layer-boundary rules)                                        |
| `npm run format`     | Format all files with Prettier                                                       |
| `npm run audit:ci`   | Production dependency audit (fails on new high/critical advisories)                  |
| `npm run verify`     | Everything CI runs: format check, lint, test, build                                  |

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
- [Architecture Decision Records](docs/adr/README.md)
- [Image credits](docs/IMAGE_CREDITS.md): source, author and licence of every food photo

## Contributing

Use trunk-based development with short-lived branches and [Conventional Commits](https://www.conventionalcommits.org/),
which are enforced by commitlint. Pre-commit hooks run ESLint and Prettier on staged files.

## License

[MIT](LICENSE) for the code. Food photos are third-party works under their own licences (CC0 or CC BY); see
[Image credits](docs/IMAGE_CREDITS.md).
