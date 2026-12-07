import { NgSwitch, NgSwitchCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export type EmptyIllustration = 'cart' | 'orders' | 'search' | 'dish' | 'offline' | 'not-found';

/**
 * Decorative drawings for empty states, in the app's palette (ink, yellow, herb green). They are
 * inline, not image files, because "offline" is exactly when an image could not be fetched.
 */
@Component({
  selector: 'app-empty-illustration',
  standalone: true,
  imports: [NgSwitch, NgSwitchCase],
  templateUrl: './empty-illustration.component.html',
  styles: [
    `
      :host {
        display: block;
      }

      svg {
        display: block;
        width: 100%;
        height: auto;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyIllustrationComponent {
  @Input() name: EmptyIllustration = 'dish';
}
