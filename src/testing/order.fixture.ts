import { Order } from '@domain/models';

/** A placed delivery order for feature specs: 2 × Margherita + 1 × Pepperoni, placed `placedAt`. */
export function makeOrder(placedAt: Date, overrides: Partial<Order> = {}): Order {
  return {
    id: 'ORD-7K3F9Q',
    placedAt: placedAt.toISOString(),
    status: 'confirmed',
    customer: { fullName: 'Sam Lee', phone: '+1 555 010 0199', email: 'sam@example.com' },
    fulfilment: {
      type: 'delivery',
      address: {
        street: '12 Ember Lane',
        area: 'Old Town',
        city: 'Testville',
        landmark: 'the bakery',
        instructions: 'Ring twice',
      },
    },
    paymentMethod: 'cash-on-delivery',
    lines: [
      {
        itemId: 'item-1',
        name: 'Margherita',
        unitPriceMinor: 1200,
        quantity: 2,
        note: 'Extra basil',
        lineTotalMinor: 2400,
      },
      {
        itemId: 'item-2',
        name: 'Pepperoni',
        unitPriceMinor: 1500,
        quantity: 1,
        note: '',
        lineTotalMinor: 1500,
      },
    ],
    pricing: {
      itemCount: 3,
      subtotalMinor: 3900,
      deliveryFeeMinor: 0,
      taxMinor: 312,
      totalMinor: 4212,
      meetsMinimumOrder: true,
      amountToMinimumMinor: 0,
      amountToFreeDeliveryMinor: null,
    },
    estimatedMinutes: { min: 30, max: 40 },
    ...overrides,
  };
}
