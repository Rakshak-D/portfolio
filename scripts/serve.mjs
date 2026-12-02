/** Production-output server for local verification; no dev middleware. */
import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), '../dist'));
const port = Number(process.env.PORTFOLIO_PORT ?? '4321');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORTFOLIO_PORT.');
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function contained(path) {
  const inside = relative(root, path);
  return inside !== '..' && !inside.startsWith(`..${sep}`) && !isAbsolute(inside);
}

async function resolveFile(path) {
  try {
    let candidate = path;
    if ((await stat(candidate)).isDirectory()) candidate = join(candidate, 'index.html');
    candidate = await realpath(candidate);
    if (!contained(candidate) || !(await stat(candidate)).isFile()) return null;
    return candidate;
  } catch { return null; }
}

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return;
    }
    const rawPath = (request.url ?? '/').split('?')[0];
    let pathname;
    try { pathname = decodeURIComponent(rawPath); } catch {
      response.writeHead(400); response.end('Bad request'); return;
    }
    if (pathname.includes('\0') || pathname.includes('\\') || pathname.split('/').includes('..')) {
      response.writeHead(400); response.end('Bad request'); return;
    }
    const candidate = resolve(root, `.${pathname}`);
    if (!contained(candidate)) {
      response.writeHead(403); response.end('Forbidden'); return;
    }
    let file = await resolveFile(candidate);
    let statusCode = 200;
    if (!file) { statusCode = 404; file = await resolveFile(join(root, '404.html')); }
    if (!file) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(request.method === 'HEAD' ? undefined : 'Not found'); return;
    }
    const bytes = await readFile(file);
    response.writeHead(statusCode, {
      'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
      'Content-Length': bytes.byteLength,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : bytes);
  } catch {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Server error');
  }
});

server.listen(port, '127.0.0.1', () => console.log(`Serving production output at http://127.0.0.1:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
