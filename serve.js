// Runs the page on this computer only: node serve.js [port] [--open]
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = __dirname;
const port = Number(process.argv.find(a => /^\d+$/.test(a))) || 8420;
const url = 'http://127.0.0.1:' + port + '/';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary',
};

function open() {
  if (!process.argv.includes('--open')) return;
  if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore' });
  else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore' });
}

const server = http.createServer((req, res) => {
  let file;
  try { file = path.join(root, decodeURIComponent(new URL(req.url, url).pathname)); } catch { res.writeHead(400).end(); return; }
  if (file.endsWith(path.sep)) file += 'index.html';
  const inside = path.relative(root, file);
  if (inside.startsWith('..') || path.isAbsolute(inside) || inside.split(path.sep).some(p => p.startsWith('.'))) { res.writeHead(404).end(); return; }
  fs.stat(file, (err, s) => {
    if (err || !s.isFile()) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Content-Length': s.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
});
server.on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log('Practice Calls is already running at ' + url);
  open();
});
server.listen(port, '127.0.0.1', () => { console.log('Practice Calls is running at ' + url + '\nClose this window to stop it.'); open(); });
