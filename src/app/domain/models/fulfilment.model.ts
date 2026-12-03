export const FULFILMENT_TYPES = ['delivery', 'pickup'] as const;
export type FulfilmentType = (typeof FULFILMENT_TYPES)[number];

export const PAYMENT_METHODS = ['cash-on-delivery', 'pay-at-pickup'] as const;
/** No card data is ever collected (engineering_requirement §11). */
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** The only payment method valid for each fulfilment type. */
export const PAYMENT_METHOD_FOR: Readonly<Record<FulfilmentType, PaymentMethod>> = {
  delivery: 'cash-on-delivery',
  pickup: 'pay-at-pickup',
};
