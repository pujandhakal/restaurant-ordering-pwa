import { OpeningHours, Order } from '../models';
import { getNextOpening, getOrderEta } from './order-eta';

// Monday 7 December 2026, local time.
const monday = (hours: number, minutes = 0): Date => new Date(2026, 11, 7, hours, minutes);
const HOURS: OpeningHours[] = [
  { day: 1, opens: '11:00', closes: '15:00' },
  { day: 1, opens: '17:00', closes: '22:00' },
  { day: 3, opens: '11:00', closes: '22:00' },
];

function order(placedAt: Date, fulfilment: Order['fulfilment']): Order {
  return {
    id: 'ORD-222222',
    placedAt: placedAt.toISOString(),
    status: 'confirmed',
    customer: { fullName: 'Sam', phone: '5550100', email: '' },
    fulfilment,
    paymentMethod: fulfilment.type === 'delivery' ? 'cash-on-delivery' : 'pay-at-pickup',
    lines: [],
    pricing: {
      itemCount: 0,
      subtotalMinor: 0,
      deliveryFeeMinor: 0,
      taxMinor: 0,
      totalMinor: 0,
      meetsMinimumOrder: true,
      amountToMinimumMinor: 0,
      amountToFreeDeliveryMinor: null,
    },
    estimatedMinutes: { min: 30, max: 40 },
  };
}

const DELIVERY: Order['fulfilment'] = {
  type: 'delivery',
  address: { street: '1 Way', area: 'Old Town', city: 'Testville', landmark: '', instructions: '' },
};

describe('getNextOpening', () => {
  it('should return the same time while open', () => {
    expect(getNextOpening(HOURS, monday(12))).toEqual(monday(12));
  });

  it('should find the next period today, or on a later day', () => {
    expect(getNextOpening(HOURS, monday(15, 30))).toEqual(monday(17));
    expect(getNextOpening(HOURS, monday(23))).toEqual(new Date(2026, 11, 9, 11, 0)); // Wednesday
    expect(getNextOpening(HOURS, monday(8))).toEqual(monday(11));
  });

  it('should return null when the restaurant never opens', () => {
    expect(getNextOpening([], monday(12))).toBeNull();
  });
});

describe('getOrderEta', () => {
  it('should count from placement while open', () => {
    expect(getOrderEta(order(monday(12), DELIVERY), HOURS)).toEqual({
      from: monday(12, 30),
      to: monday(12, 40),
      scheduled: false,
    });
  });

  it('should count from the next opening when ordered while closed', () => {
    const eta = getOrderEta(order(monday(15, 30), { type: 'pickup', pickupAt: null }), HOURS);

    expect(eta.from).toEqual(monday(17, 30));
    expect(eta.to).toEqual(monday(17, 40));
  });

  it('should use the chosen time for a scheduled pickup', () => {
    const at = monday(18, 15);

    expect(
      getOrderEta(order(monday(12), { type: 'pickup', pickupAt: at.toISOString() }), HOURS),
    ).toEqual({
      from: at,
      to: at,
      scheduled: true,
    });
  });

  it('should fall back to the placement time without opening hours', () => {
    expect(getOrderEta(order(monday(12), DELIVERY), []).from).toEqual(monday(12, 30));
  });
});
