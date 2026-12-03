import { TEST_ITEMS } from '@testing/catalog.fixture';

import { CheckoutDetails, PriceBreakdown } from '../models';
import { OrderPlacementError, OrderValidationInput, validateOrder } from './order-validation';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const itemsById = new Map(TEST_ITEMS.map((item) => [item.id, item]));
const pricing = { meetsMinimumOrder: true } as PriceBreakdown;
const delivery: CheckoutDetails = {
  customer: { fullName: 'Sam Lee', phone: '555-0100', email: '' },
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
};
const pickup: CheckoutDetails = {
  ...delivery,
  fulfilment: { type: 'pickup', pickupAt: null },
  paymentMethod: 'pay-at-pickup',
};

function input(overrides: Partial<OrderValidationInput> = {}): OrderValidationInput {
  return {
    details: delivery,
    lines: [{ itemId: 'item-1', quantity: 1, note: '' }],
    itemsById,
    pricing,
    now: NOW,
    ...overrides,
  };
}

describe('validateOrder', () => {
  it('should accept valid delivery and pickup orders', () => {
    expect(validateOrder(input())).toBeNull();
    expect(validateOrder(input({ details: pickup }))).toBeNull();
    expect(
      validateOrder(
        input({
          details: {
            ...pickup,
            fulfilment: { type: 'pickup', pickupAt: '2026-12-03T13:00:00.000Z' },
          },
        }),
      ),
    ).toBeNull();
  });

  it('should reject an empty cart', () => {
    expect(validateOrder(input({ lines: [] }))).toBe('EMPTY_CART');
  });

  it('should reject unknown or sold-out items', () => {
    expect(validateOrder(input({ lines: [{ itemId: 'ghost', quantity: 1, note: '' }] }))).toBe(
      'ITEM_UNAVAILABLE',
    );
    expect(validateOrder(input({ lines: [{ itemId: 'item-4', quantity: 1, note: '' }] }))).toBe(
      'ITEM_UNAVAILABLE',
    );
  });

  it('should enforce the minimum order', () => {
    expect(validateOrder(input({ pricing: { meetsMinimumOrder: false } as PriceBreakdown }))).toBe(
      'BELOW_MINIMUM_ORDER',
    );
  });

  it('should require a name and phone number', () => {
    const blankName = { ...delivery, customer: { ...delivery.customer, fullName: '  ' } };

    expect(validateOrder(input({ details: blankName }))).toBe('INVALID_CUSTOMER');
  });

  it('should require a delivery address', () => {
    const noStreet: CheckoutDetails = {
      ...delivery,
      fulfilment: {
        type: 'delivery',
        address: {
          street: ' ',
          area: 'Old Town',
          city: 'Testville',
          landmark: '',
          instructions: '',
        },
      },
    };

    expect(validateOrder(input({ details: noStreet }))).toBe('MISSING_ADDRESS');
  });

  it('should reject pickup times in the past or unparsable', () => {
    const at = (pickupAt: string): CheckoutDetails => ({
      ...pickup,
      fulfilment: { type: 'pickup', pickupAt },
    });

    expect(validateOrder(input({ details: at('2026-12-03T11:00:00.000Z') }))).toBe(
      'INVALID_PICKUP_TIME',
    );
    expect(validateOrder(input({ details: at('later') }))).toBe('INVALID_PICKUP_TIME');
  });

  it('should require the payment method that matches the fulfilment type', () => {
    expect(validateOrder(input({ details: { ...delivery, paymentMethod: 'pay-at-pickup' } }))).toBe(
      'PAYMENT_METHOD_MISMATCH',
    );
  });

  it('should expose the failing rule on OrderPlacementError', () => {
    const error = new OrderPlacementError('EMPTY_CART');

    expect(error.code).toBe('EMPTY_CART');
    expect(error.name).toBe('OrderPlacementError');
    expect(error instanceof Error).toBeTrue();
  });
});
