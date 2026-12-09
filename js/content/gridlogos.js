// GT-6 the teams' marks (Build → Logo maker, the LOGOS table). A mark is vector art, as a club's crest is drawn: layers
// one over another, each a shape (a roundel, a shield, a diamond, a banner …), a mascot (the animal side on, whole) or
// words (in one of the display faces), each placed, sized and turned, filled in one of the mark's three colours (or
// white or black), with an outline round it if wanted. Nothing in it is pixels: the picture that shows it (the TV at
// six pixels in the bug or twenty-four on a card, the wall, a jacket) draws it at its own size, and the coarsening is
// that picture's. The TV turns its colours into its greens by how light each is.
import { GRID } from './gridteams.js';
import { TEAMS as KB_TEAMS } from './teams.js';
import { MASCOT_ART } from './logoart.js';
import { LOGO_FACES } from './logofonts.js';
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
export const FILLS = ['p', 's', 'a', 'w', 'k']; // (the mark's primary, second and accent colours; white; black)
const CODE = { p: 1, s: 2, a: 3, w: 4, k: 5 }, FIXED = { w: '#f4f1e6', k: '#16161a' };
// each animal's outlines once: the parts in its own box, its tight bounds (so a mascot is sized by itself, never by the
// empty edges of its box, and never cut off)
const ARTS = new Map();
function artOf(id) {
  if (ARTS.has(id)) return ARTS.get(id); const a = MASCOT_ART[id]; if (!a) return null;
  const parts = a.parts.map(([d, k]) => [parsePath(d, 8), k]), b = bounds(parts.filter(([, k]) => k !== 'x').flatMap(([p]) => p));
  const r = { parts, b }; ARTS.set(id, r); return r;
}
// a face's glyph outlines, once each
const GLYPHS = new Map();
function glyphOf(face, ch) { const k = `${face}:${ch}`; if (GLYPHS.has(k)) return GLYPHS.get(k); const F = LOGO_FACES[face] || LOGO_FACES.graduate, g = F.g[ch] ?? F.g[ch.toUpperCase()] ?? F.g[' '] ?? [500, ''], r = { adv: g[0], polys: g[1] ? parsePath(g[1], 6) : [] }; GLYPHS.set(k, r); return r; }

// ---- a layer's outlines, in the mark's unit square ----
// shape: { k: 'shape', id, x, y, w, h, r }; art: { k: 'art', id, x, y, size, r, flip }; text: { k: 'text', str, font,
// x, y, size (the capitals' height), track (between letters, in the capitals' heights), arc (bent round a circle: + up, − down) }
// → { polys (the fill), detail (the light parts), cut (cut out) }
export function layerShape(L) {
  const at = (m) => mul(move(L.x ?? 0.5, L.y ?? 0.5), mul(turn(L.r || 0), m));
  if (L.k === 'shape') { const S = SHAPES[L.id] || SHAPES.circle; return { polys: apply(S, at(mul(scale(L.w ?? 1, L.h ?? L.w ?? 1), move(-0.5, -0.5)))), detail: [], cut: [] }; }
  if (L.k === 'art') { const A = artOf(L.id); if (!A) return { polys: [], detail: [], cut: [] };
    const [x0, y0, x1, y1] = A.b, k = (L.size ?? 0.7) / Math.max(x1 - x0, y1 - y0), m = at(mul(scale(L.flip ? -k : k, k), move(-(x0 + x1) / 2, -(y0 + y1) / 2)));
    const of = (kind) => A.parts.filter(([, x]) => x === kind).flatMap(([p]) => apply(p, m)); return { polys: of('f'), detail: of('d'), cut: of('x') }; }
  if (L.k === 'text') {
    const face = LOGO_FACES[L.font] ? L.font : 'graduate', F = LOGO_FACES[face], k = (L.size ?? 0.2) / (F.cap || 700), str = [...String(L.str ?? '')], track = (L.track ?? 0.06) * (F.cap || 700);
    const gl = str.map((ch) => glyphOf(face, ch)), total = gl.reduce((a, g) => a + g.adv, 0) + track * Math.max(0, gl.length - 1);
    const polys = []; let pen = -total / 2; const R = L.arc ? 1 / Math.abs(L.arc) : 0, up = (L.arc || 0) > 0 ? 1 : -1;
    for (const g of gl) { const mid = (pen + g.adv / 2) * k; let m;
      if (!R) m = at(mul(move(pen * k, (F.cap * k) / 2), scale(k)));
      else { const a = mid / R; /* (round a circle of radius R: each letter turned to it, its foot on the circle) */ m = mul(move(L.x ?? 0.5, L.y ?? 0.5), mul(turn(L.r || 0), mul(move(0, up * R), mul(turn((up * a * 180) / Math.PI), mul(move(0, -up * R), mul(move(-mid + pen * k, (F.cap * k) / 2), scale(k))))))); }
      polys.push(...apply(g.polys, m)); pen += g.adv + track; }
    return { polys, detail: [], cut: [] }; }
  return { polys: [], detail: [], cut: [] };
}

// ---- the marks ----
// GT-6c the default marks: each club's own concept, the animal driving it (its silhouette side on, in the club's
// colours, on its badge); the city's letters only where a mark wants words
const R_ = (k, o) => ({ k, x: 0.5, y: 0.5, r: 0, ...o });
const DEFAULTS = {
  PAR: { colours: { p: '#e2b13c', s: '#1d2742', a: '#f4f1e6' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.025, lineFill: 'p' }), R_('art', { id: 'bear', size: 0.74, y: 0.52, fill: 'p', line: 0.018, lineFill: 'a' })] },
  BWK: { colours: { p: '#d8c29a', s: '#1f3d2c', a: '#f4f1e6' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.025, lineFill: 'p' }), R_('art', { id: 'elk', size: 0.7, y: 0.46, fill: 'p' })] },
  NEO: { colours: { p: '#7ff3ff', s: '#120a24', a: '#ff4fd8' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'wolf', size: 0.78, y: 0.53, fill: 'p' })] },
  MAR: { colours: { p: '#86c25a', s: '#0e4a5a', a: '#f4f1e6' }, layers: [R_('shape', { id: 'rounded', w: 0.98, h: 0.7, fill: 's', line: 0.025, lineFill: 'a' }), R_('art', { id: 'crocodile', size: 0.9, y: 0.48, fill: 'p', detail: 'a' })] },
  CAN: { colours: { p: '#5a2f1e', s: '#e8b36a', a: '#2a1510' }, layers: [R_('shape', { id: 'diamond', w: 1, fill: 's', line: 0.025, lineFill: 'a' }), R_('art', { id: 'vulture', size: 0.62, y: 0.5, fill: 'p' })] },
  VEL: { colours: { p: '#c9ccd6', s: '#3d1f4f', a: '#e2b13c' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'elephant', size: 0.72, y: 0.53, fill: 'p' })] },
  MES: { colours: { p: '#f08a24', s: '#2b1a10', a: '#f4f1e6' }, layers: [R_('shape', { id: 'hexagon', w: 1, fill: 's', line: 0.03, lineFill: 'p' }), R_('art', { id: 'scorpion', size: 0.72, fill: 'p', r: -12 })] },
  HAR: { colours: { p: '#f4f1e6', s: '#1b3550', a: '#e2b13c' }, layers: [R_('shape', { id: 'crest', w: 0.86, h: 0.98, fill: 's', line: 0.025, lineFill: 'a' }), R_('art', { id: 'heron', size: 0.72, y: 0.48, fill: 'p' })] },
  COP: { colours: { p: '#d4824a', s: '#123a3a', a: '#f4f1e6' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.025, lineFill: 'p' }), R_('art', { id: 'hippo', size: 0.78, y: 0.53, fill: 'p', line: 0.015, lineFill: 'a' })] },
  LAG: { colours: { p: '#5a3a26', s: '#9fe3e0', a: '#f4f1e6' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'p' }), R_('art', { id: 'otter', size: 0.8, y: 0.52, fill: 'p' })] },
  GLA: { colours: { p: '#15171f', s: '#cfe6f5', a: '#4f7fa8' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'raven', size: 0.7, y: 0.46, fill: 'p', flip: true })] },
  SUN: { colours: { p: '#3a2414', s: '#f29a3a', a: '#ffd76a' }, layers: [R_('shape', { id: 'burst', w: 1, fill: 'a' }), R_('shape', { id: 'circle', w: 0.8, fill: 's' }), R_('art', { id: 'camel', size: 0.62, y: 0.52, fill: 'p' })] },
  BUR: { colours: { p: '#f4f1e6', s: '#5a7a3a', a: '#c9a06a' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'rabbit', size: 0.66, y: 0.52, fill: 'p' })] },
  VLD: { colours: { p: '#e8d6a8', s: '#2a1c12', a: '#c0392b' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'horse', size: 0.66, y: 0.46, fill: 'p' })] },
  PAS: { colours: { p: '#3b2414', s: '#d8b46a', a: '#f4f1e6' }, layers: [R_('shape', { id: 'rounded', w: 0.98, h: 0.76, fill: 's', line: 0.025, lineFill: 'p' }), R_('art', { id: 'bison', size: 0.86, fill: 'p' })] },
  PKS: { colours: { p: '#1b1d24', s: '#b7c9e2', a: '#f4f1e6' }, layers: [R_('shape', { id: 'triangle', w: 1, h: 0.98, fill: 's', line: 0.02, lineFill: 'a' }), R_('art', { id: 'gorilla', size: 0.56, y: 0.62, fill: 'p' })] },
  FRG: { colours: { p: '#2b2b30', s: '#cfe8e0', a: '#1f4d3a' }, layers: [R_('shape', { id: 'octagon', w: 1, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'boar', size: 0.74, fill: 'p' })] },
  TER: { colours: { p: '#7a3a1a', s: '#f2c27a', a: '#3a1d0c' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'kangaroo', size: 0.74, y: 0.5, fill: 'p' })] },
  WEL: { colours: { p: '#2f7a3a', s: '#cdeeea', a: '#0f3a4a' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'frog', size: 0.72, y: 0.53, fill: 'p' })] },
  BLO: { colours: { p: '#f2d24a', s: '#4a1f3a', a: '#f4a6c8' }, layers: [R_('shape', { id: 'burst', w: 1, fill: 'a' }), R_('shape', { id: 'circle', w: 0.78, fill: 's' }), R_('art', { id: 'locust', size: 0.6, fill: 'p' })] },
  BRB: { colours: { p: '#16161a', s: '#c0392b', a: '#f4f1e6' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.03, lineFill: 'p' }), R_('art', { id: 'bull', size: 0.7, y: 0.46, fill: 'p', line: 0.012, lineFill: 'a' })] },
  PDY: { colours: { p: '#f4f1e6', s: '#3d5a2a', a: '#e0a030' }, layers: [R_('shape', { id: 'diamond', w: 1, fill: 's', line: 0.025, lineFill: 'a' }), R_('art', { id: 'goose', size: 0.6, fill: 'p' })] },
  CNL: { colours: { p: '#f4f1e6', s: '#1b2f4a', a: '#7fa8c8' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('shape', { id: 'swoosh', w: 0.84, h: 0.5, y: 0.72, fill: 'a' }), R_('art', { id: 'swan', size: 0.66, y: 0.48, fill: 'p' })] },
  CRL: { colours: { p: '#16403a', s: '#f2a08a', a: '#16304a' }, layers: [R_('shape', { id: 'hexagon', w: 1, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'turtle', size: 0.72, fill: 'p' })] },
};
// Kickball's twenty-four (content/teams.js): the same builder, each its mascot on its own badge in its own colours
Object.assign(DEFAULTS, {
  BRN: { colours: { p: '#e06a2c', s: '#1e2a3a', a: '#f4f1e6' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'fox', size: 0.7, y: 0.5, fill: 'p' })] },
  HAV: { colours: { p: '#8a5a32', s: '#cfe3e8', a: '#1c2a30' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'beaver', size: 0.7, y: 0.5, fill: 'p' })] },
  ROY: { colours: { p: '#3a2a1a', s: '#d8b04a', a: '#6a1f2a' }, layers: [R_('shape', { id: 'crest', w: 0.88, h: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'lion', size: 0.7, y: 0.5, fill: 'p' })] },
  ALY: { colours: { p: '#2c2c34', s: '#b8483a', a: '#f4f1e6' }, layers: [R_('shape', { id: 'hexagon', w: 1, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'badger', size: 0.6, y: 0.5, fill: 'p' })] },
  LUN: { colours: { p: '#f2d25a', s: '#1b2140', a: '#d9483a' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'rooster', size: 0.7, y: 0.5, fill: 'p' })] },
  MOL: { colours: { p: '#ff7aa8', s: '#2a1a24', a: '#ffb44a' }, layers: [R_('shape', { id: 'burst', w: 1, fill: 'a' }), R_('shape', { id: 'circle', w: 0.78, fill: 's' }), R_('art', { id: 'flamingo', size: 0.6, y: 0.5, fill: 'p' })] },
  FLT: { colours: { p: '#2f6a3a', s: '#e8dcb8', a: '#1a2a1a' }, layers: [R_('shape', { id: 'octagon', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'tortoise', size: 0.7, y: 0.5, fill: 'p' })] },
  SAT: { colours: { p: '#b86a3a', s: '#f2e6d0', a: '#3a2418' }, layers: [R_('shape', { id: 'rounded', w: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'squirrel', size: 0.7, y: 0.5, fill: 'p' })] },
  POL: { colours: { p: '#16161a', s: '#bfe4f2', a: '#f4f1e6' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'penguin', size: 0.7, y: 0.5, fill: 'p' })] },
  URB: { colours: { p: '#e6e6e6', s: '#3a3f4a', a: '#e8b84a' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'owl', size: 0.7, y: 0.5, fill: 'p' })] },
  BAS: { colours: { p: '#c47a3a', s: '#20242c', a: '#f4f1e6' }, layers: [R_('shape', { id: 'diamond', w: 1, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'hedgehog', size: 0.6, y: 0.5, fill: 'p' })] },
  JAK: { colours: { p: '#1a1a1a', s: '#e2b13c', a: '#a02a2a' }, layers: [R_('shape', { id: 'crest', w: 0.88, h: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'tiger', size: 0.7, y: 0.5, fill: 'p' })] },
  ROO: { colours: { p: '#9a8a7a', s: '#2a3a4a', a: '#f0c060' }, layers: [R_('shape', { id: 'hexagon', w: 1, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'armadillo', size: 0.6, y: 0.5, fill: 'p' })] },
  MID: { colours: { p: '#16161a', s: '#f29a2a', a: '#5ac8e8' }, layers: [R_('shape', { id: 'burst', w: 1, fill: 'a' }), R_('shape', { id: 'circle', w: 0.78, fill: 's' }), R_('art', { id: 'toucan', size: 0.6, y: 0.5, fill: 'p' })] },
  ARC: { colours: { p: '#f0a0b0', s: '#26204a', a: '#7af0e0' }, layers: [R_('shape', { id: 'rounded', w: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'pig', size: 0.7, y: 0.5, fill: 'p' })] },
  LAN: { colours: { p: '#f4f1e6', s: '#2a3a2a', a: '#f2c24a' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'sheep', size: 0.7, y: 0.5, fill: 'p' })] },
  RIV: { colours: { p: '#2a6a4a', s: '#e6d8b0', a: '#c8602a' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'duck', size: 0.7, y: 0.5, fill: 'p' })] },
  BAK: { colours: { p: '#3a3a3a', s: '#d8d2c4', a: '#d04a3a' }, layers: [R_('shape', { id: 'octagon', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'goat', size: 0.7, y: 0.5, fill: 'p' })] },
  BAL: { colours: { p: '#2a1a2a', s: '#e8c8a8', a: '#c04a8a' }, layers: [R_('shape', { id: 'crest', w: 0.88, h: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'ostrich', size: 0.7, y: 0.5, fill: 'p' })] },
  BLV: { colours: { p: '#6a4a2a', s: '#a8d8a0', a: '#1a2a1a' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'kiwi', size: 0.7, y: 0.5, fill: 'p' })] },
  ORC: { colours: { p: '#7a4a8a', s: '#e8e0a0', a: '#2a4a1a' }, layers: [R_('shape', { id: 'rounded', w: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'snail', size: 0.7, y: 0.5, fill: 'p' })] },
  CHR: { colours: { p: '#4aa8d8', s: '#1a2230', a: '#d8dce4' }, layers: [R_('shape', { id: 'diamond', w: 1, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'dolphin', size: 0.6, y: 0.5, fill: 'p' })] },
  GAS: { colours: { p: '#c8382a', s: '#16161a', a: '#f2b84a' }, layers: [R_('shape', { id: 'hexagon', w: 1, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'piranha', size: 0.6, y: 0.5, fill: 'p' })] },
  COB: { colours: { p: '#7a5a3a', s: '#c8c0b0', a: '#2a1a12' }, layers: [R_('shape', { id: 'shield', w: 0.86, h: 0.96, fill: 's', line: 0.03, lineFill: 'a' }), R_('art', { id: 'mammoth', size: 0.7, y: 0.5, fill: 'p' })] },
});
// a team's default mark by its code (a side not in the list: its mascot on a roundel, or its letter)
export function defaultLogo(code) {
  const d = DEFAULTS[code]; if (d) return JSON.parse(JSON.stringify(d));
  const tm = MARKED.find((x) => x.code === code); if (!tm) return null;
  return { colours: { p: '#e2b13c', s: '#1d2742', a: '#f4f1e6' }, layers: [R_('shape', { id: 'circle', w: 0.98, fill: 's', line: 0.025, lineFill: 'p' }), MASCOT_ART[tm.mascot] ? R_('art', { id: tm.mascot, size: 0.72, fill: 'p' }) : R_('text', { str: tm.name[0], font: 'graduate', size: 0.5, fill: 'p' })] };
}
// every team with a mark, by league (Grid Iron's, Kickball's): codes are kept apart across the leagues
export const MARKED = [...GRID.map((x) => ({ ...x, league: 'gridiron' })), ...KB_TEAMS.map((x) => ({ ...x, league: 'kickball' }))];
export const LOGOS = Object.fromEntries(MARKED.map((tm) => [tm.code, defaultLogo(tm.code)]));
// (a mark saved in the old settings (a letter, a graphic, a frame): read as layers)
function fromOld(o) {
  const layers = [], fr = { ring: ['ring', 1], box: ['square', 1], shield: ['shield', 1], bar: ['stripe', 1] }[o.frame];
  if (fr) layers.push(R_('shape', { id: fr[0], w: 0.98, fill: 's' }));
  if (o.art && MASCOT_ART[o.art]) layers.push(R_('art', { id: o.art, size: 0.7, x: 0.5 + (o.mx || 0) / 11, y: 0.5 + (o.my || 0) / 11, fill: 'p' }));
  if (o.letter) layers.push(R_('text', { str: o.letter, font: 'graduate', size: 0.45, x: 0.5 + (o.lx || 0) / 11, y: 0.5 + (o.ly || 0) / 11, fill: 'a' }));
  return { colours: { p: o.motifColour || '#e2b13c', s: o.frameColour || '#1d2742', a: o.letterColour || '#f4f1e6' }, layers };
}
export const logoSpec = (team) => { const s = LOGOS[team?.code] || defaultLogo(team?.code) || { colours: { p: '#e2b13c', s: '#1d2742', a: '#f4f1e6' }, layers: [R_('text', { str: team?.name?.[0] ?? '?', size: 0.5, fill: 'p' })] }; return s.layers ? s : fromOld(s); };
export const partColour = (spec, code) => { const k = FILLS[code - 1]; return FIXED[k] || spec.colours?.[k] || '#888888'; };
// how light a colour is (0 … 1): the TV turns a mark's colours into its greens by it
export const lightOf = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

// ---- drawn at a size ----
// GT-6b the mark on an n × n grid: each cell the colour code (1 … 5, FILLS) most of it is covered by, or 0. Drawn
// four times finer and each cell taken by what covers most of it: a line thinner than a cell may go, as on any
// screen. bare: only the mascots and words, no badge (the bug's six pixels)
const CACHE = new Map();
export function logoMask(spec, n, { bare = false } = {}) {
  spec = spec.layers ? spec : fromOld(spec);
  const key = `${n}:${bare ? 1 : 0}:${JSON.stringify(spec)}`; if (CACHE.has(key)) return CACHE.get(key);
  const ss = n <= 8 ? 6 : n <= 24 ? 4 : 3, G = n * ss, buf = new Uint8Array(G * G);
  let layers = spec.layers || []; if (bare) { const fg = layers.filter((L) => L.k !== 'shape'); if (fg.length) layers = fg; }
  for (const L of layers) {
    const S = layerShape(L), f = fillMask(S.polys, G), was = S.cut.length ? buf.slice() : null;
    if (L.line > 0) { const d = S.detail.length ? fillMask(S.detail, G) : null, all = d ? f.map((v, i) => v | d[i]) : f, g2 = grow(all, G, L.line * G), c = CODE[L.lineFill] || 5; for (let i = 0; i < g2.length; i++) if (g2[i]) buf[i] = c; }
    const c = CODE[L.fill] || 1; for (let i = 0; i < f.length; i++) if (f[i]) buf[i] = c;
    if (S.detail.length) { const d = fillMask(S.detail, G), c2 = CODE[L.detail] || 4; for (let i = 0; i < d.length; i++) if (d[i]) buf[i] = c2; }
    if (was) { const x = fillMask(S.cut, G); for (let i = 0; i < x.length; i++) if (x[i]) buf[i] = was[i]; }
  }
  const out = new Uint8Array(n * n), cnt = new Uint16Array(6);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { cnt.fill(0); for (let b = 0; b < ss; b++) for (let a = 0; a < ss; a++) cnt[buf[(y * ss + b) * G + x * ss + a]]++;
    let best = 0; for (let c = 1; c < 6; c++) if (cnt[c] > cnt[best] || (best === 0 && cnt[c] * 2.2 >= ss * ss && cnt[c] >= cnt[best] * 0.8)) best = c; out[y * n + x] = best; } // (an edge cell half covered goes to the mark: it holds its shape small)
  CACHE.set(key, out); if (CACHE.size > 400) CACHE.delete(CACHE.keys().next().value); return out;
}
// the old way in: (u, v) 0 … 11 across a team's mark → its colour code there (or 0), sampled from a finer drawing
const at = (team, u, v, bare) => { if (u < 0 || v < 0 || u >= 11 || v >= 11) return 0; const n = 44, m = logoMask(logoSpec(team), n, { bare }); return m[Math.floor((v * n) / 11) * n + Math.floor((u * n) / 11)]; };
export const logoAt = (team, u, v) => at(team, u, v, false), logoAtBare = (team, u, v) => at(team, u, v, true);
let MASKS = 0;
// a mark as an SVG, w pixels wide, in its own colours, as vectors (the gear: a jacket's chest, a wallet's face)
export function logoSvg(spec, w = 22) {
  spec = spec.layers ? spec : fromOld(spec); const col = (k) => FIXED[k] || spec.colours?.[k] || '#888', D = (polys) => pathOf(polys, w); let body = '';
  for (const L of spec.layers || []) { const S = layerShape(L); if (!S.polys.length) continue; let g = '';
    if (L.line > 0) g += `<path d="${D([...S.polys, ...S.detail])}" fill="${col(L.lineFill || 'k')}" stroke="${col(L.lineFill || 'k')}" stroke-width="${(L.line * 2 * w).toFixed(2)}" stroke-linejoin="round"/>`;
    g += `<path d="${D(S.polys)}" fill="${col(L.fill || 'p')}"/>`; if (S.detail.length) g += `<path d="${D(S.detail)}" fill="${col(L.detail || 'w')}"/>`;
    if (S.cut.length) { const m = `lgm${++MASKS}`; /* (an id of its own on the page: every mark's mask is its own) */ body += `<mask id="${m}"><rect width="${w}" height="${w}" fill="#fff"/><path d="${D(S.cut)}" fill="#000"/></mask><g mask="url(#${m})">${g}</g>`; } else body += g; }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}">${body}</svg>`;
}
