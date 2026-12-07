import { CheckoutForm } from './checkout-form';

/** Storage key of the saved form, so a reload or a detour to the menu does not lose what was typed. */
export const CHECKOUT_DRAFT_KEY = 'checkout-draft';

/** The checkout pages in order: `/checkout/<id>`. */
export const CHECKOUT_STEPS = ['details', 'fulfilment', 'payment', 'review'] as const;
export type CheckoutStepId = (typeof CHECKOUT_STEPS)[number];

export const CHECKOUT_STEP_TITLES: Readonly<Record<CheckoutStepId, string>> = {
  details: 'Your details',
  fulfilment: 'Delivery or pickup',
  payment: 'Payment',
  review: 'Review your order',
};

export function toCheckoutStep(value: string | null | undefined): CheckoutStepId | null {
  return CHECKOUT_STEPS.find((step) => step === value) ?? null;
}

export function stepIndex(step: CheckoutStepId): number {
  return CHECKOUT_STEPS.indexOf(step);
}

/** Whether the fields on a step are filled in correctly (payment and review have none). */
export function isStepValid(form: CheckoutForm, step: CheckoutStepId): boolean {
  const { customer, address, pickup, fulfilmentType } = form.controls;
  switch (step) {
    case 'details':
      return customer.valid;
    case 'fulfilment':
      return fulfilmentType.value === 'delivery' ? address.valid : pickup.valid;
    default:
      return true;
  }
}

/** The furthest step the customer may open: the first one that still needs input, or the review. */
export function furthestStep(form: CheckoutForm): CheckoutStepId {
  return CHECKOUT_STEPS.find((step) => !isStepValid(form, step)) ?? 'review';
}
