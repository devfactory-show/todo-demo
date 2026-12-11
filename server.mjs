// Production server: the built app from dist/ and the API on one port.
// Development uses the same API handler as Vite middleware (vite.config.ts).
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createTodoApi } from './api/handler.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const distDir = join(root, 'dist');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

async function fileFor(pathname) {
  const relative = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  const file = join(distDir, relative);
  if (file !== distDir && !file.startsWith(distDir + sep)) return null;
  try {
    const info = await stat(file);
    if (info.isFile()) return file;
  } catch {
    // fall through
  }
  return null;
}

export function createAppServer() {
  const api = createTodoApi();

  async function serveStatic(req, res) {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.end();
        return;
      }
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      const file = (await fileFor(pathname)) ?? (extname(pathname) ? null : await fileFor('/index.html'));
      if (!file) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream');
      res.setHeader(
        'cache-control',
        file.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
      );
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      createReadStream(file).pipe(res);
    } catch {
      res.statusCode = 500;
      res.end();
    }
  }

  return createServer((req, res) => {
    api(req, res, () => {
      void serveStatic(req, res);
    }).catch(() => {
      res.statusCode = 500;
      res.end();
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 5173;
  createAppServer().listen(port, '0.0.0.0', () => {
    console.log(`Today is running on http://localhost:${port}`);
  });
}
