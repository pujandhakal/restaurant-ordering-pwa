#!/usr/bin/env node
/**
 * Generates the branded PrimeNG theme from the stock Lara Light Indigo theme.
 *
 * PrimeNG 15 themes are pre-compiled CSS with hard-coded colours, so they cannot be re-branded
 * with CSS variables alone. This script swaps the indigo palette and the neutral greys for the
 * project palette (keep in sync with src/styles/abstracts/_tokens.scss) and writes a committed file.
 *
 * Usage:
 *   node scripts/generate-primeng-theme.mjs           # (re)generate
 *   node scripts/generate-primeng-theme.mjs --check   # exit 1 if the committed file is stale (CI)
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = resolve(root, 'node_modules/primeng/resources/themes/lara-light-indigo/theme.css');
const TARGET = resolve(root, 'src/styles/themes/primeng-ember-theme.css');

/** Lara indigo / neutral colour → project colour. Keys are matched case-insensitively. */
const COLOR_MAP = {
  // Brand (primary = ink black, 18:1 against white text)
  '#6366F1': '#111111', // primary
  '#4F46E5': '#2B2B2B', // primary hover
  '#4338CA': '#000000', // highlight text
  '#C7D2FE': '#FFC94A', // focus ring (warm yellow)
  '#EEF2FF': '#F4F4F5', // highlight background
  // Neutrals (zinc greys)
  '#495057': '#3F3F46', // text
  '#6C757D': '#5C5C66', // secondary text (6.1:1 on white)
  '#343A40': '#18181B', // headings / strong text
  '#DEE2E6': '#ECECEF', // borders
  '#E9ECEF': '#F4F4F5', // hover / subtle surfaces
  '#F8F9FA': '#FAFAFA', // subtle background
  '#CED4DA': '#D4D4D8', // input borders
  '#B1B3F8': '#FFC94A', // button focus ring (outer)
  // Danger buttons: Lara's #EF4444 is 3.6:1 on the page background (text buttons) and 3.8:1 under
  // white text. One step darker each. Order matters: replacements run top to bottom.
  '#B91C1C': '#7F1D1D', // danger active
  '#DC2626': '#991B1B', // danger hover
  '#EF4444': '#B91C1C', // danger (6.4:1 with white text)
  // Message / toast text: Lara's severity colours fail WCAG AA on their tinted backgrounds
  // (2.7–3.5:1). These reach at least 4.5:1 on the same backgrounds.
  '#696CFF': '#1D4ED8', // info (on #EFF6FF)
  '#E9E9FF': '#EFF6FF', // info background
  '#1EA97C': '#166534', // success
  '#CC8925': '#92400E', // warn
  '#FF5757': '#B91C1C', // error
};

const RGBA_MAP = {
  'rgba(99, 102, 241,': 'rgba(17, 17, 17,',
  'rgba(239, 68, 68,': 'rgba(185, 28, 28,',
};

const SYSTEM_FONT_QUOTED =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"';
const SYSTEM_FONT_VAR =
  '--font-family:-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol;';

const HEADER = `/*
 * GENERATED FILE: do not edit by hand.
 * Source: primeng/resources/themes/lara-light-indigo/theme.css
 * Regenerate: npm run theme:build   (see scripts/generate-primeng-theme.mjs)
 */
`;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function generate() {
  if (!existsSync(SOURCE)) {
    throw new Error(`PrimeNG source theme not found at ${SOURCE}. Run "npm ci" first.`);
  }
  let css = readFileSync(SOURCE, 'utf8');

  for (const [from, to] of Object.entries(COLOR_MAP)) {
    css = css.replace(new RegExp(escapeRegExp(from), 'gi'), to);
  }
  for (const [from, to] of Object.entries(RGBA_MAP)) {
    css = css.split(from).join(to);
  }

  // Route every component font declaration through the shared CSS variable,
  // which src/styles/base/_root.scss points at the self-hosted brand font.
  if (!css.includes(SYSTEM_FONT_VAR)) {
    throw new Error('Unexpected theme format: --font-family declaration not found.');
  }
  css = css.replace(SYSTEM_FONT_VAR, '--font-family:var(--font-family-base);');
  css = css.split(SYSTEM_FONT_QUOTED).join('var(--font-family)');

  return HEADER + css.replace(/\r\n/g, '\n');
}

const output = generate();

if (process.argv.includes('--check')) {
  const current = existsSync(TARGET) ? readFileSync(TARGET, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current !== output) {
    console.error('primeng-ember-theme.css is out of date. Run "npm run theme:build".');
    process.exit(1);
  }
  console.log('PrimeNG theme is up to date.');
} else {
  writeFileSync(TARGET, output, 'utf8');
  console.log(`Wrote ${TARGET}`);
}
