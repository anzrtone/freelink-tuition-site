// Local dev server for the static site. No dependencies: plain Node (18+).
//   npm run dev                 -> http://localhost:8000 (tries 8001, 8002... if busy)
//   npm run dev -- --port 3000  -> pick a port (or set PORT)
// It behaves like the real host: folder/ serves folder/index.html, /about redirects to /about/,
// unknown paths get 404.html with status 404. Nothing is cached, so edits show on reload.
// On localhost the site runs in mock mode (assets/js/mode.js): nothing is sent to Supabase or Google.
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = '127.0.0.1';
const argPort = process.argv.indexOf('--port');
let port = Number(argPort > -1 ? process.argv[argPort + 1] : process.env.PORT) || 8000;
const MAX_TRIES = 10;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
};

const isFile = async (p) => { try { return (await stat(p)).isFile(); } catch { return false; } };
const isDir = async (p) => { try { return (await stat(p)).isDirectory(); } catch { return false; } };

function send(res, status, file) {
  res.writeHead(status, {
    'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  let status = 200;
  try {
    const url = new URL(req.url, `http://${req.headers.host || HOST}`);
    let rel;
    try { rel = decodeURIComponent(url.pathname); } catch { rel = '/'; }
    const target = path.normalize(path.join(ROOT, rel));
    // never serve anything outside the project, or the git folder
    if (!target.startsWith(ROOT) || target.split(path.sep).includes('.git')) {
      status = 403; res.writeHead(403); res.end('Forbidden'); return;
    }
    if (await isFile(target)) { send(res, 200, target); return; }
    if (await isDir(target)) {
      if (!url.pathname.endsWith('/')) {          // /about -> /about/ (keeps the query, e.g. ?mock=1)
        status = 301; res.writeHead(301, { Location: url.pathname + '/' + url.search }); res.end(); return;
      }
      const index = path.join(target, 'index.html');
      if (await isFile(index)) { send(res, 200, index); return; }
    }
    status = 404;
    const notFound = path.join(ROOT, '404.html');
    if (await isFile(notFound)) send(res, 404, notFound);
    else { res.writeHead(404); res.end('Not found'); }
  } catch (err) {
    status = 500; res.writeHead(500); res.end('Server error');
    console.error(err);
  } finally {
    res.on('finish', () => {
      if (status >= 400 || process.env.DEV_LOG) console.log(`${status} ${req.method} ${req.url} ${Date.now() - started}ms`);
    });
  }
});

let tries = 0;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && ++tries < MAX_TRIES) {
    console.log(`Port ${port} is busy, trying ${port + 1}...`);
    port += 1;
    server.listen(port, HOST);
  } else {
    console.error(err.message);
    process.exit(1);
  }
});
server.on('listening', () => {
  console.log(`\n  FreeLink Tuition running at  http://localhost:${port}/`);
  console.log('  Mock mode: nothing is sent to Supabase or Google.');
  console.log('  Press Ctrl+C to stop.\n');
});
server.listen(port, HOST);
