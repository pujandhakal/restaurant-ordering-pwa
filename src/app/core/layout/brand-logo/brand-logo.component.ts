import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The brand mark: a white flame on an ink disc, the same as on the loading screen (src/index.html).
 * Decorative: the element around it carries the name. It fills its host, so size the host.
 */
@Component({
  selector: 'app-brand-logo',
  standalone: true,
  template: `
    <svg class="logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="16" fill="currentColor" />
      <path
        d="M16.4 6.5c.6 3-1.6 4.6-3 6.4-1.3 1.7-2 3.3-1.6 5.4.5 2.6 2.7 4.5 5.4 4.4 3-.1 5.1-2.5 5-5.5 0-2.1-1.1-3.4-1.9-4.7-.2 1.4-.9 2.4-2 2.9.6-3.1-.4-6.4-1.9-8.9Z"
        fill="#fff"
      />
    </svg>
  `,
  styles: [
    `
      :host {
        display: block;
        flex: none;
        color: var(--color-primary);
      }

      .logo {
        display: block;
        width: 100%;
        height: 100%;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandLogoComponent {}
