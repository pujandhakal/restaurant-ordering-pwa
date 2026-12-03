import { DOCUMENT } from '@angular/common';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { EMPTY, filter, fromEvent, map, Observable } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { LoggerService } from './logger.service';

/** Narrows untrusted parsed JSON to a known shape. */
export type TypeGuard<T> = (value: unknown) => value is T;

/**
 * The browser's localStorage, or `null` when it is unavailable
 * (for example, blocked by privacy settings or some private-browsing modes).
 */
export const BROWSER_STORAGE = new InjectionToken<Storage | null>('BROWSER_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      const storage = inject(DOCUMENT).defaultView?.localStorage ?? null;
      if (!storage) {
        return null;
      }
      const probe = '__storage_probe__';
      storage.setItem(probe, probe);
      storage.removeItem(probe);
      return storage;
    } catch {
      return null;
    }
  },
});

/**
 * Namespaced, versioned, fault-tolerant JSON persistence (engineering_requirement §7).
 *
 * - Keys are stored as `<namespace>:v<version>:<key>`.
 * - Every read is validated with a type guard. Invalid or corrupted data is discarded.
 * - When localStorage is unavailable or full, values fall back to in-memory storage for the session.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly storage = inject(BROWSER_STORAGE);
  private readonly logger = inject(LoggerService);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly memory = new Map<string, string>();
  private readonly prefix: string;

  constructor() {
    const { namespace, version } = inject(APP_CONFIG).storage;
    this.prefix = `${namespace}:v${version}:`;
  }

  /** Whether values survive a reload (false when running on the in-memory fallback). */
  get isPersistent(): boolean {
    return this.storage !== null;
  }

  /** Returns the stored value if it passes `guard`; otherwise `null` (invalid data is removed). */
  read<T>(key: string, guard: TypeGuard<T>): T | null {
    const raw = this.readRaw(this.fullKey(key));
    return raw === null ? null : this.parse(key, raw, guard);
  }

  /** Persists `value` as JSON. Returns `false` if it could only be kept in memory. */
  write<T>(key: string, value: T): boolean {
    const fullKey = this.fullKey(key);
    const raw = JSON.stringify(value);

    if (this.storage) {
      try {
        this.storage.setItem(fullKey, raw);
        this.memory.delete(fullKey);
        return true;
      } catch (error) {
        this.logger.warn(
          `Could not persist "${key}"; keeping it in memory for this session.`,
          error,
        );
      }
    }
    this.memory.set(fullKey, raw);
    return false;
  }

  remove(key: string): void {
    const fullKey = this.fullKey(key);
    this.memory.delete(fullKey);
    try {
      this.storage?.removeItem(fullKey);
    } catch (error) {
      this.logger.warn(`Could not remove "${key}" from storage.`, error);
    }
  }

  /**
   * Emits when another tab changes `key` (the `storage` event never fires in the tab that wrote).
   * Emits `null` when the value was removed or is invalid.
   */
  externalChanges<T>(key: string, guard: TypeGuard<T>): Observable<T | null> {
    if (!this.window || !this.storage) {
      return EMPTY;
    }
    const fullKey = this.fullKey(key);
    return fromEvent<StorageEvent>(this.window, 'storage').pipe(
      filter((event) => event.storageArea === this.storage && event.key === fullKey),
      map((event) => (event.newValue === null ? null : this.parse(key, event.newValue, guard))),
    );
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  private readRaw(fullKey: string): string | null {
    const inMemory = this.memory.get(fullKey);
    if (inMemory !== undefined) {
      return inMemory;
    }
    try {
      return this.storage?.getItem(fullKey) ?? null;
    } catch {
      return null;
    }
  }

  private parse<T>(key: string, raw: string, guard: TypeGuard<T>): T | null {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (guard(parsed)) {
        return parsed;
      }
      this.logger.warn(`Discarding stored "${key}": unexpected shape.`);
    } catch {
      this.logger.warn(`Discarding stored "${key}": invalid JSON.`);
    }
    this.remove(key);
    return null;
  }
}
