# Architecture Decision Records

Each significant or hard-to-reverse decision gets one file: `NNNN-kebab-case-title.md`.

## Index

| ADR                                           | Title                                             | Status             |
| --------------------------------------------- | ------------------------------------------------- | ------------------ |
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions                     | Accepted           |
| [0002](0002-angular-15-standalone.md)         | Angular 15 with standalone components, on Node 18 | Accepted           |
| [0003](0003-rxjs-stores-over-ngrx.md)         | Lightweight RxJS stores instead of NgRx           | Accepted           |
| [0004](0004-hosting-netlify.md)               | Host on Netlify                                   | Superseded by 0005 |
| [0005](0005-hosting-railway.md)               | Host on Railway                                   | Accepted           |

## Template

```markdown
# NNNN. Title

- **Status:** Proposed | Accepted | Superseded by NNNN
- **Date:** YYYY-MM-DD

## Context

What problem or force drives this decision?

## Decision

What we decided, stated clearly.

## Consequences

Positive, negative and neutral outcomes; follow-up work.
```
