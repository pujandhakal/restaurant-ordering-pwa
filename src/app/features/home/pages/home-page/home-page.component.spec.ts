import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { CLOCK } from '@core/config/platform.tokens';
import { NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { ViewportService } from '@core/services/viewport.service';
import { Catalog } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { makeCatalog, makeItem, TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { BehaviorSubject, Subject } from 'rxjs';

import { HomePageComponent, POPULAR_LIMIT } from './home-page.component';

describe('HomePageComponent', () => {
  let fixture: ComponentFixture<HomePageComponent>;
  let catalog$: Subject<Catalog>;
  let notifications: jasmine.SpyObj<NotificationService>;
  /** Desktop by default; the phone tests switch it off. */
  let isDesktop$: BehaviorSubject<boolean>;
  const el = (): HTMLElement => fixture.nativeElement;
  const query = (testId: string): HTMLElement | null =>
    el().querySelector(`[data-testid="${testId}"]`);

  beforeEach(async () => {
    catalog$ = new Subject<Catalog>();
    isDesktop$ = new BehaviorSubject(true);
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);
    await TestBed.configureTestingModule({
      imports: [HomePageComponent, RouterTestingModule],
      providers: [
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
        { provide: NotificationService, useValue: notifications },
        { provide: ViewportService, useValue: { isDesktop$ } },
        // Monday lunchtime: inside the fixture's Monday 11:00–22:00 hours.
        { provide: CLOCK, useValue: () => new Date(2026, 11, 7, 12, 30) },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(HomePageComponent);
  });

  function loadCatalog(catalog = makeCatalog()): void {
    TestBed.inject(MenuStore).load();
    catalog$.next(catalog);
    fixture.detectChanges();
  }

  it('should show a loading state until the catalogue arrives', () => {
    TestBed.inject(MenuStore).load();
    fixture.detectChanges();

    expect(query('home-loading')?.getAttribute('aria-busy')).toBe('true');
    expect(el().querySelector('h1')).toBeNull();
  });

  it('should introduce the restaurant with its fees', () => {
    loadCatalog();

    expect(el().querySelector('h1')?.textContent).toContain('Test Kitchen');
    expect(query('delivery-fee')?.textContent).toContain('$2.99 delivery');
    expect(query('delivery-fee')?.textContent).toContain('free over $35.00');
    expect(query('hero-order-now')?.getAttribute('href')).toBe('/menu');
  });

  it('should link every category into the menu', () => {
    loadCatalog();

    expect(query('category-chip-drinks')?.getAttribute('href')).toBe('/menu?category=drinks');
  });

  it('should list available popular items and add them to the cart', () => {
    loadCatalog();
    const cards = el().querySelectorAll('[data-testid="popular-items"] app-menu-item-card');

    expect(cards.length).toBe(2); // Margherita and Lemonade; sold-out items are excluded
    query('menu-item-add')?.click();
    fixture.detectChanges();

    expect(TestBed.inject(CartStore).currentState.lines).toEqual([
      { itemId: 'item-1', quantity: 1, note: '' },
    ]);
    expect(notifications.success).toHaveBeenCalledWith('Added to cart', 'Margherita');
  });

  it('should order the featured dish in the chosen quantity from the hero', () => {
    loadCatalog();
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);

    query('hero-qty-increment')?.click();
    query('hero-qty-increment')?.click();
    fixture.detectChanges();
    expect(query('hero-qty')?.textContent?.trim()).toBe('3');
    expect(query('hero-total')?.textContent).toContain('$36.00');

    query('hero-order-featured')?.click();

    expect(TestBed.inject(CartStore).currentState.lines).toEqual([
      { itemId: 'item-1', quantity: 3, note: '' },
    ]);
    expect(navigate).toHaveBeenCalledWith('/cart');
  });

  it('should change quantities from the card stepper', () => {
    loadCatalog();
    TestBed.inject(CartStore).add(TEST_ITEMS[0], 2);
    fixture.detectChanges();

    el()
      .querySelector<HTMLButtonElement>('button[aria-label="Decrease quantity of Margherita"]')
      ?.click();

    expect(TestBed.inject(CartStore).currentState.lines[0].quantity).toBe(1);
  });

  it(`should show at most ${POPULAR_LIMIT} popular items`, () => {
    const many = Array.from({ length: POPULAR_LIMIT + 3 }, (_, i) =>
      makeItem({ id: `p-${i}`, slug: `popular-${i}`, name: `Dish ${i}`, tags: ['popular'] }),
    );
    loadCatalog(makeCatalog(many));

    expect(el().querySelectorAll('[data-testid="popular-items"] > li').length).toBe(POPULAR_LIMIT);
  });

  it('should offer a retry when the menu fails to load', () => {
    TestBed.inject(MenuStore).load();
    catalog$.error(new Error('offline'));
    fixture.detectChanges();

    expect(query('home-error')).not.toBeNull();
    catalog$ = new Subject<Catalog>();
    query('home-retry')?.click();
    catalog$.next(makeCatalog());
    fixture.detectChanges();

    expect(el().querySelector('h1')?.textContent).toContain('Test Kitchen');
  });

  it('should show the address, grouped opening hours and a dialable phone link', () => {
    loadCatalog();

    expect(query('restaurant-address')?.textContent).toContain('1 Test Way');
    expect(query('opening-hours')?.textContent).toContain('Mon');
    expect(query('opening-hours')?.textContent).toContain('11:00 AM – 10:00 PM');
    expect(query('opening-hours')?.textContent).toContain('Closed');
    expect(query('restaurant-phone')?.getAttribute('href')).toBe('tel:+15550100');
    expect(query('home-credits')?.getAttribute('href')).toBe('/credits');
  });

  describe('on phones and tablets', () => {
    beforeEach(() => isDesktop$.next(false));

    it('should show the app-style home instead of the hero', () => {
      loadCatalog();

      expect(el().querySelector('app-mobile-home')).not.toBeNull();
      expect(el().querySelector('app-home-hero')).toBeNull();
      // The lettering is a drawing: the heading keeps the same words as text.
      expect(el().querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Order your favourite food at Test Kitchen',
      );
      expect(el().querySelector('h1 svg')?.getAttribute('aria-hidden')).toBe('true');
      expect(query('hero-order-now')?.getAttribute('href')).toBe('/menu');
      expect(query('category-chip-drinks')?.getAttribute('href')).toBe('/menu?category=drinks');
    });

    it('should say whether the restaurant is open, with the delivery time and fee', () => {
      loadCatalog();

      const status = query('open-status')?.textContent;
      expect(status).toContain('Open until 10:00 PM');
      expect(status).toContain('30–40 min');
      expect(status).toContain('$2.99 delivery');
    });

    it('should link to the restaurant details instead of listing them', () => {
      loadCatalog();

      expect(query('home-location')?.getAttribute('href')).toBe('/info');
      expect(el().querySelector('app-restaurant-info')).toBeNull();
    });

    it('should show an even number of popular dishes and add one from its bag button', () => {
      loadCatalog();
      const tiles = el().querySelectorAll('[data-testid="popular-items"] app-food-tile');
      expect(tiles.length % 2).toBe(0);

      query('food-tile-add')?.click();
      fixture.detectChanges();

      expect(TestBed.inject(CartStore).currentState.lines).toEqual([
        { itemId: 'item-1', quantity: 1, note: '' },
      ]);
      expect(notifications.success).toHaveBeenCalledWith('Added to cart', 'Margherita');
      expect(query('food-tile-add')?.getAttribute('aria-label')).toContain('1 in cart');
      expect(query('home-cart')?.getAttribute('aria-label')).toBe('Cart, 1 item');
    });

    it('should offer new dishes that are available and not already popular', () => {
      loadCatalog(
        makeCatalog([
          makeItem({ id: 'a', slug: 'a', name: 'Poke', tags: ['new'] }),
          makeItem({ id: 'b', slug: 'b', name: 'Hit', tags: ['new', 'popular'] }),
          makeItem({ id: 'c', slug: 'c', name: 'Gone', tags: ['new'], isAvailable: false }),
        ]),
      );
      const names = Array.from(query('new-items')?.querySelectorAll('h3') ?? []);
      expect(names.map((name) => name.textContent)).toEqual(['Poke']);

      query('new-items')
        ?.querySelector<HTMLButtonElement>('[data-testid="food-tile-add"]')
        ?.click();

      expect(TestBed.inject(CartStore).currentState.lines).toEqual([
        { itemId: 'a', quantity: 1, note: '' },
      ]);
    });

    it('should leave the section out without new dishes, and end with the full menu', () => {
      loadCatalog();

      expect(query('new-items')).toBeNull();
      expect(query('home-full-menu')?.getAttribute('href')).toBe('/menu');
    });

    it('should search the menu from the search box', () => {
      loadCatalog();
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      const input = el().querySelector<HTMLInputElement>('input[type="search"]');
      if (input) input.value = '  pizza ';

      query('home-search')?.dispatchEvent(new Event('submit', { cancelable: true }));

      expect(navigate).toHaveBeenCalledWith(['/menu'], { queryParams: { q: 'pizza' } });
    });

    it('should switch layouts when the viewport changes', () => {
      loadCatalog();
      isDesktop$.next(true);
      fixture.detectChanges();

      expect(el().querySelector('app-home-hero')).not.toBeNull();
      expect(el().querySelector('app-mobile-home')).toBeNull();
    });
  });
});
