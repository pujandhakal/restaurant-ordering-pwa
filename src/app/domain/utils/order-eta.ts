import { OpeningHours, Order } from '../models';
import { getOpenStatus } from './opening-hours';

const MS_PER_MINUTE = 60_000;

export interface OrderEta {
  /** Earliest expected time. Equal to `to` for a scheduled pickup. */
  readonly from: Date;
  readonly to: Date;
  /** The customer chose this time (scheduled pickup). */
  readonly scheduled: boolean;
}

/**
 * When an order should be ready (pickup) or arrive (delivery). A scheduled pickup is ready at its
 * time. Otherwise the kitchen starts when the order is placed, or at the next opening if the
 * restaurant was closed, and the order takes `estimatedMinutes` from then.
 */
export function getOrderEta(order: Order, hours: readonly OpeningHours[]): OrderEta {
  if (order.fulfilment.type === 'pickup' && order.fulfilment.pickupAt) {
    const at = new Date(order.fulfilment.pickupAt);
    return { from: at, to: at, scheduled: true };
  }
  const placedAt = new Date(order.placedAt);
  const start = getNextOpening(hours, placedAt) ?? placedAt;
  const after = (minutes: number): Date => new Date(start.getTime() + minutes * MS_PER_MINUTE);
  return {
    from: after(order.estimatedMinutes.min),
    to: after(order.estimatedMinutes.max),
    scheduled: false,
  };
}

/**
 * When the kitchen can next start on an order placed at `from`: `from` itself while open,
 * otherwise the start of the next opening period (within a week). `null` if it never opens.
 */
// Kept here, not in opening-hours.ts: that module is in the initial bundle, this one is lazy.
export function getNextOpening(hours: readonly OpeningHours[], from: Date): Date | null {
  if (getOpenStatus(hours, from).isOpen) {
    return from;
  }
  for (let offset = 0; offset <= 7; offset++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
    const starts = hours
      .filter((period) => period.day === day.getDay())
      .map((period) => {
        const [h, m] = period.opens.split(':').map(Number);
        return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
      })
      .filter((start) => start.getTime() > from.getTime())
      .sort((a, b) => a.getTime() - b.getTime());
    if (starts.length > 0) {
      return starts[0];
    }
  }
  return null;
}
