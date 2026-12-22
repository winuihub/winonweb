#!/usr/bin/env node
/**
 * Zero-dependency dev server for the showcase site.
 *
 *   node scripts/serve.mjs [--port 4173]
 *
 * Serves the repo root (so the site can load packages/tokens/dist directly), rebuilds
 * the tokens when their sources change, and live-reloads open pages.
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const portArg = process.argv.indexOf('--port');
const port = portArg > 0 ? Number(process.argv[portArg + 1]) : 4173;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.map': 'application/json',
};

const RELOAD_SNIPPET = `<script>new EventSource('/__reload').onmessage = () => location.reload();</script>`;
const clients = new Set();
const notify = () => { for (const res of clients) res.write('data: reload\n\n'); };

function build() {
  return new Promise((done) => {
    const p = spawn(process.execPath, ['scripts/build.mjs'], { cwd: join(root, 'packages/tokens'), stdio: 'inherit' });
    p.on('exit', (code) => done(code === 0));
  });
}

let timer;
const schedule = (fn) => { clearTimeout(timer); timer = setTimeout(fn, 120); };
watch(join(root, 'packages/tokens/src'), { recursive: true }, () => schedule(async () => { if (await build()) notify(); }));
watch(join(root, 'site'), { recursive: true }, () => schedule(notify));

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (url.pathname === '/') {
    res.writeHead(302, { location: '/site/' });
    return res.end();
  }
  let file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root + sep) && file !== root) {
    res.writeHead(403);
    return res.end('forbidden');
  }
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    let body = await readFile(file);
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    if (type.startsWith('text/html')) body = Buffer.from(body.toString('utf8').replace('</body>', `${RELOAD_SNIPPET}</body>`));
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});

await build();
server.listen(port, () => console.log(`showcase: http://localhost:${port}/site/`));
