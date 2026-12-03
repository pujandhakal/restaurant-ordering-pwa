import { Component, NgZone } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { PRIMARY_NAV } from '../navigation';
import { BottomNavComponent } from './bottom-nav.component';

@Component({ standalone: true, template: '' })
class BlankComponent {}

function navigate(url: string): void {
  TestBed.inject(NgZone).run(() => TestBed.inject(Router).navigateByUrl(url));
}

describe('BottomNavComponent', () => {
  let fixture: ComponentFixture<BottomNavComponent>;

  const link = (testId: string): HTMLAnchorElement =>
    fixture.debugElement.query(By.css(`[data-testid="${testId}"]`)).nativeElement;
  const badge = (): HTMLElement | null =>
    fixture.nativeElement.querySelector('[data-testid="cart-badge"]');

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        BottomNavComponent,
        RouterTestingModule.withRoutes([
          { path: '', component: BlankComponent },
          { path: 'menu', component: BlankComponent },
          { path: 'cart', component: BlankComponent },
        ]),
      ],
    });
    fixture = TestBed.createComponent(BottomNavComponent);
    fixture.componentRef.setInput('navItems', PRIMARY_NAV);
  });

  it('should render a labelled link for every destination', () => {
    fixture.detectChanges();

    expect(link('nav-home').textContent).toContain('Home');
    expect(link('nav-menu').getAttribute('href')).toBe('/menu');
    expect(link('nav-cart').getAttribute('href')).toBe('/cart');
  });

  it('should hide the cart badge when the cart is empty', () => {
    fixture.componentRef.setInput('cartCount', 0);
    fixture.detectChanges();

    expect(badge()).toBeNull();
  });

  it('should show the cart count, capped at 99+, with a screen-reader description', () => {
    fixture.componentRef.setInput('cartCount', 120);
    fixture.detectChanges();

    expect(badge()?.textContent?.trim()).toBe('99+');
    expect(link('nav-cart').textContent).toContain('120 items');
  });

  it('should mark the current destination with aria-current', fakeAsync(() => {
    fixture.detectChanges();
    navigate('/menu');
    tick();
    fixture.detectChanges();

    expect(link('nav-menu').getAttribute('aria-current')).toBe('page');
    expect(link('nav-home').getAttribute('aria-current')).toBeNull();
  }));
});
