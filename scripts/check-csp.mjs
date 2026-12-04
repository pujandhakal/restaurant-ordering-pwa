/**
 * Checks the built index.html against the Content-Security-Policy in src/_headers:
 * - every inline <script> is allowed by a 'sha256-…' source in script-src;
 * - there are no inline event handlers (onload="…"), which script hashes do not cover.
 * A mismatch would break the page in production, so this runs in CI after the build.
 *
 * Usage: node scripts/check-csp.mjs   (after npm run build)
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const INDEX = resolve(ROOT, 'dist/restaurant-ordering-pwa/index.html');
const HEADERS = resolve(ROOT, 'src/_headers');

if (!existsSync(INDEX)) {
  console.error('dist/restaurant-ordering-pwa/index.html not found: run npm run build first.');
  process.exit(1);
}
const html = readFileSync(INDEX, 'utf8');
const csp = readFileSync(HEADERS, 'utf8').match(/^\s+Content-Security-Policy:\s*(.+)$/m)?.[1];
if (!csp) {
  console.error('src/_headers: no Content-Security-Policy header found.');
  process.exit(1);
}
const scriptSrc = csp
  .split(';')
  .map((directive) => directive.trim().split(/\s+/))
  .find(([name]) => name === 'script-src')
  ?.slice(1);

const problems = [];
if (!scriptSrc) {
  problems.push('script-src is missing.');
} else {
  for (const [, body] of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    const hash = `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;
    if (!scriptSrc.includes(hash)) {
      problems.push(`inline script not allowed: add ${hash} to script-src in src/_headers.`);
    }
  }
}
for (const [handler] of html.matchAll(/\s(on[a-z]+)="[^"]*"/g)) {
  problems.push(`inline event handler ${handler.trim()} is blocked by the CSP.`);
}

if (problems.length > 0) {
  console.error(
    `index.html does not match the Content-Security-Policy:\n  ${problems.join('\n  ')}`,
  );
  process.exit(1);
}
console.log('index.html matches the Content-Security-Policy.');
