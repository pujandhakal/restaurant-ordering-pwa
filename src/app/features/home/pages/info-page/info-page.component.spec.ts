import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { CLOCK } from '@core/config/platform.tokens';
import { BackNavigationService } from '@core/services/back-navigation.service';
import { Catalog } from '@domain/models';
import { MenuRepository } from '@domain/repositories/menu.repository';
import { MenuStore } from '@domain/state/menu.store';
import { makeCatalog } from '@testing/catalog.fixture';
import { Subject } from 'rxjs';

import { InfoPageComponent } from './info-page.component';

describe('InfoPageComponent', () => {
  let fixture: ComponentFixture<InfoPageComponent>;
  let catalog$: Subject<Catalog>;
  let navigation: jasmine.SpyObj<BackNavigationService>;
  const query = (testId: string): HTMLElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector(`[data-testid="${testId}"]`);

  beforeEach(() => {
    catalog$ = new Subject<Catalog>();
    navigation = jasmine.createSpyObj<BackNavigationService>('BackNavigationService', ['back']);
    TestBed.configureTestingModule({
      imports: [InfoPageComponent, RouterTestingModule],
      providers: [
        { provide: MenuRepository, useValue: { getCatalog: () => catalog$ } },
        { provide: BackNavigationService, useValue: navigation },
        // Monday lunchtime: inside the fixture's Monday 11:00–22:00 hours.
        { provide: CLOCK, useValue: () => new Date(2026, 11, 7, 12, 30) },
      ],
    });
    fixture = TestBed.createComponent(InfoPageComponent);
    TestBed.inject(MenuStore).load();
    fixture.detectChanges();
  });

  it('should show a loading state until the catalogue arrives', () => {
    expect(query('info-loading')?.getAttribute('aria-busy')).toBe('true');
    expect(query('restaurant-phone')).toBeNull();
  });

  it('should show the status, address, hours, delivery facts and a call button', () => {
    catalog$.next(makeCatalog());
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Test Kitchen');
    expect(query('open-status')?.textContent).toContain('Open until 10:00 PM');
    expect(query('restaurant-address')?.textContent).toContain('1 Test Way');
    expect(query('opening-hours')?.textContent).toContain('11:00 AM – 10:00 PM');
    expect(query('delivery-fee')?.textContent).toContain('$2.99, free over $35.00');
    expect(query('restaurant-phone')?.getAttribute('href')).toBe('tel:+15550100');
    expect(query('restaurant-phone')?.textContent).toContain('Call +1 555-0100');
  });

  it('should always link to the image credits (the photo licences require it)', () => {
    expect(query('info-credits')?.getAttribute('href')).toBe('/credits');

    catalog$.error(new Error('offline'));
    fixture.detectChanges();

    expect(query('info-credits')?.getAttribute('href')).toBe('/credits');
  });

  it('should offer a retry when the details fail to load', () => {
    catalog$.error(new Error('offline'));
    fixture.detectChanges();
    expect(query('info-error')).not.toBeNull();

    catalog$ = new Subject<Catalog>();
    query('info-retry')?.click();
    catalog$.next(makeCatalog());
    fixture.detectChanges();

    expect(query('info-error')).toBeNull();
    expect(query('restaurant-address')).not.toBeNull();
  });

  it('should go back, or home after a direct visit', () => {
    query('info-back')?.click();

    expect(navigation.back).toHaveBeenCalledOnceWith('/');
  });
});
