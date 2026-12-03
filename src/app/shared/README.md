# shared/

**Reusable, stateless** building blocks used by two or more features.

| Folder        | Contents                                                         |
| ------------- | ---------------------------------------------------------------- |
| `components/` | Presentational components (inputs/outputs only, no store access) |
| `directives/` | Generic attribute/structural directives                          |
| `pipes/`      | Pure pipes (`money`, `highlight`)                                |
| `utils/`      | Generic helpers with no business logic                           |
| `validators/` | Reusable form validators                                         |

**May import:** Angular, PrimeNG, and **types** from `@domain/models`.
**Must not import:** `@core/*`, `@features/*`, or domain stores/repositories.
A component moves here only once a second feature needs it.
