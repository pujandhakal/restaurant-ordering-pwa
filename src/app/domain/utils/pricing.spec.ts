import { TEST_RESTAURANT } from '@testing/catalog.fixture';

import { FeeRules } from '../models';
import { calculateDeliveryFee, calculatePriceBreakdown, calculateTax, lineTotal } from './pricing';

const rules: FeeRules = TEST_RESTAURANT.fees; // fee 299, free from 3500, minimum 1000, tax 8 %

describe('pricing', () => {
  it('should multiply unit price by quantity', () => {
    expect(lineTotal({ unitPriceMinor: 1299, quantity: 3 })).toBe(3897);
  });

  it('should round tax half-up to the nearest minor unit', () => {
    expect(calculateTax(1000, 800)).toBe(80);
    expect(calculateTax(1006, 800)).toBe(80); // 80.48
    expect(calculateTax(1007, 800)).toBe(81); // 80.56
    expect(calculateTax(0, 800)).toBe(0);
  });

  it('should charge delivery only for non-empty delivery orders below the threshold', () => {
    expect(calculateDeliveryFee(2000, 'delivery', rules)).toBe(299);
    expect(calculateDeliveryFee(3500, 'delivery', rules)).toBe(0);
    expect(calculateDeliveryFee(2000, 'pickup', rules)).toBe(0);
    expect(calculateDeliveryFee(0, 'delivery', rules)).toBe(0);
    expect(
      calculateDeliveryFee(9000, 'delivery', { ...rules, freeDeliveryThresholdMinor: null }),
    ).toBe(299);
  });

  it('should produce a full delivery breakdown', () => {
    const breakdown = calculatePriceBreakdown(
      [
        { unitPriceMinor: 1299, quantity: 2 },
        { unitPriceMinor: 549, quantity: 1 },
      ],
      'delivery',
      rules,
    );

    expect(breakdown).toEqual({
      itemCount: 3,
      subtotalMinor: 3147,
      deliveryFeeMinor: 299,
      taxMinor: 252, // 251.76
      totalMinor: 3698,
      meetsMinimumOrder: true,
      amountToMinimumMinor: 0,
      amountToFreeDeliveryMinor: 353,
    });
  });

  it('should report the gap to the minimum order and omit free-delivery progress for pickup', () => {
    const breakdown = calculatePriceBreakdown(
      [{ unitPriceMinor: 400, quantity: 2 }],
      'pickup',
      rules,
    );

    expect(breakdown.meetsMinimumOrder).toBeFalse();
    expect(breakdown.amountToMinimumMinor).toBe(200);
    expect(breakdown.amountToFreeDeliveryMinor).toBeNull();
    expect(breakdown.totalMinor).toBe(800 + 64);
  });

  it('should price an empty cart at zero', () => {
    const breakdown = calculatePriceBreakdown([], 'delivery', rules);

    expect(breakdown.totalMinor).toBe(0);
    expect(breakdown.itemCount).toBe(0);
    expect(breakdown.amountToFreeDeliveryMinor).toBe(3500);
  });
});
