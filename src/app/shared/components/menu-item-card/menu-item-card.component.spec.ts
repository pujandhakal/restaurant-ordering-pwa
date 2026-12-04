import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { MenuItem } from '@domain/models';
import { makeItem } from '@testing/catalog.fixture';

import { MenuItemCardComponent, MenuItemCardLayout } from './menu-item-card.component';

@Component({
  standalone: true,
  imports: [MenuItemCardComponent],
  template: `
    <app-menu-item-card
      [item]="item"
      [quantity]="quantity"
      [layout]="layout"
      [headingLevel]="headingLevel"
      [highlight]="highlight"
      (add)="added = $event"
      (quantityChange)="changed = $event"
    ></app-menu-item-card>
  `,
})
class HostComponent {
  item: MenuItem = makeItem({ tags: ['vegetarian', 'vegan', 'spicy', 'popular'] });
  quantity = 0;
  layout: MenuItemCardLayout = 'card';
  headingLevel: 2 | 3 = 3;
  highlight = '';
  added: MenuItem | null = null;
  changed: number | null = null;
}

describe('MenuItemCardComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  const el = (): HTMLElement => fixture.nativeElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent, RouterTestingModule],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should show the name linking to the detail page, price and badges', () => {
    const link = el().querySelector<HTMLAnchorElement>('h3 a.card__link');

    expect(link?.textContent?.trim()).toBe('Margherita');
    expect(link?.getAttribute('href')).toBe('/menu/margherita');
    expect(el().querySelector('[data-testid="menu-item-price"]')?.textContent).toContain('$12.00');
    const badges = Array.from(el().querySelectorAll('.badge')).map((b) => b.textContent?.trim());
    expect(badges).toEqual(['Vegan', 'Spicy', 'Popular']);
  });

  it('should emit add with an accessible label', () => {
    const button = el().querySelector<HTMLButtonElement>('[data-testid="menu-item-add"]');

    expect(button?.getAttribute('aria-label')).toBe('Add Margherita to cart');
    button?.click();
    expect(host.added).toBe(host.item);
  });

  it('should show a stepper once the item is in the cart', () => {
    host.quantity = 2;
    fixture.detectChanges();

    expect(el().querySelector('[data-testid="menu-item-add"]')).toBeNull();
    const increase = el().querySelector<HTMLButtonElement>(
      'button[aria-label="Increase quantity of Margherita"]',
    );
    increase?.click();
    expect(host.changed).toBe(3);
  });

  it('should mark sold-out items and offer no add control', () => {
    host.item = makeItem({ isAvailable: false });
    fixture.detectChanges();

    expect(el().querySelector('[data-testid="menu-item-sold-out"]')).not.toBeNull();
    expect(el().querySelector('[data-testid="menu-item-add"]')).toBeNull();
    expect(el().querySelector('.card--unavailable')).not.toBeNull();
  });

  it('should support the row layout and an h2 heading', () => {
    host.layout = 'row';
    host.headingLevel = 2;
    fixture.detectChanges();

    expect(el().querySelector('.card--row h2')).not.toBeNull();
    expect(fixture.debugElement.queryAll(By.css('.badge')).length).toBe(2);
  });

  it('should highlight search matches in the name and description', () => {
    host.highlight = 'marg basil';
    fixture.detectChanges();

    const marks = Array.from(el().querySelectorAll('mark')).map((m) => m.textContent);
    expect(marks).toEqual(['Marg', 'basil']);
    expect(el().querySelector('h3')?.textContent?.trim()).toBe('Margherita');
  });

  it('should render the adaptive layout', () => {
    host.layout = 'adaptive';
    fixture.detectChanges();

    expect(el().querySelector('.card--adaptive')).not.toBeNull();
  });
});
