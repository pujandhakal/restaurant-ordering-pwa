import { seedStorage, STORAGE_KEYS } from '../fixtures/storage';
import { expect, test } from '../fixtures/test';

test.describe('route guards and dead ends', () => {
  test('checkout with an empty cart goes back to the cart', async ({ page }) => {
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByTestId('cart-empty')).toBeVisible();
  });

  test('a checkout step opens only once the ones before it are complete', async ({ page }) => {
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: JSON.stringify({
        lines: [{ itemId: 'item-001', quantity: 1, note: '' }],
        fulfilmentType: 'delivery',
      }),
    });
    await page.goto('/checkout/review');
    await expect(page).toHaveURL(/\/checkout\/details$/);

    await page.goto('/checkout/nope');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't find that page");
  });

  test('a cart below the minimum order cannot be checked out', async ({ page }) => {
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: JSON.stringify({
        lines: [{ itemId: 'item-029', quantity: 1, note: '' }], // sparkling water, $2.99
        fulfilmentType: 'delivery',
      }),
    });
    await page.goto('/cart');
    await expect(page.getByTestId('cart-minimum')).toContainText('The minimum order is $10.00');
    for (const button of await page
      .locator(
        '[data-testid="cart-checkout"]:visible, [data-testid="cart-checkout-sticky"]:visible',
      )
      .all()) {
      await expect(button).toBeDisabled();
    }
  });

  test('an unknown order number shows the order history with a notice', async ({ page }) => {
    await page.goto('/orders/ORD-NOPE22');
    await expect(page).toHaveURL(/\/orders\?missing=ORD-NOPE22$/);
    await expect(page.getByTestId('orders-missing')).toContainText('ORD-NOPE22');
  });

  test('an unknown dish and an unknown page say so', async ({ page }) => {
    await page.goto('/menu/not-a-dish');
    await expect(page.getByTestId('detail-not-found')).toBeVisible();

    await page.goto('/no/such/page');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't find that page");
  });
});
