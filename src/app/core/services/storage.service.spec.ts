import { TestBed } from '@angular/core/testing';
import { FakeStorage } from '@testing/fake-storage';

import { LoggerService } from './logger.service';
import { BROWSER_STORAGE, StorageService } from './storage.service';

interface Sample {
  id: string;
  qty: number;
}

const isSample = (value: unknown): value is Sample =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Sample).id === 'string' &&
  typeof (value as Sample).qty === 'number';

describe('StorageService', () => {
  let storage: FakeStorage;
  let logger: jasmine.SpyObj<LoggerService>;

  function setup(browserStorage: Storage | null): StorageService {
    TestBed.configureTestingModule({
      providers: [
        { provide: BROWSER_STORAGE, useValue: browserStorage },
        { provide: LoggerService, useValue: logger },
      ],
    });
    return TestBed.inject(StorageService);
  }

  beforeEach(() => {
    storage = new FakeStorage();
    logger = jasmine.createSpyObj<LoggerService>('LoggerService', [
      'warn',
      'error',
      'info',
      'debug',
    ]);
  });

  it('should write JSON under a namespaced, versioned key', () => {
    const service = setup(storage);

    const persisted = service.write('cart', { id: 'a', qty: 2 });

    expect(persisted).toBeTrue();
    expect(storage.getItem('roa:v1:cart')).toBe('{"id":"a","qty":2}');
  });

  it('should read back a value that passes the type guard', () => {
    const service = setup(storage);
    service.write('cart', { id: 'a', qty: 2 });

    expect(service.read('cart', isSample)).toEqual({ id: 'a', qty: 2 });
  });

  it('should return null for a missing key', () => {
    const service = setup(storage);

    expect(service.read('missing', isSample)).toBeNull();
  });

  it('should discard and remove data with an unexpected shape', () => {
    const service = setup(storage);
    storage.setItem('roa:v1:cart', '{"id":42}');

    expect(service.read('cart', isSample)).toBeNull();
    expect(storage.getItem('roa:v1:cart')).toBeNull();
    expect(logger.warn).toHaveBeenCalled();
  });

  it('should discard and remove corrupted JSON', () => {
    const service = setup(storage);
    storage.setItem('roa:v1:cart', '{not json');

    expect(service.read('cart', isSample)).toBeNull();
    expect(storage.getItem('roa:v1:cart')).toBeNull();
  });

  it('should fall back to memory when the browser store rejects writes', () => {
    const service = setup(storage);
    storage.failWrites = true;

    const persisted = service.write('cart', { id: 'b', qty: 1 });

    expect(persisted).toBeFalse();
    expect(service.read('cart', isSample)).toEqual({ id: 'b', qty: 1 });
    expect(logger.warn).toHaveBeenCalled();
  });

  it('should work entirely in memory when no browser store is available', () => {
    const service = setup(null);

    expect(service.isPersistent).toBeFalse();
    expect(service.write('cart', { id: 'c', qty: 3 })).toBeFalse();
    expect(service.read('cart', isSample)).toEqual({ id: 'c', qty: 3 });
  });

  it('should remove a value from both the browser store and memory', () => {
    const service = setup(storage);
    service.write('cart', { id: 'a', qty: 1 });

    service.remove('cart');

    expect(service.read('cart', isSample)).toBeNull();
  });

  describe('externalChanges', () => {
    // StorageEvent requires a real Storage instance as storageArea.
    const realStore = window.sessionStorage;

    afterEach(() => realStore.clear());

    it('should emit parsed values when another tab changes the key', () => {
      const service = setup(realStore);
      const received: (Sample | null)[] = [];
      const sub = service.externalChanges('cart', isSample).subscribe((v) => received.push(v));

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'roa:v1:cart',
          newValue: '{"id":"x","qty":5}',
          storageArea: realStore,
        }),
      );
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'roa:v1:cart', newValue: null, storageArea: realStore }),
      );
      sub.unsubscribe();

      expect(received).toEqual([{ id: 'x', qty: 5 }, null]);
    });

    it('should ignore changes to other keys', () => {
      const service = setup(realStore);
      const spy = jasmine.createSpy('next');
      const sub = service.externalChanges('cart', isSample).subscribe(spy);

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'roa:v1:orders',
          newValue: '[]',
          storageArea: realStore,
        }),
      );
      sub.unsubscribe();

      expect(spy).not.toHaveBeenCalled();
    });
  });
});
