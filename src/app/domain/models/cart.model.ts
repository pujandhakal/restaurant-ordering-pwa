import { FulfilmentType } from './fulfilment.model';
import { MenuItem } from './menu-item.model';
import { MinorUnits } from './money.model';

/**
 * What is persisted for a cart line: an item reference and a quantity, never a price.
 * Prices are always re-derived from the catalogue (engineering_requirement §7).
 */
export interface CartLine {
  readonly itemId: string;
  readonly quantity: number;
  readonly note: string;
}

export interface CartState {
  readonly lines: readonly CartLine[];
  readonly fulfilmentType: FulfilmentType;
}

/** A cart line resolved against the catalogue, ready to render. */
export interface CartLineView {
  readonly item: MenuItem;
  readonly quantity: number;
  readonly note: string;
  readonly lineTotalMinor: MinorUnits;
}
