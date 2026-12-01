// FastCar on the Sports Book's TV: draws a show (sport/fastcar-broadcast.js) at any moment, in four colours at
// 160 × 120, through the 3D renderer in ui/pix3d.js. The world: grass and hills, the road with its kerbs (no lane lines),
// and start line, the pit lane and garages, walls, grandstands full of crowd, billboards and a bridge carrying the
// House's ads, trees, the starter's stand and its flags; the cars, open-wheelers in their liveries. Over it the
// broadcast's overlay: the status bar, the running order and the track map. Everything is a function of the moment.
import { W, E, S, K, TV_W as SW, TV_H as SH, textWidth, figure, place, snap } from '../pix.js';
import { camera, poly, line3, onScreen, painter, outline, checker, dots, toView, project, text3 } from '../pix3d.js';
import * as TR from '../../sport/track.js';
import { carsAt, orderAt, frame, shotAt, callAt, gapAt, lapOf, standings } from '../../sport/fastcar-broadcast.js';
import { OUT, PITTING, beatSecs } from '../../sport/fastcar.js';
import { DRIVERS } from '../../content/drivers.js';
import { commercial, anchors } from './packing.js';
import { ANIMALS } from '../../content/packers.js';
import { RNG } from '../../util.js';
import { t } from '../../text.js';

const FAR = 70; // nothing further than this is drawn
const MAP = { x: 113, y: 64, w: 47, h: 28 }; // (the track map's box, over the running order: see the overlay)
export const SHOW_MAP = false; // (the map from above: off for now, more of the picture shown instead; kept for later)
const wp = (p, lat, y = 0) => { const a = TR.at(p, lat); return [a.x, y, -a.z]; }; // (the track's z runs the other way to the world's)
const fwdOf = (h) => [Math.cos(h), 0, -Math.sin(h)], rightOf = (h) => [Math.sin(h), 0, Math.cos(h)];
const centred = (scr, str, y, c) => scr.text(str, Math.round((SW - textWidth(str)) / 2), y, c);
const wave = (sec, f, ph = 0) => Math.sin(sec * f + ph);
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- the world ----------
// The world round the track in use (track.js useTrack()), built once a track: the road's edges every half increment,
// the pit lane (on the left), the grandstands and bleachers (from, to: progress; side: −1 left, +1 right of the road;
// how big), the billboards (at p, each its ad), the bridge over the road, trees anywhere else, and the solid things a
// camera can be blocked by. sync() puts the track's world in place before anything is drawn or checked.
const STEP = 0.5, PIT_SIDE = -1, WORLDS = new Map();
let ROAD, PIT_IN, PIT_OUT, STANDS, BOARDS, BRIDGE, TREES, BLOCKERS, MAP_PT, LOCKED, built = null;
const inPit = (p) => { const q = TR.wrap(p); return q >= PIT_IN && q <= PIT_OUT; };
const inStand = (p, side) => STANDS.some((x) => x.side === side && TR.wrap(p - x.from) <= x.to - x.from);
// the scenery a track has, or one laid out from its shape: the main grandstand along the line on the left, a stand on
// the outside of each hard corner, boards at the ends of the straights, the bridge over the longest straight but the
// pit one
function sceneryOf(tr) {
  if (tr.stands) return { stands: tr.stands, boards: tr.boards, bridge: tr.bridge };
  const stands = [{ from: -14, to: 12, side: -1, h: 2.2, deep: 2.6, roof: true }], boards = [];
  let ad = 0;
  for (const x of TR.SECTIONS) {
    if (x.kind === 'hard' || (x.kind === 'soft' && x.turn >= 90)) { const side = x.dir === 'right' ? -1 : 1, from = x.from + 1, to = Math.min(x.to + 2, from + 8); if (!(side === PIT_SIDE && TR.wrap(from - TR.PIT.from) < TR.PIT.to - TR.PIT.from + 3)) stands.push({ from, to, side, h: 1.1 + (x.i % 3) * 0.15, deep: 1.5 }); }
    if (x.kind === 'straight' && x.len >= 6 && x.id !== 'front') boards.push({ p: x.to - 2.5, side: 1, ad: ad++ % 10 });
  }
  const straights = TR.SECTIONS.filter((x) => x.kind === 'straight' && x.len >= 8 && !(TR.PIT.from >= x.from && TR.PIT.from < x.to) && x.id !== 'home' && x.id !== 'front').sort((a2, b2) => b2.len - a2.len);
  const bridge = straights[0] ? { p: straights[0].from + Math.round(straights[0].len / 2), ad: 10 } : null;
  return { stands, boards, bridge };
}
// stands on one side of the road that meet or nearly meet are one stand, running on round the bend between them
function joinStands(stands) {
  const out = [];
  for (const side of [-1, 1]) {
    const runs = stands.filter((x) => x.side === side).map((x) => ({ ...x })).sort((a, b) => a.from - b.from);
    for (const x of runs) { const last = out.at(-1); if (last && last.side === side && x.from <= last.to + 3) { last.to = Math.max(last.to, x.to); last.h = Math.max(last.h, x.h); last.deep = Math.max(last.deep, x.deep); last.roof ||= x.roof; } else out.push(x); }
    // (round past the line: the last run meets the first)
    const mine = out.filter((x) => x.side === side); if (mine.length > 1 && mine.at(-1).to + 3 >= mine[0].from + TR.LAP) { mine.at(-1).to = Math.max(mine.at(-1).to, mine[0].to + TR.LAP); out.splice(out.indexOf(mine[0]), 1); }
  }
  return out;
}
function sync() {
  if (built === TR.TRACK) return; built = TR.TRACK;
  let w = WORLDS.get(TR.TRACK.id);
  if (!w) {
    const road = Array.from({ length: TR.LAP / STEP }, (_, k) => { const p = k * STEP, [r, l] = TR.edges(p); return { p, r, l, sec: TR.sectionAt(p) }; });
    const sc = sceneryOf(TR.TRACK); sc.stands = joinStands(sc.stands);
    w = { ROAD: road, PIT_IN: TR.PIT.from - 1.5, PIT_OUT: TR.PIT.to + 1.5, STANDS: sc.stands, BOARDS: sc.boards, BRIDGE: sc.bridge, LOCKED: new Map() };
    WORLDS.set(TR.TRACK.id, w);
    ({ ROAD, PIT_IN, PIT_OUT, STANDS, BOARDS, BRIDGE, LOCKED } = w);
    w.LAKE = lakeOf(); LAKE = w.LAKE; w.TREES = trees(); w.BLOCKERS = blockers();
    const B = TR.BOUNDS, k = Math.min((MAP.w - 6) / (B.x1 - B.x0), (MAP.h - 6) / (B.z1 - B.z0)), ox = (MAP.w - 6 - (B.x1 - B.x0) * k) / 2, oy = (MAP.h - 6 - (B.z1 - B.z0) * k) / 2;
    w.MAP_PT = (x, z) => [Math.round(MAP.x + 3 + ox + (x - B.x0) * k), Math.round(MAP.y + MAP.h - 3 - oy - (z - B.z0) * k)];
  }
  ({ ROAD, PIT_IN, PIT_OUT, STANDS, BOARDS, BRIDGE, TREES, BLOCKERS, MAP_PT, LOCKED, LAKE } = w);
}
const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * k, p[2] - a[2] - dz * k); };
let CAM_VIEWS = [];
const wrapH = (p, side) => TR.at(p).h + (side > 0 ? 0 : Math.PI); // (which way the road is from it)
function trees() {
  const out = [], rng = new RNG(4711);
  // (every camera's lines of sight to its stretch, and the pan cameras' to theirs)
  CAM_VIEWS = TR.CAMERAS.flatMap((cm) => { const [cp, lat] = TR.camSpot(cm), at = wp(cp, lat), [a, b] = cm.cover, len = TR.wrap(b - a) || TR.LAP, got = [[at, at]]; for (let k = 0; k <= len; k += 1.5) got.push([at, wp(a + k, 0)]); return got; });
  for (let p = 0; p < TR.LAP; p += 1.7) for (const side of [-1, 1]) {
    if (rng.chance(0.45) || inStand(p, side) || (side === PIT_SIDE && inPit(p))) continue;
    const [r, l] = TR.edges(p), off = (side > 0 ? r : l) + side * (3 + rng.next() * 6), pt = wp(p, off);
    // (not on the road elsewhere on the lap)
    if (ROAD.some((q) => Math.hypot(...[0, 2].map((k) => wp(q.p, 0)[k] - pt[k])) < 3.2)) continue;
    if (CAM_VIEWS.some(([a, b]) => segDist(pt, a, b) < 1.1)) continue; // (none between a camera and its stretch of track)
    if (LAKE && Math.hypot(pt[0] - LAKE[0], pt[2] - LAKE[1]) < LAKE[2] + 1) continue; // (nor in the lake)
    out.push({ pt, r: 0.35 + rng.next() * 0.35, tall: 0.6 + rng.next() * 0.6, h: wrapH(p, side), seed: rng.next() });
  }
  return out;
}

// The solid things a camera can be blocked by, as boxes (o: a corner, along and across: unit directions, len and wid:
// sizes, y0 … y1): stands, billboards, the bridge, the garages, the starter's stand. For checking the cameras' lines
// of sight (tests/fastcar.mjs).
function blockers() {
  const out = [], add = (o, along, across, len, wid, y0, y1) => out.push({ o, along, across, len, wid, y0, y1 });
  for (const st of STANDS) for (let p = st.from; p < st.to; p += 1) { const [r, l] = TR.edges(p), h = TR.at(p).h; add(wp(p, (st.side > 0 ? r : l) + st.side * 1.1), fwdOf(h), rightOf(h).map((v) => v * st.side), 1.02, st.deep, 0, st.h + (st.roof ? 0.8 : 0)); }
  for (const bd of BOARDS) { const [r, l] = TR.edges(bd.p), h = TR.at(bd.p).h; add(wp(bd.p - 1.3, (bd.side > 0 ? r : l) + bd.side * 0.9), fwdOf(h), rightOf(h), 2.6, 0.05, 0.4, 0.95); }
  if (BRIDGE) { const [r, l] = TR.edges(BRIDGE.p), h = TR.at(BRIDGE.p).h; add(wp(BRIDGE.p, l - 0.8), rightOf(h), fwdOf(h), r - l + 1.6, 0.1, 1.25, 1.65); }
  for (let p = TR.PIT.from - 1; p < TR.PIT.to + 1; p += 1.5) { const [, l] = TR.edges(p), h = TR.at(p).h; add(wp(p, l - 1.4), fwdOf(h), rightOf(h).map((v) => -v), 1.4, 0.9, 0, 0.6); }
  { const [, l] = TR.edges(0), h = TR.at(0).h; add(wp(-0.3, l - 0.75), fwdOf(h), rightOf(h), 0.6, 0.6, 0, 1.3); }
  return out;
}
// whether the straight line from a to b passes clear of every blocker
export function sightClear(a, b) {
  sync();
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(len / 0.08));
  for (let k = 1; k < n; k++) {
    const t2 = k / n, x = a[0] + (b[0] - a[0]) * t2, y = a[1] + (b[1] - a[1]) * t2, z = a[2] + (b[2] - a[2]) * t2;
    for (const q of BLOCKERS) { if (y < q.y0 || y > q.y1) continue; const dx = x - q.o[0], dz = z - q.o[2], u = dx * q.along[0] + dz * q.along[2], w = dx * q.across[0] + dz * q.across[2]; if (u >= 0 && u <= q.len && w >= 0 && w <= q.wid) return false; }
  }
  return true;
}
export const camAt = (cam) => { sync(); const [cp, lat] = TR.camSpot(cam); return wp(cp, lat, cam.y); };
export const blockersNow = () => { sync(); return BLOCKERS; };
export { wp };


// ---------- the tracks' looks ----------
// Each track has its own look: Paradise, the casino's own resort (hotel towers crowned like the House's kings, palms);
// Sunset, a low sun on the horizon over the mesas, palms and cactus; Neon, a city all round, towers lit window by
// window and signs, blocks of buildings along the streets; Lakeside, a lake in the infield, pines; Canyon, red rock
// walls and mesas, boulders and cactus. horizon(): one column of the skyline at bearing a; plant: what grows (or
// stands) beside the road.
const tower = (scr, x, top, h, lit, col = K) => { for (let y = Math.max(0, top - h); y < top; y++) scr.px[y * SW + x] = lit && (y % 3 === 1) && ((x + y) % 2 === 0) ? W : col; };
const THEMES = {
  paradise: { ridge: 0.6, ridgeCol: S, plant: 'palm', sign: 'PARADISE',
    horizon(scr, x, a, top) { // (the resort: towers crowned with three points, a dome or two)
      if (a < -0.3 || a > 2.4) return; const tw = Math.floor(a * 26), w = hash(tw); if (w < 0.25) return;
      const h = 8 + Math.round(hash(tw + 3) * 16), xi = Math.floor(a * 26 * 6) % 6; tower(scr, x, top, h, true);
      if (w > 0.7 && (xi === 1 || xi === 3 || xi === 5)) for (let y = top - h - 3; y < top - h; y++) if (y >= 0) scr.px[y * SW + x] = E; // (the crown's points)
      if (w > 0.45 && w <= 0.7 && xi >= 2 && xi <= 3) for (let y = top - h - 2; y < top - h; y++) if (y >= 0) scr.px[y * SW + x] = S; } },
  sunset: { ridge: 0.7, ridgeCol: S, plant: 'cactus', sign: 'SUNSET',
    horizon(scr, x, a, top, hz, F) { // (a low sun, banded, over flat-topped mesas)
      const d = a - 2.2, r = 0.16; if (Math.abs(d) < r) { const hh = Math.round(F * Math.sqrt(r * r - d * d) * 0.9); for (let y = Math.max(0, top - hh); y < top; y++) scr.px[y * SW + x] = (top - y) % 4 === 1 ? W : E; }
      const m = Math.floor(a * 5), mh = hash(m + 40) > 0.55 ? 4 + Math.round(hash(m) * 5) : 0; for (let y = Math.max(0, top - mh); y < top; y++) scr.px[y * SW + x] = S; } },
  neon: { ridge: 0, ridgeCol: S, plant: 'block', sign: 'NEON',
    horizon(scr, x, a, top) { // (towers all round, lit, a sign on some)
      const tw = Math.floor(a * 30), w = hash(tw + 7), h = 10 + Math.round(hash(tw + 11) * 26); if (w < 0.15) return; tower(scr, x, top, h, true);
      if (w > 0.8) for (let y = top - h + 2; y < top - h + 5; y++) if (y >= 0) scr.px[y * SW + x] = (x + y) % 2 ? W : E; } },
  lakeside: { ridge: 1.1, ridgeCol: S, plant: 'pine', sign: 'LAKESIDE', lake: true,
    horizon(scr, x, a, top) { const j = Math.floor(a * 60), hh = 2 + ((j * 7) % 5); for (let y = Math.max(0, top - hh); y < top; y++) if (Math.abs((x % 4) - 2) * 2 <= top - y + 1) scr.px[y * SW + x] = K; } }, // (pines along the ridge)
  canyon: { ridge: 2.4, ridgeCol: S, plant: 'rock', sign: 'CANYON',
    horizon(scr, x, a, top) { const m = Math.floor(a * 8), mh = hash(m + 5) > 0.4 ? 6 + Math.round(hash(m + 1) * 10) : 0; for (let y = Math.max(0, top - mh); y < top; y++) scr.px[y * SW + x] = (y % 5 === 0) ? K : S; } }, // (red rock: banded mesas over the canyon rim)
};
const THEME = () => THEMES[TR.TRACK.id] || THEMES.paradise;
// the lake, for a track that has one: the widest open stretch of the infield, as [x, z, radius] on the ground
let LAKE = null;
function lakeOf() {
  if (!THEME().lake) return null;
  const B = TR.BOUNDS, inside = (x, z) => { let w = 0; for (let i = 0; i < TR.CENTRE.length; i += 4) { const a = TR.CENTRE[i], b = TR.CENTRE[(i + 4) % TR.CENTRE.length]; if ((a.z <= z) !== (b.z <= z) && x < a.x + ((z - a.z) * (b.x - a.x)) / (b.z - a.z)) w++; } return w % 2 === 1; };
  let best = null;
  for (let x = B.x0; x <= B.x1; x += 1) for (let z = B.z0; z <= B.z1; z += 1) { if (!inside(x, z)) continue; let d = Infinity; for (const q of TR.CENTRE) d = Math.min(d, Math.hypot(q.x - x, q.z - z)); if (!best || d > best[2]) best = [x, z, d]; }
  return best ? [best[0], -best[1], Math.max(0, best[2] - 4)] : null; // (the world's z runs the other way)
}

// the sky, the grass (a world-anchored check so the ground moves under the camera), the lake if there is one, and the
// horizon
function backdrop(scr, c, sec) {
  const { F, cx, cy, at } = c, far = [at[0] + c.f[0] * 1000, at[1], at[2] + c.f[2] * 1000], hz = project(c, toView(c, far))[1];
  for (let y = 0; y < SH; y++) {
    const row = y * SW;
    for (let x = 0; x < SW; x++) {
      const dx = (x + 0.5 - cx) / F, dy = -(y + 0.5 - cy) / F;
      const d1 = c.f[1] + c.r[1] * dx + c.u[1] * dy;
      if (d1 >= -1e-4) { scr.px[row + x] = W; continue; }
      const k = -at[1] / d1; if (k > FAR) { scr.px[row + x] = E; continue; }
      const gx = at[0] + k * (c.f[0] + c.r[0] * dx + c.u[0] * dy), gz = at[2] + k * (c.f[2] + c.r[2] * dx + c.u[2] * dy);
      if (LAKE && Math.hypot(gx - LAKE[0], gz - LAKE[1]) < LAKE[2]) { scr.px[row + x] = y % 5 === 0 && (x + Math.floor(gx * 3 + sec * 2)) % 6 === 0 ? W : (x + y) % 3 ? S : E; continue; } // (the lake: dark water, glints moving on it)
      const tile = (Math.floor(gx / 2) + Math.floor(gz / 2)) & 1;
      scr.px[row + x] = tile && k < 26 && (x + y * 2) % 4 === 0 ? S : E;
    }
  }
  // the horizon, by compass bearing, in the track's own look (THEMES)
  const th = THEME();
  for (let x = 0; x < SW; x++) {
    const dx = (x + 0.5 - cx) / F, bx = c.f[0] + c.r[0] * dx, bz = c.f[2] + c.r[2] * dx, a = Math.atan2(bz, bx);
    const rise = th.ridge * (0.035 + 0.022 * Math.sin(a * 3) + 0.014 * Math.sin(a * 7 + 1)), top = Math.round(hz - F * rise);
    for (let y = Math.max(0, top); y < Math.min(SH, Math.round(hz)); y++) scr.px[y * SW + x] = th.ridgeCol;
    th.horizon(scr, x, a, top, hz, F, sec);
  }
  // a cloud or two drifting
  for (let i = 0; i < 3; i++) { const bx = ((i * 70 + sec * 2) % 220) - 30, by = 8 + i * 9; if (by < hz - 10) for (const [ox, oy, rx] of [[0, 0, 9], [8, -2, 6], [-8, 1, 5]]) scr.ellipse(Math.round(bx + ox), by + oy, rx, 2, E); }
}

// the flat things on the ground: the road, the pit lane, kerbs, lines, the start line
function flats(pp, scr, c) {
  for (let k = 0; k < ROAD.length; k++) {
    const a = ROAD[k], b = ROAD[(k + 1) % ROAD.length], mid = toView(c, wp(a.p + STEP / 2, 0));
    if (mid[2] < -6 || mid[2] > FAR || Math.abs(mid[0]) > mid[2] * 1.4 + 6) continue;
    const z = mid[2];
    pp.add(z + 0.2, () => poly(scr, c, [wp(a.p, a.r), wp(b.p, b.r), wp(b.p, b.l), wp(a.p, a.l)], S));
    if (inPit(a.p)) pp.add(z + 0.15, () => poly(scr, c, [wp(a.p, a.l - 0.1), wp(b.p, b.l - 0.1), wp(b.p, b.l - 1.1), wp(a.p, a.l - 1.1)], K));
    if (z < 26) pp.add(z, () => {
      // the edges, and kerbs on the corners (in blocks); no lane lines
      const kerb = a.sec.kind !== 'straight';
      for (const [e0, e1, side] of [[a.r, b.r, 1], [a.l, b.l, -1]]) {
        if (kerb) poly(scr, c, [wp(a.p, e0), wp(b.p, e1), wp(b.p, e1 + side * 0.18), wp(a.p, e0 + side * 0.18)], k & 1 ? W : K);
        else line3(scr, c, wp(a.p, e0 - side * 0.04, 0.001), wp(b.p, e1 - side * 0.04, 0.001), W);
      }
    });
  }
  // the start/finish line: a chequered strip across
  const z0 = toView(c, wp(0, 0))[2];
  if (z0 > -2 && z0 < FAR) pp.add(z0 - 0.1, () => { const [r, l] = TR.edges(0), n = 10; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const la = r + ((l - r) * i) / n, lb = r + ((l - r) * (i + 1)) / n, pa = -0.15 + j * 0.15; poly(scr, c, [wp(pa, la, 0.002), wp(pa + 0.15, la, 0.002), wp(pa + 0.15, lb, 0.002), wp(pa, lb, 0.002)], (i + j) & 1 ? K : W); } });
}

// a box in the world: corners from a base point, along (unit) and across (unit), sizes; faces facing away left out
function box(scr, c, o, along, across, len, wid, y0, y1, cols, mark = null) {
  const P = (a, b, y) => [o[0] + along[0] * a + across[0] * b, y, o[2] + along[2] * a + across[2] * b];
  const v = [P(0, 0, y0), P(len, 0, y0), P(len, wid, y0), P(0, wid, y0), P(0, 0, y1), P(len, 0, y1), P(len, wid, y1), P(0, wid, y1)];
  const faces = [[[4, 5, 6, 7], [0, 1, 0], cols.top], [[0, 1, 5, 4], [-across[0], 0, -across[2]], cols.side], [[2, 3, 7, 6], [across[0], 0, across[2]], cols.side], [[1, 2, 6, 5], [along[0], 0, along[2]], cols.end ?? cols.side], [[3, 0, 4, 7], [-along[0], 0, -along[2]], cols.end ?? cols.side]];
  let bb = null;
  for (const [ix, nrm, col] of faces) {
    if (col == null) continue;
    const m = ix.map((i) => v[i]), cxp = m.reduce((s, p) => s + p[0], 0) / 4, cyp = m.reduce((s, p) => s + p[1], 0) / 4, czp = m.reduce((s, p) => s + p[2], 0) / 4;
    if ((c.at[0] - cxp) * nrm[0] + (c.at[1] - cyp) * nrm[1] + (c.at[2] - czp) * nrm[2] <= 0) continue;
    const r = poly(scr, c, m, col, mark); if (r) bb = bb ? [Math.min(bb[0], r[0]), Math.min(bb[1], r[1]), Math.max(bb[2], r[2]), Math.max(bb[3], r[3])] : r;
  }
  return bb;
}

// the things standing up: walls, stands, boards, the bridge, garages, trees, the starter's stand
function scenery(pp, scr, c, sec, hype, flag) {
  const seen = (pt, pad = 4) => { const v = toView(c, pt); return v[2] > -pad && v[2] < FAR && Math.abs(v[0]) < v[2] * 1.4 + pad ? v[2] : null; };
  // walls: low, both sides, but for the pit lane's opening (a pit wall there instead)
  for (let k = 0; k < ROAD.length; k += 2) {
    const a = ROAD[k], b = ROAD[(k + 2) % ROAD.length];
    for (const side of [1, -1]) {
      const pit = side === PIT_SIDE && inPit(a.p), off = pit ? -0.08 : side * 0.55, la = (side > 0 ? a.r : a.l) + off, lb = (side > 0 ? b.r : b.l) + off;
      const z = seen(wp(a.p + 0.5, la)); if (z == null) continue;
      const hgt = pit ? 0.12 : 0.22;
      pp.add(z, () => { poly(scr, c, [wp(a.p, la, 0), wp(b.p, lb, 0), wp(b.p, lb, hgt), wp(a.p, la, hgt)], pit ? W : E); line3(scr, c, wp(a.p, la, hgt), wp(b.p, lb, hgt), W); });
    }
  }
  // the stands: stepped banks of crowd facing the road, laid along the track's curve in strips so a stand runs on
  // unbroken round a bend (the crowd a speckle of heads, up on their feet when it is loud)
  for (const st of STANDS) for (let p = st.from; p < st.to - 1e-6; p += STAND_STEP) {
    const q = Math.min(st.to, p + STAND_STEP), [r, l] = TR.edges(p), [r2, l2] = TR.edges(q), e0 = (st.side > 0 ? r : l) + st.side * 1.1, e1 = (st.side > 0 ? r2 : l2) + st.side * 1.1;
    const z = seen(wp(p + STAND_STEP / 2, e0 + st.side * st.deep / 2)); if (z == null) continue;
    pp.add(z + st.deep / 2, () => {
      const rows = 4;
      for (let i = rows - 1; i >= 0; i--) {
        const a0 = e0 + st.side * (st.deep * i) / rows, a1 = e0 + st.side * (st.deep * (i + 1)) / rows, b0 = e1 + st.side * (st.deep * i) / rows, b1 = e1 + st.side * (st.deep * (i + 1)) / rows, y1 = (st.h * (i + 1)) / rows;
        if (c.at[1] > y1) poly(scr, c, [wp(p, a0, y1), wp(q, b0, y1), wp(q, b1, y1), wp(p, a1, y1)], S); // (the step's top, where the crowd stands)
        poly(scr, c, [wp(p, a0, 0), wp(q, b0, 0), wp(q, b0, y1), wp(p, a0, y1)], K); // (the riser; the rows nearer the road drawn over the ones behind)
        crowd(scr, c, p, q, a0, a1, b0, b1, y1, Math.round(p * 4) * 31 + i, sec, hype);
      }
      if (st.roof) poly(scr, c, [wp(p, e0 + st.side * st.deep * 0.2, st.h + 0.8), wp(q, e1 + st.side * st.deep * 0.2, st.h + 0.8), wp(q, e1 + st.side * st.deep * 1.05, st.h + 0.8), wp(p, e0 + st.side * st.deep * 1.05, st.h + 0.8)], K);
    });
  }
  // the track's name, high over the main grandstand on the straight to the line
  { const p0 = -7, [, l] = TR.edges(p0), lat = l - 2.2, z = seen(wp(p0, lat)); if (z != null) pp.add(z + 2, () => {
    const a = wp(p0 - 4.5, lat), b = wp(p0 + 4.5, lat), y0 = 3.2, y1 = 4.4, bb = poly(scr, c, [[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]]], K);
    for (const q of [p0 - 3.5, p0 + 3.5]) line3(scr, c, wp(q, lat, 0), wp(q, lat, y0), K);
    if (bb) { line3(scr, c, [a[0], y1, a[2]], [b[0], y1, b[2]], W); paintWord(scr, c, wp(p0, lat, (y0 + y1) / 2), rightOf(TR.at(p0).h), 9, y1 - y0, THEME().sign, W, bb); }
  }); }
  // billboards on posts: the House's advertisers
  for (const bd of BOARDS) {
    const [r, l] = TR.edges(bd.p), lat = (bd.side > 0 ? r : l) + bd.side * 0.9, z = seen(wp(bd.p, lat)); if (z == null) continue;
    pp.add(z, () => {
      const a = wp(bd.p - 1.3, lat), b = wp(bd.p + 1.3, lat);
      line3(scr, c, wp(bd.p - 1.1, lat, 0), wp(bd.p - 1.1, lat, 0.4), K); line3(scr, c, wp(bd.p + 1.1, lat, 0), wp(bd.p + 1.1, lat, 0.4), K);
      const bb = poly(scr, c, [[a[0], 0.4, a[2]], [b[0], 0.4, b[2]], [b[0], 0.95, b[2]], [a[0], 0.95, a[2]]], adStyle(bd.ad).bg);
      if (bb) boardText(scr, c, wp(bd.p, lat, 0.675), rightOf(TR.at(bd.p).h).map((v) => -v * bd.side), 2.6, 0.55, bd.ad, bb);
    });
  }
  // the bridge over the back straight
  if (BRIDGE) { const [r, l] = TR.edges(BRIDGE.p), z = seen(wp(BRIDGE.p, 0)); if (z != null) pp.add(z, () => {
    for (const lat of [r + 0.5, l - 0.5]) { const o = wp(BRIDGE.p - 0.3, lat); box(scr, c, o, fwdOf(TR.at(BRIDGE.p).h), rightOf(TR.at(BRIDGE.p).h), 0.6, 0.3, 0, 1.6, { top: E, side: S }); }
    const a = wp(BRIDGE.p, r + 0.8), b = wp(BRIDGE.p, l - 0.8), bb = poly(scr, c, [[a[0], 1.25, a[2]], [b[0], 1.25, b[2]], [b[0], 1.65, b[2]], [a[0], 1.65, a[2]]], adStyle(BRIDGE.ad).bg);
    if (bb) boardText(scr, c, wp(BRIDGE.p, 0, 1.45), fwdOf(TR.at(BRIDGE.p).h).map((v) => -v), r - l + 1.6, 0.4, BRIDGE.ad, bb);
    line3(scr, c, [a[0], 1.25, a[2]], [b[0], 1.25, b[2]], K);
  }); }
  // the garages behind the pit lane, doors open
  for (let p = TR.PIT.from - 1; p < TR.PIT.to + 1; p += 1.5) {
    const [, l] = TR.edges(p), z = seen(wp(p, l - 1.6)); if (z == null) continue;
    pp.add(z + 0.5, () => {
      const o = wp(p, l - 1.4), h = TR.at(p).h, f = fwdOf(h), out = rightOf(h).map((v) => -v); box(scr, c, o, f, out, 1.4, 0.9, 0, 0.6, { top: W, side: S, end: S });
      // the open door on the face to the pit lane (seen only from that side)
      if ((c.at[0] - o[0]) * -out[0] + (c.at[2] - o[2]) * -out[2] > 0) { const q = (a, y) => [o[0] + f[0] * a - out[0] * 0.01, y, o[2] + f[2] * a - out[2] * 0.01]; poly(scr, c, [q(0.25, 0), q(1.15, 0), q(1.15, 0.45), q(0.25, 0.45)], K); }
    });
  }
  // what stands beside the road: trees of the track's kind, or the city's blocks
  const plant = THEME().plant;
  for (const tr of TREES) {
    const v = toView(c, tr.pt); if (v[2] < 0.3 || v[2] > FAR || Math.abs(v[0]) > v[2] * 1.4 + 2) continue;
    pp.add(v[2], () => drawPlant(scr, c, plant, tr, v[2]));
  }
  // the starter's stand over the line, and its flag
  { const [, l] = TR.edges(0), lat = l - 0.75, z = seen(wp(0, lat)); if (z != null) pp.add(z - 0.05, () => {
    const h = TR.at(0).h, o = wp(-0.3, lat); box(scr, c, o, fwdOf(h), rightOf(h), 0.6, 0.6, 0, 1.3, { top: W, side: K });
    if (!flag) return;
    const pole = onScreen(c, wp(0, lat + 0.5, 1.3)), tip = onScreen(c, wp(0, lat + 0.5, 1.9)); if (!pole || !tip) return;
    const s = Math.max(2, Math.round((c.F * 0.32) / tip[2])), fx = Math.round(tip[0]), fy = Math.round(tip[1]);
    scr.line(pole[0], pole[1], tip[0], tip[1], K, 1);
    for (let y = 0; y < s; y++) for (let x = 0; x < s * 1.5; x++) { const yy = fy + y + Math.round(wave(sec * 1.0 + x * 0.6, 9) * s * 0.12); const col = flag === 'green' ? E : flag === 'white' ? W : flag === 'caution' ? ((x + y) % 4 < 2 ? W : E) : ((Math.floor(x / Math.max(1, s / 3)) + Math.floor(y / Math.max(1, s / 3))) & 1 ? K : W); scr.set(fx + x, yy, col); }
  }); }
}
// One of the things beside the road, by the track's look
function drawPlant(scr, c, kind, tr, z) {
  if (kind === 'block') { // (a city block: a tower, lit window by window, a sign along its top now and then)
    const f = [Math.cos(tr.h), 0, -Math.sin(tr.h)], r2 = [Math.sin(tr.h), 0, Math.cos(tr.h)], hgt = 1.6 + tr.seed * 3.2, w = 1.4 + tr.r;
    const o = [tr.pt[0] - f[0] * w / 2, 0, tr.pt[2] - f[2] * w / 2], lit = (x, y) => ((x % 3 === 1 && y % 3 === 1) ? ((x * 7 + y * 3) % 5 ? W : E) : K);
    box(scr, c, o, f, r2, w, w, 0, hgt, { top: S, side: lit, end: lit });
    if (tr.seed > 0.6) { const a = onScreen(c, [tr.pt[0], hgt + 0.25, tr.pt[2]]); if (a) { const ww = Math.max(2, Math.round((c.F * w * 0.8) / a[2])), hh = Math.max(1, Math.round((c.F * 0.2) / a[2])); scr.rect(Math.round(a[0] - ww / 2), Math.round(a[1] - hh), ww, hh, (Math.floor(tr.seed * 99) % 2) ? W : E); } }
    return;
  }
  const base = onScreen(c, tr.pt), top = onScreen(c, [tr.pt[0], tr.tall + tr.r, tr.pt[2]]); if (!base || !top) return;
  const rr = Math.max(1, Math.round((c.F * tr.r) / z)), bx = Math.round(base[0]), tx = Math.round(top[0]), ty = Math.round(top[1]);
  if (kind === 'palm') { // (a curved trunk, fronds drooping from the top)
    const lean = Math.round(rr * (tr.seed - 0.5)); scr.line(bx, base[1], tx + lean, ty, K, Math.max(1, Math.round(rr / 3)));
    for (const [dx, dy] of [[-1, 0.6], [1, 0.6], [-0.7, 0.2], [0.7, 0.2], [0, -0.3]]) scr.line(tx + lean, ty, tx + lean + Math.round(dx * rr * 1.6), ty + Math.round(dy * rr * 1.2), S, Math.max(1, Math.round(rr / 3)));
    return;
  }
  if (kind === 'pine') { // (a dark cone on a short trunk)
    for (let y = 0; y <= rr * 3; y++) { const w = Math.round((y / (rr * 3)) * rr * 1.2); scr.rect(tx - w, ty - rr + y, w * 2 + 1, 1, y === rr * 3 ? K : S); } scr.line(bx, base[1], bx, ty + rr * 2, K, 1); return;
  }
  if (kind === 'cactus') { // (a saguaro: a column and two arms)
    const t = Math.max(1, Math.round(rr / 2)); scr.line(bx, base[1], tx, ty, S, t); scr.line(tx - rr, ty + rr * 2, tx - rr, ty + rr, S, t); scr.line(tx - rr, ty + rr * 2, tx, ty + rr * 2, S, t); scr.line(tx + rr, ty + rr * 3, tx + rr, ty + rr * 2, S, t); scr.line(tx + rr, ty + rr * 3, tx, ty + rr * 3, S, t); return;
  }
  if (kind === 'rock') { scr.disc(bx, Math.round(base[1] - rr * 0.6), rr + 1, K); scr.disc(bx, Math.round(base[1] - rr * 0.6), rr, S); if (rr > 2) scr.rect(bx - rr + 1, Math.round(base[1] - rr), rr, 1, E); return; } // (a boulder)
  scr.line(base[0], base[1], base[0], top[1] + rr, K, Math.max(1, Math.round(rr / 3))); scr.disc(tx, Math.round(top[1] + rr * 0.6), rr + 1, K); scr.disc(tx, Math.round(top[1] + rr * 0.6), rr, S); if (rr > 2) scr.disc(Math.round(top[0] - rr / 3), Math.round(top[1] + rr * 0.3), Math.max(1, rr >> 1), E);
}
// A board's ad, painted on its face in the world: the name across it, read from the front (the face's normal, n, points
// out of the front), seen in perspective with the board; from behind, nothing; too far to read, a stripe.
// Each advertiser's board its own: a ground colour, the name in a colour that stands out on it, and some of them a
// band top and bottom, stripes at the ends, a light panel behind the name, or a mark beside it (a diamond, a ring, a
// star). All painted on the board's face in the world, seen in perspective with it.
const AD_STYLES = [
  { bg: W, ink: K, stripes: S }, { bg: K, ink: W, band: E }, { bg: S, ink: W, mark: 'diamond', markCol: W }, { bg: E, ink: K, stripes: K },
  { bg: K, ink: E, mark: 'ring', markCol: W }, { bg: S, ink: K, panel: W }, { bg: E, ink: W, mark: 'star', markCol: K, band: S }, { bg: W, ink: S, band: K },
  { bg: K, ink: W, mark: 'star', markCol: E }, { bg: S, ink: E, stripes: K }, { bg: K, ink: W, panel: S, band: E },
];
const adStyle = (ad) => AD_STYLES[((ad % AD_STYLES.length) + AD_STYLES.length) % AD_STYLES.length];
const facing = (c, pt, n) => (c.at[0] - pt[0]) * n[0] + (c.at[2] - pt[2]) * n[2] > 0; // (whether a face, normal n, is towards the camera)
function boardText(scr, c, center, n, len, hgt, ad, bb) {
  if (!facing(c, center, n)) return;
  const st = adStyle(ad), u = [n[2], 0, -n[0]], at = (x, y, k = 1) => [center[0] + u[0] * x * len + n[0] * 0.006 * k, center[1] + y * hgt, center[2] + u[2] * x * len + n[2] * 0.006 * k];
  const quad = (x0, y0, x1, y1, col, k = 1) => poly(scr, c, [at(x0, y0, k), at(x1, y0, k), at(x1, y1, k), at(x0, y1, k)], col);
  let cx = 0, w = 1, h = 1;
  if (st.band) { quad(-0.5, 0.34, 0.5, 0.5, st.band); quad(-0.5, -0.5, 0.5, -0.34, st.band); h = 0.66; }
  if (st.stripes) { for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = e * (0.5 - i * 0.05); poly(scr, c, [at(x0, -0.5), at(x0 - e * 0.025, -0.5), at(x0 - e * 0.025 - e * 0.04, 0.5), at(x0 - e * 0.04, 0.5)], st.stripes); } w = 0.66; }
  if (st.panel) { quad(-0.34, -0.3, 0.34, 0.3, st.panel); w = 0.64; h = 0.56; }
  if (st.mark) { // (the mark at the left end, the name moved over for it)
    const mx = -0.5 + (hgt * 0.4) / len, r = hgt * 0.3, ring = (k, rad) => Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * rad(i), Math.sin(a) * rad(i)]; });
    const pts = st.mark === 'diamond' ? [[0, -r], [r * 0.7, 0], [0, r], [-r * 0.7, 0]] : st.mark === 'star' ? ring(10, (i) => (i % 2 ? r * 0.45 : r)) : ring(10, () => r);
    poly(scr, c, pts.map(([x, y]) => at(mx + x / len, -y / hgt)), st.markCol);
    if (st.mark === 'ring') poly(scr, c, ring(10, () => r * 0.5).map(([x, y]) => at(mx + x / len, -y / hgt, 2)), st.bg);
    cx = (hgt * 0.4) / len; w = 1 - cx * 2.2;
  }
  paintWord(scr, c, at(cx, 0, 2), n, len * w, hgt * h, t(`tv.ad.${ad}.head`).toUpperCase(), st.ink, bb);
}
function paintWord(scr, c, center, n, len, hgt, word, col, bb) {
  if (!facing(c, center, n)) return;
  const cell = Math.min((len * 0.88) / (word.length * 4 - 1), (hgt * 0.6) / 5), u = [n[2], 0, -n[0]];
  if (!text3(scr, c, [center[0] + n[0] * 0.01, center[1], center[2] + n[2] * 0.01], u, [0, 1, 0], word, cell, col) && bb[3] - bb[1] >= 2) scr.rect(bb[0] + 1, Math.round((bb[1] + bb[3]) / 2), Math.max(1, bb[2] - bb[0] - 1), 1, col);
}
// A step's crowd: heads placed along it in the world (so they hold still as the camera moves), many and small, a
// pixel each at TV distance, in the animals' colours by chance; up on their feet when it is loud. No faces.
const STAND_STEP = 0.5;
function crowd(scr, c, p, q, a0, a1, b0, b1, y, seed, sec, hype) {
  for (let k = 0; k < 5; k++) {
    const n = hash(seed * 7 + k), u = (k + 0.5) / 5 + (n - 0.5) * 0.1, w = 0.35 + hash(seed + k * 3) * 0.3, up = hype > 0.6 && wave(sec, 9 + n * 4, n * 6) > 0.4;
    const pp2 = p + (q - p) * u, lat = (a0 + (a1 - a0) * w) * (1 - u) + (b0 + (b1 - b0) * w) * u, pt = onScreen(c, wp(pp2, lat, y + (up ? 0.07 : 0.03))); if (!pt) continue;
    const r = (c.F * 0.028) / pt[2], col = n > 0.7 ? W : n > 0.35 ? E : K, x = Math.round(pt[0]), yy = Math.round(pt[1]);
    if (r < 1.2) { scr.set(x, yy, col); if (r > 0.6) scr.set(x, yy + 1, K); continue; }
    const rr = Math.min(2, Math.round(r)); scr.rect(x - rr, yy, rr * 2 + 1, rr + 1, K); scr.disc(x, yy - rr, rr, col);
  }
}

// ---------- the cars ----------
// An open-wheeler, in its own frame (x forward, y up, z right; a car about 0.8 long): the needle nose and front wing,
// the tub and sidepods, the airbox over the helmet, the engine cover, the rear wing on its struts, four wheels standing
// out. Each part a box in the livery's colours, the pattern laid on as more boxes or a fill.
function livery(dr) {
  const lv = dr.livery, body = lv.body === 'light' ? W : S, acc = lv.accent === 'ever' ? E : lv.body === 'light' ? S : W;
  return { body, acc, helmet: lv.body === 'light' ? E : W, num: lv.body === 'light' ? K : W, pattern: lv.pattern };
}
function carParts(dr) {
  const L = livery(dr), b = L.body, a = L.acc, pat = L.pattern;
  const top = (fill) => ({ top: fill, side: fill }), side = pat === 'checks' ? checker(b, a, 1) : pat === 'dots' ? dots(b, a) : pat === 'halves' ? a : b;
  const parts = [
    // [x0, x1, z0, z1, y0, y1, colours]
    [0.24, 0.42, -0.028, 0.028, 0.035, 0.07, top(pat === 'nose' || pat === 'chevron' ? a : b)], // nose
    [0.36, 0.44, -0.15, 0.15, 0.012, 0.032, top(pat === 'nose' || pat === 'chevron' ? a : b)], // front wing
    [-0.06, 0.26, -0.055, 0.055, 0.03, 0.095, top(b)], // tub
    [-0.2, 0.06, -0.11, -0.055, 0.03, 0.08, top(pat === 'sash' ? a : side)], // sidepods
    [-0.2, 0.06, 0.055, 0.11, 0.03, 0.08, top(side)],
    [-0.32, -0.06, -0.042, 0.042, 0.035, 0.115, top(pat === 'halves' ? a : b)], // engine cover
    [-0.15, -0.03, -0.024, 0.024, 0.095, 0.15, top(pat === 'halves' ? a : b)], // airbox
    [-0.02, 0.05, -0.027, 0.027, 0.095, 0.14, { top: L.helmet, side: L.helmet, end: K }], // helmet
    [-0.44, -0.37, -0.13, 0.13, 0.13, 0.165, top(pat === 'nose' ? a : a)], // rear wing
    [-0.43, -0.39, -0.012, 0.012, 0.07, 0.13, top(K)], // its strut
  ];
  if (pat === 'stripe' || pat === 'chevron') parts.push([-0.32, 0.42, -0.012, 0.012, 0.0951, 0.118, top(a)]);
  if (pat === 'twin') { parts.push([-0.32, 0.4, -0.038, -0.022, 0.0951, 0.117, top(a)]); parts.push([-0.32, 0.4, 0.022, 0.038, 0.0951, 0.117, top(a)]); }
  // the wheels: fat at the back
  for (const [x0, x1, w] of [[0.2, 0.31, 0.055], [-0.35, -0.22, 0.065]]) for (const s of [-1, 1]) parts.push([x0, x1, s > 0 ? 0.105 : -0.105 - w, s > 0 ? 0.105 + w : -0.105, 0, 0.1, { top: K, side: K }]);
  return { parts, L };
}
const PARTS = DRIVERS.map(carParts);
// A car drawn: at progress p, lane (fractional), heading h (with any steer), on the road or (pit) down the pit lane;
// near enough, its number on the sidepod and a black outline. mark: a scratch buffer for the outline.
function drawCar(scr, c, dr, pos, h, mark) {
  const { parts, L } = PARTS[dr], f = fwdOf(h), r = rightOf(h);
  const v = toView(c, pos), near = v[2] < 9;
  let bb = null;
  // far parts first: sorted by the camera's distance to each part's middle
  const order = parts.map((q, i) => { const mx = (q[0] + q[1]) / 2, mz = (q[2] + q[3]) / 2, m = [pos[0] + f[0] * mx + r[0] * mz, 0.06, pos[2] + f[2] * mx + r[2] * mz]; return [Math.hypot(m[0] - c.at[0], m[1] - c.at[1], m[2] - c.at[2]), i]; }).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    const q = parts[i], o = [pos[0] + f[0] * q[0] + r[0] * q[2], 0, pos[2] + f[2] * q[0] + r[2] * q[2]];
    const got = box(scr, c, o, f, r, q[1] - q[0], q[3] - q[2], q[4], q[5], q[6], near ? mark : null);
    if (got) bb = bb ? [Math.min(bb[0], got[0]), Math.min(bb[1], got[1]), Math.max(bb[2], got[2]), Math.max(bb[3], got[3])] : got;
  }
  if (!bb) return;
  if (near) outline(scr, mark, bb);
  // its number on the side facing the camera, once it is big enough to carry it
  if (bb[2] - bb[0] > 34) {
    const sideSign = (c.at[0] - pos[0]) * r[0] + (c.at[2] - pos[2]) * r[2] > 0 ? 1 : -1, nrm = r.map((v) => v * sideSign);
    text3(scr, c, [pos[0] - f[0] * 0.07 + nrm[0] * 0.112, 0.056, pos[2] - f[2] * 0.07 + nrm[2] * 0.112], [nrm[2], 0, -nrm[0]], [0, 1, 0], String(DRIVERS[dr].num), 0.0095, L.num);
  }
}
// where a car is in the world, and which way it points: along the road (round a bend with it); a lane change or a pass
// is a drift across, the car still pointing down the road
function placeCar(car) {
  if (car.st === PITTING) { const [, l] = TR.edges(car.p); return { pos: wp(car.p, l - 0.6), h: TR.at(car.p).h }; }
  const lat = TR.laneLat(car.lane), base = TR.at(car.p, lat);
  return { pos: [base.x, 0, -base.z], h: base.h };
}
// The pit crew round a car stopped in its box: a tyre changer at each wheel, kneeling and working, and one standing at
// the nose with the board; in helmets (nobody's face is seen). Small figures, scaled to the camera.
const CREW = { skin: W, suit: E, legs: S, shoes: K };
const KNEEL = [[0, -13], [0, -11], [-1, -6], [2, -9], [4, -7], [1, -9], [3, -6], [2, -3], [3, 0], [-2, -2], [-4, 0]];
const STAND = [[0, -19], [0, -16], [0, -9], [2, -13], [4, -17], [-1, -12], [-1, -9], [1, -5], [1, 0], [-1, -5], [-1, 0]];
// Their heads: crash helmets, the team's animal showing (its ears, horns or feelers through the shell), a dark visor
// across the front; facing right, mirrored to face the other way. Two sizes, by how big the crew is drawn.
const HELMET = {
  big: ['.eee.', 'eeeee', 'eeekk', 'eeeee', '.wwe.'], small: ['ee.', 'eek', 'ee.'],
  tops: { fox: ['e..e'], bat: ['e..e'], hog: ['e...'], owl: ['e..e'], yak: ['w...w'], ant: ['k..k'], fly: ['k.k.'], emu: ['..w.'], olm: ['w.w.w'], eel: ['.www'], cod: ['..e.'], asp: [] },
};
const helmetOf = (animal, big, face) => {
  const art = big ? [...(HELMET.tops[animal] || []), ...HELMET.big] : HELMET.small, top = big ? (HELMET.tops[animal] || []).length : 0, out = [];
  art.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') out.push([(x - (big ? 2 : 1)) * face, y - top - (big ? 2 : 1), INKS[row[x]]]); });
  return out;
};
const INKS = { k: K, w: W, e: E, s: S };
function crew(scr, c, pos, h, sec, animal = 'owl') {
  const f = fwdOf(h), r = rightOf(h);
  const spots = [[0.27, 0.3, KNEEL, -1], [0.27, -0.3, KNEEL, 1], [-0.28, 0.32, KNEEL, -1], [-0.28, -0.32, KNEEL, 1], [0.62, 0, STAND, -1]];
  spots.forEach(([a, b, pose, face], k) => {
    const pt = [pos[0] + f[0] * a + r[0] * b, 0, pos[2] + f[2] * a + r[2] * b], s = onScreen(c, pt); if (!s) return;
    const z = (c.F * 0.22) / s[2] / 21; if (z < 0.2) return;
    if (z < 0.45) { scr.rect(Math.round(s[0]), Math.round(s[1] - 2), 1, 2, E); scr.set(Math.round(s[0]), Math.round(s[1] - 3), E); return; }
    const dir = r[0] * (c.at[0] - pt[0]) + r[2] * (c.at[2] - pt[2]) > 0 ? -face : face;
    const j = place(pose, s[0], s[1], dir, z).map(([x, y], i) => (i === 4 || i === 6 ? [x, y + Math.round(Math.sin(sec * 12 + k) * z)] : [x, y]));
    figure(scr, snap(j), CREW, z, helmetOf(animal, z >= 0.75, dir));
  });
}

// ---------- the cameras ----------
// A static camera (track.js CAMERAS). Locked, most of them: a fixed composition that frames its whole stretch of track,
// worked out once (aimed at the stretch's middle, wide enough to hold its ends), the cars driving into and out of it.
// A turning camera (pan: true) instead follows the car it is on, zoomed so it reads at its distance.
export function lockedCam(id) {
  sync(); if (LOCKED.has(id)) return LOCKED.get(id);
  const cam = TR.CAMERAS.find((x) => x.id === id) || TR.CAMERAS[0], [cp, lat] = TR.camSpot(cam), at = wp(cp, lat, cam.y);
  const [a, b] = cam.cover, len = TR.wrap(b - a) || TR.LAP, pts = Array.from({ length: 25 }, (_, k) => wp(a + (len * k) / 24, 0, 0.1));
  const look = [0, 1, 2].map((k) => pts.reduce((s2, q) => s2 + q[k], 0) / pts.length), probe = camera(at, look, 1);
  let wide = 0.2; for (const q of pts) { const v = toView(probe, q); if (v[2] > 0.2) wide = Math.max(wide, Math.abs(Math.atan2(v[0], v[2])), Math.abs(Math.atan2(v[1], v[2])) * (SW / SH)); }
  const c = camera(at, look, Math.max(0.35, Math.min(1.35, wide * 2.15))); LOCKED.set(id, c); return c;
}
function staticCam(id, look) {
  const cam = TR.CAMERAS.find((x) => x.id === id) || TR.CAMERAS[0]; if (!cam.pan) return lockedCam(id);
  const [cp, lat] = TR.camSpot(cam), at = wp(cp, lat, cam.y), dist = Math.hypot(look[0] - at[0], look[1] - at[1], look[2] - at[2]);
  return camera(at, look, Math.max(0.1, Math.min(1.2, 2 * Math.atan(1.7 / Math.max(1, dist)))));
}
// a chase camera behind a car (following the track round, a little above), or alongside it, panning with it
function chaseCam(p, lane) { const lat = TR.laneLat(lane); return camera(wp(p - 2.4, lat * 0.6, 0.75), wp(p + 1.4, lat, 0.1), 1.05); }
// (alongside: on the car's side of the road on a straight, always on the outside of a corner, so it never stands past
// the corner's middle)
function sideCam(p, lane) { const lat = TR.laneLat(lane), sec = TR.sectionAt(p), side = sec.kind !== 'straight' ? (sec.dir === 'right' ? -1 : 1) : lat > 0 ? 1 : -1; return camera(wp(p + 0.6, lat + side * 2.4, 0.42), wp(p - 0.05, lat, 0.06), 0.7); }
// the pit box: close, from the edge of the pit lane in front of the garages, the car and its crew
function pitCam(car) { const [, l] = TR.edges(car.p); return camera(wp(car.p + 1.4, l - 1.25, 0.7), wp(car.p, l - 0.6, 0.08), 0.95); }

// One picture of the track: the camera, the cars at a moment (carsAt()), and what flag the starter shows.
const MARK = new Uint8Array(SW * SH);
function scene(scr, c, cars, sec, { hype = 0.3, flag = null, wrecks = [] } = {}) {
  sync();
  backdrop(scr, c, sec);
  const flat = painter(); flats(flat, scr, c); flat.flush();
  const pp = painter(); scenery(pp, scr, c, sec, hype, flag);
  for (const car of cars) {
    if (car.st === OUT && !wrecks.includes(car.i)) continue;
    const { pos, h } = car.st === OUT ? { pos: wp(car.p, (TR.edges(car.p)[car.i % 2 ? 0 : 1]) * 1.15), h: TR.at(car.p).h + 1.4 } : placeCar(car);
    const v = toView(c, pos); if (v[2] < 0.15 || v[2] > FAR || Math.abs(v[0]) > v[2] * 1.4 + 1.5) continue;
    pp.add(v[2], () => { drawCar(scr, c, car.dr ?? car.i, pos, h, MARK); if (car.st === OUT) smoke(scr, c, pos, sec); });
    if (car.st === PITTING && car.still) pp.add(v[2] - 0.3, () => crew(scr, c, pos, h, sec, DRIVERS[car.dr ?? car.i]?.animal)); // (in front of the car, roughly: they work round it)
  }
  pp.flush();
}
function smoke(scr, c, pos, sec) { for (let i = 0; i < 4; i++) { const pt = onScreen(c, [pos[0], 0.2 + ((sec * 0.6 + i * 0.25) % 1) * 1.2, pos[2]]); if (pt) { const r = Math.max(1, Math.round((c.F * 0.12) / pt[2])); scr.disc(Math.round(pt[0] + wave(sec + i, 2) * r), Math.round(pt[1]), r, i % 2 ? E : S); } } }

// ---------- the overlay ----------
const nameOf = (dr) => DRIVERS[dr].name.toUpperCase(), tag = (dr) => `${DRIVERS[dr].num} ${nameOf(dr)}`;
const eventTitle = () => t('tv.fc.event', { track: t(`tv.fc.track.${TR.TRACK.id}`) }).toUpperCase();
const pad2 = (n) => String(n).padStart(2, ' ');
const secs = (x) => `${x.toFixed(1)}S`;
const lapTime = (x) => x.toFixed(3);
// The status bar: two lines along the bottom. In the race and qualifying it is short (BAR_W), beside the running order
// and the map, which come down to the bottom right corner, so the overlay covers as little of the picture as it can: a
// line too long for it runs across as a ticker.
const BAR_W = 99;
function bar(scr, left, mid, right, line, lineCol = W, blink = false, sec = 0, w = SW) {
  const y = 108; scr.rect(0, y, w, 12, K); scr.rect(0, y, w, 1, E);
  scr.text(left, 2, y + 2, W); if (mid) scr.text(mid, Math.round((w - textWidth(mid)) / 2), y + 2, W);
  if (right && (!blink || wave(sec, 6) > -0.3)) scr.text(right, w - 2 - textWidth(right), y + 2, E);
  if (textWidth(line) <= w - 4) return w === SW ? centred(scr, line, y + 7, lineCol) : scr.text(line, 2, y + 7, lineCol);
  // (the ticker: the line runs right to left, round again after a gap, clipped to the bar)
  const run = textWidth(line) + 24, x0 = 2 - Math.floor((sec * 22) % run), clip = scr.px.slice((y + 7) * SW, (y + 13) * SW);
  scr.text(line, x0, y + 7, lineCol); scr.text(line, x0 + run, y + 7, lineCol);
  for (let yy = y + 7; yy < y + 13; yy++) for (let x = w; x < SW; x++) scr.px[yy * SW + x] = clip[(yy - y - 7) * SW + x];
  for (let yy = y + 7; yy < y + 13; yy++) for (let x = 0; x < 2; x++) scr.px[yy * SW + x] = K;
}
// the running order in the bottom right corner: four at a time, turning over; rows: [pos label, driver, mark]
const ORDER = { x: BAR_W, y: 92 };
function orderBox(scr, rows, sec, every = 2.6) {
  const { x, y } = ORDER, w = SW - x, pages = Math.max(1, Math.ceil(rows.length / 4)), pg = Math.floor(sec / every) % pages;
  scr.rect(x, y, w, SH - y, K); scr.rect(x, y, w, 1, E); scr.rect(x, y, 1, SH - y, E);
  for (let i = 0; i < pages; i++) scr.set(x + 3 + i * 3, y + 2, i === pg ? W : S);
  rows.slice(pg * 4, pg * 4 + 4).forEach(([pos, dr, mk], k) => {
    const yy = y + 4 + k * 6, nm = nameOf(dr).slice(0, mk ? 7 : 8);
    scr.text(pos, x + 2, yy, mk === 'out' ? S : W); scr.text(pad2(DRIVERS[dr].num), x + 11, yy, E); scr.text(nm, x + 21, yy, mk === 'out' ? S : W);
    if (mk) scr.text(mk === 'pit' ? 'P' : mk === 'wait' ? '-' : 'X', SW - 4, yy, E);
  });
}
// the track from above, over the running order: every car a dot (no numbers), the leader a
// ring, cars in the pits hollow, the caution a flag
function trackMap(scr, cars, lead, caution, sec) {
  sync();
  scr.rect(MAP.x, MAP.y, MAP.w, MAP.h, K); scr.rect(MAP.x, MAP.y, MAP.w, 1, E); scr.rect(MAP.x, MAP.y, 1, MAP.h, E);
  for (let p = 0; p < TR.LAP; p += 0.5) { const a = TR.at(p), [x, y] = MAP_PT(a.x, a.z); scr.set(x, y, S); }
  const [sx, sy] = MAP_PT(TR.at(0).x, TR.at(0).z); scr.set(sx, sy - 1, W); scr.set(sx, sy + 1, W);
  for (const car of cars) {
    if (car.st === OUT) continue; const a = TR.at(car.p), [x, y] = MAP_PT(a.x, a.z);
    if (car.st === PITTING) { scr.set(x - 1, y, E); scr.set(x + 1, y, E); continue; }
    scr.set(x, y, W); if (car.i === lead) { scr.set(x - 1, y, W); scr.set(x + 1, y, W); scr.set(x, y - 1, W); scr.set(x, y + 1, W); }
  }
  if (caution && wave(sec, 5) > 0) { scr.rect(MAP.x + 2, MAP.y + 3, 1, 7, W); scr.rect(MAP.x + 3, MAP.y + 3, 5, 3, W); }
}
function bug(scr, sec, live = true, replay = false) {
  const b = t('tuner.fastcar').toUpperCase(); scr.rect(0, 0, textWidth(b) + 5, 8, K); scr.text(b, 2, 1, W);
  if (live) { const l = t('tv.live').toUpperCase(); if (wave(sec, 4) > -0.5) scr.disc(SW - 22, 4, 1, W); scr.text(l, SW - 18, 2, W); }
  if (replay) { const l = t('tv.replay').toUpperCase(), w = textWidth(l) + 5; scr.rect(SW - w, 0, w, 8, W); scr.text(l, SW - w + 3, 1, K); }
}
// a card over the picture: a title and lines
function card(scr, title, lines, cols = 1) {
  const h = Math.min(100, 14 + Math.ceil(lines.length / cols) * 6), y = Math.max(4, Math.round((106 - h) / 2));
  scr.rect(4, y, SW - 8, h, K); scr.rect(4, y, SW - 8, 1, W); centred(scr, title, y + 3, W);
  const per = Math.ceil(lines.length / cols);
  lines.forEach((l, i) => scr.text(l, 8 + Math.floor(i / per) * ((SW - 16) / cols), y + 11 + (i % per) * 6, i === 0 ? W : E));
}
// a list of drivers on a card (a result, the grid): place, number, name; the bar under it
function listCard(scr, sec, title, drivers, left, line, lineCol = W, live = true) {
  scr.fill(S); card(scr, title, drivers.map((dr, k) => `${pad2(k + 1)} ${pad2(DRIVERS[dr].num)} ${nameOf(dr)}`), 2);
  bar(scr, left, '', '', line, lineCol); bug(scr, sec, live);
}
// a channel: a show read at each moment, its commercial breaks drawn the same way for every segment kind
function channelOf(show, total, drawSeg) {
  return { total, show, finale: show.finale, draw(scr, sec) { TR.useTrack(show.track); const f = frame(show, sec); if (f.seg.kind === 'ad') return commercial(scr, f.seg, f.k, sec); return drawSeg(scr, sec, f, f.seg); } };
}
// what a call says, filled from the drivers it names
function callText(call) {
  if (!call) return '';
  const c = call.cars || [];
  return t(call.key, { car: c[0] != null ? tag(c[0]) : '', car2: c[1] != null ? `${DRIVERS[c[1]].num}` : '', cars: c.map((x) => `${DRIVERS[x].num}`).join(' & '), turn: call.turn ? t(`tv.fc.turn.${TR.TRACK.id}.${call.turn}`) : '', secs: call.secs != null ? secs(call.secs) : '' }).toUpperCase();
}

// ---------- the podium ----------
const SUIT = { skin: W, suit: E, legs: E, shoes: K };
function podium(scr, order, sec) {
  scr.fill(S);
  for (let y = 4; y < 60; y += 2) for (let x = 0; x < SW; x++) { const n = hash(x * 3 + y * 7); scr.set(x, y, n > 0.7 ? (wave(sec, 8 + n * 5, n * 9) > 0.5 ? W : K) : n > 0.4 ? E : S); } // (the stands, standing)
  scr.rect(0, 60, SW, 48, E);
  const spots = [[80, 62, 0], [46, 70, 1], [114, 76, 2]];
  for (const [x, top, place_] of spots) {
    const dr = order[place_]; if (dr == null) continue;
    scr.rect(x - 15, top, 31, 108 - top, W); scr.rect(x - 15, top, 31, 1, K); scr.text(String(place_ + 1), x - 1, top + 4, K);
    const up = place_ === 0 ? (wave(sec, 3) > 0 ? -2 : 0) : 0, j = place(place_ === 0 ? POSE.champ : POSE.stand, x, top + up, 1, 1.4);
    figure(scr, snap(j), SUIT, 1.4, null, true, { kind: 'front' });
    const [hx, hy] = snap(j)[0]; scr.disc(hx, hy, 3, K); scr.disc(hx, hy, 2, livery(DRIVERS[dr]).helmet === W ? W : E); scr.rect(hx - 2, hy, 5, 1, K); // (a helmet, visor down)
    const nm = `${DRIVERS[dr].num}`; scr.text(nm, x - Math.round(textWidth(nm) / 2), top + 12, K);
  }
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash(i) * SW), y = Math.floor((hash(i + 50) * 100 + sec * (14 + hash(i + 9) * 10)) % 100); scr.set(x + Math.round(wave(sec + i, 3) * 2), y, i % 3 ? W : E); } // (confetti)
}
const POSE = { stand: [[0, -19], [0, -16], [0, -9], [-3, -13], [-4, -9], [3, -13], [4, -9], [-1, -5], [-2, 0], [1, -5], [2, 0]], champ: [[0, -19], [0, -16], [0, -9], [-4, -18], [-5, -23], [4, -18], [5, -23], [-1, -5], [-2, 0], [1, -5], [2, 0]] };

// ---------- the race show ----------
// show: raceShow(); field: the drivers in grid order (driver indexes, pole first).
export function fastcarChannel(show, field) {
  const r = show.r, bs = beatSecs(), drOf = (i) => field[i];
  const withDr = (cs) => cs.map((c) => ({ ...c, dr: drOf(c.i) }));
  const grid = withDr(carsAt(r, 0)), cautionAt = (b) => !!r.C[Math.max(0, Math.min(r.B, Math.floor(b)))];
  const flagAt = (rs) => { const b = rs / bs; if (rs < 2.2) return 'green'; if (cautionAt(b)) return 'caution'; const w = r.events.find((e) => e.kind === 'white'); if (w && b >= w.b) return b >= r.finish.b ? 'chequered' : 'white'; return null; };
  const wins = callText({ key: 'tv.fc.wins', cars: [drOf(show.order[0])] }), deskCast = [ANIMALS[(r.seed >>> 0) % ANIMALS.length], ANIMALS[((r.seed >>> 0) + 5) % ANIMALS.length]];
  return channelOf(show, show.total, (scr, sec, f, seg) => {
    if (seg.kind === 'podium') { podium(scr, show.order.map(drOf), sec); bar(scr, t('tv.fc.podium').toUpperCase(), '', '', wins); return bug(scr, sec); }
    if (seg.kind === 'result') return listCard(scr, sec, t('tv.fc.result').toUpperCase(), show.order.slice(0, 10).map(drOf), t('tv.final').toUpperCase(), wins);
    if (seg.kind === 'grid') {
      // the grid introduced: the whole field from the grandstand; each row in turn, each from its own angle (alongside
      // from either side, three-quarters from the front and from behind, from above); then from the front, looking back
      // down the whole field
      const s = f.k * seg.dur, rowT = (seg.dur - 12) / 12, [gr, gl] = TR.edges(-5);
      let c, row = -1;
      if (s < 6) c = camera(wp(-5 + s * 0.3, gl - 2.4, 2.4), wp(-5.5, 0.4, 0), 1.25);
      else if (s >= seg.dur - 6) { const u = (s - (seg.dur - 6)) / 6; c = camera(wp(3.6 - u * 0.6, 0.2, 0.75), wp(-9, 0, 0), 0.95); }
      else {
        row = Math.min(11, Math.floor((s - 6) / rowT)); const u = (s - 6 - row * rowT) / rowT, rp = -row, drift = u * 0.4;
        c = [() => camera(wp(rp + 0.3 + drift, gr + 1.7, 0.42), wp(rp, 0, 0.05), 0.8), () => camera(wp(rp + 1.7, 1.5 - drift, 0.36), wp(rp, 0, 0.06), 0.8),
          () => camera(wp(rp - 0.9 + drift, 0.3, 2.4), wp(rp + 0.2, 0, 0), 0.9), () => camera(wp(rp - 1.3 + drift, gl - 0.8, 0.9), wp(rp + 0.2, 0, 0.06), 0.8),
          () => camera(wp(rp + 0.3 - drift, gl - 0.85, 0.42), wp(rp, 0.5, 0.05), 0.8)][row % 5]();
      }
      scene(scr, c, grid, sec, { hype: 0.4 });
      if (row >= 0) { const a = drOf(row * 2), b = drOf(row * 2 + 1); scr.rect(0, 10, SW, 15, K); centred(scr, `P${row * 2 + 1} ${tag(a)}`, 12, W); if (b != null) centred(scr, `P${row * 2 + 2} ${tag(b)}`, 19, E); }
      else { scr.rect(0, 10, SW, 15, K); centred(scr, eventTitle(), 12, W); centred(scr, t('tv.fc.grid').toUpperCase(), 19, E); }
      bar(scr, t('tv.fc.grid').toUpperCase(), '', '', t('tv.fc.laps', { n: r.laps }).toUpperCase());
      return bug(scr, sec);
    }
    if (seg.kind === 'build') {
      // the build-up: over the whole field from the back to the front, the grandstand behind the cars on the line, then
      // the starter's flag going up
      const s = f.k * seg.dur, shot = s < 5 ? 0 : s < 8.5 ? 1 : 2, hype = 0.5 + f.k * 0.5, u = s / 5;
      const c = shot === 0 ? camera(wp(-14 + u * 15, 0.4, 2.6), wp(-10 + u * 15, 0, 0), 1.1) : shot === 1 ? camera(wp(7, 4.5, 3.2), wp(-4, -0.5, 0), 1.1) : camera(wp(1.6, 2.9, 0.55), wp(-0.4, 0, 0.12), 0.75);
      scene(scr, c, grid, sec, { hype, flag: shot === 2 ? 'green' : null });
      bar(scr, t('tv.fc.laps', { n: r.laps }).toUpperCase(), '', '', shot === 0 ? eventTitle() : (shot === 2 ? t('tv.fc.engines') : t('tv.fc.build')).toUpperCase(), shot === 2 ? W : E);
      return bug(scr, sec);
    }
    // the race (and the cool-down after the flag)
    const rs = sec - show.t0, bf = Math.min(r.B, rs / bs), shot = shotAt(show, rs);
    // a commercial break under the caution: the race runs on, off screen
    if (shot.cam === 'ad') return commercial(scr, { ads: shot.ads, dur: shot.t1 - shot.t0 }, (rs - shot.t0) / Math.max(0.01, shot.t1 - shot.t0), sec);
    // a replay shows the moment again (the bar, the order and the map stay live)
    const vb = shot.from != null ? Math.min(r.B, (shot.from + rs - shot.t0) / bs) : bf, cars = withDr(carsAt(r, vb)), live = shot.from != null ? withDr(carsAt(r, bf)) : cars;
    const target = cars[shot.car] || cars[0], caution = cautionAt(bf);
    let c;
    if (shot.cam === 'desk') { const cm = TR.CAMERAS.find((x) => x.id !== 'pits' && TR.camCovers(x, target.p)) || TR.CAMERAS[0]; c = staticCam(cm.id, wp(target.p + 0.6, TR.laneLat(target.lane), 0.05)); } // (the race live behind the desk)
    else if (shot.cam === 'chase') c = chaseCam(target.p, target.lane);
    else if (shot.cam === 'pits' && target.st === PITTING) c = pitCam(target);
    else if (shot.cam === 'side') c = sideCam(target.p, target.lane);
    else { const look = target.st === PITTING ? placeCar(target).pos : wp(target.p + 0.6, TR.laneLat(target.lane), 0.05); c = staticCam(shot.cam, look); }
    const hype = 0.3 + (shot.pri || 0) * 0.1, wrecks = cautionAt(vb) || shot.from != null ? r.events.filter((e) => e.kind === 'crash' && e.b <= vb).flatMap((e) => e.cars) : [];
    scene(scr, c, cars, sec, { hype, flag: flagAt(vb * bs), wrecks });
    if (shot.cam === 'desk') anchors(scr, rs - shot.t0, sec, deskCast, t('tv.fc.desk').toUpperCase(), 80); // (the Paradise Sports desk, in front of it)
    // the bar: lap, leader, gap; the play-by-play; the running order and the map
    const b = Math.floor(bf), order = orderAt(r, b), lead = order[0], lap = lapOf(live[lead].p);
    const rows = order.map((i, k) => [pad2(k + 1), drOf(i), r.S[b * r.n + i] === OUT ? 'out' : r.S[b * r.n + i] === PITTING ? 'pit' : null]);
    orderBox(scr, rows, sec);
    if (SHOW_MAP) trackMap(scr, live, lead, caution, sec);
    const call = seg.kind === 'flag' ? { key: 'tv.fc.wins', cars: [r.finish.winner] } : callAt(show, rs), mapped = call ? { ...call, cars: (call.cars || []).map(drOf) } : null;
    bar(scr, `${t('tv.fc.lap').toUpperCase()} ${lap}/${r.laps}`, '', caution ? t('tv.fc.yellow').toUpperCase() : `${DRIVERS[drOf(lead)].num} +${secs(gapAt(r, bf))}`, callText(mapped), W, caution, sec, BAR_W);
    bug(scr, sec, shot.from == null, shot.from != null);
  });
}

// ---------- qualifying, before the bet ----------
// show: qualiShow() (its q holds the times by driver).
export function qualiChannel(show) {
  const q = show.q;
  const done = (seg) => (seg.kind === 'qfinal' || seg.k == null ? q.runOrder.length : seg.kind === 'qdone' || seg.kind === 'ad' ? seg.k + 1 : seg.k);
  return channelOf(show, Infinity, (scr, sec, f, seg) => {
    if (seg.kind === 'qfinal') return listCard(scr, sec, t('tv.fc.qresult').toUpperCase(), q.grid, t('tv.fc.qualifying').toUpperCase(), t('tv.fc.betsOpen').toUpperCase(), E, false);
    const who = seg.who, lap = show.laps[who], k = done(seg), st = standings(q, k), pole = st.run[0];
    // the car: on the line, round its lap, then slowing past the line
    const bq = seg.kind === 'qintro' ? 0 : seg.kind === 'qlap' ? f.k * lap.B : lap.B + f.s / beatSecs() * 0.6;
    const car = { ...carsAt(lap.r, Math.min(lap.r.B, bq))[0], i: who, dr: who };
    if (seg.kind === 'qintro') car.p = -0.6 + f.k * 0.5;
    const cam = TR.CAMERAS.find((x) => x.id !== 'pits' && TR.camCovers(x, car.p + 1)), look = wp(car.p + 0.6, TR.laneLat(car.lane), 0.05);
    const c = seg.kind !== 'qlap' ? staticCam('line', look) : cam && Math.floor(car.p / 33) % 2 === 0 ? staticCam(cam.id, look) : (Math.floor(car.p / 20) % 2 ? chaseCam(car.p, car.lane) : sideCam(car.p, car.lane));
    scene(scr, c, [car], sec, { hype: 0.25 + (seg.kind === 'qdone' ? 0.4 : 0) });
    // standings: who has run, quickest first, then who is still to go
    const rows = st.run.map((dr, i) => [pad2(i + 1), dr, null]).concat(st.waiting.filter((dr) => dr !== who || seg.kind !== 'qlap').map((dr) => [' -', dr, 'wait']));
    orderBox(scr, rows, sec, 3);
    // the bar: the driver, and the pace against the provisional pole, through the lap
    let line;
    if (seg.kind === 'qintro') line = t('tv.fc.next', { car: tag(who) });
    else if (seg.kind === 'qdone') { const place_ = standings(q, seg.k + 1).run.indexOf(who) + 1; line = t('tv.fc.qtime', { time: lapTime(q.times[who]), n: place_ }); }
    else {
      const into = f.k * q.times[who], split = q.splits[who], at = into >= split[1] ? 1 : into >= split[0] ? 0 : -1;
      if (at < 0) line = t('tv.fc.onTrack');
      else { const mine = split[at], best = pole != null ? q.splits[pole][at] : null, d = best == null ? null : mine - best; line = t('tv.fc.split', { n: at + 1, gap: d == null ? lapTime(mine) : `${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(3)}` }); }
    }
    bar(scr, t('tv.fc.qualifying').toUpperCase(), '', `${DRIVERS[who].num}`, `${tag(who)}  ${line.toUpperCase()}`, W, false, sec, BAR_W);
    bug(scr, sec);
  });
}
export { scene, staticCam, chaseCam, sideCam };
