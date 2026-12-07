import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HapticsService } from '@core/services/haptics.service';
import { NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { Catalog } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { makeCatalog, TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { Subject } from 'rxjs';

import { ItemDetailPageComponent } from './item-detail-page.component';

@Component({ standalone: true, template: 'menu list' })
class MenuStubComponent {}

describe('ItemDetailPageComponent', () => {
  let harness: RouterTestingHarness;
  let catalog$: Subject<Catalog>;
  let notifications: jasmine.SpyObj<NotificationService>;
  const el = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const query = (testId: string): HTMLElement | null =>
    el().querySelector(`[data-testid="${testId}"]`);

  beforeEach(fakeAsync(() => {
    catalog$ = new Subject<Catalog>();
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter([
          { path: 'menu', component: MenuStubComponent },
          { path: 'menu/:itemSlug', component: ItemDetailPageComponent },
        ]),
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
        { provide: NotificationService, useValue: notifications },
        { provide: HapticsService, useValue: jasmine.createSpyObj('HapticsService', ['tap']) },
      ],
    });
    RouterTestingHarness.create().then((h) => (harness = h));
    tick();
  }));

  function open(url: string, load = true): void {
    TestBed.inject(MenuStore).load();
    if (load) {
      catalog$.next(makeCatalog());
    }
    void harness.navigateByUrl(url);
    tick();
    harness.detectChanges();
  }

  it('should describe the dish', fakeAsync(() => {
    open('/menu/pepperoni');

    expect(el().querySelector('h1')?.textContent).toContain('Pepperoni');
    expect(query('detail-price')?.textContent).toContain('$15.00');
    expect(el().textContent).toContain('Spicy');
    expect(el().textContent).toContain('800 kcal');
    expect(el().querySelector('a.detail__category')?.getAttribute('href')).toBe(
      '/menu?category=pizza',
    );
  }));

  it('should show the main ingredients with their drawings', fakeAsync(() => {
    const ingredients = [
      { name: 'Tomato', art: 'tomato' },
      { name: 'Fresh basil', art: 'basil' },
    ];
    TestBed.inject(MenuStore).load();
    catalog$.next({ ...makeCatalog(), items: [{ ...TEST_ITEMS[0], ingredients }] });
    void harness.navigateByUrl('/menu/margherita');
    tick();
    harness.detectChanges();

    const list = Array.from(query('detail-ingredients')?.querySelectorAll('li') ?? []);
    expect(list.map((li) => li.textContent?.trim())).toEqual(['Tomato', 'Fresh basil']);
    expect(list[1].querySelector('img')?.getAttribute('src')).toBe(
      'assets/images/food-art/basil.svg',
    );
    expect(el().querySelectorAll('app-dish-stage .stage__ingredient').length).toBe(2);
  }));

  it('should add the chosen quantity and note, then return to the menu', fakeAsync(() => {
    open('/menu/margherita');
    el()
      .querySelector<HTMLButtonElement>('button[aria-label="Increase quantity of Margherita"]')
      ?.click();
    harness.detectChanges();
    const note = query('detail-note') as HTMLTextAreaElement;
    note.value = '  no basil  ';
    note.dispatchEvent(new Event('input'));
    harness.detectChanges();

    expect(el().textContent).toContain('12/200 characters');
    expect(query('detail-add')?.textContent).toContain('$24.00');
    query('detail-add')?.click();
    tick();

    expect(TestBed.inject(CartStore).currentState.lines).toEqual([
      { itemId: 'item-1', quantity: 2, note: 'no basil' },
    ]);
    expect(notifications.success).toHaveBeenCalledWith('Added to cart', '2 × Margherita');
    expect(TestBed.inject(Router).url).toBe('/menu');
  }));

  it('should go back in history when the customer came from within the app', fakeAsync(() => {
    open('/menu');
    void harness.navigateByUrl('/menu/margherita');
    tick();
    harness.detectChanges();
    const location = TestBed.inject(Location);
    spyOn(location, 'back');

    query('detail-back')?.click();

    expect(location.back).toHaveBeenCalled();
  }));

  it('should show how many are already in the cart', fakeAsync(() => {
    TestBed.inject(CartStore).add(TEST_ITEMS[0], 3);
    open('/menu/margherita');

    expect(query('detail-in-cart')?.textContent).toContain('3 already in your cart');
  }));

  it('should not offer sold-out dishes', fakeAsync(() => {
    open('/menu/sold-out-soda');

    expect(query('detail-sold-out')).not.toBeNull();
    expect(query('detail-add')).toBeNull();
  }));

  it('should explain an unknown dish', fakeAsync(() => {
    open('/menu/unicorn-steak');

    expect(query('detail-not-found')?.textContent).toContain("We couldn't find that dish");
  }));

  it('should show loading and error states', fakeAsync(() => {
    open('/menu/margherita', false);
    expect(query('detail-loading')).not.toBeNull();

    catalog$.error(new Error('offline'));
    harness.detectChanges();
    expect(query('detail-error')).not.toBeNull();
  }));
});
