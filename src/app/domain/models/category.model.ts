export interface Category {
  readonly id: string;
  /** URL-safe identifier used in `?category=<slug>`. */
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  /** PrimeIcons class, e.g. `pi-star`. */
  readonly icon: string;
  readonly sortOrder: number;
}
