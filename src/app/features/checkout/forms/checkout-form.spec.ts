import { TestBed } from '@angular/core/testing';
import { FormControl, NonNullableFormBuilder } from '@angular/forms';

import {
  applyFulfilmentType,
  applyPickupWhen,
  CheckoutForm,
  CheckoutFormValue,
  createCheckoutForm,
  emailAddress,
  isCheckoutDraft,
  phoneNumber,
  requiredText,
  toCheckoutDetails,
} from './checkout-form';

describe('checkout form', () => {
  let form: CheckoutForm;

  beforeEach(() => {
    form = createCheckoutForm(TestBed.inject(NonNullableFormBuilder));
  });

  function fillCustomer(): void {
    form.controls.customer.setValue({ fullName: 'Sam Lee', phone: '+1 555 010 0199', email: '' });
  }

  describe('validators', () => {
    const check = (fn: typeof phoneNumber, value: string): boolean =>
      fn(new FormControl(value, { nonNullable: true })) === null;

    it('should reject blank text', () => {
      expect(check(requiredText, '   ')).toBeFalse();
      expect(check(requiredText, ' Sam ')).toBeTrue();
    });

    it('should accept common phone formats with 7 to 15 digits', () => {
      for (const ok of ['', '+1 555 010 0199', '(020) 7946-0958', '9801234567', '555.0100.12']) {
        expect(check(phoneNumber, ok)).withContext(ok).toBeTrue();
      }
      for (const bad of ['12345', '+1 (555) abc', '1234567890123456', '++15550100']) {
        expect(check(phoneNumber, bad)).withContext(bad).toBeFalse();
      }
    });

    it('should accept an empty or plausible e-mail address', () => {
      expect(check(emailAddress, '')).toBeTrue();
      expect(check(emailAddress, ' sam@example.com ')).toBeTrue();
      expect(check(emailAddress, 'sam@example')).toBeFalse();
      expect(check(emailAddress, 'sam example.com')).toBeFalse();
    });
  });

  it('should require the customer and the delivery address for delivery', () => {
    expect(form.valid).toBeFalse();
    expect(form.controls.pickup.disabled).toBeTrue();

    fillCustomer();
    expect(form.valid).toBeFalse();

    form.controls.address.patchValue({ street: '1 Way', area: 'Old Town', city: 'Testville' });
    expect(form.valid).toBeTrue();
  });

  it('should drop the address and require a slot only for scheduled pickup', () => {
    fillCustomer();
    form.controls.fulfilmentType.setValue('pickup');
    applyFulfilmentType(form, 'pickup');

    expect(form.controls.address.disabled).toBeTrue();
    expect(form.controls.pickup.controls.slot.disabled).toBeTrue();
    expect(form.valid).toBeTrue(); // ASAP

    form.controls.pickup.controls.when.setValue('scheduled');
    applyPickupWhen(form.controls.pickup);
    expect(form.valid).toBeFalse();

    form.controls.pickup.controls.slot.setValue('2026-12-07T18:15:00.000Z');
    expect(form.valid).toBeTrue();

    applyFulfilmentType(form, 'delivery');
    expect(form.controls.pickup.controls.slot.disabled).toBeTrue();
    expect(form.controls.address.enabled).toBeTrue();
  });

  it('should build delivery details with the matching payment method', () => {
    fillCustomer();
    form.controls.address.patchValue({ street: '1 Way', area: 'Old Town', city: 'Testville' });

    expect(toCheckoutDetails(form.getRawValue())).toEqual({
      customer: { fullName: 'Sam Lee', phone: '+1 555 010 0199', email: '' },
      fulfilment: {
        type: 'delivery',
        address: {
          street: '1 Way',
          area: 'Old Town',
          city: 'Testville',
          landmark: '',
          instructions: '',
        },
      },
      paymentMethod: 'cash-on-delivery',
    });
  });

  it('should build pickup details for ASAP and scheduled pickup', () => {
    const value = (when: 'asap' | 'scheduled'): CheckoutFormValue => ({
      ...form.getRawValue(),
      fulfilmentType: 'pickup',
      pickup: { when, slot: '2026-12-07T18:15:00.000Z' },
    });

    expect(toCheckoutDetails(value('asap')).fulfilment).toEqual({ type: 'pickup', pickupAt: null });
    expect(toCheckoutDetails(value('scheduled'))).toEqual(
      jasmine.objectContaining({
        fulfilment: { type: 'pickup', pickupAt: '2026-12-07T18:15:00.000Z' },
        paymentMethod: 'pay-at-pickup',
      }),
    );
  });

  it('should recognise valid drafts only', () => {
    const draft = form.getRawValue();

    expect(isCheckoutDraft(draft)).toBeTrue();
    expect(isCheckoutDraft(null)).toBeFalse();
    expect(isCheckoutDraft({ ...draft, fulfilmentType: 'drone' })).toBeFalse();
    expect(isCheckoutDraft({ ...draft, customer: { fullName: 1 } })).toBeFalse();
    expect(isCheckoutDraft({ ...draft, pickup: { when: 'later', slot: '' } })).toBeFalse();
    expect(isCheckoutDraft({ ...draft, pickup: null })).toBeFalse();
  });
});
