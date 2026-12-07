import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { EmptyIllustration, EmptyIllustrationComponent } from './empty-illustration.component';

/** Friendly placeholder for empty lists, missing pages and recoverable errors. Project actions as content. */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [NgIf, EmptyIllustrationComponent],
  templateUrl: './empty-state.component.html',
  styleUrls: ['./empty-state.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  @Input() illustration: EmptyIllustration = 'dish';
  @Input() heading = '';
  @Input() message = '';
  /** Document outline level of the heading (use 1 when the empty state is the whole page). */
  @Input() headingLevel: 1 | 2 | 3 = 2;
}
