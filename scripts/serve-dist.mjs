/**
 * Serves the production build the way Netlify does: the response headers from `_headers`
 * (CSP and the rest), the SPA fallback from `_redirects` (unknown paths get index.html), and
 * Brotli or gzip compression (so Lighthouse numbers match the real host).
 * Used by `npm run serve:prod` and by the Playwright e2e tests, so both test the real headers.
 *
 * Usage: node scripts/serve-dist.mjs [port=8080] [dir=dist/restaurant-ordering-pwa]
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const port = Number(process.argv[2] ?? 8080);
const root = resolve(process.argv[3] ?? 'dist/restaurant-ordering-pwa');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Already compressed formats are sent as they are. */
const COMPRESSIBLE = new Set([
  '.html',
  '.js',
  '.css',
  '.json',
  '.webmanifest',
  '.svg',
  '.txt',
  '.ico',
]);
const compressed = new Map(); // `${encoding}:${file}:${mtime}` → Buffer

function encode(file, body, acceptEncoding) {
  const encoding = /\bbr\b/.test(acceptEncoding)
    ? 'br'
    : /\bgzip\b/.test(acceptEncoding)
      ? 'gzip'
      : null;
  if (!encoding || !COMPRESSIBLE.has(extname(file))) {
    return { body, encoding: null };
  }
  const key = `${encoding}:${file}:${statSync(file).mtimeMs}`;
  if (!compressed.has(key)) {
    compressed.set(
      key,
      encoding === 'br'
        ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } })
        : gzipSync(body, { level: 9 }),
    );
  }
  return { body: compressed.get(key), encoding };
}

/** `_headers`: a path pattern line, then indented `Name: value` lines. Supports `*` splats. */
function readHeaderRules() {
  const file = join(root, '_headers');
  const rules = [];
  if (!existsSync(file)) {
    return rules;
  }
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) {
      continue;
    }
    if (!/^\s/.test(line)) {
      const pattern = line
        .trim()
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*');
      rules.push({ pattern: new RegExp(`^${pattern}$`), headers: [] });
    } else if (rules.length > 0) {
      const colon = line.indexOf(':');
      rules[rules.length - 1].headers.push([
        line.slice(0, colon).trim(),
        line.slice(colon + 1).trim(),
      ]);
    }
  }
  return rules;
}

function fileFor(pathname) {
  const path = normalize(join(root, decodeURIComponent(pathname)));
  if (path !== root && !path.startsWith(root + sep)) {
    return null; // path traversal
  }
  try {
    const stat = statSync(path);
    if (stat.isFile()) {
      return path;
    }
    if (stat.isDirectory() && existsSync(join(path, 'index.html'))) {
      return join(path, 'index.html');
    }
  } catch {
    // missing: fall through to the SPA fallback
  }
  return null;
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const file = fileFor(pathname) ?? join(root, 'index.html'); // `_redirects`: /* /index.html 200
  // Read on every request, so a rebuild is picked up without restarting the server.
  for (const rule of readHeaderRules().filter((r) => r.pattern.test(pathname))) {
    for (const [name, value] of rule.headers) {
      response.setHeader(name, value);
    }
  }
  response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
  response.setHeader('Cache-Control', 'public, max-age=0, must-revalidate'); // Netlify's default
  response.setHeader('Vary', 'Accept-Encoding');
  const { body, encoding } = encode(
    file,
    readFileSync(file),
    request.headers['accept-encoding'] ?? '',
  );
  if (encoding) {
    response.setHeader('Content-Encoding', encoding);
  }
  response.setHeader('Content-Length', body.length);
  response.end(request.method === 'HEAD' ? undefined : body);
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root} on http://127.0.0.1:${port}`);
});
