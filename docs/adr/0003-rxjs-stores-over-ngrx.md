# 0003. Lightweight RxJS stores instead of NgRx

- **Status:** Accepted
- **Date:** 2026-12-03

## Context

The app has three small state slices: menu catalogue, cart and orders. Angular 15 has no Signals.
NgRx adds actions, reducers, effects and selectors, with real bundle and boilerplate costs.

## Decision

Each slice is an injectable store in `domain/state/` that holds a private `BehaviorSubject<State>`, exposes
`readonly state$` plus memoised selectors, and changes state only through command methods with immutable updates.
Persistence goes through `StorageService`.

## Consequences

- Little boilerplate, easy to unit test, and no extra dependency.
- The same unidirectional, immutable pattern as NgRx, so a later migration would be mechanical if the app grows.
- No Redux DevTools time-travel. This is acceptable at this scale.
