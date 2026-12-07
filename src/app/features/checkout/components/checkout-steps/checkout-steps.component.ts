import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { CheckoutStepId } from '../../forms/checkout-progress';

export interface CheckoutStep {
  readonly id: CheckoutStepId;
  readonly label: string;
  readonly current: boolean;
  readonly complete: boolean;
  /** Already visited, with every step before it complete. */
  readonly reachable: boolean;
}

/** Progress through the checkout pages. Steps the customer has already been to can be reopened. */
@Component({
  selector: 'app-checkout-steps',
  standalone: true,
  imports: [NgFor, NgIf],
  template: `
    <nav class="steps" aria-label="Checkout steps">
      <ol class="steps__list">
        <li
          *ngFor="let step of steps; trackBy: trackById; let n = index"
          class="steps__item"
          [class.steps__item--current]="step.current"
          [class.steps__item--done]="step.complete && !step.current"
        >
          <button
            type="button"
            class="steps__button"
            [disabled]="!step.reachable"
            [attr.aria-current]="step.current ? 'step' : null"
            [attr.data-testid]="'checkout-step-' + step.id"
            (click)="selectStep.emit(step.id)"
          >
            <span class="steps__marker" aria-hidden="true">
              <i *ngIf="step.complete && !step.current; else number" class="pi pi-check"></i>
              <ng-template #number>{{ n + 1 }}</ng-template>
            </span>
            <span class="steps__label">{{ step.label }}</span>
            <span *ngIf="step.complete" class="visually-hidden">(complete)</span>
          </button>
        </li>
      </ol>
    </nav>
  `,
  styleUrls: ['./checkout-steps.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutStepsComponent {
  @Input() steps: readonly CheckoutStep[] = [];

  @Output() readonly selectStep = new EventEmitter<CheckoutStepId>();

  trackById(_index: number, step: CheckoutStep): string {
    return step.id;
  }
}
