import { makeItem, TEST_CATEGORIES, TEST_RESTAURANT } from '@testing/catalog.fixture';

import { Order } from '../models';
import {
  isCartState,
  isCategory,
  isMenuItem,
  isMinuteRange,
  isOrder,
  isOrderList,
  isRestaurant,
} from './model-guards';

const validOrder: Order = {
  id: 'ORD-ABC234',
  placedAt: '2026-12-03T10:00:00.000Z',
  status: 'confirmed',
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
  lines: [
    {
      itemId: 'item-1',
      name: 'Margherita',
      unitPriceMinor: 1200,
      quantity: 1,
      note: '',
      lineTotalMinor: 1200,
    },
  ],
  pricing: {
    itemCount: 1,
    subtotalMinor: 1200,
    deliveryFeeMinor: 299,
    taxMinor: 96,
    totalMinor: 1595,
    meetsMinimumOrder: true,
    amountToMinimumMinor: 0,
    amountToFreeDeliveryMinor: 2300,
  },
  estimatedMinutes: { min: 30, max: 40 },
};

describe('model guards', () => {
  it('should accept valid catalogue records', () => {
    expect(isRestaurant(TEST_RESTAURANT)).toBeTrue();
    expect(TEST_CATEGORIES.every(isCategory)).toBeTrue();
    expect(isMenuItem(makeItem())).toBeTrue();
    expect(isMenuItem(makeItem({ color: '#e5483a' }))).toBeTrue();
    expect(isMenuItem(makeItem({ ingredients: [{ name: 'Basil', art: 'basil' }] }))).toBeTrue();
  });

  it('should reject malformed catalogue records', () => {
    expect(
      isRestaurant({
        ...TEST_RESTAURANT,
        fees: { ...TEST_RESTAURANT.fees, taxRateBasisPoints: 20_000 },
      }),
    ).toBeFalse();
    expect(
      isRestaurant({
        ...TEST_RESTAURANT,
        openingHours: [{ day: 9, opens: '11:00', closes: '22:00' }],
      }),
    ).toBeFalse();
    expect(isCategory({ ...TEST_CATEGORIES[0], slug: 'Not A Slug' })).toBeFalse();
    expect(isMenuItem(makeItem({ priceMinor: 12.5 }))).toBeFalse();
    expect(isMenuItem({ ...makeItem(), tags: ['delicious'] })).toBeFalse();
    expect(isMenuItem(makeItem({ color: 'red' }))).toBeFalse();
    expect(isMenuItem(makeItem({ ingredients: [{ name: 'Basil', art: '../x' }] }))).toBeFalse();
    expect(
      isMenuItem({ ...makeItem(), image: { src: 'x.svg', alt: '', width: 0, height: 10 } }),
    ).toBeFalse();
  });

  it('should reject inverted minute ranges', () => {
    expect(isMinuteRange({ min: 10, max: 20 })).toBeTrue();
    expect(isMinuteRange({ min: 20, max: 10 })).toBeFalse();
  });

  it('should validate persisted carts', () => {
    expect(
      isCartState({ lines: [{ itemId: 'a', quantity: 2, note: '' }], fulfilmentType: 'pickup' }),
    ).toBeTrue();
    expect(
      isCartState({ lines: [{ itemId: 'a', quantity: 0, note: '' }], fulfilmentType: 'pickup' }),
    ).toBeFalse();
    expect(isCartState({ lines: [], fulfilmentType: 'drone' })).toBeFalse();
  });

  it('should validate stored orders, including both fulfilment types', () => {
    const pickup: Order = {
      ...validOrder,
      fulfilment: { type: 'pickup', pickupAt: null },
      paymentMethod: 'pay-at-pickup',
    };

    expect(isOrder(validOrder)).toBeTrue();
    expect(isOrder(pickup)).toBeTrue();
    expect(isOrderList([validOrder, pickup])).toBeTrue();
  });

  it('should reject tampered or incomplete orders', () => {
    expect(isOrder({ ...validOrder, lines: [] })).toBeFalse();
    expect(isOrder({ ...validOrder, status: 'delivered' })).toBeFalse();
    expect(
      isOrder({ ...validOrder, fulfilment: { type: 'pickup', pickupAt: 'soon' } }),
    ).toBeFalse();
    expect(isOrder({ ...validOrder, fulfilment: { type: 'teleport' } })).toBeFalse();
    expect(isOrder({ ...validOrder, fulfilment: 'delivery' })).toBeFalse();
    expect(
      isOrder({ ...validOrder, pricing: { ...validOrder.pricing, totalMinor: -1 } }),
    ).toBeFalse();
    expect(isOrderList('[]')).toBeFalse();
  });
});
