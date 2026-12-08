// GT-6 the teams' marks, each built from its settings (Build → Logo maker, the LOGOS table): a letter (the first of the
// city, by default) in one of the fonts, a graphic worked into it (the mascot's part by default: the bear's ears, the
// elk's antlers, the crocodile's teeth …, or a star, a bolt, a stripe), where each sits, a frame round it, and their
// colours. Eleven pixels square. The colours are the team's own; the TV turns them into its six greens by how light
// each is. The same marks can go on jackets and wallets (Gear maker: a mark and its colour).
import { glyphOf } from '../ui/pix.js';
import { GRID } from './gridteams.js';

export const LOGO_FONTS = ['block', 'thin', 'outline', 'slant', 'small'];
export const LOGO_FRAMES = ['none', 'ring', 'box', 'bar', 'shield'];
export const MOTIFS = {
  none: [],
  bear: [[1, 0], [2, 0], [1, 1], [8, 0], [9, 0], [9, 1]],
  elk: [[0, 0], [1, 1], [2, 0], [1, 2], [10, 0], [9, 1], [8, 0], [9, 2]],
  wolf: [[1, 0], [1, 1], [2, 1], [9, 0], [9, 1], [8, 1]],
  crocodile: [[0, 10], [2, 10], [4, 10], [6, 10], [8, 10], [10, 10], [1, 9], [3, 9], [5, 9], [7, 9], [9, 9]],
  vulture: [[0, 3], [0, 4], [1, 4], [1, 5], [10, 3], [10, 4], [9, 4], [9, 5], [9, 0], [10, 1]],
  elephant: [[9, 3], [9, 4], [9, 5], [9, 6], [9, 7], [10, 8], [10, 9], [9, 10]],
  scorpion: [[8, 10], [9, 9], [10, 8], [10, 7], [10, 6], [10, 5], [9, 4], [8, 4], [8, 5]],
  heron: [[8, 2], [9, 2], [10, 2], [0, 0], [1, 0], [0, 1]],
  hippo: [[2, 0], [8, 0], [0, 10], [1, 10], [9, 10], [10, 10]],
  otter: [[0, 6], [0, 7], [0, 8], [1, 9], [2, 10], [3, 10]],
  raven: [[9, 3], [10, 3], [10, 4], [0, 5], [0, 6], [0, 7], [1, 7]],
  camel: [[2, 1], [3, 0], [4, 1], [6, 1], [7, 0], [8, 1]],
  star: [[9, 0], [8, 1], [9, 1], [10, 1], [9, 2]],
  bolt: [[10, 0], [9, 1], [10, 2], [9, 3], [8, 4]],
  stripe: [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5]],
  crown: [[1, 0], [3, 0], [5, 0], [7, 0], [9, 0], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1]],
};
// each team's mark, by its code: the defaults are the city's letter in the block font, the mascot's part, no frame,
// the letter in bone white and the mascot's part in gold
export const LOGOS = Object.fromEntries(GRID.map((tm) => [tm.code, { letter: tm.name[0], font: 'block', motif: MOTIFS[tm.mascot] ? tm.mascot : 'none', lx: 0, ly: 0, mx: 0, my: 0, frame: 'none', letterColour: '#f2ecd8', motifColour: '#d4a72c', frameColour: '#8fa8c8' }]));

const CACHE = new Map();
const glyph = (ch) => { const rows = glyphOf(ch); return (u, v) => u >= 0 && u < 3 && v >= 0 && v < 5 && ((+rows[v] >> (2 - u)) & 1); };
// → 11 rows of 11: 0 nothing, 1 the letter, 2 the graphic, 3 the frame
export function logoGrid(spec) {
  const key = JSON.stringify(spec); if (CACHE.has(key)) return CACHE.get(key);
  const g = Array.from({ length: 11 }, () => Array(11).fill(0)), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < 11 && y < 11 && (!g[y][x] || v === 1)) g[y][x] = v; }, lit = glyph(spec.letter || '?');
  // the letter: block (twice the font, every pixel two by two), thin (its strokes one pixel), outline (the block's edge),
  // slant (the block leaning right), small (the font as it is, in the middle)
  const block = (u, v) => lit(Math.floor(u / 2), Math.floor(v / 2));
  for (let v = 0; v < 10; v++) for (let u = 0; u < 6; u++) {
    let on = false; const f = spec.font || 'block';
    if (f === 'block' || f === 'slant') on = block(u, v);
    else if (f === 'thin') on = lit(Math.floor(u / 2), Math.floor(v / 2)) && (u % 2 === 0 || !lit(Math.floor(u / 2) + 1, Math.floor(v / 2))) && (v % 2 === 0 || !lit(Math.floor(u / 2), Math.floor(v / 2) + 1) || u % 2 === 0);
    else if (f === 'outline') on = block(u, v) && (!block(u - 1, v) || !block(u + 1, v) || !block(u, v - 1) || !block(u, v + 1));
    if (f === 'small') continue;
    if (on) set(2 + u + (spec.lx || 0) + (f === 'slant' ? Math.floor((9 - v) / 3) - 1 : 0), 1 + v + (spec.ly || 0), 1);
  }
  if (spec.font === 'small') for (let v = 0; v < 5; v++) for (let u = 0; u < 3; u++) if (lit(u, v)) set(4 + u + (spec.lx || 0), 3 + v + (spec.ly || 0), 1);
  for (const [x, y] of MOTIFS[spec.motif] || []) set(x + (spec.mx || 0), y + (spec.my || 0), 2);
  const fr = spec.frame || 'none';
  if (fr === 'ring') for (let a = 0; a < 64; a++) set(Math.round(5 + 5 * Math.cos((a / 64) * Math.PI * 2)), Math.round(5 + 5 * Math.sin((a / 64) * Math.PI * 2)), 3);
  if (fr === 'box') for (let i = 0; i < 11; i++) { set(i, 0, 3); set(i, 10, 3); set(0, i, 3); set(10, i, 3); }
  if (fr === 'bar') for (let i = 1; i < 10; i++) set(i, 10, 3);
  if (fr === 'shield') for (let i = 0; i < 11; i++) { set(i, 0, 3); if (i < 7) { set(0, i, 3); set(10, i, 3); } } if (fr === 'shield') for (let i = 0; i < 5; i++) { set(i, 6 + i, 3); set(10 - i, 6 + i, 3); }
  CACHE.set(key, g); if (CACHE.size > 200) CACHE.delete(CACHE.keys().next().value); return g;
}
export const logoSpec = (team) => LOGOS[team?.code] || { letter: team?.name?.[0] ?? '?', font: 'block', motif: team?.mascot ?? 'none', frame: 'none', letterColour: '#f2ecd8', motifColour: '#d4a72c', frameColour: '#8fa8c8' };
export const logoOf = (team) => logoGrid(logoSpec(team));
// is (u, v) of a team's mark lit: 0, 1 (the letter), 2 (the graphic) or 3 (the frame)
export const logoAt = (team, u, v) => (u < 0 || v < 0 || u >= 11 || v >= 11 ? 0 : logoOf(team)[Math.floor(v)][Math.floor(u)]);
// how light a colour is (0 … 1): the TV turns a mark's colours into its greens by it
export const lightOf = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
export const partColour = (spec, part) => (part === 1 ? spec.letterColour : part === 2 ? spec.motifColour : spec.frameColour);
// a mark as an SVG, w pixels wide, in its own colours (for the gear: a jacket's chest, a wallet's face)
export function logoSvg(spec, w = 22) {
  const g = logoGrid(spec), px = w / 11; let r = '';
  for (let v = 0; v < 11; v++) for (let u = 0; u < 11; u++) if (g[v][u]) r += `<rect x="${(u * px).toFixed(2)}" y="${(v * px).toFixed(2)}" width="${px.toFixed(2)}" height="${px.toFixed(2)}" fill="${partColour(spec, g[v][u])}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}" shape-rendering="crispEdges">${r}</svg>`;
}
