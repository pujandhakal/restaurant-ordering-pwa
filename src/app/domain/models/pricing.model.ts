import { MinorUnits } from './money.model';

/** A priced quantity of something. Input to the pricing functions. */
export interface PricedLine {
  readonly unitPriceMinor: MinorUnits;
  readonly quantity: number;
}

export interface PriceBreakdown {
  readonly itemCount: number;
  readonly subtotalMinor: MinorUnits;
  readonly deliveryFeeMinor: MinorUnits;
  readonly taxMinor: MinorUnits;
  readonly totalMinor: MinorUnits;
  readonly meetsMinimumOrder: boolean;
  /** How much more is needed to reach the minimum order (0 when met). */
  readonly amountToMinimumMinor: MinorUnits;
  /** How much more is needed for free delivery; `null` when not applicable (pickup, no threshold). */
  readonly amountToFreeDeliveryMinor: MinorUnits | null;
}
