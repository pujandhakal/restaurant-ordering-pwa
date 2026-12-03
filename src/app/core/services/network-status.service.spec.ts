import { TestBed } from '@angular/core/testing';

import { NetworkStatusService } from './network-status.service';

describe('NetworkStatusService', () => {
  it('should start with the navigator state and follow online/offline events without repeats', () => {
    const service = TestBed.inject(NetworkStatusService);
    const states: boolean[] = [];
    const sub = service.isOnline$.subscribe((s) => states.push(s));

    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    sub.unsubscribe();

    expect(states[0]).toBe(navigator.onLine);
    expect(states.slice(-2)).toEqual([false, true]);
    expect(states.every((s, i) => i === 0 || s !== states[i - 1])).toBeTrue();
  });
});
