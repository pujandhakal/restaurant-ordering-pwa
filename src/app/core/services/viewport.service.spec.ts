import { DOCUMENT } from '@angular/common';
import { Injector } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ViewportService } from './viewport.service';

describe('ViewportService', () => {
  let query: EventTarget & { matches: boolean };
  let service: ViewportService;

  function resize(isDesktop: boolean): void {
    query.matches = isDesktop;
    query.dispatchEvent(Object.assign(new Event('change'), { matches: isDesktop }));
  }

  beforeEach(() => {
    query = Object.assign(new EventTarget(), { matches: false });
    service = Injector.create({
      providers: [
        { provide: ViewportService },
        { provide: DOCUMENT, useValue: { defaultView: { matchMedia: () => query } } },
      ],
    }).get(ViewportService);
  });

  it('should follow the size of the window', () => {
    const seen: boolean[] = [];
    const subscription = service.isDesktop$.subscribe((value) => seen.push(value));
    resize(true);
    subscription.unsubscribe();

    expect(seen).toEqual([false, true]);
  });

  it('should report the current size, not the first one, to a page that is opened again', async () => {
    service.isDesktop$.subscribe().unsubscribe(); // the home page is opened and left
    resize(true);

    expect(await firstValueFrom(service.isDesktop$)).toBeTrue();
  });
});
