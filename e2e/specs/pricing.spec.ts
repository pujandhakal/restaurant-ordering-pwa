import { Locator } from '@playwright/test';

import { seedStorage, STORAGE_KEYS } from '../fixtures/storage';
import { expect, test } from '../fixtures/test';
import { CheckoutPage } from '../pages/checkout.page';

/** "$17.02" → 1702 */
async function minorUnits(locator: Locator): Promise<number> {
  const text = (await locator.textContent()) ?? '';
  const amount = text.match(/\$([\d,]+\.\d{2})/)?.[1] ?? 'NaN';
  return Math.round(Number(amount.replace(/,/g, '')) * 100);
}

function cart(quantity: number): string {
  return JSON.stringify({
    lines: [{ itemId: 'item-001', quantity, note: '' }], // Margherita, $12.99
    fulfilmentType: 'delivery',
  });
}

test.describe('delivery vs pickup totals', () => {
  test('delivery adds the $2.99 fee; pickup does not @smoke', async ({ page }) => {
    await seedStorage(page, { [STORAGE_KEYS.cart]: cart(1) });
    const checkout = new CheckoutPage(page);
    await page.goto('/checkout');
    await checkout.fillCustomer();
    await checkout.continue();

    await checkout.chooseFulfilment('delivery');
    await expect(checkout.delivery).toContainText('$2.99');
    const deliveryTotal = await minorUnits(checkout.total);
    // $12.99 + 8 % tax ($1.04) + $2.99 delivery
    expect(deliveryTotal).toBe(1299 + 104 + 299);

    await checkout.chooseFulfilment('pickup');
    await expect(checkout.delivery).not.toContainText('$2.99');
    expect(await minorUnits(checkout.total)).toBe(deliveryTotal - 299);

    await checkout.continue();
    await expect(page.getByTestId('checkout-payment-method')).toContainText('Pay at pickup');
  });

  test('delivery is free from $35', async ({ page }) => {
    await seedStorage(page, { [STORAGE_KEYS.cart]: cart(3) }); // $38.97
    await page.goto('/cart');

    await expect(page.getByTestId('summary-delivery')).not.toContainText('$2.99');
    expect(await minorUnits(page.getByTestId('summary-total'))).toBe(3897 + 312);
  });
});
