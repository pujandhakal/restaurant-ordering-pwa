import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { CLOCK } from '../../config/platform.tokens';
import { SiteFooterComponent } from './site-footer.component';

describe('SiteFooterComponent', () => {
  it('should show the copyright year and link to the image credits', () => {
    TestBed.configureTestingModule({
      imports: [SiteFooterComponent, RouterTestingModule],
      providers: [{ provide: CLOCK, useValue: () => new Date(2031, 5, 1) }],
    });
    const fixture = TestBed.createComponent(SiteFooterComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.textContent).toContain('© 2031 Ember & Thyme');
    expect(el.querySelector('[data-testid="footer-orders"]')?.getAttribute('href')).toBe('/orders');
    expect(el.querySelector('[data-testid="footer-credits"]')?.getAttribute('href')).toBe(
      '/credits',
    );
  });
});
