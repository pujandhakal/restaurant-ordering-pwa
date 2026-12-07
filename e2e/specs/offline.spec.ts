import { CDPSession, Page } from '@playwright/test';

import { expect, test } from '../fixtures/test';
import { CheckoutPage } from '../pages/checkout.page';

/**
 * Offline support relies on the service worker. Chromium only: the network is switched off
 * through the DevTools protocol, which (unlike `context.setOffline`) also updates
 * `navigator.onLine`, so the offline banner can be checked too.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'Uses the Chrome DevTools protocol');

async function setOffline(cdp: CDPSession, offline: boolean): Promise<void> {
  await cdp.send('Network.emulateNetworkConditions', {
    offline,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
}

/** Waits until the service worker controls the page and has cached the menu data. */
async function waitForOfflineReady(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // the first page load is not controlled yet
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const controlled = navigator.serviceWorker.controller !== null;
          const cached = await caches.match('/assets/data/menu-items.json');
          return controlled && cached !== undefined;
        }),
      { timeout: 15_000 },
    )
    .toBe(true);
}

test('after one visit, the app loads and takes a pickup order offline', async ({
  page,
  context,
}) => {
  await page.goto('/menu');
  await waitForOfflineReady(page);
  const cdp = await context.newCDPSession(page);
  await setOffline(cdp, true);

  await page.reload();
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await page.getByTestId('menu-item-margherita').getByTestId('menu-item-add').click();

  await page.goto('/checkout');
  const checkout = new CheckoutPage(page);
  await checkout.fillCustomer();
  await checkout.continue();
  await checkout.chooseFulfilment('pickup');
  await checkout.continue();
  await checkout.expectStep('payment');
  await checkout.continue();
  await checkout.placeOrder();
  await expect(page).toHaveURL(/\/orders\/ORD-/);

  await setOffline(cdp, false);
  await expect(page.getByTestId('offline-banner')).toBeHidden();
});
