import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_CONFIG, DEFAULT_APP_CONFIG } from '@core/config/app-config';
import { HapticsService } from '@core/services/haptics.service';
import { NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { Catalog } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { makeCatalog } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { Subject } from 'rxjs';

import { MenuPageComponent } from './menu-page.component';

@Component({ standalone: true, template: 'cart' })
class CartStubComponent {}

describe('MenuPageComponent', () => {
  let harness: RouterTestingHarness;
  let catalog$: Subject<Catalog>;
  let notifications: jasmine.SpyObj<NotificationService>;
  let haptics: jasmine.SpyObj<HapticsService>;
  const el = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const query = (testId: string): HTMLElement | null =>
    el().querySelector(`[data-testid="${testId}"]`);
  const sections = (): string[] =>
    Array.from(el().querySelectorAll('section h2')).map((h) => h.textContent?.trim() ?? '');

  beforeEach(fakeAsync(() => {
    catalog$ = new Subject<Catalog>();
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);
    haptics = jasmine.createSpyObj<HapticsService>('HapticsService', ['tap']);
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter([
          { path: 'menu', component: MenuPageComponent },
          { path: 'cart', component: CartStubComponent },
        ]),
        { provide: APP_CONFIG, useValue: { ...DEFAULT_APP_CONFIG, searchDebounceMs: 300 } },
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
        { provide: NotificationService, useValue: notifications },
        { provide: HapticsService, useValue: haptics },
      ],
    });
    RouterTestingHarness.create().then((h) => (harness = h));
    tick();
  }));

  function open(url: string, load = true): void {
    if (load) {
      TestBed.inject(MenuStore).load();
      catalog$.next(makeCatalog());
    }
    void harness.navigateByUrl(url);
    tick();
    harness.detectChanges();
  }

  it('should show skeletons until the menu loads', fakeAsync(() => {
    TestBed.inject(MenuStore).load();
    open('/menu', false);

    expect(query('menu-loading')?.getAttribute('aria-busy')).toBe('true');
  }));

  it('should list every category section with its dishes', fakeAsync(() => {
    open('/menu');

    expect(sections()).toEqual(['Pizza', 'Drinks']);
    expect(query('menu-section-pizza')?.querySelectorAll('app-menu-item-card').length).toBe(2);
    expect(query('menu-results-status')?.textContent).toContain('4 dishes shown');
    expect(query('category-tab-all')?.getAttribute('aria-current')).toBe('page');
  }));

  it('should show a dish photo on each category filter', fakeAsync(() => {
    open('/menu');
    const tab = query('category-tab-pizza');

    expect(tab?.querySelector('img')?.getAttribute('src')).toContain(
      makeCatalog().items[0].image.src,
    );
    expect(tab?.textContent?.trim()).toBe('Pizza');
  }));

  it('should filter by the ?category query parameter', fakeAsync(() => {
    open('/menu?category=drinks');

    expect(sections()).toEqual(['Drinks']);
    expect(query('category-tab-drinks')?.getAttribute('aria-current')).toBe('page');
    expect(query('category-tab-all')?.getAttribute('aria-current')).toBeNull();
    expect(query('category-tab-pizza')?.getAttribute('href')).toBe('/menu?category=pizza');
  }));

  it('should restore a search from the URL and highlight matches', fakeAsync(() => {
    open('/menu?q=creme');

    expect((query('menu-search') as HTMLInputElement).value).toBe('creme');
    expect(el().querySelector('mark')?.textContent).toBe('Crème');
    expect(query('menu-results-status')?.textContent).toContain('1 dish found for “creme”');
  }));

  it('should debounce typing into the URL and keep the category', fakeAsync(() => {
    open('/menu?category=pizza');
    const input = query('menu-search') as HTMLInputElement;

    input.value = 'pep';
    input.dispatchEvent(new Event('input'));
    tick(200);
    expect(TestBed.inject(Router).url).toBe('/menu?category=pizza');

    input.value = 'pepperoni';
    input.dispatchEvent(new Event('input'));
    tick(300);
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/menu?category=pizza&q=pepperoni');
    expect(el().querySelectorAll('app-menu-item-card').length).toBe(1);
  }));

  it('should let "back" undo a search but not every keystroke', fakeAsync(() => {
    // Bootstrap normally wires popstate to the router; TestBed does not.
    TestBed.inject(Router).setUpLocationChangeListener();
    open('/menu?category=drinks');
    const location = TestBed.inject(Location);
    const input = query('menu-search') as HTMLInputElement;
    const type = (value: string): void => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      tick(300);
    };

    type('lem');
    type('lemon');
    expect(TestBed.inject(Router).url).toBe('/menu?category=drinks&q=lemon');

    location.back();
    tick();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/menu?category=drinks');
    expect(input.value).toBe('');
  }));

  it('should clear the search immediately', fakeAsync(() => {
    open('/menu?q=pepperoni');

    query('menu-search-clear')?.click();
    tick(300);
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/menu');
    expect((query('menu-search') as HTMLInputElement).value).toBe('');
  }));

  it('should explain empty results and reset all filters', fakeAsync(() => {
    open('/menu?category=pizza&q=lemon');

    expect(query('menu-no-results')?.textContent).toContain('No dishes match');
    query('menu-clear-filters')?.click();
    tick(300);
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/menu');
    expect(sections()).toEqual(['Pizza', 'Drinks']);
  }));

  it('should say when a category does not exist', fakeAsync(() => {
    open('/menu?category=sushi');

    expect(query('menu-no-results')?.textContent).toContain('That category does not exist');
  }));

  it('should add dishes with feedback and show the view-cart bar', fakeAsync(() => {
    open('/menu');
    expect(query('view-cart-bar')).toBeNull();

    query('menu-item-add')?.click();
    harness.detectChanges();

    expect(TestBed.inject(CartStore).currentState.lines.length).toBe(1);
    expect(haptics.tap).toHaveBeenCalled();
    expect(notifications.success).toHaveBeenCalledWith('Added to cart', 'Margherita');
    const bar =
      el().parentElement?.querySelector('[data-testid="view-cart-bar"]') ?? query('view-cart-bar');
    expect(bar?.textContent).toContain('$12.00');
    expect(bar?.textContent).toContain('1 item');
    expect(bar?.getAttribute('href')).toBe('/cart');
  }));

  it('should update quantities from the card stepper', fakeAsync(() => {
    open('/menu');
    TestBed.inject(CartStore).add(makeCatalog().items[0], 2);
    harness.detectChanges();

    el()
      .querySelector<HTMLButtonElement>('button[aria-label="Increase quantity of Margherita"]')
      ?.click();

    expect(TestBed.inject(CartStore).currentState.lines[0].quantity).toBe(3);
  }));

  it('should offer a retry when the menu fails to load', fakeAsync(() => {
    TestBed.inject(MenuStore).load();
    catalog$.error(new Error('offline'));
    open('/menu', false);
    expect(query('menu-error')).not.toBeNull();

    catalog$ = new Subject<Catalog>();
    query('menu-retry')?.click();
    catalog$.next(makeCatalog());
    harness.detectChanges();

    expect(sections()).toEqual(['Pizza', 'Drinks']);
  }));
});
