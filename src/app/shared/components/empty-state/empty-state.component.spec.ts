import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { EmptyStateComponent } from './empty-state.component';

@Component({
  standalone: true,
  imports: [EmptyStateComponent],
  template: `
    <app-empty-state
      illustration="cart"
      heading="Your cart is empty"
      [message]="message"
      [headingLevel]="1"
    >
      <button type="button" class="action">Browse menu</button>
    </app-empty-state>
  `,
})
class HostComponent {
  message = 'Add something tasty.';
}

describe('EmptyStateComponent', () => {
  it('should render the heading at the requested level, the message and projected actions', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const heading = host.querySelector('[role="heading"]');

    expect(heading?.textContent).toBe('Your cart is empty');
    expect(heading?.getAttribute('aria-level')).toBe('1');
    expect(host.querySelector('.empty-state__message')?.textContent).toBe('Add something tasty.');
    expect(host.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(host.querySelector('button.action')).not.toBeNull();
  });

  it('should omit the message paragraph when no message is given', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.message = '';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-state__message')).toBeNull();
  });
});
