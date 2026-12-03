import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Non-blocking notice shown while the device is offline. The app keeps working from the cache. */
@Component({
  selector: 'app-offline-banner',
  standalone: true,
  template: `
    <div class="offline-banner" role="status" data-testid="offline-banner">
      <i class="pi pi-wifi" aria-hidden="true"></i>
      <span>You're offline. The menu and your cart still work.</span>
    </div>
  `,
  styles: [
    `
      .offline-banner {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--space-2);
        padding: var(--space-2) var(--space-4);
        background: var(--color-text);
        color: var(--color-text-inverse);
        font-size: var(--font-size-sm);
        font-weight: var(--font-weight-medium);
        text-align: center;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OfflineBannerComponent {}
