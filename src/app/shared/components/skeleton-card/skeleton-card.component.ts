import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { SkeletonModule } from 'primeng/skeleton';

export type SkeletonCardVariant = 'card' | 'row';

/**
 * Loading placeholder matching the shape of menu cards (`card`) or list rows (`row`).
 * Decorative: the loading container should carry `aria-busy="true"` and a text alternative.
 */
@Component({
  selector: 'app-skeleton-card',
  standalone: true,
  imports: [SkeletonModule],
  templateUrl: './skeleton-card.component.html',
  styleUrls: ['./skeleton-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonCardComponent {
  @Input() variant: SkeletonCardVariant = 'row';

  get mediaWidth(): string {
    return this.variant === 'card' ? '100%' : '6rem';
  }

  get mediaHeight(): string {
    return this.variant === 'card' ? '10rem' : '6rem';
  }
}
