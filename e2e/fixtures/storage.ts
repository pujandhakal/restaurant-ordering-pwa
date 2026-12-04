import { Page } from '@playwright/test';

/** LocalStorage keys, as written by the app's StorageService (`roa:v1:` prefix). */
export const STORAGE_KEYS = {
  cart: 'roa:v1:cart',
  orders: 'roa:v1:orders',
  checkoutDraft: 'roa:v1:checkout-draft',
} as const;

/** Writes raw values to LocalStorage before the app starts (on the next navigation). */
export async function seedStorage(page: Page, values: Record<string, string>): Promise<void> {
  await page.addInitScript((entries) => {
    // Only once per tab, so a reload shows what the app itself saved.
    if (sessionStorage.getItem('e2e-seeded')) {
      return;
    }
    sessionStorage.setItem('e2e-seeded', '1');
    for (const [key, value] of Object.entries(entries)) {
      localStorage.setItem(key, value);
    }
  }, values);
}

export async function readStorage(page: Page, key: string): Promise<unknown> {
  const raw = await page.evaluate((k) => localStorage.getItem(k), key);
  return raw === null ? null : JSON.parse(raw);
}
