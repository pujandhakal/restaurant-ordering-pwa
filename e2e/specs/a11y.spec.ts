import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';

import { seedStorage, STORAGE_KEYS } from '../fixtures/storage';
import { expect, test } from '../fixtures/test';
import { CheckoutPage } from '../pages/checkout.page';

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(summary).toEqual([]);
}

const FILLED_CART = JSON.stringify({
  lines: [
    { itemId: 'item-001', quantity: 2, note: 'Extra basil' },
    { itemId: 'item-026', quantity: 1, note: '' },
  ],
  fulfilmentType: 'delivery',
});

test.describe('accessibility (axe, WCAG 2.1 AA)', () => {
  for (const path of [
    '/',
    '/menu',
    '/menu?q=zzz',
    '/menu/margherita',
    '/cart',
    '/orders',
    '/info',
    '/nope',
  ]) {
    test(`${path} has no violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoViolations(page);
    });
  }

  test('filled cart, checkout with errors, and the confirmation have no violations', async ({
    page,
  }) => {
    await seedStorage(page, { [STORAGE_KEYS.cart]: FILLED_CART });
    const checkout = new CheckoutPage(page);

    await page.goto('/cart');
    await expect(page.getByTestId('cart-line-margherita')).toBeVisible();
    await expectNoViolations(page);

    await page.goto('/checkout');
    await checkout.continue(); // empty step: every field shows its error
    await expect(page.getByTestId('checkout-error-announcement')).toContainText('need attention');
    await expectNoViolations(page);

    await checkout.fillCustomer();
    await checkout.continue();
    await checkout.expectStep('fulfilment');
    await expectNoViolations(page);
    await checkout.fillAddress();
    await checkout.continue();
    await checkout.expectStep('payment');
    await expectNoViolations(page);
    await checkout.continue();
    await checkout.expectStep('review');
    await expectNoViolations(page);
    await checkout.placeOrder();
    await expect(page.getByTestId('order-number')).toBeVisible();
    await expectNoViolations(page);
  });
});
