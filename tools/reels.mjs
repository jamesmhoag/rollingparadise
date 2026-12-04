// The commercials drawn ahead into assets/tv/reels.bin (TV-16, ui/channels/adreel.js): every spot and the station's
// promos, 24 pictures a second, packed, gzipped. Drawn in a browser (the faces and the filmed dice and drinks are the
// browser's), each checked against fresh pictures before it is kept. Run it after changing a commercial: the game
// checks each against pictures drawn live, and draws one that no longer matches itself, a little at a time.
//
//   npm run reels          (serves the game on a spare port, needs Playwright's Chromium)
import { createRequire } from 'module';
import { gzipSync } from 'zlib';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = 8900 + Math.floor(Math.random() * 200);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await b.newPage();
page.on('pageerror', (e) => console.error('page:', e.message)); page.on('console', (m) => { if (m.text().startsWith('reel ')) console.log(m.text()); });
await page.goto(`http://localhost:${PORT}/tv.html`); await page.waitForTimeout(1500); // (the TV lab: the game's faces, and nothing that moves on)
const t0 = Date.now();
const out = await page.evaluate(async () => {
  const A = await import('/js/ui/channels/ads.js'), R = await import('/js/ui/channels/adreel.js'), P = await import('/js/ui/pix.js');
  const { fontsIdle } = await import('/js/ui/brand.js'), { filmedIdle } = await import('/js/ui/channels/filmed.js');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f) => { for (let i = 0; i < 600 && !f(); i++) await wait(100); };
  const log = [], live = [];
  for (const [id, draw, secs, ready] of A.reelList()) {
    await until(() => !ready || ready());
    // (every picture drawn once first, so each face and filmed body it shows is asked for and in)
    const scr = P.screen(160, 120); for (let f = 0; f < secs * 24; f += 6) { draw(scr, f / 24); if (f % 48 === 0) await wait(0); }
    await until(() => fontsIdle() && filmedIdle()); await wait(200);
    if (!R.steady(draw, secs * 24)) { log.push(`${id}: drawn live (not the same picture twice)`); live.push(id); console.log(`reel ${log.at(-1)}`); continue; }
    let kept = false;
    for (let k = 0; k < 3 && !kept; k++) { const mk = R.reelMaker(id, draw, secs); let r = null; while (!(r = mk.step())); if (R.apart(r, draw) === 0) { R.keep(r); kept = true; } else await wait(500); }
    if (!kept) live.push(id);
    log.push(`${id}: ${kept ? 'kept' : 'drawn live (it did not come out the same)'}`); console.log(`reel ${log.at(-1)}`);
  }
  return { log, bytes: Array.from(R.packFile(live)), kept: R.reelBytes() };
});
await b.close(); server.close();
console.log(out.log.join('\n'));
const gz = gzipSync(Buffer.from(out.bytes), { level: 9 });
fs.mkdirSync(path.join(ROOT, 'assets/tv'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'assets/tv/reels.bin'), gz);
console.log(`in ${Math.round((Date.now() - t0) / 1000)} s: ${(out.kept / 1e6).toFixed(1)} MB kept in play, ${(gz.length / 1e6).toFixed(2)} MB as assets/tv/reels.bin`);
