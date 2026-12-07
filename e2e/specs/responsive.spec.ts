import { Page } from '@playwright/test';

import { seedStorage, STORAGE_KEYS } from '../fixtures/storage';
import { expect, test } from '../fixtures/test';

/** Phones, tablets and desktops, in portrait, plus two landscape phones and a landscape tablet. */
const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
  { width: 1180, height: 820 },
];

const PAGES = ['/', '/menu', '/menu/margherita', '/cart', '/checkout', '/orders', '/info'];

/**
 * Minimum target size, in CSS px, for controls (inline text links are exempt). Touch layouts
 * (below the 992 px `lg` breakpoint) follow the project's 44 px rule (engineering_requirement §8);
 * desktop layouts meet WCAG 2.2 AA (2.5.8), 24 px.
 */
function minTarget(viewportWidth: number): number {
  return viewportWidth < 992 ? 44 : 24;
}

async function layoutProblems(page: Page, minTarget: number): Promise<string[]> {
  return page.evaluate((minTarget) => {
    const problems: string[] = [];
    // clientWidth excludes a classic (non-overlay) scrollbar; innerWidth would include it.
    const viewportWidth = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth - viewportWidth;
    if (overflow > 0) {
      const wide = [...document.querySelectorAll<HTMLElement>('body *')]
        .filter((el) => el.getBoundingClientRect().right > viewportWidth + 1)
        .slice(0, 3)
        .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
      problems.push(`horizontal overflow of ${overflow}px: ${wide.join(', ')}`);
    }
    const targets = document.querySelectorAll<HTMLElement>(
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"]',
    );
    for (const el of targets) {
      const box = el.getBoundingClientRect();
      const hidden = box.width === 0 || getComputedStyle(el).visibility === 'hidden';
      const inlineLink = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
      // A radio or checkbox with a label: clicking the label works too, so it is the target.
      const labels = el instanceof HTMLInputElement ? [...(el.labels ?? [])] : [];
      const size = [box, ...labels.map((label) => label.getBoundingClientRect())].reduce(
        (largest, rect) =>
          rect.width * rect.height > largest.width * largest.height ? rect : largest,
      );
      if (!hidden && !inlineLink && (size.width < minTarget || size.height < minTarget)) {
        const name = el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30);
        problems.push(
          `small target ${Math.round(size.width)}×${Math.round(size.height)}: ` +
            `${el.tagName.toLowerCase()} "${name}"`,
        );
      }
    }
    return problems;
  }, minTarget);
}

test.describe('responsive layout', () => {
  test.beforeEach(async ({ page }) => {
    await seedStorage(page, {
      [STORAGE_KEYS.cart]: JSON.stringify({
        lines: [
          { itemId: 'item-002', quantity: 2, note: 'A long note to check that text wraps well.' },
          { itemId: 'item-026', quantity: 1, note: '' },
        ],
        fulfilmentType: 'delivery',
      }),
    });
  });

  for (const viewport of VIEWPORTS) {
    test(`${viewport.width}×${viewport.height}: no overflow, targets ≥ ${minTarget(viewport.width)}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const problems: string[] = [];
      for (const path of PAGES) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const found = await layoutProblems(page, minTarget(viewport.width));
        problems.push(...found.map((problem) => `${path}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });
  }
});
