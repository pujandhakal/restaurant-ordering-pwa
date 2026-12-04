import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FulfilmentType, PriceBreakdown } from '@domain/models';

import { OrderSummaryComponent } from './order-summary.component';

const PRICING: PriceBreakdown = {
  itemCount: 3,
  subtotalMinor: 2500,
  deliveryFeeMinor: 299,
  taxMinor: 200,
  totalMinor: 2999,
  meetsMinimumOrder: true,
  amountToMinimumMinor: 0,
  amountToFreeDeliveryMinor: 1000,
};

@Component({
  standalone: true,
  imports: [OrderSummaryComponent],
  template: `
    <app-order-summary
      [pricing]="pricing"
      [fulfilmentType]="type"
      [taxRateBasisPoints]="taxRate"
      [headingLevel]="level"
      [showFreeDeliveryHint]="hint"
    >
      <button type="button">Checkout</button>
    </app-order-summary>
  `,
})
class HostComponent {
  pricing = PRICING;
  type: FulfilmentType = 'delivery';
  level: 2 | 3 = 2;
  hint = true;
  taxRate: number | null = 825;
}

describe('OrderSummaryComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const text = (testId: string): string =>
    (fixture.nativeElement as HTMLElement)
      .querySelector(`[data-testid="${testId}"]`)
      ?.textContent?.trim() ?? '';

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('should list subtotal, delivery fee, tax and total', () => {
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h2')?.textContent).toContain('Order summary');
    expect(el.textContent).toContain('Subtotal (3 items)');
    expect(text('summary-subtotal')).toBe('$25.00');
    expect(text('summary-delivery')).toBe('$2.99');
    expect(el.textContent).toContain('Tax (8.25%)');
    expect(text('summary-tax')).toBe('$2.00');
    expect(text('summary-total')).toBe('$29.99');
    expect(text('summary-free-delivery')).toContain('Add $10.00 more for free delivery');
    expect(el.querySelector('button')?.textContent).toBe('Checkout');
  });

  it('should show free delivery, pickup and a smaller heading', () => {
    const host = fixture.componentInstance;
    host.pricing = { ...PRICING, itemCount: 1, deliveryFeeMinor: 0, amountToFreeDeliveryMinor: 0 };
    host.level = 3;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(text('summary-delivery')).toBe('Free');
    expect(el.textContent).toContain('Subtotal (1 item)');
    expect(el.querySelector('h3')).not.toBeNull();
    expect(text('summary-free-delivery')).toBe('');

    host.type = 'pickup';
    host.pricing = { ...PRICING, amountToFreeDeliveryMinor: null };
    fixture.detectChanges();
    expect(el.textContent).toContain('Pickup');
    expect(text('summary-delivery')).toBe('No fee');
  });

  it('should hide the free-delivery hint and an unknown tax rate on request', () => {
    fixture.componentInstance.hint = false;
    fixture.componentInstance.taxRate = null;
    fixture.detectChanges();

    expect(text('summary-free-delivery')).toBe('');
    expect((fixture.nativeElement as HTMLElement).textContent).toMatch(/Tax\s*\$2\.00/);
  });
});
