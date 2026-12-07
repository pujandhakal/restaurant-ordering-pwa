import { Locator, Page } from '@playwright/test';

import { expect, test } from '../fixtures/test';
import { CUSTOMER } from '../pages/checkout.page';

/**
 * Presses Tab (or Shift+Tab with `backwards`) until `target` has focus: proves it is reachable in
 * the tab order.
 */
async function tabTo(
  page: Page,
  target: Locator,
  { backwards = false, maxPresses = 60 } = {},
): Promise<void> {
  for (let i = 0; i < maxPresses; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) {
      return;
    }
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
  }
  throw new Error(`Not reachable with Tab within ${maxPresses} presses: ${target.toString()}`);
}

test('the whole journey works with the keyboard alone', async ({ page }) => {
  test.slow(); // one key press at a time, each followed by a focus check
  await page.goto('/');

  await test.step('skip link moves focus to the main content', async () => {
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-link')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main-content')).toBeFocused();
  });

  await test.step('home → menu → add a dish', async () => {
    await tabTo(page, page.getByTestId('hero-order-now'));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/menu/);
    const add = page.getByTestId('menu-item-margherita').getByTestId('menu-item-add');
    await tabTo(page, add);
    await page.keyboard.press('Enter');
    const increment = page.getByTestId('menu-item-margherita').getByTestId('qty-increment');
    await tabTo(page, increment);
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('menu-item-margherita').getByTestId('qty-value')).toHaveText('2');
  });

  await test.step('cart → checkout', async () => {
    await tabTo(page, page.getByTestId('top-nav-cart'), { backwards: true }); // in the header
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/cart$/);
    await tabTo(page, page.getByTestId('cart-checkout'));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/checkout\/details$/);
  });

  await test.step('fill the form and choose pickup with the arrow keys', async () => {
    await tabTo(page, page.getByTestId('checkout-name'));
    await page.keyboard.type(CUSTOMER.fullName);
    await page.keyboard.press('Tab');
    await page.keyboard.type(CUSTOMER.phone);
    await page.keyboard.press('Tab');
    await page.keyboard.type(CUSTOMER.email);
    await page.keyboard.press('Enter'); // submits the step
    await expect(page).toHaveURL(/\/checkout\/fulfilment$/);
    await tabTo(page, page.getByTestId('checkout-fulfilment-delivery'));
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('checkout-fulfilment-pickup')).toBeChecked();
  });

  await test.step('payment, review and place the order', async () => {
    for (const step of ['payment', 'review']) {
      await tabTo(page, page.getByTestId('checkout-submit'));
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`/checkout/${step}$`));
      // Focus moves to the new page's main landmark: the next Tab starts from its top.
      await expect(page.locator('main#main-content')).toBeFocused();
    }
    await tabTo(page, page.getByTestId('checkout-submit'));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/orders\/ORD-/);
    // Focus moves to the new page's main landmark for screen-reader users.
    await expect(page.locator('main#main-content')).toBeFocused();
  });
});
