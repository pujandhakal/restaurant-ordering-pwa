import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** Friendly placeholder for empty lists, missing pages and recoverable errors. Project actions as content. */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [NgIf],
  templateUrl: './empty-state.component.html',
  styleUrls: ['./empty-state.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  /** PrimeIcons class without the `pi` prefix, e.g. `pi-shopping-bag`. */
  @Input() icon = 'pi-inbox';
  @Input() heading = '';
  @Input() message = '';
  /** Document outline level of the heading (use 1 when the empty state is the whole page). */
  @Input() headingLevel: 1 | 2 | 3 = 2;
}
