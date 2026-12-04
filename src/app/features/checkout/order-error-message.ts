import { OrderErrorCode, OrderPlacementError } from '@domain/utils/order-validation';

/** What went wrong, in words a customer can act on. */
const MESSAGES: Readonly<Record<OrderErrorCode, string>> = {
  MENU_NOT_LOADED: 'The menu has not loaded yet. Check your connection and try again.',
  EMPTY_CART: 'Your cart is empty. Add something from the menu first.',
  ITEM_UNAVAILABLE: 'Something in your cart is no longer available. Please review your cart.',
  BELOW_MINIMUM_ORDER: 'Your order is below the minimum order amount.',
  INVALID_CUSTOMER: 'Please check your name and phone number.',
  MISSING_ADDRESS: 'Please complete your delivery address.',
  INVALID_PICKUP_TIME: 'That pickup time has passed. Please choose another time.',
  PAYMENT_METHOD_MISMATCH: 'Please check the payment method.',
  ORDER_IN_PROGRESS: 'Your order is already being placed.',
};

export interface OrderErrorView {
  readonly message: string;
  /** Worth trying again unchanged (an unexpected failure, not a business rule). */
  readonly retryable: boolean;
}

export function describeOrderError(error: unknown): OrderErrorView {
  return error instanceof OrderPlacementError
    ? { message: MESSAGES[error.code], retryable: false }
    : { message: 'Something went wrong on our side. Please try again.', retryable: true };
}
