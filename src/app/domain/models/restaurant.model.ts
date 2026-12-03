import { ImageAsset } from './image.model';
import { BasisPoints, MinorUnits } from './money.model';

/** 0 = Sunday … 6 = Saturday (matches `Date#getDay`). */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Opening hours for one day, as local `HH:mm` times. `closes` may be after midnight ("01:00"). */
export interface OpeningHours {
  readonly day: DayOfWeek;
  readonly opens: string;
  readonly closes: string;
}

export interface Address {
  readonly line1: string;
  readonly city: string;
  readonly region: string;
  readonly postalCode: string;
}

export interface MinuteRange {
  readonly min: number;
  readonly max: number;
}

export interface FeeRules {
  readonly deliveryFeeMinor: MinorUnits;
  /** Subtotal from which delivery is free; `null` = never free. */
  readonly freeDeliveryThresholdMinor: MinorUnits | null;
  readonly minimumOrderMinor: MinorUnits;
  readonly taxRateBasisPoints: BasisPoints;
}

export interface Restaurant {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly cuisine: string;
  readonly address: Address;
  readonly phone: string;
  readonly heroImage: ImageAsset;
  readonly openingHours: readonly OpeningHours[];
  readonly fees: FeeRules;
  readonly pickupMinutes: MinuteRange;
  readonly deliveryMinutes: MinuteRange;
}
