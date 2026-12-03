import { TestBed } from '@angular/core/testing';

import { SkeletonCardComponent } from './skeleton-card.component';

describe('SkeletonCardComponent', () => {
  it('should be hidden from assistive technology', () => {
    const fixture = TestBed.createComponent(SkeletonCardComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.skeleton').getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('should size the media for row and card layouts', () => {
    const fixture = TestBed.createComponent(SkeletonCardComponent);
    const component = fixture.componentInstance;

    expect([component.mediaWidth, component.mediaHeight]).toEqual(['6rem', '6rem']);

    fixture.componentRef.setInput('variant', 'card');
    fixture.detectChanges();

    expect([component.mediaWidth, component.mediaHeight]).toEqual(['100%', '10rem']);
    expect(fixture.nativeElement.querySelector('.skeleton--card')).not.toBeNull();
  });
});
