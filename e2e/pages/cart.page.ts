import { expect, Locator, Page } from '@playwright/test';

export class CartPage {
  readonly total: Locator;
  readonly subtotal: Locator;
  readonly delivery: Locator;

  constructor(private readonly page: Page) {
    this.total = page.getByTestId('summary-total');
    this.subtotal = page.getByTestId('summary-subtotal');
    this.delivery = page.getByTestId('summary-delivery');
  }

  async goto(): Promise<void> {
    await this.page.goto('/cart');
    await expect(this.page.getByRole('heading', { level: 1 })).toBeVisible();
  }

  line(slug: string): Locator {
    return this.page.getByTestId(`cart-line-${slug}`);
  }

  quantity(slug: string): Locator {
    return this.line(slug).getByTestId('qty-value');
  }

  /** The inline button on large screens, the sticky bar on small ones. */
  async checkout(): Promise<void> {
    await this.page
      .locator(
        '[data-testid="cart-checkout"]:visible, [data-testid="cart-checkout-sticky"]:visible',
      )
      .first()
      .click();
    await expect(this.page).toHaveURL(/\/checkout\/details$/);
  }
}
