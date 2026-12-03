import { FeeRules, FulfilmentType, MinorUnits, PriceBreakdown, PricedLine } from '../models';

/**
 * Pure pricing rules. All inputs and outputs are integer minor units.
 *
 * - Tax applies to the food subtotal only (delivery fees are not taxed) and is rounded half-up.
 * - The delivery fee applies only to non-empty delivery orders below the free-delivery threshold.
 */

export function lineTotal(line: PricedLine): MinorUnits {
  return line.unitPriceMinor * line.quantity;
}

export function calculateSubtotal(lines: readonly PricedLine[]): MinorUnits {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function calculateTax(subtotalMinor: MinorUnits, taxRateBasisPoints: number): MinorUnits {
  return Math.round((subtotalMinor * taxRateBasisPoints) / 10_000);
}

export function calculateDeliveryFee(
  subtotalMinor: MinorUnits,
  fulfilmentType: FulfilmentType,
  rules: FeeRules,
): MinorUnits {
  if (fulfilmentType !== 'delivery' || subtotalMinor === 0) {
    return 0;
  }
  const threshold = rules.freeDeliveryThresholdMinor;
  return threshold !== null && subtotalMinor >= threshold ? 0 : rules.deliveryFeeMinor;
}

export function calculatePriceBreakdown(
  lines: readonly PricedLine[],
  fulfilmentType: FulfilmentType,
  rules: FeeRules,
): PriceBreakdown {
  const subtotalMinor = calculateSubtotal(lines);
  const deliveryFeeMinor = calculateDeliveryFee(subtotalMinor, fulfilmentType, rules);
  const taxMinor = calculateTax(subtotalMinor, rules.taxRateBasisPoints);
  const threshold = rules.freeDeliveryThresholdMinor;

  return {
    itemCount: lines.reduce((count, line) => count + line.quantity, 0),
    subtotalMinor,
    deliveryFeeMinor,
    taxMinor,
    totalMinor: subtotalMinor + deliveryFeeMinor + taxMinor,
    meetsMinimumOrder: subtotalMinor >= rules.minimumOrderMinor,
    amountToMinimumMinor: Math.max(0, rules.minimumOrderMinor - subtotalMinor),
    amountToFreeDeliveryMinor:
      fulfilmentType === 'delivery' && threshold !== null
        ? Math.max(0, threshold - subtotalMinor)
        : null,
  };
}
