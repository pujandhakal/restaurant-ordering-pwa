import { TestBed } from '@angular/core/testing';

import { EmptyIllustration, EmptyIllustrationComponent } from './empty-illustration.component';

const NAMES: readonly EmptyIllustration[] = [
  'cart',
  'orders',
  'search',
  'dish',
  'offline',
  'not-found',
];

describe('EmptyIllustrationComponent', () => {
  it('should have a different drawing for every name, hidden from screen readers', () => {
    const drawings = NAMES.map((name) => {
      const fixture = TestBed.createComponent(EmptyIllustrationComponent);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.querySelectorAll(':scope > g').length).withContext(name).toBe(1);
      return svg?.innerHTML;
    });

    expect(new Set(drawings).size).toBe(NAMES.length);
  });
});
