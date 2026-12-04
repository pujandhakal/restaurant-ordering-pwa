import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartLineView } from '@domain/models';
import { makeItem } from '@testing/catalog.fixture';

import { CartLineComponent } from './cart-line.component';

@Component({
  standalone: true,
  imports: [CartLineComponent],
  template: `<app-cart-line
    [line]="line"
    [maxQuantity]="3"
    (quantityChange)="quantity = $event"
    (remove)="removed = true"
  ></app-cart-line>`,
})
class HostComponent {
  line: CartLineView = { item: makeItem(), quantity: 2, note: 'no basil', lineTotalMinor: 2400 };
  quantity = 0;
  removed = false;
}

describe('CartLineComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('should show the dish, note, unit price and line total', () => {
    expect(el().querySelector('h2 a')?.getAttribute('href')).toBe('/menu/margherita');
    expect(el().textContent).toContain('$12.00 each');
    expect(el().querySelector('[data-testid="cart-line-total"]')?.textContent).toContain('$24.00');
    expect(el().querySelector('[data-testid="cart-line-note"]')?.textContent).toContain('no basil');
  });

  it('should emit quantity changes and removal', () => {
    el()
      .querySelector<HTMLButtonElement>('button[aria-label="Increase quantity of Margherita"]')
      ?.click();
    const remove = el().querySelector<HTMLButtonElement>('[data-testid="cart-line-remove"]');
    remove?.click();

    expect(fixture.componentInstance.quantity).toBe(3);
    expect(fixture.componentInstance.removed).toBeTrue();
    expect(remove?.getAttribute('aria-label')).toBe('Remove Margherita from cart');
  });

  it('should hide an empty note', () => {
    fixture.componentInstance.line = { ...fixture.componentInstance.line, note: '' };
    fixture.detectChanges();

    expect(el().querySelector('[data-testid="cart-line-note"]')).toBeNull();
  });
});
