import { readStorage, seedStorage, STORAGE_KEYS } from '../fixtures/storage';
import { expect, test } from '../fixtures/test';

/**
 * LocalStorage is user-controlled input: anything in it may be stale, corrupted or hostile.
 * The app must start normally and never trust what it reads.
 */
test.describe('tampered LocalStorage', () => {
  test('corrupted JSON is ignored and the app starts normally', async ({ page }) => {
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: '{"lines": [',
      [STORAGE_KEYS.orders]: 'not json',
      [STORAGE_KEYS.checkoutDraft]: '42',
    });
    await page.goto('/cart');
    await expect(page.getByTestId('cart-empty')).toBeVisible();
    await page.goto('/orders');
    await expect(page.getByTestId('orders-empty')).toBeVisible();
  });

  test('values with the wrong shape are rejected', async ({ page }) => {
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: JSON.stringify({
        lines: [{ itemId: 'item-001', quantity: -3, note: '' }],
        fulfilmentType: 'teleport',
      }),
      [STORAGE_KEYS.orders]: JSON.stringify([{ id: 'ORD-AAAAAA', totalMinor: 'free' }]),
    });
    await page.goto('/cart');
    await expect(page.getByTestId('cart-empty')).toBeVisible();
    await page.goto('/orders/ORD-AAAAAA');
    await expect(page).toHaveURL(/missing=ORD-AAAAAA/);
  });

  test('dishes no longer on the menu are dropped; prices always come from the menu', async ({
    page,
  }) => {
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: JSON.stringify({
        lines: [
          { itemId: 'item-001', quantity: 1, note: '', priceMinor: 1 }, // price is not stored
          { itemId: 'item-gone', quantity: 2, note: '' },
        ],
        fulfilmentType: 'pickup',
      }),
    });
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line-margherita')).toBeVisible();
    await expect(page.locator('app-cart-line')).toHaveCount(1);
    await expect(page.getByTestId('summary-subtotal')).toContainText('$12.99');
  });

  test('an absurd quantity is capped at the maximum per dish', async ({ page }) => {
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: JSON.stringify({
        lines: [{ itemId: 'item-001', quantity: 1_000_000, note: '' }],
        fulfilmentType: 'pickup',
      }),
    });
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line-margherita').getByTestId('qty-value')).toHaveText(
      '99',
    );
  });

  test('markup in stored text is shown as text, never run', async ({ page }) => {
    const payload = '<img src=x onerror="window.__xss = 1">';
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: JSON.stringify({
        lines: [{ itemId: 'item-001', quantity: 1, note: payload }],
        fulfilmentType: 'pickup',
      }),
    });
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line-note')).toContainText(payload);
    await expect(page.locator('app-cart-line img[src="x"]')).toHaveCount(0);
    expect(await page.evaluate(() => (window as { __xss?: number }).__xss)).toBeUndefined();
  });

  test('the app repairs what it rejected on the next save', async ({ page }) => {
    await seedStorage(page, { [STORAGE_KEYS.cart]: '{broken' });
    await page.goto('/menu');
    await page.getByTestId('menu-item-margherita').getByTestId('menu-item-add').click();
    await expect
      .poll(() => readStorage(page, STORAGE_KEYS.cart))
      .toMatchObject({ lines: [{ itemId: 'item-001', quantity: 1 }] });
  });
});
