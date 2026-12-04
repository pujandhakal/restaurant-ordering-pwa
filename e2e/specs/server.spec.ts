import { expect, test } from '../fixtures/test';

/** The production server (scripts/serve-dist.mjs, run by Railway). HTTP only: one project. */
test.describe('production server', () => {
  test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'HTTP only');

  test('deep links get the app; missing files are 404', async ({ request }) => {
    const deepLink = await request.get('/menu/margherita');
    expect(deepLink.status()).toBe(200);
    expect(deepLink.headers()['content-type']).toContain('text/html');

    expect((await request.get('/assets/images/missing.webp')).status()).toBe(404);
  });

  test('only GET and HEAD are allowed', async ({ request }) => {
    const response = await request.post('/');
    expect(response.status()).toBe(405);
    expect(response.headers()['allow']).toBe('GET, HEAD');
  });

  test('hashed files are cached for a year; the rest is revalidated with ETags', async ({
    request,
  }) => {
    const html = await (await request.get('/')).text();
    const mainScript = html.match(/src="(main\.[0-9a-f]+\.js)"/)?.[1];
    expect(mainScript).toBeDefined();

    const script = await request.get(`/${mainScript}`);
    expect(script.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(script.headers()['content-encoding']).toMatch(/br|gzip/);

    for (const path of ['/', '/ngsw.json', '/ngsw-worker.js']) {
      const first = await request.get(path);
      expect(first.headers()['cache-control'], path).toBe('no-cache');
      const etag = first.headers()['etag'] ?? '';
      const again = await request.get(path, { headers: { 'If-None-Match': etag } });
      expect(again.status(), path).toBe(304);
    }
  });
});
