import { FormControl, Validators } from '@angular/forms';

import { FieldErrorPipe } from './field-error.pipe';

describe('FieldErrorPipe', () => {
  const pipe = new FieldErrorPipe();
  const messages = { required: 'Enter your name.', minlength: 'Too short.' };

  it('should stay quiet until the field is touched or the form submitted', () => {
    const control = new FormControl('', Validators.required);

    expect(pipe.transform(control, false, messages)).toBeNull();
    expect(pipe.transform(control, true, messages)).toBe('Enter your name.');
    control.markAsTouched();
    expect(pipe.transform(control, false, messages)).toBe('Enter your name.');
  });

  it('should show the first error, with a fallback message', () => {
    const control = new FormControl('a', [Validators.minLength(3), Validators.pattern(/\d/)]);
    control.markAsTouched();

    expect(pipe.transform(control, false, messages)).toBe('Too short.');
    expect(pipe.transform(control, false)).toBe('Check this field.');
  });

  it('should return null for valid, disabled or missing controls', () => {
    const valid = new FormControl('Sam', Validators.required);
    const disabled = new FormControl({ value: '', disabled: true }, Validators.required);

    expect(pipe.transform(valid, true, messages)).toBeNull();
    expect(pipe.transform(disabled, true, messages)).toBeNull();
    expect(pipe.transform(null, true, messages)).toBeNull();
  });
});
