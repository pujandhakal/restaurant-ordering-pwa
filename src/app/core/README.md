# core/

App-wide **singletons and infrastructure**. Nothing in here is feature-specific.

| Folder            | Contents                                                          |
| ----------------- | ----------------------------------------------------------------- |
| `config/`         | `APP_CONFIG` injection token, constants, provider factories       |
| `error-handling/` | `GlobalErrorHandler`, HTTP error interceptor                      |
| `guards/`         | Functional route guards (`cartNotEmptyGuard`, `orderExistsGuard`) |
| `layout/`         | App shell: top bar, bottom nav, footer, offline banner            |
| `services/`       | Storage, logger, network status, PWA update, install prompt       |

**May import:** `@env/*`, Angular, third-party libraries.
**Must not import:** `@features/*`.
See `docs/engineering_requirement.md` §3–4.
