import { Store } from './store';

interface CounterState {
  count: number;
  label: string;
}

class CounterStore extends Store<CounterState> {
  readonly count$ = this.select((s) => s.count);

  constructor() {
    super({ count: 0, label: 'a' });
  }

  get current(): CounterState {
    return this.snapshot;
  }

  increment(): void {
    this.setState((s) => ({ ...s, count: s.count + 1 }));
  }

  rename(label: string): void {
    this.setState((s) => ({ ...s, label }));
  }
}

describe('Store', () => {
  it('should expose the initial state and apply updates immutably', () => {
    const store = new CounterStore();
    const before = store.current;

    store.increment();

    expect(before).toEqual({ count: 0, label: 'a' });
    expect(store.current).toEqual({ count: 1, label: 'a' });
    expect(store.current).not.toBe(before);
  });

  it('should only emit selected values when they change', () => {
    const store = new CounterStore();
    const counts: number[] = [];
    const sub = store.count$.subscribe((c) => counts.push(c));

    store.rename('b');
    store.increment();
    store.rename('c');
    sub.unsubscribe();

    expect(counts).toEqual([0, 1]);
  });

  it('should replay the full state to late subscribers', () => {
    const store = new CounterStore();
    store.increment();
    let seen: CounterState | undefined;

    store.state$.subscribe((s) => (seen = s)).unsubscribe();

    expect(seen?.count).toBe(1);
  });
});
