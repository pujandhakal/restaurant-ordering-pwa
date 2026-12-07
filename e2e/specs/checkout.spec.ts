import { seedStorage, STORAGE_KEYS } from '../fixtures/storage';
import { expect, test } from '../fixtures/test';
import { CheckoutPage } from '../pages/checkout.page';

/**
 * Starts the app again in a new tab rather than with `page.reload()`: Playwright's Firefox sometimes
 * loses track of a reloaded page (the app starts, but the call never returns).
 */
test('checkout continues on the same step, with the answers, when the app is reopened', async ({
  page,
  context,
}) => {
  await seedStorage(page, {
    [STORAGE_KEYS.cart]: JSON.stringify({
      lines: [{ itemId: 'item-001', quantity: 1, note: '' }],
      fulfilmentType: 'delivery',
    }),
  });
  const checkout = new CheckoutPage(page);
  await page.goto('/checkout');
  await checkout.fillCustomer();
  await checkout.continue();
  await checkout.expectStep('fulfilment');
  await checkout.fillAddress();
  await checkout.continue();
  await checkout.expectStep('payment');

  const reopened = await context.newPage();
  await reopened.goto(page.url());

  const resumed = new CheckoutPage(reopened);
  await resumed.expectStep('payment');
  await resumed.continue();
  await resumed.expectStep('review');
  await expect(reopened.getByTestId('review-details')).toContainText('Sam Lee');
  await expect(reopened.getByTestId('review-fulfilment')).toContainText('12 Ember Lane');
});
