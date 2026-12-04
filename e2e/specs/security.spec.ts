import { expect, test } from '../fixtures/test';

test.describe('security headers', () => {
  for (const path of ['/', '/menu/margherita']) {
    test(`${path} is served with the security headers`, async ({ request }) => {
      const response = await request.get(path);
      const headers = response.headers();
      const csp = headers['content-security-policy'] ?? '';

      expect(response.status()).toBe(200);
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(headers['strict-transport-security']).toContain('max-age=');
      expect(headers['permissions-policy']).toContain('camera=()');
    });
  }

  test('the CSP blocks injected inline scripts @smoke', async ({ page, consoleErrors }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.evaluate(() => {
      try {
        const script = document.createElement('script');
        script.textContent = 'window.__injected = true';
        document.body.append(script);
      } catch {
        // Trusted Types (Chromium) already refuse the assignment.
      }
    });

    expect(await page.evaluate(() => (window as { __injected?: boolean }).__injected)).toBe(
      undefined,
    );
    // The violation is reported in the console: expected here, so remove it.
    consoleErrors.splice(0, consoleErrors.length);
  });
});
