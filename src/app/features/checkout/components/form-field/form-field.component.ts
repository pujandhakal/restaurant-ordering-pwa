import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/**
 * Label, optional hint and error message around one projected input. The error element always
 * exists (empty when valid), so the input can reference `<inputId>-error` in `aria-describedby`.
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [NgIf],
  template: `
    <label class="field__label" [for]="inputId">
      {{ label }}<span *ngIf="optional" class="field__optional"> (optional)</span>
    </label>
    <ng-content></ng-content>
    <p *ngIf="hint" class="field__hint" [id]="inputId + '-hint'">{{ hint }}</p>
    <p class="field__error" [id]="inputId + '-error'" [attr.data-testid]="inputId + '-error'">
      <ng-container *ngIf="error">
        <i class="pi pi-exclamation-circle" aria-hidden="true"></i>{{ error }}
      </ng-container>
    </p>
  `,
  styleUrls: ['./form-field.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormFieldComponent {
  @Input() label = '';
  @Input() inputId = '';
  @Input() hint = '';
  @Input() optional = false;
  /** Message to show, or `null` while the field is fine (or untouched). */
  @Input() error: string | null = null;
}
