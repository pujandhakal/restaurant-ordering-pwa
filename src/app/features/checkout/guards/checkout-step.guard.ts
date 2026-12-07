import { inject } from '@angular/core';
import { NonNullableFormBuilder } from '@angular/forms';
import { CanActivateFn, CanMatchFn, ResolveFn, Router } from '@angular/router';
import { StorageService } from '@core/services/storage.service';
import { CartStore } from '@domain/state/cart.store';

import { applyFulfilmentType, createCheckoutForm, isCheckoutDraft } from '../forms/checkout-form';
import {
  CHECKOUT_DRAFT_KEY,
  CHECKOUT_STEP_TITLES,
  furthestStep,
  stepIndex,
  toCheckoutStep,
} from '../forms/checkout-progress';

/** Only the known steps are pages; anything else under /checkout is "not found". */
export const isCheckoutStepUrl: CanMatchFn = (_route, segments) =>
  toCheckoutStep(segments[0]?.path) !== null;

/** A step opens once the ones before it are complete; otherwise the first incomplete one opens. */
export const checkoutStepGuard: CanActivateFn = (route) => {
  const form = createCheckoutForm(inject(NonNullableFormBuilder));
  const draft = inject(StorageService).read(CHECKOUT_DRAFT_KEY, isCheckoutDraft);
  if (draft) {
    form.patchValue(draft);
  }
  const type = inject(CartStore).currentState.fulfilmentType; // the cart owns it, not the draft
  form.controls.fulfilmentType.setValue(type);
  applyFulfilmentType(form, type);

  const step = toCheckoutStep(route.paramMap.get('step')) ?? 'details';
  const furthest = furthestStep(form);
  return (
    stepIndex(step) <= stepIndex(furthest) || inject(Router).createUrlTree(['/checkout', furthest])
  );
};

export const checkoutTitleResolver: ResolveFn<string> = (route) => {
  const step = toCheckoutStep(route.paramMap.get('step')) ?? 'details';
  return `${CHECKOUT_STEP_TITLES[step]} - Checkout`;
};
