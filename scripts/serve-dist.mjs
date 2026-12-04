/**
 * Production web server for the built app (Railway runs it; see Dockerfile). Also used by
 * `npm run serve:prod` and the Playwright e2e tests, so every environment serves the same way.
 *
 * - Response headers from `_headers` in the build (CSP and the other security headers).
 * - SPA fallback: a path without a file extension that is not a file gets index.html, so deep
 *   links such as /menu/margherita work. A missing file (with an extension) is a 404.
 * - Brotli or gzip compression, ETag/304, and caching: files with a content hash in their name
 *   are cached for a year; everything else (index.html, ngsw.json, ngsw-worker.js, data,
 *   images) is revalidated on every request, so a deploy is picked up at once.
 * - Only GET and HEAD. No external dependencies: Node built-ins only.
 *
 * Usage: node scripts/serve-dist.mjs [port] [dir]
 *   port: argument, else $PORT, else 8080
 *   dir:  argument, else $DIST_DIR, else dist/restaurant-ordering-pwa
 *   $HOST: interface to listen on (default 127.0.0.1; the container sets 0.0.0.0)
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const port = Number(process.argv[2] ?? process.env.PORT ?? 8080);
const host = process.env.HOST ?? '127.0.0.1';
const root = resolve(process.argv[3] ?? process.env.DIST_DIR ?? 'dist/restaurant-ordering-pwa');
const index = join(root, 'index.html');

if (!existsSync(index)) {
  console.error(`${index} not found: run npm run build first.`);
  process.exit(1);
}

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
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.txt': 'text/plain; charset=utf-8',
};

/** Text formats worth compressing (images and fonts are compressed already). */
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

/** Angular's output hashing: `main.96fd22001b8cf900.js`, `primeicons.ba3f916dfb64be8c.woff2`. */
const HASHED_FILE = /\.[0-9a-f]{16,}\.[a-z0-9]+$/;

const IMMUTABLE = 'public, max-age=31536000, immutable';
const REVALIDATE = 'no-cache';

/** File contents, ETag and compressed variants, cached in memory until the file changes. */
const files = new Map();

function load(path) {
  const stat = statSync(path);
  const cached = files.get(path);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached;
  }
  const body = readFileSync(path);
  const entry = {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    body,
    etag: `"${createHash('sha1').update(body).digest('base64url')}"`,
    variants: new Map(),
  };
  files.set(path, entry);
  return entry;
}

function variant(path, entry, acceptEncoding) {
  if (!COMPRESSIBLE.has(extname(path))) {
    return { body: entry.body, encoding: null };
  }
  const encoding = /\bbr\b/.test(acceptEncoding)
    ? 'br'
    : /\bgzip\b/.test(acceptEncoding)
      ? 'gzip'
      : null;
  if (!encoding) {
    return { body: entry.body, encoding: null };
  }
  if (!entry.variants.has(encoding)) {
    entry.variants.set(
      encoding,
      encoding === 'br'
        ? brotliCompressSync(entry.body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } })
        : gzipSync(entry.body, { level: 9 }),
    );
  }
  return { body: entry.variants.get(encoding), encoding };
}

/** `_headers` (Netlify's simple format): a path pattern line, then indented `Name: value` lines. */
let headerRules = { mtimeMs: -1, rules: [] };

function rulesFor(pathname) {
  const file = join(root, '_headers');
  const mtimeMs = existsSync(file) ? statSync(file).mtimeMs : 0;
  if (mtimeMs !== headerRules.mtimeMs) {
    const rules = [];
    const lines = mtimeMs ? readFileSync(file, 'utf8').split(/\r?\n/) : [];
    for (const line of lines) {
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
    headerRules = { mtimeMs, rules };
  }
  return headerRules.rules.filter((rule) => rule.pattern.test(pathname));
}

/** The file to send, or null for a 404. */
function resolveFile(pathname) {
  const path = normalize(join(root, pathname));
  if (path !== root && !path.startsWith(root + sep)) {
    return null; // outside the build folder
  }
  try {
    if (statSync(path).isFile()) {
      return path;
    }
  } catch {
    // not a file
  }
  // SPA fallback: app routes have no file extension.
  return extname(pathname) === '' ? index : null;
}

function handle(request, response) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  } catch {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bad request');
    return;
  }

  for (const rule of rulesFor(pathname)) {
    for (const [name, value] of rule.headers) {
      response.setHeader(name, value);
    }
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Method not allowed');
    return;
  }

  const path = resolveFile(pathname);
  if (!path) {
    response.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': REVALIDATE,
    });
    response.end(request.method === 'HEAD' ? undefined : 'Not found');
    return;
  }

  const entry = load(path);
  const { body, encoding } = variant(path, entry, request.headers['accept-encoding'] ?? '');
  // One ETag per representation (the compressed bodies differ).
  const etag = encoding ? `${entry.etag.slice(0, -1)}-${encoding}"` : entry.etag;
  response.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream');
  response.setHeader('Cache-Control', HASHED_FILE.test(path) ? IMMUTABLE : REVALIDATE);
  response.setHeader('ETag', etag);
  response.setHeader('Vary', 'Accept-Encoding');

  if (request.headers['if-none-match'] === etag) {
    response.writeHead(304).end();
    return;
  }

  if (encoding) {
    response.setHeader('Content-Encoding', encoding);
  }
  response.setHeader('Content-Length', body.length);
  response.end(request.method === 'HEAD' ? undefined : body);
}

const server = createServer((request, response) => {
  try {
    handle(request, response);
  } catch (error) {
    console.error(`${request.method} ${request.url}:`, error);
    if (!response.headersSent) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    response.end('Server error');
  }
});

server.listen(port, host, () => {
  console.log(`Serving ${root} on http://${host}:${port}`);
});

// Railway (and Docker) stop the container with SIGTERM: finish open requests, then exit.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
