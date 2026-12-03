import { BehaviorSubject, distinctUntilChanged, map, Observable, shareReplay } from 'rxjs';

/**
 * Minimal RxJS state container (ADR-0003): a private BehaviorSubject, immutable updates through
 * `setState`, and memoised selectors. Subclasses expose intention-revealing commands and selectors.
 */
export abstract class Store<S extends object> {
  private readonly subject: BehaviorSubject<S>;

  /** Emits the full state on every change. */
  readonly state$: Observable<S>;

  protected constructor(initialState: S) {
    this.subject = new BehaviorSubject<S>(initialState);
    this.state$ = this.subject.asObservable();
  }

  /** Current state, for synchronous reads inside commands. */
  protected get snapshot(): S {
    return this.subject.getValue();
  }

  /** Replaces state with the result of `reducer`. The reducer must not mutate its argument. */
  protected setState(reducer: (state: S) => S): void {
    this.subject.next(reducer(this.subject.getValue()));
  }

  /** A derived stream that only emits when the projected value changes. */
  protected select<R>(
    project: (state: S) => R,
    compare: (previous: R, current: R) => boolean = Object.is,
  ): Observable<R> {
    return this.state$.pipe(
      map(project),
      distinctUntilChanged(compare),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
  }
}
