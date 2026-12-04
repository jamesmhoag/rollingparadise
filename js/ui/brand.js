// A brand's logo (content/brands.js), drawn two ways from the one spec:
//   brandSign(id)        the neon sign: an SVG of lit tubes (a halo, the tube, its hot core), over its room on the
//                        floor and atop its panel; one part flickers now and then
//   brandPixels(id, w)   the logo at the Sports Book TV's resolution, w pixels wide, in the TV's tones: the same faces
//                        and the same emblem, rasterised and read back as pixels (cached), for the commercials
//   fontPixels(str, font, px)  any line in one of the game's faces, the same way, for the commercials' titles
// Without a page (the headless checks) or before a face has loaded, the TV's own 3×5 font stands in for the faces and
// nothing is cached, so the real faces come through once they load.
import { BRANDS } from '../content/brands.js';
import { FONTS } from '../content/assets.js';
import { screen, W, H } from './pix.js';
import { t } from '../text.js';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, kids = []) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v); el.append(...kids); return el; };
const familyOf = (font) => `"${FONTS[font]?.family || FONTS.display.family}"`;
const toWhite = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k)); return `rgb(${c.join(' ')})`; };
export const brandText = (id, part) => t(`brand.${id}.${part}`);
export const brandName = (id) => ['a', 'b'].map((p) => brandText(id, p)).join(' ');
const pairOf = (B, part) => (part === 'a' || part === 'emblem' ? B.tube : part === 'b' ? B.tube2 : B.tube3);
// where a word sits, and the shapes of each piece: one list both drawings read
function pieces(id) {
  const B = BRANDS[id]; if (!B) return [];
  const out = [{ part: 'emblem', path: B.emblem.d, x: B.emblem.x, y: B.emblem.y, k: B.emblem.s / 40, lit: false }];
  for (const w of B.words) out.push({ ...w, text: brandText(id, w.part) });
  return out;
}

// ---------- the neon sign ----------
let uid = 0;
export function brandSign(id, cls = '') {
  const B = BRANDS[id]; if (!B) return null;
  const fid = `bsg${++uid}`, svg = svgEl('svg', { class: `brand-sign b-${id} ${cls}`, viewBox: `-6 -6 ${B.w + 12} ${B.h + 12}`, role: 'img', 'aria-label': brandName(id) });
  svg.append(svgEl('defs', {}, [svgEl('filter', { id: fid, x: '-30%', y: '-60%', width: '160%', height: '220%' }, [svgEl('feGaussianBlur', { stdDeviation: '2.4' })])]));
  for (const p of pieces(id)) {
    const [tube, glow] = pairOf(B, p.part), g = svgEl('g', { class: `bs-part bs-${p.part}${B.flicker === p.part ? ' bs-flick' : ''}` });
    const shape = (attrs) => {
      if (p.path) return svgEl('path', { d: p.path, transform: `translate(${p.x} ${p.y}) scale(${p.k})`, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', ...attrs, 'stroke-width': attrs['stroke-width'] / p.k });
      const el = svgEl('text', { x: p.x, y: p.y, 'text-anchor': p.anchor || 'start', 'letter-spacing': p.track || 0, transform: p.skew ? `skewX(${p.skew})` : null, style: `font-family:${familyOf(p.font)};font-size:${p.size}px`, ...attrs });
      if (p.skew) el.setAttribute('x', p.x + Math.tan((-p.skew * Math.PI) / 180) * p.y); // (a lean about the baseline: the word stays where it is placed)
      el.textContent = p.text; return el;
    };
    if (p.lit) g.append(shape({ fill: glow, stroke: glow, 'stroke-width': 2.6, opacity: 0.85, filter: `url(#${fid})` }), shape({ fill: toWhite(tube, 0.3), stroke: tube, 'stroke-width': 0.7 }));
    else g.append(shape({ fill: 'none', stroke: glow, 'stroke-width': 4.2, opacity: 0.8, filter: `url(#${fid})` }), shape({ fill: 'none', stroke: tube, 'stroke-width': p.path ? 2.2 : 1.35 }), shape({ fill: 'none', stroke: toWhite(tube, 0.65), 'stroke-width': p.path ? 0.8 : 0.45 }));
    svg.append(g);
  }
  return svg;
}

// ---------- on the TV: the faces rasterised to the TV's pixels ----------
const SS = 4; // (each TV pixel sampled 4×4)
const cache = new Map();
const canDraw = () => typeof document !== 'undefined' && !!document.createElement && !!document.fonts;
// whether no face asked for is still loading (lettering drawn now is as it will stay: TV-16's reels)
export const fontsIdle = () => !canDraw() || document.fonts.status === 'loaded';
// whether every face asked for is loaded (and asks for those that are not)
function ready(fonts, px) {
  let ok = true;
  for (const f of fonts) { const q = `${Math.max(8, Math.round(px))}px ${familyOf(f)}`; if (!document.fonts.check(q)) { ok = false; document.fonts.load(q).catch(() => {}); } }
  return ok;
}
// pieces drawn on a canvas, one pass each, read back as coverage: → { w, h, px: tone per pixel (255: empty) }
function raster(w, h, scale, list) {
  const cv = document.createElement('canvas'); cv.width = w * SS; cv.height = h * SS;
  const ctx = cv.getContext('2d', { willReadFrequently: true }), px = new Uint8Array(w * h).fill(255);
  for (const p of list) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(scale * SS, 0, 0, scale * SS, 0, 0);
    ctx.fillStyle = ctx.strokeStyle = '#fff';
    if (p.path) { ctx.translate(p.x, p.y); ctx.scale(p.k, p.k); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.25 / (scale * p.k), 2.4); ctx.stroke(new Path2D(p.path)); }
    else {
      ctx.font = `${p.size}px ${familyOf(p.font)}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = p.anchor === 'end' ? 'right' : p.anchor === 'middle' ? 'center' : 'left';
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${p.track || 0}px`;
      if (p.skew) ctx.transform(1, 0, Math.tan((p.skew * Math.PI) / 180), 1, -Math.tan((p.skew * Math.PI) / 180) * p.y, 0);
      ctx.fillText(p.text, p.x, p.y); if (p.bold) { ctx.lineWidth = p.bold; ctx.strokeText(p.text, p.x, p.y); }
    }
    const a = ctx.getImageData(0, 0, cv.width, cv.height).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) s += a[((y * SS + j) * cv.width + x * SS + i) * 4 + 3];
      const c = s / (SS * SS * 255); if (c >= 0.42) px[y * w + x] = p.tone; else if (c >= 0.2 && px[y * w + x] === 255) px[y * w + x] = p.edge;
    }
  }
  return { w, h, px };
}
// the 3×5 font standing in, at about the height asked for
function blocky(lines) {
  const sc = lines.map((l) => Math.max(1, Math.round(l.px / 7))), w = Math.max(1, ...lines.map((l, i) => String(l.text).length * 4 * sc[i])), h = lines.reduce((s, l, i) => s + 6 * sc[i], 0);
  const scr = screen(w, h); scr.fill(255); let y = 0;
  lines.forEach((l, i) => { scr.text(l.text, Math.round((w - (String(l.text).length * 4 - 1) * sc[i]) / 2), y, l.tone, sc[i]); y += 6 * sc[i]; });
  return { w, h, px: scr.px };
}
// the logo, w pixels wide: its emblem and lead word in white, the second word in the hint, the small line under them
export function brandPixels(id, w) {
  const B = BRANDS[id]; if (!B) return null;
  const key = `${id}@${w}`; if (cache.has(key)) return cache.get(key);
  const scale = w / (B.w + 4), h = Math.ceil((B.h + 4) * scale);
  const stand = () => blocky([{ text: brandText(id, 'a'), px: 14, tone: W }, { text: brandText(id, 'b'), px: 10, tone: H }]);
  if (!canDraw()) return stand();
  const list = pieces(id).map((p) => ({ ...p, x: p.x + 2, y: p.y + 2, tone: p.part === 'b' ? H : W, edge: p.part === 'b' ? 1 : H, bold: p.size && p.size * scale < 9 ? 0.6 / scale : 0 }));
  if (!ready(B.words.map((x) => x.font), 20)) return stand();
  const out = raster(w, h, scale, list.filter((p) => !(p.part === 'c' && p.size * scale < 5))); cache.set(key, out); return out;
}
// a line in one of the game's faces, px pixels tall (its capitals): → { w, h, px }
export function fontPixels(str, font, px, tone = W) {
  const text = String(str), key = `${font}|${px}|${tone}|${text}`; if (cache.has(key)) return cache.get(key);
  if (!canDraw() || !ready([font], px * 4)) return blocky([{ text, px, tone }]);
  const probe = document.createElement('canvas').getContext('2d'); probe.font = `${px * 1.4}px ${familyOf(font)}`;
  const m = probe.measureText(text), w = Math.ceil(m.width + px * 0.6) + 2, h = Math.ceil(px * 1.9) + 2;
  const out = raster(w, h, 1, [{ text, font, size: px * 1.4, x: 1 + px * 0.3, y: Math.round(px * 1.45), tone, edge: tone === W ? H : tone }]);
  cache.set(key, out); return out;
}
