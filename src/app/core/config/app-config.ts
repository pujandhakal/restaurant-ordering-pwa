import { InjectionToken } from '@angular/core';

/** Application-wide, non-secret runtime settings. Override with `{ provide: APP_CONFIG, useValue }`. */
export interface AppConfig {
  readonly appName: string;
  /** BCP 47 locale used for number/currency formatting. */
  readonly locale: string;
  /** ISO 4217 currency code. All amounts in the app are integer minor units of this currency. */
  readonly currency: string;
  readonly storage: {
    /** Prefix for every persisted key, e.g. `roa:v1:cart`. */
    readonly namespace: string;
    /** Bump when a persisted shape changes incompatibly; old keys are then ignored. */
    readonly version: number;
  };
  readonly maxItemQuantity: number;
  readonly searchDebounceMs: number;
  /** Base URL of the mock JSON catalogue (relative to `<base href>`). */
  readonly dataUrl: string;
  /** Simulated network latency when placing an order (there is no backend). */
  readonly orderPlacementDelayMs: number;
  /** How many past orders are kept in storage. */
  readonly maxStoredOrders: number;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  appName: 'Ember & Thyme',
  locale: 'en-US',
  currency: 'USD',
  storage: { namespace: 'roa', version: 1 },
  maxItemQuantity: 99,
  searchDebounceMs: 300,
  dataUrl: 'assets/data',
  orderPlacementDelayMs: 800,
  maxStoredOrders: 10,
};

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_APP_CONFIG,
});
