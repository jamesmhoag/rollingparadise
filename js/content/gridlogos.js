// GT-6 the teams' marks (Build → Logo maker, the LOGOS table). A mark is vector art, as a club's crest is drawn: layers
// one over another, each a shape (a roundel, a shield, a diamond, a banner …), a mascot (the animal side on, whole) or
// words (in one of the display faces), each placed, sized and turned, filled in one of the mark's three colours (or
// white or black), with an outline round it if wanted. Nothing in it is pixels: the picture that shows it (the TV at
// six pixels in the bug or twenty-four on a card, the wall, a jacket) draws it at its own size, and the coarsening is
// that picture's. The TV turns its colours into its greens by how light each is.
import { GRID } from './gridteams.js';
import { TEAMS as KB_TEAMS } from './teams.js';
import { CLUBS as GL_CLUBS } from './clubs.js';
import { HOOPS } from './hoopteams.js';
import { MASCOT_ART } from './logoart.js';
import { LOGO_FACES } from './logofonts.js';
import { MORE_HOUSES } from './markconcepts.js';
import { symbolParts } from './marksym.js';
import { letterParts } from './letterforms.js';
import { markById } from './studios.js';
import { drawing, light } from './drawn.js';
import { MARK_OF } from './clubnames.js';
import { parsePath, bounds, apply, mul, move, scale, turn, fill as fillMask, grow, ngon, star, reversed, pathOf } from './vector.js';

// ---- the pieces ----
// GT-6d the shapes, in a unit box (centre 0.5, 0.5), as outlines
const P = (d) => parsePath(d, 12);
export const SHAPES = {
  circle: [ngon(96)],
  ring: [ngon(96), reversed(ngon(96, 0.38))],
  square: P('M0 0H1V1H0Z'),
  rounded: P('M.18 0H.82A.18 .18 0 0 1 1 .18V.82A.18 .18 0 0 1 .82 1H.18A.18 .18 0 0 1 0 .82V.18A.18 .18 0 0 1 .18 0Z'),
  pill: P('M.3 .2H.7A.3 .3 0 0 1 .7 .8H.3A.3 .3 0 0 1 .3 .2Z'),
  diamond: [ngon(4)],
  hexagon: [ngon(6, 0.5, 0.5, 0.5, 0)],
  octagon: [ngon(8, 0.5, 0.5, 0.5, -Math.PI / 8)],
  triangle: [ngon(3, 0.55, 0.5, 0.6)],
  star: [star(5, 0.5, 0.2, 0.5, 0.54)],
  burst: [star(16, 0.5, 0.41)],
  shield: P('M0 0H1V.55C1 .8 .75 .92 .5 1C.25 .92 0 .8 0 .55Z'),
  crest: P('M0 .1L.5 0L1 .1V.5C1 .78 .78 .92 .5 1C.22 .92 0 .78 0 .5Z'),
  banner: P('M0 .3H1L.9 .5L1 .7H0L.1 .5Z'),
  chevron: P('M0 .15L.5 .55L1 .15V.45L.5 .85L0 .45Z'),
  bolt: P('M.62 0L.2 .58H.46L.36 1L.82 .38H.55Z'),
  pennant: P('M0 .1L1 .5L0 .9Z'),
  stripe: P('M0 .4H1V.6H0Z'),
  swoosh: P('M0 .7C.3 .9 .75 .8 1 .35C.8 .62 .45 .74 0 .7Z'),
};
export const ART_IDS = Object.keys(MASCOT_ART), FACE_IDS = Object.keys(LOGO_FACES), SHAPE_IDS = Object.keys(SHAPES);
export const FILLS = ['p', 's', 'a', 'w', 'k', 'e']; // (the mark's primary, second and accent colours; white; black; GT-6n a studio's sixth ink)
const CODE = { p: 1, s: 2, a: 3, w: 4, k: 5, e: 6 }, FIXED = { w: '#f4f1e6', k: '#16161a' };
// (a part's colour key: d the light detail, a tone 1 … 4 by the layer's tones (B D L K, default the club's p s a and black), else the fill)
// (GT-6n a studio's drawing names its inks itself: p s a w k e)
const keyOf = (L, k) => (k === 'd' ? L.detail || 'w' : k >= '1' && k <= '4' ? (L.tones || 'psak')[+k - 1] : 'psawke'.includes(k) && k.length === 1 ? k : L.fill || 'p');
// each animal's outlines once: the parts in its own box, its tight bounds (so a mascot is sized by itself, never by the
// empty edges of its box, and never cut off)
const ARTS = new Map();
// (GT-6n a studio's drawing at 512 travels with its mark: L.art, its parts, cached by its id)
function artOf(id, inline) {
  if (ARTS.has(id)) return ARTS.get(id); const a = inline || MASCOT_ART[id]; if (!a) return null;
  const parts = a.parts.map(([d, k]) => [parsePath(d, 8), k]), b = bounds(parts.filter(([, k]) => k !== 'x').flatMap(([p]) => p));
  const r = { parts, b }; ARTS.set(id, r); return r;
}
// a face's glyph outlines, once each
const GLYPHS = new Map();
function glyphOf(face, ch) { const k = `${face}:${ch}`; if (GLYPHS.has(k)) return GLYPHS.get(k); const F = LOGO_FACES[face] || LOGO_FACES.graduate, g = F.g[ch] ?? F.g[ch.toUpperCase()] ?? F.g[' '] ?? [500, ''], r = { adv: g[0], polys: g[1] ? parsePath(g[1], 6) : [] }; GLYPHS.set(k, r); return r; }

// GT-6j a club's letter with its animal built in (marksym.js), once each
const SYMS = new Map();
function symOf(L) {
  const face = LOGO_FACES[L.font] ? L.font : 'graduate', ch = [...String(L.str ?? '?')][0] || '?', key = `${face}|${ch}|${JSON.stringify(L.treat || [])}`; if (SYMS.has(key)) return SYMS.get(key);
  const parts = symbolParts(glyphOf(face, ch).polys, LOGO_FACES[face].cap, L.treat || []).map(([k, p]) => [p, k]), b = bounds(parts.filter(([, k]) => k !== 'x').flatMap(([p]) => p)), r = { parts, b }; /* (as a mascot's: [polys, kind]) */ SYMS.set(key, r); return r;
}
// GT-6k a letter drawn in a studio's hand, its animal's part as one of its strokes (letterforms.js), once each
const LETTERS = new Map();
function letterOf(L) {
  const key = JSON.stringify([L.str, L.hand, L.parts, L.orn, L.gap, L.dx, L.dy, L.scale2, L.second]); if (LETTERS.has(key)) return LETTERS.get(key);
  const parts = letterParts(L), b = bounds(parts.filter(([, k]) => k !== 'x').flatMap(([p]) => p)), r = { parts, b }; LETTERS.set(key, r); if (LETTERS.size > 600) LETTERS.delete(LETTERS.keys().next().value); return r;
}
// GT-6m a studio's own drawing of a club's animal or thing (drawn.js), once each: its parts by tone (1 … 4, or x cut)
const DRAWS = new Map();
function drawOf(L) { const key = `${L.studio}|${L.id}|${L.v || 0}`; if (DRAWS.has(key)) return DRAWS.get(key); const parts = drawing(L.studio, L.id, L.v || 0); if (!parts) return null;
  const r = { parts, b: bounds(parts.filter(([, k]) => k !== 'x').flatMap(([p]) => p)), draw: true }; DRAWS.set(key, r); if (DRAWS.size > 600) DRAWS.delete(DRAWS.keys().next().value); return r; }
// ---- a layer's outlines, in the mark's unit square ----
// shape: { k: 'shape', id, x, y, w, h, r }; art: { k: 'art', id, x, y, size, r, flip }; text: { k: 'text', str, font,
// x, y, size (the capitals' height), track (between letters, in the capitals' heights), arc (bent round a circle: + up, − down) }
// → { polys (the fill), detail (the light parts), cut (cut out) }
export function layerShape(L) {
  const at = (m) => mul(move(L.x ?? 0.5, L.y ?? 0.5), mul(turn(L.r || 0), m));
  if (L.k === 'shape') { const S = SHAPES[L.id] || SHAPES.circle; return { polys: apply(S, at(mul(scale(L.w ?? 1, L.h ?? L.w ?? 1), move(-0.5, -0.5)))), detail: [], cut: [], top: [] }; }
  if (L.k === 'art' || L.k === 'sym' || L.k === 'letter' || L.k === 'draw') { const A = L.k === 'art' ? artOf(L.id, L.art) : L.k === 'sym' ? symOf(L) : L.k === 'draw' ? drawOf(L) : letterOf(L); if (!A) return { polys: [], detail: [], cut: [], top: [] };
    const [x0, y0, x1, y1] = A.b, k = (L.size ?? 0.7) / Math.max(x1 - x0, y1 - y0), m = at(mul(scale(L.flip ? -k : k, k), move(-(x0 + x1) / 2, -(y0 + y1) / 2)));
    const of = (kind) => A.parts.filter(([, x]) => x === kind).flatMap(([p]) => apply(p, m)); // (seq: the parts in their order, so a cut takes out only what is drawn before it, and 'o' (the animal's colour
    // again) sits over the light detail: a nose on a muzzle)
    const seq = []; for (const [p, x] of A.parts) { const q = apply(p, m); if (seq.length && seq[seq.length - 1][0] === x) seq[seq.length - 1][1].push(...q); else seq.push([x, q]); }
    if (A.draw) return { polys: A.parts.filter(([, x]) => x !== 'x').flatMap(([p]) => apply(p, m)), detail: [], cut: [], top: [], seq }; // (a drawing: its whole ink takes the keyline)
    return { polys: of('f'), detail: of('d'), cut: of('x'), top: of('o'), seq }; }
  if (L.k === 'text') {
    const face = LOGO_FACES[L.font] ? L.font : 'graduate', F = LOGO_FACES[face], str = [...String(L.str ?? '')], track = (L.track ?? 0.06) * (F.cap || 700);
    const gl = str.map((ch) => glyphOf(face, ch)), total = gl.reduce((a, g) => a + g.adv, 0) + track * Math.max(0, gl.length - 1);
    const k = Math.min((L.size ?? 0.2) / (F.cap || 700), L.fit ? L.fit / Math.max(1, total) : Infinity); // (fit: no wider than that)
    const polys = []; let pen = -total / 2; const R = L.arc ? 1 / Math.abs(L.arc) : 0, up = (L.arc || 0) > 0 ? 1 : -1;
    for (const g of gl) { const mid = (pen + g.adv / 2) * k; let m;
      if (!R) m = at(mul(L.skew ? [1, 0, Math.tan((L.skew * Math.PI) / 180), 1, 0, 0] : [1, 0, 0, 1, 0, 0], mul(move(pen * k, (F.cap * k) / 2), scale(k))));
      else { const a = mid / R; /* (round a circle of radius R: each letter turned to it, its foot on the circle) */ m = mul(move(L.x ?? 0.5, L.y ?? 0.5), mul(turn(L.r || 0), mul(move(0, up * R), mul(turn((up * a * 180) / Math.PI), mul(move(0, -up * R), mul(move(-mid + pen * k, (F.cap * k) / 2), scale(k))))))); }
      polys.push(...apply(g.polys, m)); pen += g.adv + track; }
    return { polys, detail: [], cut: [], top: [] }; }
  return { polys: [], detail: [], cut: [], top: [] };
}

// ---- the marks ----
const R_ = (k, o) => ({ k, x: 0.5, y: 0.5, r: 0, ...o });
// a word layer shrunk (never grown) until it is at most w wide
function fit(L, w) { const b = bounds(layerShape(L).polys); if (!b) return L; const wide = b[2] - b[0]; return wide > w ? { ...L, size: (L.size * w) / wide } : L; }
// the animal three ways where it has them (in action, its head side on, its head face on), else its one drawing
const artId = (m, v) => (MASCOT_ART[`${m}.${v}`] ? `${m}.${v}` : MASCOT_ART[m] ? m : null);
// GT-6g the design houses: each club's mark is drawn by one of nine studios, each with its own hand (its badge, its
// cut of the animal, its type, how the words sit), so no two neighbours look made by one team. A house is
// (team) → layers in the team's colours: p the animal, s the ground, a the trim. The Logo maker starts from any of them.
const nick = (tm) => tm.nick || tm.name.split(' ').slice(-1)[0], city = (tm) => tm.place || tm.name.split(' ').slice(0, -1).join(' ') || tm.name;
const animal = (tm, v, o) => { const id = artId(tm.mascot, v); return id ? [R_('art', { id, fill: 'p', ...o })] : [R_('text', { str: tm.code, font: 'graduate', size: 0.3, fill: 'p', ...o, y: o.y ?? 0.5 })]; };
export const HOUSES = {
  // Varsity Works: the collegiate shield, the animal at full stretch outlined in the trim, the name in block capitals
  varsity: (tm) => [R_('shape', { id: 'shield', w: 0.88, h: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), ...animal(tm, 'action', { size: 0.66, y: 0.4, line: 0.022, lineFill: 'a' }),
    fit(R_('text', { str: nick(tm).toUpperCase(), font: 'graduate', size: 0.11, y: 0.79, track: 0.04, fill: 'a' }), 0.6)],
  // Proline: no badge at all, the animal big and leaning in, a heavy keyline in the ground colour, a speed swoosh under
  pro: (tm) => [R_('shape', { id: 'swoosh', w: 1, h: 0.62, y: 0.74, fill: 'a' }), ...animal(tm, 'action', { size: 0.96, y: 0.48, r: -6, line: 0.04, lineFill: 's' })],
  // Heritage & Co.: the roundel with a ring, the head side on, the town over the top and the name under, in Roman capitals
  heritage: (tm) => [R_('shape', { id: 'circle', w: 0.98, fill: 'p' }), R_('shape', { id: 'circle', w: 0.7, fill: 's', line: 0.015, lineFill: 'a' }), ...animal(tm, 'side', { size: 0.5, y: 0.5, fill: 'a' }),
    fit(R_('text', { str: city(tm).toUpperCase(), font: 'cinzel', size: 0.085, y: 0.08, arc: 2.4, track: 0.14, fill: 's' }), 0.8), fit(R_('text', { str: nick(tm).toUpperCase(), font: 'cinzel', size: 0.085, y: 0.92, arc: -2.4, track: 0.14, fill: 's' }), 0.6)],
  // Splash Studio: the comic burst, the face on and snarling, the code slapped across in comic letters
  comic: (tm) => [R_('shape', { id: 'burst', w: 1, fill: 'a' }), R_('shape', { id: 'circle', w: 0.76, fill: 's' }), ...animal(tm, 'front', { size: 0.6, y: 0.44, line: 0.02, lineFill: 'k' }),
    R_('text', { str: tm.code, font: 'bangers', size: 0.19, y: 0.8, r: -8, track: 0.04, fill: 'w', line: 0.02, lineFill: 'k' })],
  // Banner & Script: the animal in action over a ribbon, the name in script on it
  script: (tm) => [...animal(tm, 'action', { size: 0.66, y: 0.36, line: 0.02, lineFill: 's' }), R_('shape', { id: 'banner', w: 1, h: 0.46, y: 0.8, fill: 's', line: 0.015, lineFill: 'a' }),
    fit(R_('text', { str: nick(tm), font: 'lobster', size: 0.12, y: 0.79, track: 0.02, fill: 'a' }), 0.7)],
  // Deco House: the octagon, a band across, the face on and symmetrical, the code in deco letters over it
  deco: (tm) => [R_('shape', { id: 'octagon', w: 1, fill: 's', line: 0.025, lineFill: 'a' }), R_('shape', { id: 'stripe', w: 1, h: 0.5, y: 0.5, fill: 'a' }), ...animal(tm, 'front', { size: 0.6, y: 0.47, line: 0.018, lineFill: 's' }),
    fit(R_('text', { str: tm.code, font: 'limelight', size: 0.13, y: 0.86, track: 0.18, fill: 'a' }), 0.5)],
  // Frontier Signs: the rounded plank, a star, the head side on, the name in western type
  frontier: (tm) => [R_('shape', { id: 'rounded', w: 0.98, h: 0.9, fill: 's', line: 0.025, lineFill: 'a' }), R_('shape', { id: 'star', w: 0.24, x: 0.84, y: 0.17, fill: 'a' }), ...animal(tm, 'side', { size: 0.56, x: 0.46, y: 0.43 }),
    fit(R_('text', { str: nick(tm).toUpperCase(), font: 'rye', size: 0.11, y: 0.8, track: 0.04, fill: 'a' }), 0.82)],
  // Old Guild: the crest, the town's initial huge in blackletter behind, the head side on across it
  guild: (tm) => [R_('shape', { id: 'crest', w: 0.88, h: 0.98, fill: 's', line: 0.03, lineFill: 'p' }), R_('text', { str: tm.name[0], font: 'pirata', size: 0.6, y: 0.5, fill: 'a' }), ...animal(tm, 'side', { size: 0.5, x: 0.56, y: 0.56, line: 0.018, lineFill: 's' })],
  // Blockhaus: the hexagon, the animal in action small up top, the code big in inline block letters
  block: (tm) => [R_('shape', { id: 'hexagon', w: 1, fill: 's', line: 0.03, lineFill: 'p' }), ...animal(tm, 'action', { size: 0.5, y: 0.32 }), fit(R_('text', { str: tm.code, font: 'bungee', size: 0.24, y: 0.68, track: 0.02, fill: 'a' }), 0.72)],
};
Object.assign(HOUSES, MORE_HOUSES);
export const HOUSE_IDS = Object.keys(HOUSES);
// each club's colours (p the animal, s the ground, a the trim), its house, and the house's options for it (its face …)
const CLUB = {
  PAR: ['#e2b13c', '#1d2742', '#f4f1e6', 'varsity'], BWK: ['#d8c29a', '#1f3d2c', '#f4f1e6', 'heritage'], NEO: ['#7ff3ff', '#120a24', '#ff4fd8', 'pro'],
  MAR: ['#86c25a', '#0e4a5a', '#f4f1e6', 'script'], CAN: ['#5a2f1e', '#e8b36a', '#2a1510', 'frontier'], VEL: ['#c9ccd6', '#3d1f4f', '#e2b13c', 'deco'],
  MES: ['#f08a24', '#2b1a10', '#f4f1e6', 'block'], HAR: ['#f4f1e6', '#1b3550', '#e2b13c', 'guild'], COP: ['#d4824a', '#123a3a', '#f4f1e6', 'comic'],
  LAG: ['#1a2a3a', '#9fe3e0', '#f4f1e6', 'pro'], GLA: ['#15171f', '#cfe6f5', '#4f7fa8', 'guild'], SUN: ['#3a2414', '#f29a3a', '#ffd76a', 'frontier'],
  BUR: ['#f4f1e6', '#5a7a3a', '#c9a06a', 'script'], VLD: ['#e8d6a8', '#2a1c12', '#c0392b', 'block'], PAS: ['#3b2414', '#d8b46a', '#f4f1e6', 'heritage'],
  PKS: ['#1b1d24', '#b7c9e2', '#f4f1e6', 'comic'], FRG: ['#2b2b30', '#cfe8e0', '#1f4d3a', 'varsity'], TER: ['#7a3a1a', '#f2c27a', '#3a1d0c', 'deco'],
  WEL: ['#2f7a3a', '#cdeeea', '#0f3a4a', 'script'], BLO: ['#f2d24a', '#1a1a1a', '#f4a6c8', 'pro'], BRB: ['#16161a', '#c0392b', '#f4f1e6', 'comic'],
  PDY: ['#f4f1e6', '#3d5a2a', '#e0a030', 'varsity'], CNL: ['#1f6a3a', '#f4f1e6', '#c8a040', 'heritage'], CRL: ['#16304a', '#f2a08a', '#f4f1e6', 'block'],
  // Globall's twelve and DribbleHoops' twelve (content/clubs.js, hoopteams.js): the House's own themes, a house each
  GL_BUR: ['#e8f0f2', '#2a2448', '#9be7d8', 'comic'], GL_PAR: ['#f2d24a', '#7a1f2a', '#f4f1e6', 'varsity'], GL_BAS: ['#f4f1e6', '#1f4a3a', '#d8a040', 'script'],
  GL_HAV: ['#16161a', '#e8a33a', '#f4f1e6', 'frontier'], GL_ROY: ['#9fb6c8', '#13243a', '#f4f1e6', 'pro'], GL_ALL: ['#f4f1e6', '#b8323a', '#16161a', 'block'],
  GL_LUN: ['#c8e85a', '#16161a', '#f4f1e6', 'deco'], GL_MOL: ['#f4f1e6', '#c8502a', '#2a1a12', 'heritage'], GL_FEL: ['#16161a', '#2f7a4a', '#e2b13c', 'guild'],
  GL_SAT: ['#e2b13c', '#5a1f4a', '#f4f1e6', 'stamp'], GL_POL: ['#1b3550', '#e8eef2', '#c0392b', 'signature'], GL_URB: ['#e2b13c', '#20242c', '#f4f1e6', 'crest'],
  DH_BWK: ['#f4f1e6', '#1f3d5a', '#e2b13c', 'heritage'], DH_NEO: ['#ff4fd8', '#120a24', '#7ff3ff', 'pro'], DH_MAR: ['#16161a', '#f4f1e6', '#c0392b', 'guild'],
  DH_CAN: ['#e2b13c', '#1f4a3a', '#f4f1e6', 'script'], DH_HAR: ['#f4f1e6', '#7a1f2a', '#9fb6c8', 'block'], DH_VEL: ['#c04a8a', '#1a1a2a', '#f2d24a', 'comic'],
  DH_MES: ['#f08a24', '#2a1a12', '#f4f1e6', 'frontier'], DH_SUN: ['#f29a3a', '#3a1f4a', '#ffd76a', 'deco'], DH_GLA: ['#cfe6f5', '#15171f', '#4f7fa8', 'varsity'],
  DH_COP: ['#e2b13c', '#3a1d0c', '#f4f1e6', 'crest'], DH_LAG: ['#4ac86a', '#0e2a1a', '#f4f1e6', 'stamp'], DH_SUM: ['#c9ccd6', '#1d2742', '#e2b13c', 'monogram'],
  // Kickball's twenty-four (content/teams.js): each its own emblem (markconcepts.js), the club's letter with its animal
  // built in (marksym.js), laid out its own way
  BRN: ['#e06a2c', '#1e2a3a', '#f4f1e6', 'emblem', { font: 'graduate', sym: [{ t: 'snout' }, { t: 'ears', kind: 'round', r: 0.1, at: [0.3, 0.6] }], frame: 'badge', shape: 'rounded' }],
  HAV: ['#8a5a32', '#cfe3e8', '#1c2a30', 'emblem', { font: 'bungee', sym: [{ t: 'ears', kind: 'round', r: 0.12, at: [0.12, 0.88] }, { t: 'teeth' }, { t: 'tail', kind: 'paddle' }], frame: 'alone' }],
  ROY: ['#3a2a1a', '#d8b04a', '#6a1f2a', 'emblem', { font: 'cinzel', sym: [{ t: 'mane' }], frame: 'banner', wordFont: 'cinzel' }],
  ALY: ['#2c2c34', '#b8483a', '#f4f1e6', 'emblem', { font: 'graduate', sym: [{ t: 'stripe', w: 0.16 }, { t: 'ears', kind: 'round', r: 0.1, at: [0.3, 0.7] }], frame: 'code', wordFont: 'bungee' }],
  LUN: ['#f2d25a', '#1b2140', '#d9483a', 'emblem', { font: 'limelight', sym: [{ t: 'comb', from: 0, to: 0.35, n: 3 }, { t: 'eye', at: [0.2, 0.25] }], frame: 'ring', wordFont: 'limelight' }],
  MOL: ['#ff7aa8', '#2a1a24', '#ffb44a', 'emblem', { font: 'lobster', sym: [{ t: 'neck', at: 0.85 }], frame: 'word', wordFont: 'lobster' }],
  FLT: ['#2f6a3a', '#e8dcb8', '#1a2a1a', 'emblem', { font: 'didact', sym: [{ t: 'plates', n: 3 }], frame: 'badge', shape: 'octagon' }],
  SAT: ['#b86a3a', '#f2e6d0', '#3a2418', 'emblem', { font: 'rye', sym: [{ t: 'tail', kind: 'bushy' }, { t: 'ears', kind: 'pointed', r: 0.12, at: [0.3, 0.6] }], frame: 'alone' }],
  POL: ['#16161a', '#bfe4f2', '#f4f1e6', 'emblem', { font: 'didact', sym: [{ t: 'flippers' }], frame: 'ring', wordFont: 'didact', text: 'p' }],
  URB: ['#1b1d24', '#f4f1e6', '#2fb3a0', 'emblem', { font: 'bungee', sym: [{ t: 'ears', kind: 'round', r: 0.17, at: [0.15, 0.85] }], frame: 'code', wordFont: 'didact' }],
  BAS: ['#c47a3a', '#20242c', '#f4f1e6', 'emblem', { font: 'bangers', sym: [{ t: 'spines', n: 9 }], frame: 'badge', shape: 'circle' }],
  JAK: ['#1a1a1a', '#e2b13c', '#a02a2a', 'emblem', { font: 'graduate', sym: [{ t: 'stripes', n: 4, side: 'both' }], frame: 'badge', shape: 'shield' }],
  ROO: ['#9a8a7a', '#2a3a4a', '#f0c060', 'emblem', { font: 'bungee', sym: [{ t: 'bands', n: 4 }, { t: 'ears', kind: 'pointed', r: 0.1, at: [0.2] }], frame: 'badge', shape: 'diamond' }],
  MID: ['#16161a', '#f29a2a', '#5ac8e8', 'emblem', { font: 'bangers', sym: [{ t: 'bill', len: 1, at: 0.28 }, { t: 'eye', at: [0.75, 0.2] }], frame: 'word', wordFont: 'bangers' }],
  ARC: ['#f0a0b0', '#26204a', '#7af0e0', 'emblem', { font: 'bungee', sym: [{ t: 'arms', n: 4 }, { t: 'eye', at: [0.5, 0.45], r: 0.07 }], frame: 'badge', shape: 'rounded' }],
  LAN: ['#f4f1e6', '#2a3a2a', '#f2c24a', 'emblem', { font: 'cinzel', sym: [{ t: 'spines', n: 6, len: 0.42, tips: true, lean: -0.5 }], frame: 'ring', wordFont: 'cinzel' }],
  RIV: ['#4a2c1a', '#e6d8b0', '#c8602a', 'emblem', { font: 'graduate', sym: [{ t: 'ears', kind: 'round', r: 0.09, at: [0.2, 0.55] }, { t: 'whiskers', at: 0.25 }, { t: 'tail', kind: 'thin' }], frame: 'alone' }],
  BAK: ['#3a3a3a', '#d8d2c4', '#d04a3a', 'emblem', { font: 'rye', sym: [{ t: 'claws', n: 3 }], frame: 'badge', shape: 'circle' }],
  BAL: ['#2a1a2a', '#e8c8a8', '#c04a8a', 'emblem', { font: 'lobster', sym: [{ t: 'bill', kind: 'needle', len: 0.9, at: 0.2 }, { t: 'tail', kind: 'swash' }], frame: 'word', wordFont: 'lobster' }],
  BLV: ['#6a4a2a', '#a8d8a0', '#1a2a1a', 'emblem', { font: 'didact', sym: [{ t: 'ears', kind: 'fluffy', r: 0.18, at: [0.1, 0.8] }], frame: 'code', wordFont: 'didact' }],
  ORC: ['#7a4a8a', '#e8e0a0', '#2a4a1a', 'emblem', { font: 'graduate', sym: [{ t: 'shell' }], frame: 'alone' }],
  CHR: ['#4aa8d8', '#1a2230', '#d8dce4', 'emblem', { font: 'limelight', sym: [{ t: 'fin' }], frame: 'code', wordFont: 'limelight' }],
  GAS: ['#c8382a', '#16161a', '#f2b84a', 'emblem', { font: 'pirata', sym: [{ t: 'claws', kind: 'pincer' }], frame: 'banner', shape: 'shield', wordFont: 'rye' }],
  COB: ['#7a5a3a', '#c8c0b0', '#2a1a12', 'emblem', { font: 'cinzel', sym: [{ t: 'horn', side: 'right' }], frame: 'alone' }],
};
export const houseOf = (code) => CLUB[code]?.[3] || 'varsity';
// a team's colours by its key: { p, s, a }
export const coloursOf = (key) => { const c = CLUB[key] || ['#e2b13c', '#1d2742', '#f4f1e6']; return { p: c[0], s: c[1], a: c[2] }; };
// GT-4c the shirt's letters in the house's own face (a varsity block, a western slab, a script, a deco …)
const HOUSE_FACE = { varsity: 'graduate', pro: 'didact', heritage: 'cinzel', comic: 'bangers', script: 'lobster', deco: 'limelight', frontier: 'rye', guild: 'pirata', block: 'bungee' };
export const faceOf = (code) => HOUSE_FACE[houseOf(code)] || 'graduate';
// a word's outlines in a face, its capitals 1 high, centred on (0, 0) (y down): what the shirt's print is cut from
const WORDS = new Map();
export function wordShape(str, face) {
  const k = `${face}:${str}`; let o = WORDS.get(k); if (o) return o;
  const polys = layerShape({ k: 'text', str: String(str), font: face, size: 1, x: 0, y: 0, r: 0, track: 0.04 }).polys, b = bounds(polys) || [0, 0, 0, 0];
  o = { polys, b }; WORDS.set(k, o); if (WORDS.size > 300) WORDS.delete(WORDS.keys().next().value); return o;
}
// a team's default mark by its code (a side not in the list: its mascot on a roundel, or its letter)
export function defaultLogo(code) {
  const tm = MARKED.find((x) => x.key === code); if (!tm) return null; const c = CLUB[code] || ['#e2b13c', '#1d2742', '#f4f1e6', 'varsity'];
  return { colours: { p: c[0], s: c[1], a: c[2] }, layers: HOUSES[c[3]](tm, c[4] || {}), auto: true }; // (auto: the house's own, drawn again if the club is renamed)
}
// every team with a mark, by league (Grid Iron's, Kickball's, Globall's, DribbleHoops'), each by its fixed key
// (each the team itself underneath, so its name is always the one it has now)
export const MARKED = [...GRID.map((x) => Object.assign(Object.create(x), { league: 'gridiron' })), ...KB_TEAMS.map((x) => Object.assign(Object.create(x), { league: 'kickball' })),
  ...GL_CLUBS.map((x) => Object.assign(Object.create(x), { league: 'globall' })), ...HOOPS.map((x) => Object.assign(Object.create(x), { league: 'dribblehoops' }))];
export const LOGOS = Object.fromEntries(MARKED.map((tm) => [tm.key, defaultLogo(tm.key)])); // (by each team's fixed key)
// (a mark saved in the old settings (a letter, a graphic, a frame): read as layers)
function fromOld(o) {
  const layers = [], fr = { ring: ['ring', 1], box: ['square', 1], shield: ['shield', 1], bar: ['stripe', 1] }[o.frame];
  if (fr) layers.push(R_('shape', { id: fr[0], w: 0.98, fill: 's' }));
  if (o.art && MASCOT_ART[o.art]) layers.push(R_('art', { id: o.art, size: 0.7, x: 0.5 + (o.mx || 0) / 11, y: 0.5 + (o.my || 0) / 11, fill: 'p' }));
  if (o.letter) layers.push(R_('text', { str: o.letter, font: 'graduate', size: 0.45, x: 0.5 + (o.lx || 0) / 11, y: 0.5 + (o.ly || 0) / 11, fill: 'a' }));
  return { colours: { p: o.motifColour || '#e2b13c', s: o.frameColour || '#1d2742', a: o.letterColour || '#f4f1e6' }, layers };
}
const AUTO = new Map(); // (a club's own mark by its name now: drawn once a name)
const fresh = (code) => { const tm = MARKED.find((x) => x.key === code), k = `${code}:${tm?.name}:${tm?.code}`; if (!AUTO.has(k)) AUTO.set(k, defaultLogo(code)); return AUTO.get(k); };
// GT-6l a studio's mark by its id, drawn in the colours of the club it was made for, once each
const LIB = new Map();
export const studioMark = (id, wearer) => { const w = String(id).includes('/word/') ? wearer : null, k = w ? `${id}|${w.key}|${w.name}` : id; if (!LIB.has(k)) { LIB.set(k, markById(id, MARKED, HOUSES, coloursOf, w)); if (LIB.size > 300) LIB.delete(LIB.keys().next().value); } return LIB.get(k); };
// a club's mark: its own (edited in the Logo maker), else the studio's mark it has been given (MARK_OF), else its house's
export const logoSpec = (team) => { const key = team?.key ?? team?.code, own = LOGOS[key] && !LOGOS[key].auto ? LOGOS[key] : null, lib = !own && MARK_OF[key] ? studioMark(MARK_OF[key], MARKED.find((x) => x.key === key)) : null, s = own || lib || (LOGOS[key]?.auto ? fresh(key) : LOGOS[key]) || defaultLogo(key) || { colours: { p: '#e2b13c', s: '#1d2742', a: '#f4f1e6' }, layers: [R_('text', { str: team?.name?.[0] ?? '?', size: 0.5, fill: 'p' })] }; return s.layers ? s : fromOld(s); };
export const partColour = (spec, code) => { const k = FILLS[code - 1]; return (spec.own && spec.colours?.[k]) || FIXED[k] || spec.colours?.[k] || '#888888'; }; // (own: a studio's set, its white and black its own)
// how light a colour is (0 … 1): the TV turns a mark's colours into its greens by it
export const lightOf = light;

// ---- drawn at a size ----
// GT-6b the mark on an n × n grid: each cell the colour code (1 … 5, FILLS) most of it is covered by, or 0. Drawn
// four times finer and each cell taken by what covers most of it: a line thinner than a cell may go, as on any
// screen. bare: only the mascots and words, no badge (the bug's six pixels)
// the TV's four sizes a mark is drawn at (the bug's 6, the score bar's 11, a card's 24, the wall's 48): any size n
// as the nearest of them at or above it
export const SIZES = [6, 11, 24, 48];
export const sizeClass = (n) => SIZES.find((x) => n <= x) ?? 48;
const CACHE = new Map();
export function logoMask(spec, n, { bare = false } = {}) {
  spec = spec.layers ? spec : fromOld(spec);
  const key = `${n}:${bare ? 1 : 0}:${JSON.stringify(spec, (k, v) => (k === 'art' ? 1 : v))}`; /* (a studio's drawing by its id, not its outlines) */ if (CACHE.has(key)) return CACHE.get(key);
  const ss = n <= 8 ? 6 : n <= 24 ? 4 : 3, G = n * ss, buf = new Uint8Array(G * G);
  // GT-6i a layer the mark's owner has turned off at a size (hide: the sizes, by the TV's four: 6, 11, 24, 48) is
  // left out there; nothing is left out unless asked
  let layers = (spec.layers || []).filter((L) => !(L.hide || []).includes(sizeClass(n)) && !(L.from > n)); if (bare) { const fg = layers.filter((L) => L.k !== 'shape'); if (fg.length) layers = fg; }
  for (const L of layers) {
    const S = layerShape(L), f = fillMask(S.polys, G), was = S.cut.length || S.seq?.some(([k]) => k === 'x') ? buf.slice() : null;
    if (L.line > 0) { const d = S.detail.length ? fillMask(S.detail, G) : null, all = d ? f.map((v, i) => v | d[i]) : f, g2 = grow(all, G, L.line * G), c = CODE[L.lineFill] || 5; for (let i = 0; i < g2.length; i++) if (g2[i]) buf[i] = c; }
    const c = CODE[L.fill] || 1, c2 = CODE[L.detail] || 4;
    if (S.seq) { for (const [k, polys] of S.seq) { const m = fillMask(polys, G); if (k === 'x') { for (let i = 0; i < m.length; i++) if (m[i]) buf[i] = was[i]; } else { const v = k === 'd' ? c2 : (k >= '1' && k <= '4') || 'psawke'.includes(k) ? CODE[keyOf(L, k)] || 1 : c; for (let i = 0; i < m.length; i++) if (m[i]) buf[i] = v; } } continue; } // (a mascot's parts in their order)
    for (let i = 0; i < f.length; i++) if (f[i]) buf[i] = c;
    if (S.detail.length) { const d = fillMask(S.detail, G); for (let i = 0; i < d.length; i++) if (d[i]) buf[i] = c2; }
    if (was) { const x = fillMask(S.cut, G); for (let i = 0; i < x.length; i++) if (x[i]) buf[i] = was[i]; }
  }
  const out = new Uint8Array(n * n), cnt = new Uint16Array(7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { cnt.fill(0); for (let b = 0; b < ss; b++) for (let a = 0; a < ss; a++) cnt[buf[(y * ss + b) * G + x * ss + a]]++;
    let best = 0; for (let c = 1; c < 7; c++) if (cnt[c] > cnt[best] || (best === 0 && cnt[c] * 2.2 >= ss * ss && cnt[c] >= cnt[best] * 0.8)) best = c; out[y * n + x] = best; } // (an edge cell half covered goes to the mark: it holds its shape small)
  CACHE.set(key, out); if (CACHE.size > 400) CACHE.delete(CACHE.keys().next().value); return out;
}
// the old way in: (u, v) 0 … 11 across a team's mark → its colour code there (or 0), sampled from a finer drawing
const at = (team, u, v, bare) => { if (u < 0 || v < 0 || u >= 11 || v >= 11) return 0; const n = 44, m = logoMask(logoSpec(team), n, { bare }); return m[Math.floor((v * n) / 11) * n + Math.floor((u * n) / 11)]; };
export const logoAt = (team, u, v) => at(team, u, v, false), logoAtBare = (team, u, v) => at(team, u, v, true);
let MASKS = 0;
// a mark as an SVG, w pixels wide, in its own colours, as vectors (the gear: a jacket's chest, a wallet's face)
export function logoSvg(spec, w = 22) {
  spec = spec.layers ? spec : fromOld(spec); const col = (k) => (spec.own && spec.colours?.[k]) || FIXED[k] || spec.colours?.[k] || '#888', D = (polys) => pathOf(polys, w); let body = '';
  for (const L of spec.layers || []) { const S = layerShape(L); if (!S.polys.length && !S.seq?.length) continue; let g = '';
    if (L.line > 0) g += `<path d="${D([...S.polys, ...S.detail])}" fill="${col(L.lineFill || 'k')}" stroke="${col(L.lineFill || 'k')}" stroke-width="${(L.line * 2 * w).toFixed(2)}" stroke-linejoin="round"/>`;
    if (S.seq) { for (const [k, polys] of S.seq) { if (k !== 'x') { g += `<path d="${D(polys)}" fill="${col(keyOf(L, k))}"/>`; continue; } const m = `lgm${++MASKS}`; g = `<mask id="${m}"><rect width="${w}" height="${w}" fill="#fff"/><path d="${D(polys)}" fill="#000"/></mask><g mask="url(#${m})">${g}</g>`; } body += g; continue; }
    g += `<path d="${D(S.polys)}" fill="${col(L.fill || 'p')}"/>`; if (S.detail.length) g += `<path d="${D(S.detail)}" fill="${col(L.detail || 'w')}"/>`;
    if (S.cut.length) { const m = `lgm${++MASKS}`; /* (an id of its own on the page: every mark's mask is its own) */ body += `<mask id="${m}"><rect width="${w}" height="${w}" fill="#fff"/><path d="${D(S.cut)}" fill="#000"/></mask><g mask="url(#${m})">${g}</g>`; } else body += g; }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}">${body}</svg>`;
}
