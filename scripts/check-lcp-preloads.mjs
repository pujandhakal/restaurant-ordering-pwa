/**
 * Checks that the LCP image preloads in src/index.html match the data: the home page hero
 * (restaurant.json) on desktops, the first popular dish on phones and tablets, and the first dish on
 * the menu page (first item of the first category).
 * A stale path would not break anything, but it would download an unused image on every visit.
 *
 * Usage: node scripts/check-lcp-preloads.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');
const data = (name) => JSON.parse(read(`src/assets/data/${name}.json`));

const restaurant = data('restaurant');
const categories = [...data('categories')].sort((a, b) => a.sortOrder - b.sortOrder);
const items = data('menu-items');
// Same order as the menu page: categories by sortOrder (empty ones skipped), items in file order.
const firstCategory = categories.find((category) =>
  items.some((item) => item.categoryId === category.id),
);
const firstItem = items.find((item) => item.categoryId === firstCategory?.id);
// Phones and tablets: the first tile of the home page's popular grid (HomePageComponent).
const firstPopular = items.find((item) => item.isAvailable && item.tags.includes('popular'));

const expected = {
  '/': restaurant.heroImage.src,
  '/ (phone)': firstPopular?.image.src,
  '/menu': firstItem?.image.src,
};

const html = read('src/index.html');
const block = html.match(/var LCP_IMAGES = \{([\s\S]*?)\};/);
if (!block) {
  console.error('src/index.html: LCP_IMAGES table not found.');
  process.exit(1);
}
const actual = Object.fromEntries(
  [...block[1].matchAll(/'([^']+)':\s*'([^']+)'/g)].map(([, path, src]) => [path, src]),
);

const problems = Object.entries(expected)
  .filter(([path, src]) => actual[path] !== src)
  .map(
    ([path, src]) => `  ${path}: index.html has ${actual[path] ?? '(nothing)'}, data says ${src}`,
  );

if (problems.length > 0) {
  console.error(`LCP preloads in src/index.html are out of date:\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('LCP preloads match the data.');
