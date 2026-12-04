import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { CLOCK } from '@core/config/platform.tokens';
import { NotificationService } from '@core/services/notification.service';
import { BROWSER_STORAGE } from '@core/services/storage.service';
import { Catalog } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { CartStore } from '@domain/state/cart.store';
import { MenuStore } from '@domain/state/menu.store';
import { makeCatalog, makeItem, TEST_ITEMS } from '@testing/catalog.fixture';
import { FakeStorage } from '@testing/fake-storage';
import { MessageService } from 'primeng/api';
import { Subject } from 'rxjs';

import { HomePageComponent, POPULAR_LIMIT } from './home-page.component';

// Monday 2026-12-07, 12:30 local time: inside the fixture's Monday 11:00–22:00 hours.
const MONDAY_LUNCH = new Date(2026, 11, 7, 12, 30);

describe('HomePageComponent', () => {
  let fixture: ComponentFixture<HomePageComponent>;
  let catalog$: Subject<Catalog>;
  let notifications: jasmine.SpyObj<NotificationService>;
  let now: Date;
  const el = (): HTMLElement => fixture.nativeElement;
  const query = (testId: string): HTMLElement | null =>
    el().querySelector(`[data-testid="${testId}"]`);

  beforeEach(async () => {
    catalog$ = new Subject<Catalog>();
    now = MONDAY_LUNCH;
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);
    await TestBed.configureTestingModule({
      imports: [HomePageComponent, RouterTestingModule],
      providers: [
        provideNoopAnimations(),
        MessageService,
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BROWSER_STORAGE, useValue: new FakeStorage() },
        { provide: NotificationService, useValue: notifications },
        { provide: CLOCK, useValue: () => now },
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

  it('should introduce the restaurant with its open status and fees', () => {
    loadCatalog();

    expect(el().querySelector('h1')?.textContent).toContain('Test Kitchen');
    expect(query('open-status')?.textContent).toContain('Open now · until 10:00 PM');
    expect(query('delivery-fee')?.textContent).toContain('$2.99 delivery');
    expect(query('delivery-fee')?.textContent).toContain('free over $35.00');
    expect(query('hero-order-now')?.getAttribute('href')).toBe('/menu');
    expect(query('hero-view-cart')).toBeNull();
  });

  it('should say when the restaurant is closed and when it opens', () => {
    now = new Date(2026, 11, 7, 8, 0);
    loadCatalog();

    expect(query('open-status')?.textContent).toContain('Closed now · opens 11:00 AM');
  });

  it('should link every category into the menu', () => {
    loadCatalog();

    expect(query('category-chip-all')?.getAttribute('href')).toBe('/menu');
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
    expect(query('hero-view-cart')?.textContent).toContain('View cart (1 item)');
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
});
