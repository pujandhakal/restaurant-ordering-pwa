import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CLOCK } from '@core/config/platform.tokens';
import { Restaurant } from '@domain/models';
import { TEST_RESTAURANT } from '@testing/catalog.fixture';

import { OpenStatusComponent } from './open-status.component';

// Monday 2026-12-07: the fixture restaurant opens on Mondays, 11:00–22:00.
const MONDAY_LUNCH = new Date(2026, 11, 7, 12, 30);
const MONDAY_NIGHT = new Date(2026, 11, 7, 22, 30);

describe('OpenStatusComponent', () => {
  let fixture: ComponentFixture<OpenStatusComponent>;
  let now: Date;

  const text = (): string =>
    (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim() ?? '';

  function render(restaurant: Restaurant = TEST_RESTAURANT, showDelivery = false): void {
    TestBed.configureTestingModule({
      imports: [OpenStatusComponent],
      providers: [{ provide: CLOCK, useValue: () => now }],
    });
    fixture = TestBed.createComponent(OpenStatusComponent);
    fixture.componentRef.setInput('restaurant', restaurant);
    fixture.componentRef.setInput('showDelivery', showDelivery);
    fixture.detectChanges();
  }

  it('should say until when the restaurant is open', () => {
    now = MONDAY_LUNCH;
    render();

    expect(text()).toBe('Open until 10:00 PM');
  });

  it('should add the delivery time and fee on request', () => {
    now = MONDAY_LUNCH;
    render(TEST_RESTAURANT, true);

    expect(text()).toBe('Open until 10:00 PM · 30–40 min · $2.99 delivery');
  });

  it('should say when a closed restaurant opens, without a delivery time that does not apply', () => {
    now = new Date(2026, 11, 7, 8, 0);
    render(TEST_RESTAURANT, true);

    expect(text()).toBe('Closed · opens 11:00 AM · order ahead');
  });

  it('should only say "Closed" when there are no opening hours', () => {
    now = MONDAY_LUNCH;
    render({ ...TEST_RESTAURANT, openingHours: [] });

    expect(text()).toBe('Closed');
  });

  it('should check the time again when the app returns to the foreground', () => {
    now = MONDAY_LUNCH;
    render();
    now = MONDAY_NIGHT;

    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();

    expect(text()).toContain('Closed');
  });
});
