/** In-memory `Storage` double for unit tests. Set `failWrites` to simulate a full or blocked store. */
export class FakeStorage implements Storage {
  [name: string]: unknown;

  failWrites = false;
  private readonly data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  clear(): void {
    this.data.clear();
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    }
    this.data.set(key, value);
  }
}
