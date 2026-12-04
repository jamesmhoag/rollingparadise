// What the commercials in assets/tv/reels.bin were drawn from (TV-16), so the checks can tell when one has changed
// since and the file must be made again (npm run reels). Two parts:
// - looks: each commercial drawn here, in Node, every 7th picture, hashed. Node draws them plainly (no faces, no filmed
//   bodies: their stand-ins), but everything else as the game does: the shots, their timing, the words, the colours,
//   the sports behind them. A commercial that looks different here looks different in the game.
// - browser: the code and files only a browser draws them with, hashed: the faces (css/fonts.css and its font files,
//   ui/brand.js) and the filmed bodies (ui/channels/filmed.js and all it loads: the dice, drinks, coats and wallets).
// tools/reels.mjs writes both into the file; tests/reels.mjs compares them with the game as it is now.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hash = () => crypto.createHash('sha256');
// every module reached from the roots (static and dynamic imports), sorted; not past the shared hubs (stop)
function reached(roots, stop = []) {
  const seen = new Set(), todo = roots.map((r) => path.join(ROOT, r)), hubs = stop.map((x) => path.join(ROOT, x));
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f) || !fs.existsSync(f) || hubs.some((h) => f === h || f.startsWith(h + path.sep))) continue; seen.add(f);
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) todo.push(path.resolve(path.dirname(f), m[1]));
  }
  return [...seen].sort();
}
// the browser's part: the faces and the filmed bodies. The drawing code they reach (js/ui, the 3D library), the fonts,
// and the content they read straight from (the finishes, the brands, the assets); not the game's rules or its other
// tables (what changes there and shows in a commercial shows in its looks above), not past the hubs every part shares
export const BROWSER_ROOTS = ['js/ui/brand.js', 'js/ui/channels/filmed.js', 'js/ui/gear3d.js', 'js/ui/dice3d.js'];
const HUBS = ['js/data.js', 'js/text.js', 'js/text', 'js/util.js', 'js/ui/pix.js', 'js/ui/channels/adkit.js', 'js/dice.js'];
export const browserFiles = () => {
  const css = path.join(ROOT, 'css/fonts.css'), fonts = [...fs.readFileSync(css, 'utf8').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => path.resolve(path.dirname(css), m[1]));
  const drawing = (f) => /^js\/(ui|vendor)\//.test(f) || /^js\/content\/(finishes|brands|assets)\.js$/.test(f);
  return [...reached(BROWSER_ROOTS, HUBS).filter((f) => drawing(path.relative(ROOT, f))), css, ...fonts].filter((f) => fs.existsSync(f)).sort();
};
export function browserSource() {
  const files = browserFiles(), h = hash();
  for (const f of files) h.update(path.relative(ROOT, f)).update('\0').update(fs.readFileSync(f)).update('\0');
  return h.digest('hex').slice(0, 16);
}
// each commercial as Node draws it: { id: hash }
export async function reelLooks() {
  const A = await import('../js/ui/channels/ads.js'), { screen, TV_W, TV_H } = await import('../js/ui/pix.js');
  A.drawSpot(screen(TV_W, TV_H), 0, 1); await new Promise((r) => setTimeout(r, 100)); // (the sports behind the spots, made)
  const looks = {};
  for (const [id, draw, secs] of A.reelList()) { const h = hash(), scr = screen(TV_W, TV_H); for (let f = 0; f < secs * 24; f += 7) { draw(scr, f / 24); h.update(scr.px); } looks[id] = h.digest('hex').slice(0, 12); }
  return looks;
}
export const reelsSource = async () => ({ looks: await reelLooks(), browser: browserSource() });
// what has changed since the file was made (src: as the file has it; now: reelsSource()) → a line each, [] if nothing
export function reelsChanged(src, now) {
  if (!src || typeof src !== 'object' || !src.looks) return ['the file was made before it noted what its commercials were drawn from'];
  const out = [];
  for (const [id, h] of Object.entries(now.looks)) { if (!(id in src.looks)) out.push(`${id} is not in the file`); else if (src.looks[id] !== h) out.push(`${id} looks different now`); }
  for (const id of Object.keys(src.looks)) if (!(id in now.looks)) out.push(`${id} is in the file but no longer airs`);
  if (src.browser !== now.browser) out.push('the faces or the filmed bodies (dice, drinks, coats, wallets) have changed');
  return out;
}
