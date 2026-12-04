import { expect, test as base } from '@playwright/test';

/** Thursday 3 December 2026, 12:00 in the browser's time zone (UTC): the restaurant is open. */
export const NOON = new Date('2026-12-03T12:00:00Z');

interface Fixtures {
  /**
   * Console errors and uncaught exceptions, including Content-Security-Policy violations. A test
   * fails if any are left at the end; a test that expects one removes it from the array.
   */
  consoleErrors: string[];
}

export const test = base.extend<Fixtures>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') {
          const { url, lineNumber } = message.location();
          const where = url ? ` (${url.split('/').pop()}:${lineNumber}, page ${page.url()})` : '';
          errors.push(`${message.text()}${where}`);
        }
      });
      page.on('pageerror', (error) => errors.push(error.message));
      // Starts the browser's clock at NOON; time then moves on normally, so debounces, toasts and
      // the simulated order latency work. (`setFixedTime` would freeze Date.now, and RxJS timers
      // such as debounceTime, which compare against Date.now, would never fire.)
      await page.clock.install({ time: NOON });
      await use(errors);
      expect(errors, 'console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
