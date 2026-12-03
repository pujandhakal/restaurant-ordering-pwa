import { CartLine, CheckoutDetails, MenuItem, PAYMENT_METHOD_FOR, PriceBreakdown } from '../models';

export type OrderErrorCode =
  | 'MENU_NOT_LOADED'
  | 'EMPTY_CART'
  | 'ITEM_UNAVAILABLE'
  | 'BELOW_MINIMUM_ORDER'
  | 'INVALID_CUSTOMER'
  | 'MISSING_ADDRESS'
  | 'INVALID_PICKUP_TIME'
  | 'PAYMENT_METHOD_MISMATCH'
  | 'ORDER_IN_PROGRESS';

/** A business-rule failure when placing an order. `code` lets the UI pick the right message. */
export class OrderPlacementError extends Error {
  constructor(readonly code: OrderErrorCode) {
    super(`Order could not be placed: ${code}`);
    this.name = 'OrderPlacementError';
  }
}

export interface OrderValidationInput {
  readonly details: CheckoutDetails;
  readonly lines: readonly CartLine[];
  readonly itemsById: ReadonlyMap<string, MenuItem>;
  readonly pricing: PriceBreakdown;
  readonly now: Date;
}

/**
 * Server-side-style business validation, run again at placement even though the checkout form
 * validates too. Returns the first rule that fails, or `null` when the order may be placed.
 * Field formats (phone pattern, lengths) are the form's job; this guards the business invariants.
 */
export function validateOrder(input: OrderValidationInput): OrderErrorCode | null {
  const { details, lines, itemsById, pricing, now } = input;

  if (lines.length === 0) {
    return 'EMPTY_CART';
  }
  if (lines.some((line) => !itemsById.get(line.itemId)?.isAvailable)) {
    return 'ITEM_UNAVAILABLE';
  }
  if (!pricing.meetsMinimumOrder) {
    return 'BELOW_MINIMUM_ORDER';
  }
  if (!details.customer.fullName.trim() || !details.customer.phone.trim()) {
    return 'INVALID_CUSTOMER';
  }
  const { fulfilment } = details;
  if (fulfilment.type === 'delivery') {
    const { street, area, city } = fulfilment.address;
    if (!street.trim() || !area.trim() || !city.trim()) {
      return 'MISSING_ADDRESS';
    }
  } else if (fulfilment.pickupAt !== null) {
    const pickupAt = Date.parse(fulfilment.pickupAt);
    if (Number.isNaN(pickupAt) || pickupAt < now.getTime()) {
      return 'INVALID_PICKUP_TIME';
    }
  }
  if (details.paymentMethod !== PAYMENT_METHOD_FOR[fulfilment.type]) {
    return 'PAYMENT_METHOD_MISMATCH';
  }
  return null;
}
