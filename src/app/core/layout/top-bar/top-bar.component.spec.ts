import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { PRIMARY_NAV } from '../navigation';
import { TopBarComponent } from './top-bar.component';

describe('TopBarComponent', () => {
  let fixture: ComponentFixture<TopBarComponent>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TopBarComponent, RouterTestingModule] });
    fixture = TestBed.createComponent(TopBarComponent);
    fixture.componentRef.setInput('appName', 'Ember & Thyme');
    fixture.componentRef.setInput('navItems', PRIMARY_NAV);
    host = fixture.nativeElement;
  });

  it('should link the brand to the home page', () => {
    fixture.detectChanges();
    const brand = host.querySelector<HTMLAnchorElement>('[data-testid="brand-link"]');

    expect(brand?.textContent).toContain('Ember & Thyme');
    expect(brand?.getAttribute('href')).toBe('/');
  });

  it('should render the primary navigation', () => {
    fixture.detectChanges();
    const labels = Array.from(host.querySelectorAll('.top-bar__link')).map((a) =>
      a.textContent?.trim(),
    );

    expect(labels).toEqual(['Home', 'Menu', 'Visit']);
    expect(host.querySelector('[data-testid="top-nav-cart"]')?.getAttribute('href')).toBe('/cart');
  });

  it('should show the cart count only when the cart has items', () => {
    fixture.detectChanges();
    expect(host.querySelector('.top-bar__badge')).toBeNull();

    fixture.componentRef.setInput('cartCount', 3);
    fixture.detectChanges();

    expect(host.querySelector('.top-bar__badge')?.textContent?.trim()).toBe('3');
    expect(host.querySelector('[data-testid="top-nav-cart"]')?.textContent).toContain('3 items');
  });
});
