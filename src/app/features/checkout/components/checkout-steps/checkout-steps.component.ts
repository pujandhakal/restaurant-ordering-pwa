import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

export interface CheckoutStep {
  /** Id of the section the step scrolls to. */
  readonly id: string;
  readonly label: string;
  readonly complete: boolean;
}

/** Progress through the single-page checkout. Each step jumps to its section. */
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
          [class.steps__item--done]="step.complete"
        >
          <button
            type="button"
            class="steps__button"
            [attr.data-testid]="'checkout-step-' + step.id"
            (click)="selectStep.emit(step.id)"
          >
            <span class="steps__marker" aria-hidden="true">
              <i *ngIf="step.complete; else number" class="pi pi-check"></i>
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

  @Output() readonly selectStep = new EventEmitter<string>();

  trackById(_index: number, step: CheckoutStep): string {
    return step.id;
  }
}
