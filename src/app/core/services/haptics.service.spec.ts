import { TestBed } from '@angular/core/testing';

import { HapticsService } from './haptics.service';

describe('HapticsService', () => {
  let service: HapticsService;
  let vibrate: jasmine.Spy;

  function preferReducedMotion(reduce: boolean): void {
    spyOn(window, 'matchMedia').and.returnValue({ matches: reduce } as MediaQueryList);
  }

  beforeEach(() => {
    service = TestBed.inject(HapticsService);
    vibrate = jasmine.createSpy('vibrate').and.returnValue(true);
    // An own property shadows Navigator.prototype.vibrate for the duration of a test.
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  });

  afterEach(() => {
    delete (navigator as Partial<Navigator>).vibrate;
  });

  it('should vibrate briefly when supported', () => {
    preferReducedMotion(false);
    service.tap();

    expect(vibrate).toHaveBeenCalledOnceWith(12);
  });

  it('should respect reduced motion', () => {
    preferReducedMotion(true);
    service.tap();

    expect(vibrate).not.toHaveBeenCalled();
  });

  it('should do nothing without the Vibration API', () => {
    preferReducedMotion(false);
    Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true });

    expect(() => service.tap()).not.toThrow();
  });
});
