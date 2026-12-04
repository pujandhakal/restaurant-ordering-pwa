import {
  AbstractControl,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {
  CheckoutDetails,
  Fulfilment,
  FULFILMENT_TYPES,
  FulfilmentType,
  PAYMENT_METHOD_FOR,
} from '@domain/models';
import { isOneOf, isRecord, isString } from '@domain/utils/type-guards';
import { FieldErrorMessages } from '@shared/pipes/field-error.pipe';

export const PICKUP_WHEN = ['asap', 'scheduled'] as const;
export type PickupWhen = (typeof PICKUP_WHEN)[number];

export const CHECKOUT_LIMITS = {
  name: 80,
  email: 120,
  address: 120,
  instructions: 200,
} as const;

const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15; // E.164
const PHONE_CHARACTERS = /^\+?[\d\s().-]+$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type CustomerForm = FormGroup<{
  fullName: FormControl<string>;
  phone: FormControl<string>;
  email: FormControl<string>;
}>;

export type AddressForm = FormGroup<{
  street: FormControl<string>;
  area: FormControl<string>;
  city: FormControl<string>;
  landmark: FormControl<string>;
  instructions: FormControl<string>;
}>;

export type PickupForm = FormGroup<{
  when: FormControl<PickupWhen>;
  /** ISO time of the chosen slot; '' until one is chosen. */
  slot: FormControl<string>;
}>;

export type CheckoutForm = FormGroup<{
  customer: CustomerForm;
  fulfilmentType: FormControl<FulfilmentType>;
  address: AddressForm;
  pickup: PickupForm;
}>;

/** Everything the form holds, including disabled sections (the shape of a saved draft). */
export type CheckoutFormValue = ReturnType<CheckoutForm['getRawValue']>;

/** Like `Validators.required`, but whitespace alone does not count. */
export function requiredText(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

/** Digits with optional `+`, spaces, dots, dashes and brackets; 7 to 15 digits. Empty is valid. */
export function phoneNumber(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value.trim();
  if (!value) {
    return null;
  }
  const digits = value.replace(/\D/g, '').length;
  const valid =
    PHONE_CHARACTERS.test(value) && digits >= MIN_PHONE_DIGITS && digits <= MAX_PHONE_DIGITS;
  return valid ? null : { phone: true };
}

/** A plausible e-mail address (ignoring surrounding spaces). Empty is valid: the field is optional. */
export function emailAddress(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value.trim();
  return !value || EMAIL.test(value) ? null : { email: true };
}

const tooLong = (max: number): string => `Use ${max} characters or fewer.`;

/** Validation messages, keyed by field and then by validator error. */
export const CHECKOUT_MESSAGES = {
  fullName: {
    required: 'Enter your name.',
    minlength: 'Enter at least 2 characters.',
    maxlength: tooLong(CHECKOUT_LIMITS.name),
  },
  phone: {
    required: 'Enter a phone number so the restaurant can reach you.',
    phone: 'Enter a valid phone number (7 to 15 digits), for example +1 555 010 0199.',
  },
  email: {
    email: 'Enter a valid email address, for example name@example.com.',
    maxlength: tooLong(CHECKOUT_LIMITS.email),
  },
  street: {
    required: 'Enter the street and house or flat number.',
    maxlength: tooLong(CHECKOUT_LIMITS.address),
  },
  area: {
    required: 'Enter the area or neighbourhood.',
    maxlength: tooLong(CHECKOUT_LIMITS.address),
  },
  city: { required: 'Enter the city.', maxlength: tooLong(CHECKOUT_LIMITS.address) },
  landmark: { maxlength: tooLong(CHECKOUT_LIMITS.address) },
  instructions: { maxlength: tooLong(CHECKOUT_LIMITS.instructions) },
  slot: { required: 'Choose a pickup time.' },
} satisfies Record<string, FieldErrorMessages>;

export function createCheckoutForm(fb: NonNullableFormBuilder): CheckoutForm {
  const text = (max: number, required: boolean): FormControl<string> =>
    fb.control(
      '',
      required ? [requiredText, Validators.maxLength(max)] : Validators.maxLength(max),
    );

  const form: CheckoutForm = fb.group({
    customer: fb.group({
      fullName: fb.control('', [
        requiredText,
        Validators.minLength(2),
        Validators.maxLength(CHECKOUT_LIMITS.name),
      ]),
      phone: fb.control('', [requiredText, phoneNumber]),
      email: fb.control('', [emailAddress, Validators.maxLength(CHECKOUT_LIMITS.email)]),
    }),
    fulfilmentType: fb.control<FulfilmentType>('delivery'),
    address: fb.group({
      street: text(CHECKOUT_LIMITS.address, true),
      area: text(CHECKOUT_LIMITS.address, true),
      city: text(CHECKOUT_LIMITS.address, true),
      landmark: text(CHECKOUT_LIMITS.address, false),
      instructions: text(CHECKOUT_LIMITS.instructions, false),
    }),
    pickup: fb.group({
      when: fb.control<PickupWhen>('asap'),
      slot: fb.control('', Validators.required),
    }),
  });
  applyFulfilmentType(form, 'delivery');
  return form;
}

/**
 * Enables the section that applies to `type` and disables the other. Disabled controls are not
 * validated, so this is how the address (or pickup time) becomes required or optional.
 */
export function applyFulfilmentType(form: CheckoutForm, type: FulfilmentType): void {
  const { address, pickup } = form.controls;
  if (type === 'delivery') {
    pickup.disable({ emitEvent: false });
    address.enable({ emitEvent: false });
  } else {
    address.disable({ emitEvent: false });
    pickup.enable({ emitEvent: false });
    applyPickupWhen(pickup);
  }
  form.updateValueAndValidity();
}

/** A pickup slot is required only for a scheduled pickup. */
export function applyPickupWhen(pickup: PickupForm): void {
  const { when, slot } = pickup.controls;
  if (when.value === 'scheduled' && pickup.enabled) {
    slot.enable({ emitEvent: false });
  } else {
    slot.disable({ emitEvent: false });
  }
  pickup.updateValueAndValidity();
}

/** The checkout details for the order. Payment follows from the fulfilment type (no card data). */
export function toCheckoutDetails(value: CheckoutFormValue): CheckoutDetails {
  const type = value.fulfilmentType;
  const fulfilment: Fulfilment =
    type === 'delivery'
      ? { type, address: { ...value.address } }
      : {
          type,
          pickupAt:
            value.pickup.when === 'scheduled' && value.pickup.slot ? value.pickup.slot : null,
        };
  return { customer: { ...value.customer }, fulfilment, paymentMethod: PAYMENT_METHOD_FOR[type] };
}

const isFulfilmentType = isOneOf(FULFILMENT_TYPES);
const isPickupWhen = isOneOf(PICKUP_WHEN);

function hasStrings(value: unknown, keys: readonly string[]): boolean {
  return isRecord(value) && keys.every((key) => isString(value[key]));
}

/** Validates a saved draft before it is put back into the form. */
export function isCheckoutDraft(value: unknown): value is CheckoutFormValue {
  return (
    isRecord(value) &&
    hasStrings(value['customer'], ['fullName', 'phone', 'email']) &&
    isFulfilmentType(value['fulfilmentType']) &&
    hasStrings(value['address'], ['street', 'area', 'city', 'landmark', 'instructions']) &&
    isRecord(value['pickup']) &&
    isPickupWhen(value['pickup']['when']) &&
    isString(value['pickup']['slot'])
  );
}
