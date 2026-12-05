const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const PORT = 8864;                   // assigned in the drawer's ports.json (scenes band)
const ROOT = __dirname;
const HOST = '127.0.0.1';            // loopback only: a bare listen(PORT) published this folder to the LAN
const ROOT_PREFIX = ROOT + path.sep; // the separator matters — startsWith(ROOT) also admits a sibling named ROOT+"…"
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
};
function open(url) { exec(process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`); }
function fail(res, code, msg) { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }); res.end(msg); }
const server = http.createServer((req, res) => {
  let decoded;
  try { decoded = decodeURIComponent(req.url.split('?')[0]); }  // a lone `%` throws, and an uncaught throw here kills the process
  catch { fail(res, 400, 'Bad request'); return; }
  const rel = decoded === '/' ? '/index.html' : decoded;
  const file = path.normalize(path.join(ROOT, rel));
  if (file !== ROOT && !file.startsWith(ROOT_PREFIX)) { fail(res, 403, 'Forbidden'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { fail(res, 404, 'Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});
server.on('error', err => { if (err.code === 'EADDRINUSE') { console.log(`Pyramid Palace already running at http://localhost:${PORT}`); return; } throw err; });
server.listen(PORT, HOST, () => { const url = `http://localhost:${PORT}`; console.log(`PYRAMID PALACE running at ${url}`); if (!process.env.NO_OPEN) open(url); });
