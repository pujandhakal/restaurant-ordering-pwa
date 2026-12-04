import { Pipe, PipeTransform } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Message for each validator error key, e.g. `{ required: 'Enter your name.' }`. */
export type FieldErrorMessages = Readonly<Record<string, string>>;

const FALLBACK_MESSAGE = 'Check this field.';

/**
 * The message to show for a form control, or `null` when nothing should be shown yet. Errors appear
 * once the field has been left (touched) or the form was submitted, never while typing a first
 * value. Impure, because a control changes without its reference changing.
 *
 * @example <small *ngIf="name | fieldError: submitted : messages.name as error">{{ error }}</small>
 */
@Pipe({ name: 'fieldError', standalone: true, pure: false })
export class FieldErrorPipe implements PipeTransform {
  transform(
    control: AbstractControl | null | undefined,
    submitted: boolean,
    messages: FieldErrorMessages = {},
  ): string | null {
    if (!control || !control.invalid || !(control.touched || submitted) || !control.errors) {
      return null;
    }
    const key = Object.keys(control.errors)[0];
    return messages[key] ?? FALLBACK_MESSAGE;
  }
}
