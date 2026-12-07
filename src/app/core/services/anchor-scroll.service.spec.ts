import { Location, ViewportScroller } from '@angular/common';
import { Component, NgZone } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Subscription } from 'rxjs';

import { AnchorScrollService, SMOOTH_SCROLL_CLASS } from './anchor-scroll.service';

@Component({ standalone: true, template: '' })
class BlankComponent {}

describe('AnchorScrollService', () => {
  let service: AnchorScrollService;
  let scroller: jasmine.SpyObj<ViewportScroller>;
  let subscription: Subscription;

  const isSmooth = (): boolean => document.documentElement.classList.contains(SMOOTH_SCROLL_CLASS);

  function go(url: string): void {
    TestBed.inject(NgZone).run(() => TestBed.inject(Router).navigateByUrl(url));
    tick();
  }

  beforeEach(() => {
    scroller = jasmine.createSpyObj<ViewportScroller>('ViewportScroller', [
      'setOffset',
      'scrollToPosition',
      'scrollToAnchor',
    ]);
    TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: '', pathMatch: 'full', component: BlankComponent },
          { path: 'menu', component: BlankComponent },
        ]),
      ],
      providers: [{ provide: ViewportScroller, useValue: scroller }],
    });
    service = TestBed.inject(AnchorScrollService);
    subscription = service.connect();
  });

  afterEach(() => {
    subscription.unsubscribe();
    document.documentElement.classList.remove(SMOOTH_SCROLL_CLASS);
  });

  it('should glide to a section, from where the customer is on the same page', fakeAsync(() => {
    go('/');
    go('/#visit');

    expect(isSmooth()).toBeTrue();
    expect(scroller.scrollToPosition).not.toHaveBeenCalled();
  }));

  it('should glide from the top when the section is on another page', fakeAsync(() => {
    go('/menu');
    go('/#visit');

    expect(isSmooth()).toBeTrue();
    expect(scroller.scrollToPosition).toHaveBeenCalledOnceWith([0, 0]);
  }));

  it('should keep the first load, page changes and the back button instant', fakeAsync(() => {
    TestBed.inject(Router).initialNavigation();
    go('/#visit');
    go('/menu');
    expect(isSmooth()).toBeFalse();

    TestBed.inject(Location).back();
    tick();
    expect(TestBed.inject(Router).url).toBe('/#visit');
    expect(isSmooth()).toBeFalse();
  }));

  it('should scroll again to the section that is already in the URL', () => {
    service.scrollAgain('visit');

    expect(isSmooth()).toBeTrue();
    expect(scroller.scrollToAnchor).toHaveBeenCalledOnceWith('visit');
  });
});
