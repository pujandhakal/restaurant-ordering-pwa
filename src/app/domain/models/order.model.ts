import { FulfilmentType, PaymentMethod } from './fulfilment.model';
import { MinorUnits } from './money.model';
import { PriceBreakdown } from './pricing.model';
import { MinuteRange } from './restaurant.model';

export interface CustomerDetails {
  readonly fullName: string;
  readonly phone: string;
  /** Optional. Empty string when not given. */
  readonly email: string;
}

export interface DeliveryAddress {
  readonly street: string;
  readonly area: string;
  readonly city: string;
  readonly landmark: string;
  readonly instructions: string;
}

export interface DeliveryFulfilment {
  readonly type: Extract<FulfilmentType, 'delivery'>;
  readonly address: DeliveryAddress;
}

export interface PickupFulfilment {
  readonly type: Extract<FulfilmentType, 'pickup'>;
  /** ISO 8601 time for a scheduled pickup, or `null` for "as soon as possible". */
  readonly pickupAt: string | null;
}

export type Fulfilment = DeliveryFulfilment | PickupFulfilment;

/** What checkout collects. Cart lines are taken from the CartStore at the moment of placement. */
export interface CheckoutDetails {
  readonly customer: CustomerDetails;
  readonly fulfilment: Fulfilment;
  readonly paymentMethod: PaymentMethod;
}

/** Immutable snapshot of a purchased line. Prices are frozen at placement time. */
export interface OrderLine {
  readonly itemId: string;
  readonly name: string;
  readonly unitPriceMinor: MinorUnits;
  readonly quantity: number;
  readonly note: string;
  readonly lineTotalMinor: MinorUnits;
}

export type OrderStatus = 'confirmed';

export interface Order extends CheckoutDetails {
  /** Human-friendly reference, e.g. `ORD-7K3F9Q`. */
  readonly id: string;
  /** ISO 8601. */
  readonly placedAt: string;
  readonly status: OrderStatus;
  readonly lines: readonly OrderLine[];
  readonly pricing: PriceBreakdown;
  /** Expected wait from `placedAt` (ASAP orders) or the scheduled pickup time. */
  readonly estimatedMinutes: MinuteRange;
}
