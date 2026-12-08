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
// GT-6a the marks are the animals: each mascot a clean silhouette (as a club's crest is: one shape that reads in the
// middle of the field and still reads at six pixels in the bug), drawn from a few shapes in a unit square (e: an
// ellipse [cx, cy, rx, ry], p: a polygon [[x, y] …]), each in a part: 2 the animal, 1 its light detail (a tusk, the
// teeth, the snout, a bill), 0 cut out of it (an eye, a mouth, the gap between legs). Letters are for marks that are not
// an animal (or a team's choice in the Logo maker).
export const LOGO_N = 32;
const E2 = (cx, cy, rx, ry, part = 2) => ['e', cx, cy, rx, ry, part], P2 = (pts, part = 2) => ['p', pts, part];
export const ART = {
  none: [],
  bear: [E2(0.5, 0.56, 0.34, 0.31), E2(0.24, 0.24, 0.11, 0.11), E2(0.76, 0.24, 0.11, 0.11), E2(0.24, 0.24, 0.05, 0.05, 1), E2(0.76, 0.24, 0.05, 0.05, 1), E2(0.5, 0.7, 0.17, 0.13, 1), E2(0.5, 0.64, 0.07, 0.045, 0), E2(0.37, 0.5, 0.035, 0.04, 0), E2(0.63, 0.5, 0.035, 0.04, 0)],
  elk: [P2([[0.38, 0.42], [0.62, 0.42], [0.6, 0.78], [0.5, 0.95], [0.4, 0.78]]), P2([[0.4, 0.44], [0.16, 0.08], [0.22, 0.06], [0.3, 0.22], [0.3, 0.06], [0.36, 0.06], [0.37, 0.28], [0.46, 0.42]]), P2([[0.6, 0.44], [0.84, 0.08], [0.78, 0.06], [0.7, 0.22], [0.7, 0.06], [0.64, 0.06], [0.63, 0.28], [0.54, 0.42]]), E2(0.3, 0.5, 0.1, 0.05), E2(0.7, 0.5, 0.1, 0.05), E2(0.44, 0.56, 0.03, 0.035, 0), E2(0.56, 0.56, 0.03, 0.035, 0), E2(0.5, 0.86, 0.06, 0.05, 1)],
  wolf: [P2([[0.2, 0.08], [0.38, 0.32], [0.62, 0.32], [0.8, 0.08], [0.84, 0.5], [0.68, 0.8], [0.5, 0.96], [0.32, 0.8], [0.16, 0.5]]), P2([[0.26, 0.2], [0.34, 0.34], [0.26, 0.4]], 1), P2([[0.74, 0.2], [0.66, 0.34], [0.74, 0.4]], 1), P2([[0.3, 0.5], [0.44, 0.46], [0.42, 0.54]], 0), P2([[0.7, 0.5], [0.56, 0.46], [0.58, 0.54]], 0), E2(0.5, 0.86, 0.06, 0.04, 0), P2([[0.42, 0.62], [0.5, 0.92], [0.58, 0.62]], 1)],
  crocodile: [E2(0.3, 0.36, 0.12, 0.1), P2([[0.04, 0.42], [0.62, 0.36], [0.86, 0.34], [0.96, 0.4], [0.92, 0.5], [0.62, 0.52], [0.04, 0.54]]), E2(0.92, 0.36, 0.04, 0.04), E2(0.3, 0.32, 0.035, 0.035, 0), P2([[0.04, 0.58], [0.6, 0.58], [0.86, 0.6], [0.86, 0.72], [0.56, 0.76], [0.04, 0.68]]), ...[0.1, 0.22, 0.34, 0.46].map((x) => P2([[x, 0.53], [x + 0.05, 0.6], [x + 0.1, 0.53]], 1)), ...[0.16, 0.28, 0.4, 0.52].map((x) => P2([[x, 0.59], [x + 0.05, 0.52], [x + 0.1, 0.59]], 1)), E2(0.78, 0.3, 0.05, 0.04, 0)],
  vulture: [E2(0.6, 0.28, 0.14, 0.14), P2([[0.72, 0.24], [0.94, 0.3], [0.96, 0.44], [0.86, 0.4], [0.74, 0.36]], 1), E2(0.6, 0.25, 0.03, 0.03, 0), P2([[0.48, 0.38], [0.72, 0.4], [0.78, 0.62], [0.6, 0.96], [0.26, 0.96], [0.08, 0.62], [0.18, 0.46]]), P2([[0.34, 0.46], [0.66, 0.44], [0.6, 0.54], [0.4, 0.56]], 1)],
  elephant: [E2(0.42, 0.42, 0.28, 0.27), E2(0.22, 0.48, 0.2, 0.3), P2([[0.56, 0.5], [0.72, 0.56], [0.74, 0.8], [0.84, 0.94], [0.7, 0.96], [0.6, 0.8], [0.54, 0.62]]), P2([[0.6, 0.6], [0.86, 0.66], [0.84, 0.72], [0.6, 0.68]], 1), E2(0.52, 0.36, 0.04, 0.04, 0), E2(0.22, 0.48, 0.11, 0.18, 1)],
  scorpion: [E2(0.5, 0.56, 0.12, 0.17), E2(0.5, 0.36, 0.1, 0.07), P2([[0.43, 0.33], [0.26, 0.26], [0.22, 0.14], [0.28, 0.16], [0.3, 0.24], [0.45, 0.3]]), E2(0.22, 0.12, 0.07, 0.05), E2(0.78, 0.12, 0.07, 0.05), P2([[0.57, 0.33], [0.74, 0.26], [0.78, 0.14], [0.72, 0.16], [0.7, 0.24], [0.55, 0.3]]), E2(0.22, 0.09, 0.03, 0.03, 0), E2(0.78, 0.09, 0.03, 0.03, 0), ...[0.46, 0.54, 0.62].map((y) => P2([[0.4, y], [0.2, y + 0.08], [0.22, y + 0.11], [0.41, y + 0.04]])), ...[0.46, 0.54, 0.62].map((y) => P2([[0.6, y], [0.8, y + 0.08], [0.78, y + 0.11], [0.59, y + 0.04]])), E2(0.5, 0.76, 0.06, 0.05), E2(0.56, 0.84, 0.055, 0.045), E2(0.65, 0.88, 0.05, 0.04), E2(0.74, 0.84, 0.045, 0.045), E2(0.78, 0.75, 0.04, 0.045), P2([[0.76, 0.7], [0.84, 0.62], [0.8, 0.72]], 1)],
  heron: [E2(0.42, 0.2, 0.1, 0.08), P2([[0.5, 0.18], [0.96, 0.24], [0.5, 0.25]], 1), P2([[0.36, 0.14], [0.14, 0.1], [0.34, 0.2]]), P2([[0.38, 0.24], [0.48, 0.26], [0.36, 0.52], [0.46, 0.66], [0.34, 0.66], [0.26, 0.5]]), E2(0.4, 0.74, 0.2, 0.14), P2([[0.36, 0.86], [0.38, 0.98], [0.42, 0.86]]), E2(0.45, 0.19, 0.025, 0.025, 0)],
  hippo: [P2([[0.16, 0.3], [0.84, 0.3], [0.9, 0.56], [0.86, 0.84], [0.14, 0.84], [0.1, 0.56]]), E2(0.24, 0.24, 0.07, 0.07), E2(0.76, 0.24, 0.07, 0.07), E2(0.34, 0.42, 0.04, 0.04, 0), E2(0.66, 0.42, 0.04, 0.04, 0), E2(0.36, 0.62, 0.06, 0.05, 0), E2(0.64, 0.62, 0.06, 0.05, 0), P2([[0.3, 0.84], [0.34, 0.96], [0.38, 0.84]], 1), P2([[0.62, 0.84], [0.66, 0.96], [0.7, 0.84]], 1)],
  otter: [E2(0.5, 0.42, 0.26, 0.24), E2(0.28, 0.22, 0.06, 0.06), E2(0.72, 0.22, 0.06, 0.06), E2(0.5, 0.54, 0.14, 0.1, 1), E2(0.5, 0.5, 0.05, 0.035, 0), E2(0.4, 0.38, 0.03, 0.035, 0), E2(0.6, 0.38, 0.03, 0.035, 0), P2([[0.3, 0.6], [0.7, 0.6], [0.64, 0.96], [0.36, 0.96]]), P2([[0.14, 0.54], [0.36, 0.56], [0.14, 0.58]], 1), P2([[0.86, 0.54], [0.64, 0.56], [0.86, 0.58]], 1)],
  raven: [E2(0.62, 0.26, 0.13, 0.12), P2([[0.72, 0.22], [0.96, 0.3], [0.72, 0.34]], 1), E2(0.64, 0.24, 0.025, 0.025, 0), P2([[0.5, 0.32], [0.74, 0.38], [0.66, 0.66], [0.3, 0.86], [0.04, 0.96], [0.18, 0.7]]), P2([[0.52, 0.42], [0.2, 0.44], [0.06, 0.6], [0.36, 0.58]], 1)],
  camel: [E2(0.4, 0.5, 0.24, 0.13), E2(0.32, 0.36, 0.1, 0.1), E2(0.5, 0.36, 0.09, 0.09), P2([[0.6, 0.48], [0.74, 0.22], [0.8, 0.2], [0.76, 0.32], [0.66, 0.54]]), E2(0.82, 0.2, 0.08, 0.05), P2([[0.84, 0.24], [0.94, 0.26], [0.86, 0.28]], 1), ...[0.2, 0.3, 0.48, 0.58].map((x) => P2([[x, 0.58], [x + 0.06, 0.58], [x + 0.05, 0.96], [x + 0.01, 0.96]]))],
};
// each team's mark, by its code: by default its mascot's silhouette (in its colour), no letter, a ring round it in the
// side's second colour; the Logo maker can put the city's letter back, move it, change the shapes' colours
const MASCOT_COLOUR = { bear: '#d4a72c', elk: '#c8b28a', wolf: '#b8c4d0', crocodile: '#7fae5a', vulture: '#a8806a', elephant: '#b0b6c0', scorpion: '#d48a2c', heron: '#e6e2d4', hippo: '#9a8cb0', otter: '#9a6a4a', raven: '#3a3f4a', camel: '#d6b27a' };
export const LOGOS = Object.fromEntries(GRID.map((tm) => [tm.code, { art: ART[tm.mascot] ? tm.mascot : 'none', letter: ART[tm.mascot] ? '' : tm.name[0], font: 'block', motif: 'none', lx: 0, ly: 0, mx: 0, my: 0, frame: 'ring', letterColour: '#f2ecd8', motifColour: MASCOT_COLOUR[tm.mascot] ?? '#d4a72c', frameColour: '#8fa8c8' }]));
export const defaultLogo = (code) => { const tm = GRID.find((x) => x.code === code); return tm ? { art: ART[tm.mascot] ? tm.mascot : 'none', letter: ART[tm.mascot] ? '' : tm.name[0], font: 'block', motif: 'none', lx: 0, ly: 0, mx: 0, my: 0, frame: 'ring', letterColour: '#f2ecd8', motifColour: MASCOT_COLOUR[tm.mascot] ?? '#d4a72c', frameColour: '#8fa8c8' } : null; };

const CACHE = new Map();
const glyph = (ch) => { const rows = glyphOf(ch); return (u, v) => u >= 0 && u < 3 && v >= 0 && v < 5 && ((+rows[v] >> (2 - u)) & 1); };
const inPoly = (x, y, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
// → LOGO_N rows of LOGO_N: 0 nothing, 1 the letter (or the animal's light detail), 2 the graphic (the animal), 3 the frame
export function logoGrid(spec) {
  const key = JSON.stringify(spec); if (CACHE.has(key)) return CACHE.get(key);
  const N = LOGO_N, g = Array.from({ length: N }, () => Array(N).fill(0)), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = v; };
  // the animal (inside the frame's ring: a margin of an eighth)
  const art = ART[spec.art] || [], m = spec.frame && spec.frame !== 'none' ? 0.14 : 0.04, sc = 1 - 2 * m, ox = (spec.mx || 0) / 11, oy = (spec.my || 0) / 11;
  if (art.length) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = ((x + 0.5) / N - m - ox) / sc, v = ((y + 0.5) / N - m - oy) / sc; let part = 0, hit = false;
    for (const sh of art) { const inside = sh[0] === 'e' ? ((u - sh[1]) / sh[3]) ** 2 + ((v - sh[2]) / sh[4]) ** 2 <= 1 : inPoly(u, v, sh[1]); if (inside) { hit = true; part = sh[0] === 'e' ? sh[5] : sh[2]; } }
    if (hit && part) set(x, y, part === 1 ? 1 : 2);
  }
  // the letter (when there is one): the font at four pixels to the font's one (block, slant), its outline, or thinner
  const lit = glyph(spec.letter || ''), f = spec.font || 'block', S4 = f === 'small' ? 2 : 4, lx0 = Math.round((N - 3 * S4) / 2 + (spec.lx || 0) * 2), ly0 = Math.round((N - 5 * S4) / 2 + (spec.ly || 0) * 2);
  if (spec.letter) for (let v = 0; v < 5 * S4; v++) for (let u = 0; u < 3 * S4; u++) {
    const on = (a, b) => lit(Math.floor(a / S4), Math.floor(b / S4)); let ok = on(u, v);
    if (f === 'outline') ok = ok && (!on(u - 1, v) || !on(u + 1, v) || !on(u, v - 1) || !on(u, v + 1) || !on(u - 2, v) || !on(u + 2, v));
    if (f === 'thin') ok = ok && (u % S4 < 2 || !on(u + S4, v)) && (v % S4 < 2 || !on(u, v + S4));
    if (ok) set(lx0 + u + (f === 'slant' ? Math.floor((5 * S4 - v) / 4) - 2 : 0), ly0 + v, 1);
  }
  for (const [x, y] of MOTIFS[spec.motif] || []) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) set(Math.floor(((x + (spec.mx || 0)) * N) / 11) + a, Math.floor(((y + (spec.my || 0)) * N) / 11) + b, 2);
  const fr = spec.frame || 'none', r = N / 2 - 0.8;
  if (fr === 'ring') for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2); if (d <= r && d >= r - 2.2 && !g[y][x]) set(x, y, 3); }
  if (fr === 'box') for (let i = 0; i < N; i++) for (const w of [0, 1]) { set(i, w, 3); set(i, N - 1 - w, 3); set(w, i, 3); set(N - 1 - w, i, 3); }
  if (fr === 'bar') for (let i = 2; i < N - 2; i++) { set(i, N - 1, 3); set(i, N - 2, 3); }
  if (fr === 'shield') for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + 0.5) / N, v = (y + 0.5) / N, inS = v < 0.62 ? Math.abs(u - 0.5) <= 0.48 : Math.abs(u - 0.5) <= 0.48 * (1 - (v - 0.62) / 0.38); const inI = v > 0.05 && (v < 0.6 ? Math.abs(u - 0.5) <= 0.41 : Math.abs(u - 0.5) <= 0.41 * (1 - (v - 0.6) / 0.34)) && v < 0.92; if (inS && !inI && !g[y][x]) set(x, y, 3); }
  CACHE.set(key, g); if (CACHE.size > 200) CACHE.delete(CACHE.keys().next().value); return g;
}
export const logoSpec = (team) => LOGOS[team?.code] || defaultLogo(team?.code) || { art: 'none', letter: team?.name?.[0] ?? '?', font: 'block', motif: 'none', frame: 'none', letterColour: '#f2ecd8', motifColour: '#d4a72c', frameColour: '#8fa8c8' };
export const logoOf = (team) => logoGrid(logoSpec(team));
// (the mark without its frame, for where it is a few pixels across: the bug)
export const logoAtBare = (team, u, v) => (u < 0 || v < 0 || u >= 11 || v >= 11 ? 0 : logoGrid({ ...logoSpec(team), frame: 'none' })[Math.floor((v * LOGO_N) / 11)][Math.floor((u * LOGO_N) / 11)]);
// is (u, v) of a team's mark lit: 0, 1 (the letter), 2 (the graphic) or 3 (the frame)
export const logoAt = (team, u, v) => (u < 0 || v < 0 || u >= 11 || v >= 11 ? 0 : logoOf(team)[Math.floor((v * LOGO_N) / 11)][Math.floor((u * LOGO_N) / 11)]); // (u, v: 0 … 11 across the mark, sampled from its finer grid)
// how light a colour is (0 … 1): the TV turns a mark's colours into its greens by it
export const lightOf = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
export const partColour = (spec, part) => (part === 1 ? spec.letterColour : part === 2 ? spec.motifColour : spec.frameColour);
// a mark as an SVG, w pixels wide, in its own colours (for the gear: a jacket's chest, a wallet's face)
export function logoSvg(spec, w = 22) {
  const g = logoGrid(spec), px = w / LOGO_N; let r = '';
  for (let v = 0; v < LOGO_N; v++) for (let u = 0; u < LOGO_N; u++) if (g[v][u]) r += `<rect x="${(u * px).toFixed(2)}" y="${(v * px).toFixed(2)}" width="${px.toFixed(2)}" height="${px.toFixed(2)}" fill="${partColour(spec, g[v][u])}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}" shape-rendering="crispEdges">${r}</svg>`;
}
