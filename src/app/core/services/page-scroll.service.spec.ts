import { DOCUMENT } from '@angular/common';
import { Injector, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { PageScrollService, SCROLLED_CLASS } from './page-scroll.service';

describe('PageScrollService', () => {
  it('should mark the page as scrolled until disconnected', () => {
    const view = Object.assign(new EventTarget(), { scrollY: 0 });
    const { classList } = document.createElement('div');
    const disconnect = Injector.create({
      providers: [
        { provide: PageScrollService },
        { provide: DOCUMENT, useValue: { defaultView: view, documentElement: { classList } } },
        { provide: NgZone, useValue: TestBed.inject(NgZone) },
      ],
    })
      .get(PageScrollService)
      .connect();
    const scrollTo = (y: number): void => {
      view.scrollY = y;
      view.dispatchEvent(new Event('scroll'));
    };
    expect(classList).not.toContain(SCROLLED_CLASS);

    scrollTo(5);
    expect(classList).toContain(SCROLLED_CLASS);

    scrollTo(0);
    expect(classList).not.toContain(SCROLLED_CLASS);

    scrollTo(5);
    disconnect();
    scrollTo(9);
    expect(classList).not.toContain(SCROLLED_CLASS);
  });
});
