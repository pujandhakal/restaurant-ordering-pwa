import { TestBed } from '@angular/core/testing';

import { IMAGE_CREDITS } from '../../image-credits';
import { CreditsPageComponent } from './credits-page.component';

describe('CreditsPageComponent', () => {
  it('should list every photo with source, author and licence links that open safely', () => {
    TestBed.configureTestingModule({ imports: [CreditsPageComponent] });
    const fixture = TestBed.createComponent(CreditsPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelectorAll('.credits__item').length).toBe(IMAGE_CREDITS.length);
    const external = Array.from(el.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]'));
    expect(external.length).toBeGreaterThan(IMAGE_CREDITS.length);
    expect(external.every((a) => a.rel.includes('noopener'))).toBeTrue();
    expect(el.textContent).toContain('CC BY 2.0');
  });
});
