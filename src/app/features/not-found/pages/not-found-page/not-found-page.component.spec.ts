import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { NotFoundPageComponent } from './not-found-page.component';

describe('NotFoundPageComponent', () => {
  it('should explain the problem and offer ways back', () => {
    TestBed.configureTestingModule({ imports: [NotFoundPageComponent, RouterTestingModule] });
    const fixture = TestBed.createComponent(NotFoundPageComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;

    expect(host.querySelector('[role="heading"][aria-level="1"]')?.textContent).toContain(
      "couldn't find that page",
    );
    expect(host.querySelector('[data-testid="not-found-home"]')?.getAttribute('href')).toBe('/');
    expect(host.querySelector('[data-testid="not-found-menu"]')?.getAttribute('href')).toBe(
      '/menu',
    );
  });
});
