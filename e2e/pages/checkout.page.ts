import { expect, Locator, Page } from '@playwright/test';

export interface Customer {
  readonly fullName: string;
  readonly phone: string;
  readonly email: string;
}

export const CUSTOMER: Customer = {
  fullName: 'Sam Lee',
  phone: '+1 555 010 0199',
  email: 'sam@example.com',
};

export class CheckoutPage {
  readonly form: Locator;
  readonly total: Locator;
  readonly delivery: Locator;

  constructor(private readonly page: Page) {
    this.form = page.getByTestId('checkout-form');
    this.total = page.getByTestId('summary-total');
    this.delivery = page.getByTestId('summary-delivery');
  }

  async fillCustomer(customer: Customer = CUSTOMER): Promise<void> {
    await this.page.getByTestId('checkout-name').fill(customer.fullName);
    await this.page.getByTestId('checkout-phone').fill(customer.phone);
    await this.page.getByTestId('checkout-email').fill(customer.email);
  }

  /** Clicks the visible label: the native radio is visually hidden inside it. */
  async chooseFulfilment(type: 'delivery' | 'pickup'): Promise<void> {
    await this.page
      .locator('label', { has: this.page.getByTestId(`checkout-fulfilment-${type}`) })
      .click();
    await expect(this.page.getByTestId(`checkout-fulfilment-${type}`)).toBeChecked();
  }

  async fillAddress(): Promise<void> {
    await this.page.getByTestId('checkout-street').fill('12 Ember Lane');
    await this.page.getByTestId('checkout-area').fill('Old Town');
    await this.page.getByTestId('checkout-city').fill('Springfield');
  }

  /** "Continue" to the next step. */
  async continue(): Promise<void> {
    await this.submit();
  }

  async expectStep(step: 'details' | 'fulfilment' | 'payment' | 'review'): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(`/checkout/${step}$`));
    await expect(this.page.getByTestId(`checkout-step-${step}`)).toHaveAttribute(
      'aria-current',
      'step',
    );
  }

  /** On the review step. */
  async placeOrder(): Promise<void> {
    await this.expectStep('review');
    await this.submit();
  }

  private async submit(): Promise<void> {
    await this.page
      .locator(
        '[data-testid="checkout-submit"]:visible, [data-testid="checkout-submit-sticky"]:visible',
      )
      .first()
      .click();
  }
}
