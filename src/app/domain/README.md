# domain/

**Business logic and state.** Contains no UI code (no components, templates, or PrimeNG).

| Folder          | Contents                                                                   |
| --------------- | -------------------------------------------------------------------------- |
| `models/`       | Readonly interfaces and union types (`MenuItem`, `CartLine`, `Order` …)    |
| `repositories/` | Abstract repositories and mock-JSON implementations (swappable for an API) |
| `state/`        | RxJS stores: `menu.store`, `cart.store`, `order.store`                     |
| `utils/`        | Pure functions: pricing, money (integer minor units), ID generation        |

**May import:** `@core/*`.
**Must not import:** `@features/*`, `@shared/*`.
Coverage target: **≥ 90 %**. See `docs/engineering_requirement.md` §3, §7.
