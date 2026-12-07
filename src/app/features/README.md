# features/

One folder per **route-level, lazy-loaded** feature.

```
<feature>/
├── components/        # presentational, used only by this feature
├── pages/             # smart route components (inject stores, build vm$)
└── <feature>.routes.ts  # the ONLY entry point referenced from app.routes.ts
```

| Feature              | Route(s)                       | Journey steps |
| -------------------- | ------------------------------ | ------------- |
| `home`               | `/`                            | 1–3           |
| `menu`               | `/menu`, `/menu/:itemSlug`     | 3–7           |
| `cart`               | `/cart`                        | 8–9           |
| `checkout`           | `/checkout/:step`              | 10–14         |
| `order-confirmation` | `/order-confirmation/:orderId` | 15            |
| `not-found`          | `**`                           | —             |

**May import:** `@core/*`, `@domain/*`, `@shared/*`.
**Must not import:** another feature. Shared needs go to `domain/` or `shared/`.
