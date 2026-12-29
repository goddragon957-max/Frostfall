'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const port = Number(process.env.PORT || process.argv[2] || 8080);
const host = '0.0.0.0';
const rootDir = path.resolve(__dirname, '..');
const siteDir = path.join(rootDir, 'site', 'dist');
const outputFile = path.join(rootDir, 'outputs', 'Frostfall-HD.html');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function lanAddresses() {
  const urls = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) urls.push(info.address);
    }
  }
  return urls;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let rel = urlPath === '/' || urlPath === '/Frostfall-HD.html' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const heroAsset=/^heroes\/[a-z]+-[a-f0-9]{12}\.bin$/.test(rel);
  if (!heroAsset&&!['index.html','sw.js','icon-192.png','icon-512.png','manifest.webmanifest'].includes(rel)) {
    res.writeHead(404); res.end('Not found'); return;
  }
  let file = path.join(siteDir, rel);
  if (!fs.existsSync(file) && rel === 'index.html' && fs.existsSync(outputFile)) file = outputFile;
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(file);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(file).pipe(res);
});

server.listen(port, host, () => {
  console.log('\n[Frostfall HD · PWA 테스트 서버 실행 중]');
  console.log(`PC 접속:     http://127.0.0.1:${port}/`);
  for (const ip of lanAddresses()) console.log(`모바일 Wi-Fi: http://${ip}:${port}/`);
  console.log('종료하려면 Ctrl+C를 누르세요.\n');
});
