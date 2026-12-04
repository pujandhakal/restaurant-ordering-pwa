/**
 * Renders the app icons from scripts/icons/*.svg with headless Chrome.
 *
 * Writes:
 *   src/assets/icons/icon-<size>.png            "any" icons (transparent corners)
 *   src/assets/icons/icon-maskable-<size>.png   full-bleed, for Android adaptive icons
 *   src/assets/icons/apple-touch-icon.png       180 × 180, opaque (iOS fills transparency black)
 *   src/favicon.ico                             16, 32 and 48 px PNGs in one ICO
 *   src/favicon.svg                             copy of the brand mark, for modern browsers
 *
 * Usage: node scripts/generate-icons.mjs   (needs `playwright-core` and a local Chrome)
 */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const ICONS = resolve(ROOT, 'src/assets/icons');
const ANY_SIZES = [72, 96, 128, 144, 152, 192, 384, 512];
const MASKABLE_SIZES = [192, 512];
const FAVICON_SIZES = [16, 32, 48];

let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  console.error(
    'playwright-core is not installed. Run "npm i -D playwright-core" (or use the e2e setup).',
  );
  process.exit(1);
}

const source = (name) => readFileSync(resolve(ROOT, 'scripts/icons', name), 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

async function render(svg, size, { transparent }) {
  await page.setViewportSize({ width: size, height: size });
  const sized = svg.replace('<svg ', `<svg width="${size}" height="${size}" `);
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${sized}</body></html>`,
  );
  return page.screenshot({
    omitBackground: transparent,
    clip: { x: 0, y: 0, width: size, height: size },
  });
}

/** Packs PNG images into an ICO container (PNG-in-ICO, supported since Windows Vista). */
function toIco(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt16LE(1, entry + 4); // colour planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.png)]);
}

const icon = source('icon.svg');
const maskable = source('icon-maskable.svg');

for (const size of ANY_SIZES) {
  writeFileSync(
    resolve(ICONS, `icon-${size}x${size}.png`),
    await render(icon, size, { transparent: true }),
  );
}
for (const size of MASKABLE_SIZES) {
  writeFileSync(
    resolve(ICONS, `icon-maskable-${size}x${size}.png`),
    await render(maskable, size, { transparent: false }),
  );
}
writeFileSync(
  resolve(ICONS, 'apple-touch-icon.png'),
  await render(maskable, 180, { transparent: false }),
);

const favicons = [];
for (const size of FAVICON_SIZES) {
  favicons.push({ size, png: await render(icon, size, { transparent: true }) });
}
writeFileSync(resolve(ROOT, 'src/favicon.ico'), toIco(favicons));
copyFileSync(resolve(ROOT, 'scripts/icons/icon.svg'), resolve(ROOT, 'src/favicon.svg'));

await browser.close();
console.log('Icons written to src/assets/icons, src/favicon.ico and src/favicon.svg');
