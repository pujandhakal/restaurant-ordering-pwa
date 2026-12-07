import { expect, test } from '../fixtures/test';
import { CartPage } from '../pages/cart.page';
import { CheckoutPage } from '../pages/checkout.page';
import { MenuPage } from '../pages/menu.page';

/** The 15-step user journey from the brief (§5), end to end, on every browser project. */
test('a customer finds dishes, fills a cart and places a delivery order @smoke', async ({
  page,
}) => {
  const menu = new MenuPage(page);
  const cart = new CartPage(page);
  const checkout = new CheckoutPage(page);

  await test.step('1–2 home: restaurant details and opening hours', async () => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Ember & Thyme');
    const location = page.getByTestId('home-location');
    if (await location.isVisible()) {
      // Phones: the details are on their own page, opened from the location.
      await expect(page.getByTestId('open-status')).toContainText('Open until 10:00 PM');
      await expect(page.getByRole('contentinfo')).toBeHidden();
      await location.click();
      await expect(page).toHaveURL(/\/info$/);
      await expect(page.getByTestId('opening-hours')).toContainText('11:00 AM – 10:00 PM');
      await expect(page.getByTestId('info-credits')).toBeVisible();
      await page.getByTestId('info-back').click();
      await expect(page).toHaveURL(/\/$/);
    } else {
      await expect(page.getByTestId('opening-hours')).toBeAttached();
    }
    await page.getByTestId('hero-order-now').click();
    await expect(page).toHaveURL(/\/menu/);
  });

  await test.step('3–5 menu: browse by category, search, add from a card', async () => {
    await expect(menu.resultsStatus).toContainText('dishes shown');
    await menu.category('pizza').click();
    await expect(page).toHaveURL(/category=pizza/);
    await menu.add('margherita');
    await expect(menu.card('margherita').getByTestId('qty-value')).toHaveText('1');

    await menu.category('all').click();
    await menu.search.fill('pepperoni');
    await expect(page).toHaveURL(/q=pepperoni/);
    await expect(menu.resultsStatus).toContainText('1 dish found for “pepperoni”');
    await expect(menu.cards()).toHaveCount(1);
  });

  await test.step('6–7 item details: quantity and a note', async () => {
    await menu.card('ember-pepperoni').getByRole('link').click();
    await expect(page).toHaveURL(/\/menu\/ember-pepperoni$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ember Pepperoni');
    await page.getByTestId('qty-increment').click();
    await page.getByTestId('detail-note').fill('Extra crispy, please');
    await page.getByTestId('detail-add').click();
    // Back to where the customer came from: the search results.
    await expect(page).toHaveURL(/\/menu\?q=pepperoni$/);
    await expect(menu.card('ember-pepperoni').getByTestId('qty-value')).toHaveText('2');
  });

  await test.step('8–9 cart: review, change a quantity, remove and undo', async () => {
    await cart.goto();
    await expect(cart.quantity('ember-pepperoni')).toHaveText('2');
    await expect(cart.line('ember-pepperoni').getByTestId('cart-line-note')).toContainText(
      'Extra crispy, please',
    );
    await cart.line('margherita').getByTestId('qty-increment').click();
    await expect(cart.quantity('margherita')).toHaveText('2');

    await cart.line('margherita').getByTestId('cart-line-remove').click();
    await expect(cart.line('margherita')).toHaveCount(0);
    await page.getByTestId('toast-action').click(); // "Undo"
    await expect(cart.quantity('margherita')).toHaveText('2');
  });

  await test.step('10–13 checkout: contact details, delivery address, payment', async () => {
    await cart.checkout();
    await checkout.expectStep('details');
    await checkout.fillCustomer();
    await checkout.continue();
    await checkout.expectStep('fulfilment');
    await checkout.chooseFulfilment('delivery');
    await checkout.fillAddress();
    await checkout.continue();
    await checkout.expectStep('payment');
    await expect(page.getByTestId('checkout-payment-method')).toContainText('Cash on delivery');

    // The browser's back button goes back one step, with the answers still there.
    await page.goBack();
    await checkout.expectStep('fulfilment');
    await expect(page.getByTestId('checkout-street')).toHaveValue('12 Ember Lane');
    await checkout.continue();
    await checkout.continue();
    await checkout.expectStep('review');
    await expect(page.getByTestId('review-fulfilment')).toContainText('12 Ember Lane');
  });

  await test.step('14–15 place the order and see the confirmation', async () => {
    await checkout.placeOrder();
    await expect(page).toHaveURL(/\/orders\/ORD-[A-Z0-9]{6}$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, Sam!');
    const orderNumber = new URL(page.url()).pathname.split('/').pop() ?? '';
    await expect(page.getByTestId('order-number')).toContainText(orderNumber);
    await expect(page.getByTestId('order-eta')).toContainText('Arriving between');

    // The order is in the history, and the cart is empty again.
    await page.goto('/orders');
    await expect(page.getByTestId('orders-list')).toContainText(orderNumber);
    await cart.goto();
    await expect(page.getByTestId('cart-empty')).toBeVisible();
  });
});
