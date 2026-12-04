import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { STICKY_BAR_CLASS, StickyActionBarComponent } from './sticky-action-bar.component';

@Component({
  standalone: true,
  imports: [StickyActionBarComponent],
  template: `<app-sticky-action-bar [amountMinor]="2403" [hint]="hint"
    ><button type="button">Checkout</button></app-sticky-action-bar
  >`,
})
class HostComponent {
  hint = '';
}

describe('StickyActionBarComponent', () => {
  it('should show the amount, an optional hint and the projected action', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Total');
    expect(el.querySelector('strong')?.textContent).toBe('$24.03');
    expect(el.querySelector('button')?.textContent).toBe('Checkout');
    expect(el.querySelector('.bar__hint')).toBeNull();

    fixture.componentInstance.hint = '$6.01 to minimum';
    fixture.detectChanges();
    expect(el.querySelector('.bar__hint')?.textContent).toBe('$6.01 to minimum');
  });

  it('should mark the document while it is shown', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    expect(document.documentElement.classList).toContain(STICKY_BAR_CLASS);

    fixture.destroy();
    expect(document.documentElement.classList).not.toContain(STICKY_BAR_CLASS);
  });
});
