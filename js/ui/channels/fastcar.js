// FastCar on the Sports Book's TV: draws a show (sport/fastcar-broadcast.js) at any moment, in six tones of green at
// 160 × 120, through the 3D renderer in ui/pix3d.js. The world: grass and hills, the road with its kerbs (no lane lines),
// and start line, the pit lane and garages, walls, grandstands full of crowd, billboards and a bridge carrying the
// House's ads, trees, the starter's stand and its flags; the cars, open-wheelers in their liveries. Over it the
// broadcast's overlay: the status bar, the running order and the track map. Everything is a function of the moment.
import { stinger, stingerAt } from '../station.js';
import { W, E, S, K, H, M, darker, TV_W as SW, TV_H as SH, textWidth, figure, place, snap, HB, EB, FB, KB, FF, KF, HF, SAFE_X, SAFE_Y } from '../pix.js';
import { camera, poly, line3, onScreen, painter, outline, checker, dots, toView, project, text3, SUN, faceTone, shadowFill } from '../pix3d.js';
import * as TR from '../../sport/track.js';
import { carsAt, orderAt, movesAt, frame, shotAt, gapAt, lapOf, standings, CLEAR_SECS } from '../../sport/fastcar-broadcast.js';
import { OUT, PITTING, beatSecs } from '../../sport/fastcar.js';
import { DRIVERS } from '../../content/drivers.js';
import { commercial, anchors, centred, bottomLine } from './packing.js';
import { wrapLine } from '../fitwords.js';
import { crawlPlan, crawl } from '../crawl.js';
import { composeAround } from '../compose.js';
import { ANIMALS } from '../../content/packers.js';
import { RNG } from '../../util.js';
import { steps, awayJob } from './soon.js';
import { fieldMaker, FIELD_CELL } from '../../sport/trackfield.js';
import { t } from '../../text.js';

let FAR = 70; // nothing further than this is drawn (further from the blimp, high over the whole circuit: scene())
const MAP = { x: 113, y: SH - SAFE_Y - 28 - 28, w: 47, h: 28 }; // (the track map's box, its bottom on the running order's top: ORDER, BC-23)
export const SHOW_MAP = false; // (the map from above: off for now, more of the picture shown instead; kept for later)
const wp = (p, lat, y = 0) => { const a = TR.at(p, lat); return [a.x, y, -a.z]; }; // (the track's z runs the other way to the world's)
const fwdOf = (h) => [Math.cos(h), 0, -Math.sin(h)], rightOf = (h) => [Math.sin(h), 0, Math.cos(h)];
export const wave = (sec, f, ph = 0) => Math.sin(sec * f + ph);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- the world ----------
// The world round the track in use (track.js useTrack()), built once a track: the road's edges every half increment,
// the pit lane (on the left), the grandstands and bleachers (from, to: progress; side: −1 left, +1 right of the road;
// how big), the billboards (at p, each its ad), the bridge over the road, trees anywhere else, and the solid things a
// camera can be blocked by. sync() puts the track's world in place before anything is drawn or checked.
const STEP = 0.5, PIT_SIDE = -1, WORLDS = new Map();
let WALLS = null, ROAD, PIT_IN, PIT_OUT, STANDS, BOARDS, BRIDGE, TREES, BLOCKERS, MAP_PT, LOCKED, SHADE, FIELD, MESAS = [], RESORT = [], TRAM = null, built = null;
const inPit = (p) => { const q = TR.wrap(p); return q >= PIT_IN && q <= PIT_OUT; };
const inStand = (p, side) => STANDS.some((x) => x.side === side && TR.wrap(p - x.from) <= x.to - x.from);
// the scenery a track has, or one laid out from its shape: the main grandstand along the line on the left, a stand on
// the outside of each hard corner, boards at the ends of the straights, the bridge over the longest straight but the
// pit one
function sceneryOf(tr) {
  if (tr.stands) return { stands: tr.stands, boards: tr.boards, bridge: tr.bridge };
  const stands = [{ from: -32, to: 10, side: -1, h: 3.4, deep: 4.2, roof: true }, { from: -24, to: 6, side: 1, h: 2.4, deep: 3, roof: true }], boards = []; // (the main grandstand along the run to the line and past it, and one facing it across the road)
  let ad = 0;
  for (const x of TR.SECTIONS) {
    if ((x.kind === 'hard' && x.turn >= 45) || (x.kind === 'soft' && x.turn >= 90)) { /* (a corner worth a stand: not a kink, whose outside is the inside of the bend before it) */ const side = x.dir === 'right' ? -1 : 1, from = x.from - 2, to = Math.min(x.to + 5, from + 16); if (!(side === PIT_SIDE && TR.wrap(from - TR.PIT.from) < TR.PIT.to - TR.PIT.from + 3)) stands.push({ from, to, side, h: 1.6 + (x.i % 3) * 0.25, deep: 2.4 }); }
    if (x.kind === 'straight' && x.len >= 6 && x.id !== 'front') boards.push({ p: x.to - 2.5, side: 1, ad: ad++ % 10 });
  }
  const straights = TR.SECTIONS.filter((x) => x.kind === 'straight' && x.len >= 8 && !(TR.PIT.from >= x.from && TR.PIT.from < x.to) && x.id !== 'home' && x.id !== 'front').sort((a2, b2) => b2.len - a2.len);
  const bridge = straights[0] ? { p: straights[0].from + Math.round(straights[0].len / 2), ad: 10 } : null;
  return { stands, boards, bridge };
}
// stands on one side of the road that meet or nearly meet are one stand, running on round the bend between them
// a stand only where it stands clear of the road's other parts (where the track folds back on itself, a deep stand
// would reach across onto the road beside it): each cut to its clear runs, the short scraps left out
function clearStands(stands) {
  const cen = []; for (let p = 0; p < TR.LAP; p += 1) cen.push([p, wp(p, 0)]);
  const clear = (st, p) => { const [r, l] = TR.edges(p), e = (st.side > 0 ? r : l) + st.side * (1.1 + st.deep + 0.8), q = wp(p, e), hw = TR.LANES * TR.LANE_W / 2 + 1.2;
    return cen.every(([cp, c0]) => Math.abs(TR.wrap(cp - p + TR.LAP / 2) - TR.LAP / 2) < 12 || Math.hypot(c0[0] - q[0], c0[2] - q[2]) > hw); };
  const out = [];
  for (const st of stands) { let run = null; for (let p = st.from; p <= st.to + 1e-6; p += 1) { if (p <= st.to - 1e-6 && clear(st, p)) { run ??= { ...st, from: p }; run.to = Math.min(st.to, p + 1); } else { if (run && run.to - run.from >= 4) out.push(run); run = null; } } }
  return out;
}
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
    const sc = sceneryOf(TR.TRACK); sc.stands = clearStands(joinStands(sc.stands));
    w = { ROAD: road, PIT_IN: TR.PIT.from - TR.PIT_ROAD, PIT_OUT: TR.PIT.to + TR.PIT_ROAD_OUT, STANDS: sc.stands, BOARDS: sc.boards, BRIDGE: sc.bridge, LOCKED: new Map() };
    WORLDS.set(TR.TRACK.id, w);
    ({ ROAD, PIT_IN, PIT_OUT, STANDS, BOARDS, BRIDGE, LOCKED } = w);
    w.FIELD = FIELDS.get(TR.TRACK.id) ?? fieldOf(); FIELDS.delete(TR.TRACK.id); FIELD = w.FIELD; w.LAKE = lakeOf(); LAKE = w.LAKE; w.TRAM = tramLine(); TRAM = w.TRAM; w.CITY = CITY = cityOf(); w.BLOCKERS = BLOCKERS = blockers(); { const keep = BOARDS.filter((bd) => !boardInView(bd)); if (keep.length < BOARDS.length) { w.BOARDS = BOARDS = keep; w.BLOCKERS = BLOCKERS = blockers(); } } /* (no board between a camera and its stretch) */ w.TREES = trees(); w.MESAS = mesas(); w.RESORT = resort(); w.SHADE = shades();
    const B = TR.BOUNDS, k = Math.min((MAP.w - 6) / (B.x1 - B.x0), (MAP.h - 6) / (B.z1 - B.z0)), ox = (MAP.w - 6 - (B.x1 - B.x0) * k) / 2, oy = (MAP.h - 6 - (B.z1 - B.z0) * k) / 2;
    w.MAP_PT = (x, z) => [Math.round(MAP.x + 3 + ox + (x - B.x0) * k), Math.round(MAP.y + MAP.h - 3 - oy - (z - B.z0) * k)];
  }
  ({ ROAD, PIT_IN, PIT_OUT, STANDS, BOARDS, BRIDGE, TREES, BLOCKERS, MAP_PT, LOCKED, LAKE, SHADE, FIELD, MESAS, TRAM, CITY, RESORT } = w); WALLS = w.WALLS ??= null;
}
// AF-4 the shadows the course throws on the ground, from the track's sun: under the bridge, behind each board, and off
// each grandstand (as long as the stand is tall, out the side away from the sun: onto the road, where the sun is behind
// the stand). Each a quad on the ground [[x, z] × 4]; a car whose part is in one is drawn a tone down there.
const SHADOW_LEN = 0.55; // (a shadow's length for each unit of height: the sun is high)
function shades() {
  const out = [], o = (k) => [-SUN[0] * k, -SUN[2] * k], q = (pts) => out.push(pts.map((v) => [v[0], v[2]]));
  if (BRIDGE) { const [r, l] = TR.edges(BRIDGE.p), d = o(1.1); q([wp(BRIDGE.p - 0.25, r + 0.8), wp(BRIDGE.p - 0.25, l - 0.8), wp(BRIDGE.p + 0.25, l - 0.8), wp(BRIDGE.p + 0.25, r + 0.8)].map((v) => [v[0] + d[0], 0, v[2] + d[1]])); }
  for (const bd of BOARDS) { const lat = boardLat(bd), a = wp(bd.p - 1.3, lat), b = wp(bd.p + 1.3, lat), d = o(0.7); q([a, b, [b[0] + d[0], 0, b[2] + d[1]], [a[0] + d[0], 0, a[2] + d[1]]]); }
  for (const st of STANDS) for (let p = st.from; p < st.to - 1e-6; p += 1) {
    const e = (pp) => { const [r, l] = TR.edges(pp); return (st.side > 0 ? r : l) + st.side * 1.1; }, a = wp(p, e(p)), b = wp(p + 1, e(p + 1)), d = o((st.h + (st.roof ? 0.8 : 0)) * SHADOW_LEN);
    if (d[0] * (a[0] - wp(p, 0)[0]) + d[1] * (a[2] - wp(p, 0)[2]) > 0) continue; // (thrown away from the road: nothing on it)
    q([a, b, [b[0] + d[0], 0, b[2] + d[1]], [a[0] + d[0], 0, a[2] + d[1]]]);
  }
  return out;
}
const inQuad = (x, z, Q) => { let sgn = 0; for (let i = 0; i < 4; i++) { const [ax, az] = Q[i], [bx, bz] = Q[(i + 1) % 4], cr = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (cr !== 0) { if (sgn && Math.sign(cr) !== sgn) return false; sgn = Math.sign(cr); } } return true; };
const inShade = (x, z) => SHADE.some((Q) => inQuad(x, z, Q));
const dim = (col) => (col == null ? col : typeof col === 'function' ? (x, y) => darker(col(x, y)) : darker(col));
const dimCols = (cols) => { const o = {}; for (const k of Object.keys(cols)) o[k] = k === 'helmet' ? cols[k] : dim(cols[k]); return o; };
const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * k, p[2] - a[2] - dz * k); };
let CAM_VIEWS = [];
const wrapH = (p, side) => TR.at(p).h + (side > 0 ? 0 : Math.PI); // (which way the road is from it)
// Whether a thing may stand on a spot of ground: off the road and its wall (FIELD), clear of the pit lane, its roads and
// the garages behind it, and of every stand, board, the bridge's legs and the starter's stand (BLOCKERS, with room
// round them)
function clearSpot(q) {
  const g = fieldAt(q[0], q[2]); if (g.d < 1.1 || (LAKE && LAKE.dist(q[0], q[2]) < 0.6)) return false;
  if (g.d < 3.6 && TR.wrap(g.p - (PIT_IN - 1.5)) <= PIT_OUT - PIT_IN + 3) return false; // (the pit lane side, from the road in to the road out)
  for (const b of BLOCKERS) { const dx = q[0] - b.o[0], dz = q[2] - b.o[2], u = dx * b.along[0] + dz * b.along[2], w = dx * b.across[0] + dz * b.across[2]; if (u > -0.5 && u < b.len + 0.5 && w > -0.5 && w < b.wid + 0.5) return false; }
  return true;
}
// Neon's city: towers on the lots between its streets (the ground's grid, ground()), every lot whose ground is clear of
// the road, the pits, the stands, the tram's line and the cameras' views; built up near the road and on out, lower
// in the middle of the loop
// Neon's streets: two districts, each its own grid at its own angle (the second turned some 30° to the first), the
// line between them across the middle of the city; in each, streets at uneven spacing (blocks from 4 to 9 across)
// so the blocks are of all sizes. city.at(x, z) → the district there and the spot in its frame (u along, v across) with
// the nearest street each way (du, dv: how far, and the lot's edges)
const STREET = 1.4;
function cityOf() {
  if (THEME().plant !== 'block') return null;
  const f = FIELD, rng = new RNG(9137), cx = f.x0 + (f.nx * FIELD_CELL) / 2, cz = f.z0 + (f.nz * FIELD_CELL) / 2, R = Math.hypot(f.nx, f.nz) * FIELD_CELL;
  const lines = (n0) => { const out = []; let x = -R; while (x < R) { out.push(x); x += 4 + STREET + rng.next() * 5; } return out; };
  const districts = [0, 0.52].map((ang) => ({ ang, c: Math.cos(ang), s: Math.sin(ang), us: lines(), vs: lines() })), split = [Math.cos(1.1), Math.sin(1.1)];
  const near = (arr, x) => { let lo = 0, hi = arr.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m] <= x) lo = m; else hi = m; } return [arr[lo], arr[hi]]; };
  const at = (x, z) => { const k = (x - cx) * split[0] + (z - cz) * split[1] > 0 ? 1 : 0, D = districts[k], dx = x - cx, dz = z - cz, u = dx * D.c + dz * D.s, v = -dx * D.s + dz * D.c;
    const [u0, u1] = near(D.us, u), [v0, v1] = near(D.vs, v); return { k, D, u, v, u0, u1, v0, v1, du: Math.min(u - u0, u1 - u), dv: Math.min(v - v0, v1 - v) }; };
  const world = (D, u, v) => [cx + u * D.c - v * D.s, 0, cz + u * D.s + v * D.c];
  return { districts, at, world, split, cx, cz };
}
let CITY = null;
// the towers on the lots between the streets: every lot whose ground is clear of the road, the pits, the stands, the
// tram's line and the cameras' views (and on its own district's side of the line); built up near the road and on out,
// lower in the middle of the loop. Each its lot's shape, some lots two towers.
function cityBlocks() {
  const out = [], rng = new RNG(5150);
  CITY.districts.forEach((D, k) => {
    for (let a = 0; a < D.us.length - 1; a++) for (let b = 0; b < D.vs.length - 1; b++) {
      const u0 = D.us[a] + STREET / 2 + 0.2, u1 = D.us[a + 1] - STREET / 2 - 0.2, v0 = D.vs[b] + STREET / 2 + 0.2, v1 = D.vs[b + 1] - STREET / 2 - 0.2, mid = CITY.world(D, (u0 + u1) / 2, (v0 + v1) / 2);
      if (CITY.at(mid[0], mid[2]).k !== k) continue; const g = fieldAt(mid[0], mid[2]); if (g.d > 30 || rng.chance(0.1)) continue;
      // (a big lot shared by two towers, side by side)
      const parts = u1 - u0 > 5.5 && rng.chance(0.6) ? [[u0, (u0 + u1) / 2 - 0.3], [(u0 + u1) / 2 + 0.3, u1]] : [[u0, u1]];
      for (const [pa, pb] of parts) {
        const corners = [[pa, v0], [pb, v0], [pa, v1], [pb, v1], [(pa + pb) / 2, (v0 + v1) / 2], [(pa + pb) / 2, v0], [(pa + pb) / 2, v1], [pa, (v0 + v1) / 2], [pb, (v0 + v1) / 2]].map(([u, v]) => CITY.world(D, u, v));
        if (!corners.every(clearSpot) || corners.some((q) => CITY.at(q[0], q[2]).k !== k) || (TRAM && corners.some((q) => TRAM.near(q))) || corners.some((q) => CAM_VIEWS.some(([e, f2]) => segDist(q, e, f2) < 0.8))) continue;
        const w = pb - pa, dpt = v1 - v0, pt = CITY.world(D, (pa + pb) / 2, v0), tall = g.inside ? 0.25 + rng.next() * 0.5 : 0.3 + rng.next() ** 1.6 * 1.7;
        out.push({ pt, w, dpt, size: w, r: 0, h: -D.ang, seed: rng.next(), tall, tiers: rng.chance(0.55) ? 1 + rng.int(2) : 0 });
      }
    }
  });
  return out;
}
function trees() {
  const out = [], rng = new RNG(4711);
  // (every camera's lines of sight to its stretch, and the pan cameras' to theirs)
  CAM_VIEWS = TR.CAMERAS.flatMap((cm) => { const [cp, lat] = TR.camSpot(cm), at = wp(cp, lat), [a, b] = cm.cover, len = TR.wrap(b - a) || TR.LAP, got = [[at, at]]; for (let k = 0; k <= len; k += 1.5) got.push([at, wp(a + k, 0)]); return got; });
  const th = THEME(), every = th.treeStep || 1.7, skip = th.treeSkip ?? 0.45, reach = th.treeReach || 6, tall = th.treeTall || 1;
  if (th.plant === 'block') return cityBlocks();
  for (let p = 0; p < TR.LAP; p += every) for (const side of [-1, 1]) {
    if (rng.chance(skip) || inStand(p, side) || (side === PIT_SIDE && inPit(p))) continue;
    const [r, l] = TR.edges(p), off = (side > 0 ? r : l) + side * (3 + rng.next() * reach), pt = wp(p, off);
    // (not on the road elsewhere on the lap, nor over its wall: every corner of what stands there clear of it; a city
    // block is big, and stands out from its spot away from the road)
    const tr0 = { pt, r: 0.35 + rng.next() * 0.35, tall: (0.6 + rng.next() * 0.6) * tall, h: wrapH(p, side), seed: rng.next() };
    if (th.treeOn && !th.treeOn(fieldAt(pt[0], pt[2]))) continue; // (only where the track's ground grows them: no palms in the sea)
    if (!footprint(tr0).every(clearSpot)) continue;
    if (footprint(tr0).some((q) => CAM_VIEWS.some(([a, b]) => segDist(q, a, b) < 1.1))) continue; // (none between a camera and its stretch of track)
    if (LAKE && LAKE.dist(pt[0], pt[2]) < 1) continue; // (nor in the lake)
    if (TRAM && footprint(tr0).some((q) => TRAM.near(q))) continue; // (nor across the tram's line)
    out.push(tr0);
  }
  return out;
}

// The ground round the track, for painting it: on a grid every half unit over the track and a wide border round it,
// how far each spot is from the road's edge (d, 0 on the road), whether it is inside the loop, and the progress of the
// road nearest it (for things that run along the shore). fieldAt(x, z) → { d, inside, p } (off the grid: far outside).
const FAR_FIELD = { d: 99, inside: false, p: 0 }, FIELD_AT = { d: 0, inside: false, p: 0 };
// (made a few rows at a time, fieldMaker: rows(n) fills the next n → whether it is done; the track in use when it is
// made is the one it is of, whatever is in use as its rows are filled)
function fieldOf() { const m = fieldMaker(); m.rows(Infinity); return m.f; }
// TV-18 every circuit's ground made ahead (js/sport/trackfield.js), so a race on a circuit not yet shown does not stop
// the page to make it (half a second and more a circuit): on other cores where there are workers, else a few rows at a
// time when the page has a moment (ui/channels/soon.js steps())
const FIELDS = new Map(); let warming = false;
export function warmCircuits() {
  if (warming) return; warming = true;
  const todo = TR.CIRCUIT.filter((id) => !WORLDS.has(id)), out = todo.map((id) => awayJob(`field:${id}`, ['field', id]));
  if (out.every(Boolean)) { todo.forEach((id, i) => out[i].then((f) => { if (!WORLDS.has(id)) FIELDS.set(id, f); }).catch(() => {})); return; }
  let k = 0, mk = null;
  steps('fastcar:circuits', () => {
    while (k < TR.CIRCUIT.length && (WORLDS.has(TR.CIRCUIT[k]) || FIELDS.has(TR.CIRCUIT[k]))) k++;
    if (k >= TR.CIRCUIT.length) return true;
    if (!mk) { const was = TR.TRACK?.id; TR.useTrack(TR.CIRCUIT[k]); mk = fieldMaker(); if (was != null) TR.useTrack(was); return undefined; }
    if (mk.rows(6)) { FIELDS.set(TR.CIRCUIT[k], mk.f); mk = null; k++; }
    return undefined;
  });
}
function fieldAt(x, z) {
  const f = FIELD; if (!f) return FAR_FIELD; const i = Math.floor((x - f.x0) / FIELD_CELL), j = Math.floor((z - f.z0) / FIELD_CELL);
  if (i < 0 || j < 0 || i >= f.nx || j >= f.nz) return FAR_FIELD; const k = j * f.nx + i; FIELD_AT.d = f.D[k]; FIELD_AT.inside = f.IN[k] === 1; FIELD_AT.p = f.P[k]; return FIELD_AT; // (one object, filled again each call: read it before the next)
}
// The resort (the island tracks, Paradise and Sunset): its hotels, low and white, balconies down their faces, each with
// its pool beside it, filling the land in the loop and the land round it, on a loose grid; only on clear ground, out
// of the cameras' views, off the sand
function resort() {
  if (!THEME().resort) return [];
  const out = [], rng = new RNG(2718), f = FIELD, step = 6.5;
  for (let x = f.x0; x < f.x0 + f.nx * FIELD_CELL; x += step) for (let z = f.z0; z < f.z0 + f.nz * FIELD_CELL; z += step) {
    const cx = x + rng.next() * 4, cz = z + rng.next() * 4, g = fieldAt(cx, cz); if (!(g.inside || g.d < THEME().landTo) || g.d < 3) continue;
    const ang = rng.next() * Math.PI, w = 3 + rng.next() * 2.5, dp = 1.8 + rng.next() * 1.2, f2 = [Math.cos(ang), 0, Math.sin(ang)], r2 = [-Math.sin(ang), 0, Math.cos(ang)];
    const at = (u, v) => [cx + f2[0] * u + r2[0] * v, 0, cz + f2[2] * u + r2[2] * v], foot = [at(-w / 2, -1.6), at(w / 2, -1.6), at(-w / 2, dp + 2.4), at(w / 2, dp + 2.4), at(0, dp / 2)];
    if (!foot.every((q) => { const g2 = fieldAt(q[0], q[2]); return clearSpot(q) && (g2.inside || g2.d < THEME().landTo) && g2.d > 2.5; }) || foot.some((q) => CAM_VIEWS.some(([a, b]) => segDist(q, a, b) < 1))) continue;
    out.push({ at, w, dp, hgt: 0.7 + rng.next() * 1.4, f: f2, r: r2, seed: rng.next(), mid: at(0, dp / 2) });
  }
  return out;
}
// a track's plateaus (Canyon): big flat-topped mesas standing out in the sand, well back from the road and clear of
// every camera's view of its stretch
function mesas() {
  if (!THEME().mesas) return [];
  const out = [], rng = new RNG(911);
  for (let n = 0; n < 60 && out.length < 9; n++) {
    const f = FIELD, x = f.x0 + rng.next() * f.nx * FIELD_CELL, z = f.z0 + rng.next() * f.nz * FIELD_CELL, g = fieldAt(x, z), w = 3 + rng.next() * 5;
    if (g.d < 14 + w || g.inside) continue;
    if (out.some((m) => Math.hypot(m.pt[0] - x, m.pt[2] - z) < m.w + w + 2)) continue;
    if (CAM_VIEWS.some(([a, b]) => segDist([x, 0, z], a, b) < w + 1)) continue;
    if (![[x - w / 2, 0, z - w / 2], [x + w / 2, 0, z + w / 2], [x - w / 2, 0, z + w / 2], [x + w / 2, 0, z - w / 2]].every(clearSpot)) continue;
    out.push({ pt: [x, 0, z], w, d: 2 + rng.next() * 3, hgt: 2.5 + rng.next() * 3.5, h: rng.next() * Math.PI });
  }
  return out;
}

// Neon's tram: its line laid round the city a street out from the road, on the outside of the loop, a three-car tram
// running round it (tramP: where its front is at a second), lit inside, its pole up to the wire
const TRAM_OUT = 6.5, tramP = (sec) => ((sec * 1.6) % TR.LAP + TR.LAP) % TR.LAP;
function tramLine() {
  if (THEME().plant !== 'block') return null;
  const lat = (p) => outLat(p, TRAM_OUT), pts = []; for (let p = 0; p < TR.LAP; p += 0.5) pts.push(wp(p, lat(p)));
  return { lat, near: (q) => pts.some((a) => Math.hypot(a[0] - q[0], a[2] - q[2]) < 1.5) };
}
// how far out from the road's outer edge (negative: in over the infield), at progress p → its lateral
function outLat(p, off) { const [r, l] = TR.edges(p), q = wp(p, r + 2); const s = fieldAt(q[0], q[2]).inside ? -1 : 1; return (s > 0 ? r : l) + s * off; }
function tram(pp, scr, c, sec) {
  if (!TRAM) return; const at = (p, y = 0, d = 0) => wp(p, TRAM.lat(p) + d, y), z0 = (p) => toView(c, at(p))[2];
  for (let p = 0; p < TR.LAP; p += 1) { const z = z0(p + 0.5); if (z < 0.3 || z > 46 || Math.abs(toView(c, at(p + 0.5))[0]) > z * 1.4 + 3) continue;
    pp.add(z + 0.6, () => { for (const d of [-0.28, 0.28]) line3(scr, c, at(p, 0.01, d), at(p + 1, 0.01, d), M); line3(scr, c, at(p, 1.3), at(p + 1, 1.3), S); // (the rails, the wire over them)
      if (p % 3 === 0) { line3(scr, c, at(p, 0, 0.55), at(p, 1.38, 0.55), K); line3(scr, c, at(p, 1.38, 0.55), at(p, 1.38, 0), K); } }); } // (a pole and its arm every few)
  const front = tramP(sec);
  for (let k = 0; k < 3; k++) { const p0 = front - k * 1.75, A = at(p0 - 1.6), B = at(p0), mid = at(p0 - 0.8, 0.4), v = toView(c, mid); if (v[2] < 0.3 || v[2] > 50 || Math.abs(v[0]) > v[2] * 1.4 + 3) continue;
    const L = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, ax = [(B[0] - A[0]) / L, 0, (B[2] - A[2]) / L], ay = [ax[2], 0, -ax[0]], o = [A[0] - ay[0] * 0.36, 0, A[2] - ay[2] * 0.36];
    const windows = (x, y) => (y % 4 === 0 ? K : (x + Math.floor(y / 4)) % 5 === 0 ? S : (y % 4 === 3 ? M : (x * 3 + y) % 7 ? W : H)); // (lit inside, a pillar between the panes)
    pp.add(v[2], () => { box(scr, c, o, ax, ay, L, 0.72, 0.12, 0.92, { top: M, side: windows, end: k === 0 ? H : S, dark: windows }); const top = at(p0 - 0.8, 0.92); line3(scr, c, top, at(p0 - 0.5, 1.3), K); }); }
}
// where the skybridge stands (Neon only): across the road at p, from … to (laterals), y0 … y1
function skyGeo() {
  if (THEME().plant !== 'block') return null; const want = TR.wrap(-22), st = STANDS.find((x) => TR.wrap(want - x.from) <= x.to - x.from) || STANDS[0]; if (!st) return null; // (the main grandstand: the one along the straight to the line; back up it, behind where the stand's tower and the gantry look)
  const p = st.from + Math.max(2, Math.min(st.to - st.from - 2, TR.wrap(want - st.from))), [r, l] = TR.edges(p), side = st.side, h = TR.at(p).h, fw = fwdOf(h), out = rightOf(h).map((v) => v * side);
  const near = (side > 0 ? r : l) + side * 1.1, from = (side > 0 ? l : r) - side * 5.5, to = near + side * (st.deep + 2.6), y0 = Math.max(1.35, st.h * 0.62), y1 = y0 + 0.62;
  return { p, r, l, side, fw, out, from, to, y0, y1 };
}
// Neon's skybridge: from a tower across the street, high over the road, into the main grandstand and on through it to
// a tower behind; glazed, lit inside, on legs
function skybridge(pp, scr, c) {
  const g = skyGeo(); if (!g) return; const { p, r, l, side, fw, out, from, to, y0, y1 } = g;
  const glass = (x, y) => (y % 3 === 0 ? K : (x + Math.floor(y / 3)) % 4 === 0 ? S : (x * 5 + y) % 9 ? H : W);
  for (let a = from; side > 0 ? a < to : a > to; a += side * 0.7) { const b = Math.max(Math.min(a + side * 0.7, Math.max(from, to)), Math.min(from, to)), q = wp(p - 0.45, side > 0 ? Math.min(a, b) : Math.max(a, b)), z = toView(c, wp(p, (a + b) / 2, y0))[2]; if (z < 0.3 || z > FAR) continue;
    pp.add(z, () => box(scr, c, q, out, fw, Math.abs(b - a), 0.9, y0, y1, { top: M, side: glass, end: S, dark: glass })); }
  for (const lat of [from, (side > 0 ? l : r) - side * 1.3, to]) { const z = toView(c, wp(p, lat))[2]; if (z > 0.3 && z < FAR) pp.add(z + 0.05, () => box(scr, c, wp(p - 0.2, lat - 0.2 * side), out, fw, 0.4, 0.4, 0, y0, { top: S, side: S, end: K })); } // (its legs)
  for (const [lat, hgt] of [[from - side * 2.4, 4.6], [to, 3.6]]) { const z = toView(c, wp(p, lat + side * 1.2))[2]; if (z > 0.3 && z < FAR) pp.add(z + 1.2, () => box(scr, c, wp(p - 1.2, lat), out, fw, 2.4, 2.4, 0, hgt, { top: S, side: (x, y) => ((x % 3 === 1 && y % 3 === 1) ? ((x * 7 + y * 3) % 5 ? W : H) : S), end: S, dark: (x, y) => ((x % 3 === 1 && y % 3 === 1) ? H : K) })); } // (a tower at each end)
}
// The country round a track with no race on it (the commercials, ui/channels/ads.js): its ground, its sky and its
// hour, what grows there, Neon's tram; no road, no walls, no stands. view: { at, look: [p, off, y] (progress round the
// track, how far out from its outer edge, height), fov }, or { world: true, at, look: [x, y, z] }; or in place of look,
// toward: a bearing to look along (lift: the height looked at, far off); day: the hour (DAY).
export function landscape(scr, id, view, sec, day = 0) {
  TR.useTrack(id); sync(); const was = [DAY, FAR]; DAY = day; FAR = view.far ?? 90;
  const place = (q) => (view.world ? q : wp(q[0], outLat(q[0], q[1]), q[2])), at = place(view.at), look = view.toward != null ? [at[0] + Math.cos(view.toward) * 40, view.lift ?? at[1], at[2] + Math.sin(view.toward) * 40] : place(view.look), c = camera(at, look, view.fov ?? 1.1);
  backdrop(scr, c, sec); const pp = painter(); growth(pp, scr, c); tram(pp, scr, c, sec); pp.flush(); nightfall(scr); [DAY, FAR] = was; return c;
}
// the course itself with no cars on it, from anywhere (view as landscape() takes it, `at` and `look` in the track's own
// terms [p, lateral, height] unless world): for looking round it (the TV lab) and for shots of the course
export function courseView(scr, id, view, sec, day = 0) {
  TR.useTrack(id); sync(); const was = DAY; DAY = day; const place = (q) => (view.world ? q : wp(q[0], q[1], q[2]));
  const c = camera(place(view.at), place(view.look), view.fov ?? 1.1); scene(scr, c, [], sec, { hype: 0.4 }); DAY = was; return c;
}
// where things are on a track: its lake, the sun's bearing, where the tram is at a second
export const landmarks = (id) => { TR.useTrack(id); sync(); return { lake: LAKE, sunA: THEMES[id]?.sunA ?? SUN_A, tramP: TRAM ? tramP : null, tramOut: TRAM_OUT }; };
// the ground a thing beside the road stands on: its corners (a city block: the box drawPlant() draws), or round a tree
function footprint(tr) {
  if (THEME().plant === 'block') { const f = [Math.cos(tr.h), 0, -Math.sin(tr.h)], r2 = [Math.sin(tr.h), 0, Math.cos(tr.h)], w = tr.w ?? tr.size ?? 1.4 + tr.r, dp = tr.dpt ?? w; return [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1], [0, 0.5]].map(([a, b2]) => [tr.pt[0] + f[0] * a * w + r2[0] * b2 * dp, 0, tr.pt[2] + f[2] * a * w + r2[2] * b2 * dp]); }
  return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b2]) => [tr.pt[0] + a * tr.r, 0, tr.pt[2] + b2 * tr.r]);
}
// The solid things a camera can be blocked by, as boxes (o: a corner, along and across: unit directions, len and wid:
// sizes, y0 … y1): stands, billboards, the bridge, the garages, the starter's stand. For checking the cameras' lines
// of sight (tests/fastcar.mjs).
function blockers() {
  const out = [], add = (o, along, across, len, wid, y0, y1) => out.push({ o, along, across, len, wid, y0, y1 });
  for (const st of STANDS) for (let p = st.from; p < st.to; p += 1) { const [r, l] = TR.edges(p), h = TR.at(p).h; add(wp(p, (st.side > 0 ? r : l) + st.side * 1.1), fwdOf(h), rightOf(h).map((v) => v * st.side), 1.02, st.deep, 0, st.h + (st.roof ? 0.8 : 0)); }
  for (const bd of BOARDS) { const [r, l] = TR.edges(bd.p), h = TR.at(bd.p).h; add(wp(bd.p - 1.3, (bd.side > 0 ? r : l) + bd.side * 0.9), fwdOf(h), rightOf(h), 2.6, 0.05, 0.4, 0.95); }
  if (BRIDGE) { const [r, l] = TR.edges(BRIDGE.p), h = TR.at(BRIDGE.p).h; add(wp(BRIDGE.p, l - 0.8), rightOf(h), fwdOf(h), r - l + 1.6, 0.1, 1.25, 1.65); }
  for (let p = TR.PIT.from - 1; p < TR.PIT.to + 1; p += 1.5) { const [, l] = TR.edges(p), h = TR.at(p).h; add(wp(p, l - 1.6), fwdOf(h), rightOf(h).map((v) => -v), 1.4, 0.9, 0, 0.6); }
  { const [, l] = TR.edges(0), h = TR.at(0).h; add(wp(-0.3, l - 0.75), fwdOf(h), rightOf(h), 0.6, 0.6, 0, 1.3); }
  { const g = skyGeo(); if (g) add(wp(g.p - 0.45, Math.min(g.from, g.to)), rightOf(TR.at(g.p).h), g.fw, Math.abs(g.to - g.from), 0.9, g.y0, g.y1); } // (Neon's skybridge over the road)
  return out;
}
// The low walls along both edges of the road (not where the pit lane's roads open off it), as cells of the ground a
// sight line low enough is stopped in: where the track folds back, the next part of the lap's walls too.
const WALL_CELL = 0.12, WALL_Y = 0.22;
function wallCells() {
  const out = new Set(), road = (p) => { const q = TR.wrap(p); return q >= PIT_IN - 0.5 && q <= PIT_OUT + 0.5; };
  for (let p = 0; p < TR.LAP; p += 0.05) { const [r, l] = TR.edges(p); for (const [e, s] of [[r, 1], [l, -1]]) { if (s === PIT_SIDE && road(p)) continue; for (const o of [0.5, 0.55, 0.6]) { const q = wp(p, e + s * o); out.add(Math.floor(q[0] / WALL_CELL) * 65536 + Math.floor(q[2] / WALL_CELL)); } } }
  return out;
}
// whether the straight line from a to b passes clear of every blocker, and over the walls
export function sightClear(a, b) {
  sync(); const walls = WALLS ??= (WORLDS.get(TR.TRACK.id).WALLS = wallCells());
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(len / 0.06));
  for (let k = 1; k < n; k++) {
    const t2 = k / n, x = a[0] + (b[0] - a[0]) * t2, y = a[1] + (b[1] - a[1]) * t2, z = a[2] + (b[2] - a[2]) * t2;
    if (y < WALL_Y && k < n - 1 && walls.has(Math.floor(x / WALL_CELL) * 65536 + Math.floor(z / WALL_CELL))) return false;
    for (const q of BLOCKERS) { if (y < q.y0 || y > q.y1) continue; const dx = x - q.o[0], dz = z - q.o[2], u = dx * q.along[0] + dz * q.along[2], w = dx * q.across[0] + dz * q.across[2], th = q.wid < 0.2 ? 0.05 : 0; if (u >= 0 && u <= q.len && w >= -th && w <= q.wid + th) return false; } // (a board or the bridge is thin: thickened a step's worth, so no step goes through it)
  }
  return true;
}
export const camAt = (cam) => { sync(); const [cp, lat] = TR.camSpot(cam); return wp(cp, lat, cam.y); };
export const blockersNow = () => { sync(); return BLOCKERS; };
// whether a billboard would stand between a camera and the road it covers (any lane, anywhere on its stretch)
function boardInView(bd) {
  const lat = boardLat(bd), h = TR.at(bd.p).h, f = fwdOf(h), o = wp(bd.p - 1.3, lat), n = rightOf(h);
  const hits = (a, b) => { const len = Math.hypot(b[0] - a[0], b[2] - a[2]), k = Math.max(2, Math.ceil(len / 0.04)); for (let i = 1; i < k; i++) { const t2 = i / k, y = a[1] + (b[1] - a[1]) * t2; if (y < 0.36 || y > 0.99) continue; const dx = a[0] + (b[0] - a[0]) * t2 - o[0], dz = a[2] + (b[2] - a[2]) * t2 - o[2], u = dx * f[0] + dz * f[2], w = dx * n[0] + dz * n[2]; if (u >= 0 && u <= 2.6 && Math.abs(w) < 0.06) return true; } return false; };
  for (const cam of TR.CAMERAS) { if (cam.id === 'pits') continue; const [cp, cl] = TR.camSpot(cam), at = wp(cp, cl, cam.y), [a, b] = cam.cover, len = TR.wrap(b - a) || TR.LAP; if (Math.hypot(at[0] - o[0], at[2] - o[2]) > len + 30) continue;
    for (let k = 0; k <= len; k += 1) for (const l of [2, TR.MID_LANE, 6]) if (hits(at, wp(a + k, TR.laneLat(l), 0.12))) return true; }
  return false;
}
// whether a spot is inside a blocker, or inside a stand as it is drawn (a run round a bend, no gaps between its strips)
export function camInside(q, pad = 0) {
  sync(); if (BLOCKERS.some((b) => { const dx = q[0] - b.o[0], dz = q[2] - b.o[2], u = dx * b.along[0] + dz * b.along[2], w = dx * b.across[0] + dz * b.across[2]; return u >= -pad && u <= b.len + pad && w >= -pad && w <= b.wid + pad && q[1] >= b.y0 - pad && q[1] <= b.y1 + pad; })) return true;
  for (const st of STANDS) for (let p = st.from; p <= st.to; p += 0.1) { const [r, l] = TR.edges(p), e = (st.side > 0 ? r : l) + st.side * 1.1, a = wp(p, e - st.side * pad), b = wp(p, e + st.side * (st.deep + pad)), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), u = ((q[0] - a[0]) * dx + (q[2] - a[2]) * dz) / L, w = Math.abs((q[0] - a[0]) * dz - (q[2] - a[2]) * dx) / L; if (u >= 0 && u <= L && w < 0.08 && q[1] <= st.h + (st.roof ? 0.8 : 0) + pad) return true; }
  return false;
}
export const propsNow = () => { sync(); return { trees: TREES, mesas: MESAS, resort: RESORT, stands: STANDS, plant: THEME().plant }; }; // (what stands round the track, for checking the cameras: tests/fastcar.mjs)
export { wp };


// ---------- the tracks' looks ----------
// Each track has its own look: Paradise, the casino's own resort (hotel towers crowned like the House's kings, palms);
// Sunset, a low sun on the horizon over the mesas, palms and cactus; Neon, a city all round, towers lit window by
// window and signs, blocks of buildings along the streets; Lakeside, a lake in the infield, pines; Canyon, red rock
// walls and mesas, boulders and cactus. horizon(): one column of the skyline at bearing a; plant: what grows (or
// stands) beside the road.
// One column of a tower on the skyline: its wall, lit window by window. The skyline is in two layers, the far one
// hazed (a tone lighter, its windows dim) behind the near one.
const tower = (scr, x, top, h, lit, col = K) => { for (let y = Math.max(0, top - h); y < top; y++) scr.px[y * SW + x] = lit && (y % 3 === 1) && ((x + y) % 2 === 0) ? (col === K || col === S ? ((x * 7 + y) % 5 ? W : H) : H) : col; };
// a low sun on the horizon at bearing sunA, banded, its glow round it (one column, at bearing a)
const SUN_A = Math.atan2(SUN[2], SUN[0]); // (the bearing the light comes from: the shadows fall away from it)
const wrapA = (d) => Math.atan2(Math.sin(d), Math.cos(d));
// (lift: how high the sun stands over the horizon, in radians: up in the sky a whole disc; down at the horizon cut by
// it and banded; under it, only its glow, fading)
function lowSun(scr, x, a, top, F, sunA, r = 0.16, lift = 0) {
  const d = wrapA(a - sunA), base = Math.round(top - lift * F), up = lift > 0.08, glowK = lift < -r ? Math.max(0, 1 + (lift + r) / 0.12) : 1;
  if (Math.abs(d) < r * 2.2 && glowK > 0) { const gh = Math.round(F * Math.sqrt(r * r * 4.84 - d * d) * 0.8 * glowK); for (let y = Math.max(0, base - gh); y < Math.min(top, up ? base + gh : top); y++) if ((x + y) % 2 === 0 || Math.abs(base - y) < gh * 0.5) scr.px[y * SW + x] = W; }
  if (Math.abs(d) < r) { const hh = Math.round(F * Math.sqrt(r * r - d * d) * 0.9); for (let y = Math.max(0, base - hh); y < Math.min(top, up ? base + hh : base); y++) scr.px[y * SW + x] = up ? W : (base - y) % 4 === 1 ? E : (base - y) % 4 === 2 ? H : W; }
}
// The hour as the race wears on (DAY: 0 at the start, 1 at the flag). Sunset goes from the sun going down into the sea
// to night (the sky deepening, the stars out, the city's windows coming on, the land falling into the dark); Canyon
// from the middle of the day (the sun high, the sky pale) to the sun setting behind the mesas near the end. Every
// other track keeps its hour. → { sky, haze, night (stars, no clouds), lift (the sun's height), dark (steps the land
// is taken down: night), lit (the share of the city's windows on) }
let DAY = 0;
const dayOf = (show, sec) => (show.kind === 'race' && show.r ? Math.max(0, Math.min(1, (sec - show.t0) / Math.max(1, show.r.finish.b * beatSecs()))) : 0);
function hour(th) {
  const k = DAY;
  if (th === THEMES.sunset) { const n = Math.max(0, (k - 0.2) / 0.8); return { sky: n < 0.3 ? [M, E, H, W] : n < 0.62 ? [S, M, E, H] : [K, K, S, M], haze: n < 0.5 ? [H, E] : [M, S], night: n > 0.6, lift: 0.03 - k * 0.42, dark: Math.min(2, n * 2.4), lit: 0.6 + n * 0.35 }; }
  if (th === THEMES.canyon) { const s = Math.min(1, k / 0.88); return { sky: s < 0.45 ? [H, W, W] : s < 0.8 ? [E, H, W] : [M, E, H, W], haze: [W, H], night: false, lift: 0.5 * (1 - s) ** 1.2, dark: 0, lit: 0 }; }
  return { sky: th.sky, haze: th.haze, night: th.night, lift: 0, dark: 0, lit: 0.6 };
}
// the night falling over the land (hour().dark): everything a step or two down, dithered, but what is lit (the white)
function nightfall(scr) {
  const n = hour(THEME()).dark; if (n <= 0) return;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const i = y * SW + x; if (scr.px[i] === W) continue; const k = Math.floor(n + ((x * 3 + y * 2) % 4) / 4 - 0.25); if (k > 0) scr.px[i] = darker(scr.px[i], k); }
}
// The ground (THEMES ground()): g, the field at the spot (fieldAt: d from the road's edge, inside the loop, the
// nearest progress); gx, gz the spot; x, y the pixel; k how far off; sec the clock; ray() the pixel's bearing.
// The shore outside the road (Paradise, Sunset): the beach (sand wide), the surf lapping it, the shallows (over a reef,
// its coral in dark patches, or plain), the drop and the dark sea, waves rolling in here and there, and the low sun's
// glitter across the water (glit: how wide its path)
function shore(th, g, gx, gz, x, y, k, sec, ray, sand = 3, reef = true, glit = 0.1) {
  const d = g.d;
      if (d < sand) return d > sand - 0.4 ? H : (x * 3 + y) % 7 === 0 ? H : W; // (white sand, the wet edge a tone down)
      if (d < sand + 0.4) return Math.sin(sec * 1.6 + g.p * 0.9) > -0.2 ? W : H; // (the surf lapping the beach)
      if (d < sand + 3) { const coral = reef && hash(Math.floor(gx * 1.2) * 57 + Math.floor(gz * 1.2) * 131) > 0.7; return coral ? ((x + y) % 2 ? M : E) : (x + y) % 2 ? H : E; } // (the shallows over the reef)
      if (d < sand + 3.8) return (x + y) % 2 ? M : S; // (the drop)
      const glint = Math.abs(wrapA(ray() - th.sunA)) < glit + 0.002 * k && (x * 5 + y * 3 + Math.floor(sec * 5)) % 4 === 0; if (glint) return y % 2 ? W : H; // (the sun's path across the water)
      const ph = (d * 0.45 - sec * 0.3) % 2.5, crest = ph > 0 && ph < 0.1 && hash(Math.floor(g.p / 3) * 17 + Math.floor((d * 0.45 - sec * 0.3) / 2.5) * 7) > 0.45; if (crest && d < 60) return k < 40 ? H : M; // (a wave coming in, here and there)
      return d > 14 && (x + y) % 2 ? K : S;
}
const grass = (g, gx, gz, x, y, k) => { const tile = (Math.floor(gx / 2) + Math.floor(gz / 2)) & 1; return k < 30 ? (tile ? M : E) : k < 44 ? (tile && (x + y) % 2 === 0 ? M : E) : k > 58 && (x + y * 2) % 4 === 0 ? H : E; };
const THEMES = {
  // Paradise at sunrise: the resort on its island, lawns in the infield; outside the road a white beach, the coral
  // shallows (light, the coral in dark patches), a quick drop and the dark sea, waves rolling in now and then, the
  // sun coming up over it and its glitter across the water
  paradise: { resort: true, landTo: 2.6, ridge: 0, ridgeCol: S, plant: 'palm', sign: 'PARADISE', sky: [M, E, H, W], haze: [E, M], sunA: SUN_A,
    treeOn: (g) => g.inside || g.d < 2.7, treeReach: 1.5,
    ground(g, gx, gz, x, y, k, sec, ray) {
      if (g.inside) { const st = Math.floor((gx + gz) / 1.5) & 1; return g.d < 0.6 ? H : st ? E : (x + y) % 3 === 0 ? M : E; } // (the lawns, mown in stripes)
      return shore(this, g, gx, gz, x, y, k, sec, ray); },
    horizon(scr, x, a, top, hz, F) { // (the sun rising over the sea; the rest of the resort across the bay: towers crowned with three points, a dome or two, more behind in the haze)
      lowSun(scr, x, a, top, F, this.sunA, 0.14);
      { const dd = Math.abs(wrapA(a - this.sunA)); if (dd < 1.2 || dd > 2.9) return; } // (across the bay, away from the sun)
      { const tw = Math.floor(a * 17 + 0.4), w = hash(tw + 90); if (w > 0.45) tower(scr, x, top, 14 + Math.round(hash(tw + 93) * 14), true, M); }
      const tw = Math.floor(a * 26), w = hash(tw); if (w < 0.25) return;
      const h = 8 + Math.round(hash(tw + 3) * 16), xi = Math.floor(a * 26 * 6) % 6; tower(scr, x, top, h, true, xi === 5 ? K : S); // (each tower's far side in shade)
      if (w > 0.7 && (xi === 1 || xi === 3 || xi === 5)) for (let y = top - h - 3; y < top - h; y++) if (y >= 0) scr.px[y * SW + x] = H; // (the crown's points, catching the sun)
      if (w > 0.45 && w <= 0.7 && xi >= 2 && xi <= 3) for (let y = top - h - 2; y < top - h; y++) if (y >= 0) scr.px[y * SW + x] = E; } },
  // Sunset: the beach at sundown and the city on the bay. A boardwalk and a plaza of palms in the infield; outside
  // the road a wide pale beach, the surf, the sandy shallows and the sea, the sun going down into it, its path of light
  // across the water; across the bay the city's towers in silhouette against the glow, their windows coming on.
  sunset: { resort: true, landTo: 3.2, ridge: 0, ridgeCol: S, plant: 'palm', sign: 'SUNSET', sky: [M, E, H, W], haze: [H, E], sunA: SUN_A,
    treeOn: (g) => g.inside || g.d < 3.2, treeReach: 2,
    ground(g, gx, gz, x, y, k, sec, ray) {
      if (g.inside) { if (g.d < 1.6) { const plank = Math.floor((g.p * 3) % 2) ? H : W; return (Math.floor(g.d * 4) % 2 === 0 && k < 26) ? E : plank; } // (the boardwalk along the road)
        const u = gx * 1.4, v = gz * 1.4; if (k < 30 && (Math.abs(u - Math.round(u)) < 0.06 || Math.abs(v - Math.round(v)) < 0.06)) return M; return (Math.floor(u) + Math.floor(v)) & 1 ? H : E; } // (the plaza, paved in squares)
      const v = shore(this, g, gx, gz, x, y, k, sec, ray, 3.6, false, hour(this).dark > 0.6 ? 0 : 0.2); return v === W && hour(this).dark > 0.6 ? H : v; }, // (by night the sand no longer white, the sun's path gone)
    horizon(scr, x, a, top, hz, F) {
      const tm = hour(this); lowSun(scr, x, a, top, F, this.sunA, 0.2, tm.lift);
      const dd = Math.abs(wrapA(a - this.sunA)); if (dd < 1.0) return; // (open sea under the sun; the city round the rest of the bay)
      { const tw = Math.floor(a * 16 + 0.3), w = hash(tw + 31); if (w > 0.25) tower(scr, x, top, 16 + Math.round(hash(tw + 37) * 20), (x + tw) % 3 === 0, M); } // (the far rank, hazed)
      const tw = Math.floor(a * 28), w = hash(tw + 13); if (w < 0.2) return; const h = 8 + Math.round(hash(tw + 17) * 22);
      tower(scr, x, top, h, hash(tw + 19) > 1 - tm.lit, K); // (the near rank in silhouette, its windows coming on as night falls)
      if (w > 0.85) for (let y = top - h - 4; y < top - h; y++) if (y >= 0 && Math.floor(a * 28 * 6) % 6 === 2) scr.px[y * SW + x] = K; } }, // (a mast on the tallest)
  // Neon by night: black streets everywhere, lit at the corners, the city all round, towers lit window by window, and
  // its set pieces glowing over it (a wheel turning, a spire with its beacon, the searchlights, a sign on a tower)
  neon: { ridge: 0, ridgeCol: K, plant: 'block', sign: 'NEON', sky: [K, K, S, M], haze: [S, K], night: true,
    ground(g, gx, gz, x, y, k) {
      if (g.d < 0.7 || !CITY) return K;
      const q = CITY.at(gx, gz), hs = STREET / 2;
      if (q.du < hs || q.dv < hs) { const centre = q.du < hs ? Math.abs(q.du) < 0.07 && Math.floor(q.v * 1.4) % 2 : Math.abs(q.dv) < 0.07 && Math.floor(q.u * 1.4) % 2; return centre && k < 36 ? M : K; } // (the road, its centre line dashed)
      const lamp = Math.hypot(q.du - hs, q.dv - hs);
      if (lamp < 0.5) return (x + y) % 2 ? E : M; if (lamp < 1.1 && (x + y) % 2 === 0) return M; // (a pool of lamplight at each corner)
      return (q.du < hs + 0.25 || q.dv < hs + 0.25) && k < 40 ? M : S; }, // (the kerb, the pavement)
    horizon(scr, x, a, top) { // (towers all round, lit, a sign on some; a second rank of them behind)
      { const tw = Math.floor(a * 19 + 0.3), w = hash(tw + 51); if (w > 0.2) tower(scr, x, top, 22 + Math.round(hash(tw + 57) * 22), true, S); }
      const tw = Math.floor(a * 30), w = hash(tw + 7), h = 10 + Math.round(hash(tw + 11) * 26); if (w < 0.1) return; tower(scr, x, top, h, true);
      if (w > 0.8) for (let y = top - h + 2; y < top - h + 5; y++) if (y >= 0) scr.px[y * SW + x] = (x + y) % 2 ? W : H; },
    pieces: (scr, c, hz, F, sec, at) => neonPieces(scr, c, hz, F, sec, at) },
  // Lakeside: a dark lake in the infield, mown grass by the road and the forest floor beyond, under tall dark pines
  lakeside: { ridge: 1.3, ridgeCol: K, plant: 'pine', sign: 'LAKESIDE', sky: [E, H, W], haze: [M, S],
    treeStep: 1.1, treeSkip: 0.2, treeReach: 10, treeTall: 1.9,
    ground(g, gx, gz, x, y, k) {
      if (g.d < 2.4) return grass(g, gx, gz, x, y, k);
      const n = hash(Math.floor(gx * 2) * 31 + Math.floor(gz * 2) * 17); return n > 0.8 ? M : n < 0.12 ? K : (x + y) % 3 === 0 && k < 30 ? M : S; }, // (needles and shade under the pines)
    horizon(scr, x, a, top) { const j = Math.floor(a * 50), hh = 5 + ((j * 7) % 7); for (let y = Math.max(0, top - hh); y < top; y++) if (Math.abs((x % 5) - 2) * 3 <= top - y + 1) scr.px[y * SW + x] = x % 5 < 2 ? S : K; } }, // (tall pines along the ridge, dark, one side of each in the light)
  // Canyon at sunset: pale sand all round, rippled, cactus and boulders, plateaus standing out in it, the sun going
  // down behind the banded mesas
  canyon: { ridge: 2.4, ridgeCol: S, plant: 'desert', sign: 'CANYON', sky: [E, H, W], haze: [W, H], mesas: true, sunA: SUN_A,
    ground(g, gx, gz, x, y, k) {
      if (g.d < 0.8) return W; // (the run-off, packed hard)
      const s2 = Math.sin(gx * 1.3 + Math.sin(gz * 0.35) * 2.2); if (k < 34 && s2 > 0.94) return W; if (k < 22 && s2 < -0.985) return E; // (ripples in the sand, a thin shadow behind each)
      const q = k < 8 ? 10 : 4, n = hash(Math.floor(gx * q) * 7 + Math.floor(gz * q) * 131); if (k < 30 && n > 0.992) return M; // (a pebble)
      return n > 0.86 ? W : H; }, // (the sand, speckled where it lies; finer close to)
    horizon(scr, x, a, top, hz, F) { // (red rock: banded mesas over the canyon rim, paler ones far off; the sun going down behind)
      lowSun(scr, x, a, top - 6, F, this.sunA, 0.18, hour(this).lift);
      { const m = Math.floor(a * 5 + 0.5), mh = hash(m + 25) > 0.35 ? 12 + Math.round(hash(m + 21) * 9) : 0; for (let y = Math.max(0, top - mh); y < top; y++) scr.px[y * SW + x] = (y % 6 === 0) ? S : M; }
      const m = Math.floor(a * 8), mh = hash(m + 5) > 0.4 ? 6 + Math.round(hash(m + 1) * 10) : 0; for (let y = Math.max(0, top - mh); y < top; y++) scr.px[y * SW + x] = (y % 5 === 0) ? K : (y % 5 === 2 && (x + y) % 2) ? M : S; } },
};
// Neon's set pieces over the skyline, each at its bearing: the big wheel turning, its rim lit bulb by bulb; a spire with
// its beacon blinking; two searchlights swinging up into the night; a lit sign on a tower, its letters chasing.
function neonPieces(scr, c, hz, F, sec, at) {
  const onSky = (a, rise) => { const v = toView(c, [at[0] + Math.cos(a) * 1000, at[1] + rise * 1000, at[2] + Math.sin(a) * 1000]); return v[2] > 1 ? project(c, v) : null; };
  const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < SW && y >= 0 && y < hz) scr.px[y * SW + x] = col; };
  { const p = onSky(1.0, 0.06); if (p) { const R = Math.max(4, F * 0.07), cx = p[0], cy = p[1]; // (the wheel)
    for (let i = 0; i < 8; i++) { const t2 = (i / 8) * Math.PI * 2 + sec * 0.25; for (let r = 1; r < R; r += 1) put(cx + Math.cos(t2) * r, cy + Math.sin(t2) * r, M); }
    for (let i = 0; i < 48; i++) { const t2 = (i / 48) * Math.PI * 2 + sec * 0.25; put(cx + Math.cos(t2) * R, cy + Math.sin(t2) * R, (i + Math.floor(sec * 6)) % 4 ? H : W); }
    for (let y = 0; y < R + 3; y++) { put(cx - y * 0.35, cy + y, S); put(cx + y * 0.35, cy + y, S); } put(cx, cy, W); } }
  for (const sa of [2.7, -1.3]) { const p = onSky(sa, 0.015); if (p) { const h = Math.max(10, F * 0.13); for (let y = 0; y < h; y++) { const w2 = Math.max(0, Math.round((1 - y / h) * 3)); for (let dx = -w2; dx <= w2; dx++) put(p[0] + dx, p[1] - y, y % 4 === 0 ? M : S); } if (Math.sin(sec * 4) > 0) { put(p[0], p[1] - h - 1, W); put(p[0] - 1, p[1] - h - 1, H); put(p[0] + 1, p[1] - h - 1, H); put(p[0], p[1] - h - 2, H); } } } // (the spire)
  for (const [a, ph] of [[4.1, 0], [4.5, 2]]) { const p = onSky(a, 0); if (!p) continue; const sw = Math.sin(sec * 0.5 + ph) * 0.6, len = F * 0.5; // (the searchlights)
    for (let r = 0; r < len; r++) { const w2 = 1 + r * 0.06, x0 = p[0] + Math.sin(sw) * r, y0 = p[1] - Math.cos(sw) * r; for (let dx = -w2; dx <= w2; dx++) if ((Math.round(x0 + dx) + Math.round(y0)) % (r < len * 0.5 ? 2 : 3) === 0) put(x0 + dx, y0, r < len * 0.3 ? H : E); } }
  for (const sa of [5.6, 3.6, 0.2]) { const p = onSky(sa, 0.05); if (p) { const w2 = Math.max(8, F * 0.12), h = Math.max(3, w2 * 0.3); for (let y = 0; y < h; y++) for (let dx = 0; dx < w2; dx++) { const on = (Math.floor(dx / 2) + Math.floor(sec * 5)) % 5; put(p[0] - w2 / 2 + dx, p[1] - y, y === 0 || y === Math.ceil(h) - 1 ? W : on ? (y % 2 ? H : W) : M); } } } // (the sign, its letters chasing)
}
const THEME = () => THEMES[TR.TRACK.id] || THEMES.paradise;
// The lake, for a track that has one (its layout's lake: { on: a section, r }): water round the middle of that section,
// the road crossing it on a bridge; not a circle but a shore that bays and juts (its radius changes round it).
// [x, z, r] on the ground (r its middling radius), and dist(x, z): how far a spot is outside the shore (inside: less
// than 0)
let LAKE = null;
function lakeOf() {
  const def = TR.TRACK.lake; if (!def) return null;
  const sec = TR.SECTIONS.find((x) => x.id === def.on), c = wp((sec.from + sec.to) / 2, 0), R = def.r, ph = [hash(31) * 6.3, hash(32) * 6.3, hash(33) * 6.3];
  const rad = (a) => R * (1 + 0.3 * Math.sin(2 * a + ph[0]) + 0.17 * Math.sin(3 * a + ph[1]) + 0.08 * Math.sin(5 * a + ph[2]));
  return Object.assign([c[0], c[2], R], { dist: (x, z) => Math.hypot(x - c[0], z - c[2]) - rad(Math.atan2(z - c[2], x - c[0])) });
}
const overWater = (q) => !!LAKE && LAKE.dist(q[0], q[2]) < 0;

// the sky, the grass (a world-anchored check so the ground moves under the camera), the lake if there is one, and the
// horizon
function backdrop(scr, c, sec) {
  const { F, cx, cy, at } = c, far = [at[0] + c.f[0] * 1000, at[1], at[2] + c.f[2] * 1000], hz = project(c, toView(c, far))[1];
  const th = THEME(), tm = hour(th), sky = tm.sky || [H, W], hzr = Math.max(8, hz), haze = tm.haze || [H, E], ground = th.ground;
  for (let y = 0; y < SH; y++) {
    const row = y * SW;
    // the sky: deepest overhead, paling to the horizon, each tone dithered into the next
    const sf = Math.min(0.999, Math.max(0, y / hzr)) * (sky.length - 1), si = Math.floor(sf), sk = sf - si;
    for (let x = 0; x < SW; x++) {
      const dx = (x + 0.5 - cx) / F, dy = -(y + 0.5 - cy) / F;
      const d1 = c.f[1] + c.r[1] * dx + c.u[1] * dy;
      if (d1 >= -1e-4) { // (a night sky: stars, a few of them twinkling)
        if (tm.night && y < hz - 8 && hash(x * 31 + y * 173) > 0.982) { scr.px[row + x] = hash(x + y * 7 + Math.floor(sec * 1.5)) > 0.2 ? W : H; continue; }
        scr.px[row + x] = sk > 0.75 || (sk > 0.5 && (x + y) % 2 === 0) || (sk > 0.3 && x % 2 === 0 && y % 2 === 0) ? sky[si + 1] : sky[si]; continue; }
      const k = -at[1] / d1; if (k > FAR) { scr.px[row + x] = k > FAR * 2.5 || (x + y) % 2 === 0 ? haze[0] : haze[1]; continue; } // (far off, the ground pales into the haze)
      const gx = at[0] + k * (c.f[0] + c.r[0] * dx + c.u[0] * dy), gz = at[2] + k * (c.f[2] + c.r[2] * dx + c.u[2] * dy);
      if (LAKE) { const ld = LAKE.dist(gx, gz); if (ld < 0) { // (the lake: dark water, deepest in the middle, the shallows at the shore, glints moving on it)
        scr.px[row + x] = y % 4 === 0 && (x + Math.floor(gx * 3 + sec * 2)) % 9 === 0 ? H : y % 4 === 2 && (x + Math.floor(gx * 2 - sec)) % 11 === 0 ? E : ld > -0.4 ? M : ld > -1.4 ? S : (x + y) % 4 ? K : S; continue; }
        if (ld < 0.35) { scr.px[row + x] = E; continue; } } // (its shore)
      // the ground, in the track's own look (THEMES ground()); else grass, mown in squares (a world-anchored check),
      // further off the check fading out, then the haze coming in
      scr.px[row + x] = ground ? ground.call(th, fieldAt(gx, gz), gx, gz, x, y, k, sec, () => Math.atan2(c.f[2] + c.r[2] * dx + c.u[2] * dy, c.f[0] + c.r[0] * dx + c.u[0] * dy)) : grass(null, gx, gz, x, y, k);
    }
  }
  // the horizon, by compass bearing, in the track's own look (THEMES): a far ridge in the haze, the near one over it
  for (let x = 0; x < SW; x++) {
    const dx = (x + 0.5 - cx) / F, bx = c.f[0] + c.r[0] * dx, bz = c.f[2] + c.r[2] * dx, a = Math.atan2(bz, bx);
    const rise = th.ridge * (0.035 + 0.022 * Math.sin(a * 3) + 0.014 * Math.sin(a * 7 + 1)), top = Math.round(hz - F * rise);
    const rise2 = th.ridge * (0.062 + 0.03 * Math.sin(a * 2.3 + 2) + 0.012 * Math.sin(a * 9)), top2 = Math.round(hz - F * rise2);
    for (let y = Math.max(0, top2); y < Math.min(SH, Math.round(hz)); y++) scr.px[y * SW + x] = M;
    for (let y = Math.max(0, top); y < Math.min(SH, Math.round(hz)); y++) scr.px[y * SW + x] = th.ridgeCol;
    th.horizon(scr, x, a, top, hz, F, sec);
  }
  if (th.pieces) th.pieces(scr, c, hz, F, sec, at); // (the set pieces over the skyline)
  // a cloud or two drifting: white on top, a tone down underneath (none by night)
  if (!tm.night) for (let i = 0; i < 3; i++) { const bx = ((i * 70 + sec * 2) % 220) - 30, by = 8 + i * 9; if (by < hz - 10) { for (const [ox, oy, rx] of [[0, 1, 9], [8, -1, 6], [-8, 2, 5]]) scr.ellipse(Math.round(bx + ox), by + oy, rx, 2, sky[0] === H ? E : H); for (const [ox, oy, rx] of [[0, 0, 9], [8, -2, 6], [-8, 1, 5]]) scr.ellipse(Math.round(bx + ox), by + oy, rx, 2, W); } }
}

// where a billboard stands: off the edge of the road on its side
const boardLat = (bd) => { const [r, l] = TR.edges(bd.p); return (bd.side > 0 ? r : l) + bd.side * 0.9; };
// the flat things on the ground: the road, the pit lane, kerbs, lines, the start line
function flats(pp, scr, c) {
  for (let k = 0; k < ROAD.length; k++) {
    const a = ROAD[k], b = ROAD[(k + 1) % ROAD.length], mid = toView(c, wp(a.p + STEP / 2, 0));
    if (mid[2] < -6 || mid[2] > FAR || Math.abs(mid[0]) > mid[2] * 1.4 + 6) continue;
    const z = mid[2];
    pp.add(z + 0.2, () => poly(scr, c, [wp(a.p, a.r), wp(b.p, b.r), wp(b.p, b.l), wp(a.p, a.l)], S));
    if (inPit(a.p)) pp.add(z + 0.15, () => { poly(scr, c, [wp(a.p, a.l - 0.1), wp(b.p, b.l - 0.1), wp(b.p, b.l - 1.35), wp(a.p, a.l - 1.35)], M); if (z < 30 && Math.round(a.p * 2) % 3 === 0) poly(scr, c, [wp(a.p, a.l - 0.7), wp(a.p + 0.06, a.l - 0.7), wp(a.p + 0.06, a.l - 1.3), wp(a.p, a.l - 1.3)], H); }); // (the pit lane's concrete, a box marked every so often)
    if (z < 26) pp.add(z, () => {
      // the edges, and kerbs on the corners (in blocks); no lane lines
      const kerb = a.sec.kind !== 'straight';
      for (const [e0, e1, side] of [[a.r, b.r, 1], [a.l, b.l, -1]]) {
        if (kerb) poly(scr, c, [wp(a.p, e0), wp(b.p, e1), wp(b.p, e1 + side * 0.18), wp(a.p, e0 + side * 0.18)], k & 1 ? W : M);
        else line3(scr, c, wp(a.p, e0 - side * 0.04, 0.001), wp(b.p, e1 - side * 0.04, 0.001), W);
      }
    });
  }
  // shadows on the ground: under the bridge, behind each board (away from the sun)
  const shade = shadowFill(scr), lay = (pts, dz) => { const z = toView(c, pts[0])[2]; if (z > -2 && z < FAR * 0.7) pp.add(z + dz, () => poly(scr, c, pts.map(([x, , zz]) => [x, 0.003, zz]), shade)); };
  if (BRIDGE) { const [r, l] = TR.edges(BRIDGE.p), a = wp(BRIDGE.p - 0.25, r + 0.8), b = wp(BRIDGE.p - 0.25, l - 0.8), a2 = wp(BRIDGE.p + 0.25, r + 0.8), b2 = wp(BRIDGE.p + 0.25, l - 0.8), o = [-SUN[0] * 1.1, 0, -SUN[2] * 1.1]; lay([a, b, b2, a2].map((q) => [q[0] + o[0], 0, q[2] + o[2]]), -0.3); }
  for (const bd of BOARDS) { const lat = boardLat(bd), a = wp(bd.p - 1.3, lat), b = wp(bd.p + 1.3, lat), o = [-SUN[0] * 0.7, 0, -SUN[2] * 0.7]; lay([a, b, [b[0] + o[0], 0, b[2] + o[2]], [a[0] + o[0], 0, a[2] + o[2]]], -0.3); }
  for (const Q of SHADE.slice((BRIDGE ? 1 : 0) + BOARDS.length)) lay(Q.map(([x, z]) => [x, 0, z]), -0.3); // (the grandstands', across the road: AF-4)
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
    const r = poly(scr, c, m, nrm[1] ? col : faceTone((nrm[0] * SUN[0] + nrm[2] * SUN[2] < -0.2 && cols.dark) || col, nrm), mark); // (cols.dark: what a patterned side shows turned from the sun)
    if (r) bb = bb ? [Math.min(bb[0], r[0]), Math.min(bb[1], r[1]), Math.max(bb[2], r[2]), Math.max(bb[3], r[3])] : r;
  }
  return bb;
}

// a box at any angle: corner o, its edges along ax, ay, az (unit) la, lb, lc long; the faces turned from the camera left
// out; the face along +az takes cols.top, −az the dark underside
function obox(scr, c, o, ax, ay, az, la, lb, lc, cols, mark = null) {
  const P = (a, b, y) => [o[0] + ax[0] * a + ay[0] * b + az[0] * y, o[1] + ax[1] * a + ay[1] * b + az[1] * y, o[2] + ax[2] * a + ay[2] * b + az[2] * y];
  const v = [P(0, 0, 0), P(la, 0, 0), P(la, lb, 0), P(0, lb, 0), P(0, 0, lc), P(la, 0, lc), P(la, lb, lc), P(0, lb, lc)], neg = (x) => x.map((k) => -k);
  const faces = [[[4, 5, 6, 7], az, cols.top], [[0, 3, 2, 1], neg(az), K], [[0, 1, 5, 4], neg(ay), cols.side], [[2, 3, 7, 6], ay, cols.side], [[1, 2, 6, 5], ax, cols.end ?? cols.side], [[3, 0, 4, 7], neg(ax), cols.end ?? cols.side]];
  let bb = null;
  for (const [ix, nrm, col] of faces) {
    if (col == null) continue;
    const m = ix.map((i) => v[i]), cxp = m.reduce((s2, p2) => s2 + p2[0], 0) / 4, cyp = m.reduce((s2, p2) => s2 + p2[1], 0) / 4, czp = m.reduce((s2, p2) => s2 + p2[2], 0) / 4;
    if ((c.at[0] - cxp) * nrm[0] + (c.at[1] - cyp) * nrm[1] + (c.at[2] - czp) * nrm[2] <= 0) continue;
    const got = poly(scr, c, m, Math.abs(nrm[1]) > 0.7 ? col : faceTone(col, nrm), mark);
    if (got) bb = bb ? [Math.min(bb[0], got[0]), Math.min(bb[1], got[1]), Math.max(bb[2], got[2]), Math.max(bb[3], got[3])] : got;
  }
  return bb;
}

// the things standing up: walls, stands, boards, the bridge, garages, trees, the starter's stand
function scenery(pp, scr, c, sec, hype, flag) {
  const seen = (pt, pad = 4) => { const v = toView(c, pt); return v[2] > -pad && v[2] < FAR && Math.abs(v[0]) < v[2] * 1.4 + pad ? v[2] : null; };
  // walls: low, both sides; along the pit lane a low pit wall between it and the track, and along the roads in and out
  // the wall stands back beyond them (the road open to the track)
  for (let k = 0; k < ROAD.length; k += 2) {
    const a = ROAD[k], b = ROAD[(k + 2) % ROAD.length];
    for (const side of [1, -1]) {
      const road = side === PIT_SIDE && inPit(a.p), pit = road && TR.wrap(a.p) >= TR.PIT.from && TR.wrap(a.p) < TR.PIT.to, off = pit ? -0.08 : road ? -1.2 : side * 0.55, la = (side > 0 ? a.r : a.l) + off, lb = (side > 0 ? b.r : b.l) + off;
      const z = seen(wp(a.p + 0.5, la)); if (z == null) continue;
      const hgt = pit ? 0.12 : 0.22;
      if (overWater(wp(a.p, la))) { pp.add(z, () => { // (on the bridge: the deck's edge over the water, a rail along it on posts, a pier down into the lake now and then)
        poly(scr, c, [wp(a.p, la, 0), wp(b.p, lb, 0), wp(b.p, lb, -0.4), wp(a.p, la, -0.4)], S); line3(scr, c, wp(a.p, la, -0.4), wp(b.p, lb, -0.4), K);
        line3(scr, c, wp(a.p, la, 0.2), wp(b.p, lb, 0.2), W); line3(scr, c, wp(a.p, la, 0), wp(a.p, la, 0.2), H);
        if ((k >> 1) % 6 === 0) { const q = wp(a.p, la - side * 0.3, -0.4); poly(scr, c, [q, [q[0], -1.4, q[2]], ...[wp(a.p + 0.4, la - side * 0.3, -0.4)].map((v) => [v[0], -1.4, v[2]]), wp(a.p + 0.4, la - side * 0.3, -0.4)], K); }
      }); continue; }
      pp.add(z, () => { const rt = rightOf(TR.at(a.p).h), seenIn = ((c.at[0] - wp(a.p, la)[0]) * rt[0] + (c.at[2] - wp(a.p, la)[2]) * rt[2]) * side < 0, n = rt.map((v) => v * (seenIn ? -side : side)); // (the face the camera sees, toward the sun or away)
        poly(scr, c, [wp(a.p, la, 0), wp(b.p, lb, 0), wp(b.p, lb, hgt), wp(a.p, la, hgt)], faceTone(pit ? W : H, n)); line3(scr, c, wp(a.p, la, hgt), wp(b.p, lb, hgt), W); if (!pit && z < 14 && (k >> 1) % 4 === 0) line3(scr, c, wp(a.p, la, 0), wp(a.p, la, hgt), M); });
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
        const under = st.roof && i >= 1; // (under the roof: in its shade)
        if (c.at[1] > y1) poly(scr, c, [wp(p, a0, y1), wp(q, b0, y1), wp(q, b1, y1), wp(p, a1, y1)], under ? S : M); // (the step's top, where the crowd stands)
        poly(scr, c, [wp(p, a0, 0), wp(q, b0, 0), wp(q, b0, y1), wp(p, a0, y1)], i === 0 ? S : K); if (i === 0) line3(scr, c, wp(p, a0, y1), wp(q, b0, y1), E); // (the riser; the rows nearer the road drawn over the ones behind)
        crowdBand(scr, c, p, q, (a0 + a1) / 2, (b0 + b1) / 2, y1, i, sec, hype, under);
      }
      if (st.roof) { const ry = st.h + 0.8, f0 = st.side * st.deep * 0.2, f1 = st.side * st.deep * 1.05; poly(scr, c, [wp(p, e0 + f0, ry), wp(q, e1 + f0, ry), wp(q, e1 + f1, ry), wp(p, e0 + f1, ry)], c.at[1] > ry ? M : K); line3(scr, c, wp(p, e0 + f0, ry), wp(q, e1 + f0, ry), H); // (the roof: its top in the sun, its underside dark, its front edge bright)
        if (Math.round(p / STAND_STEP) % 4 === 0) line3(scr, c, wp(p, e0 + f1, st.h), wp(p, e0 + f1, ry), S); }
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
    const lat = boardLat(bd), z = seen(wp(bd.p, lat)); if (z == null) continue;
    pp.add(z, () => {
      const a = wp(bd.p - 1.3, lat), b = wp(bd.p + 1.3, lat);
      line3(scr, c, wp(bd.p - 1.1, lat, 0), wp(bd.p - 1.1, lat, 0.4), K); line3(scr, c, wp(bd.p + 1.1, lat, 0), wp(bd.p + 1.1, lat, 0.4), K);
      const nb = rightOf(TR.at(bd.p).h).map((v) => -v * bd.side), front = facing(c, wp(bd.p, lat, 0.6), nb);
      poly(scr, c, [[a[0], 0.36, a[2]], [b[0], 0.36, b[2]], [b[0], 0.99, b[2]], [a[0], 0.99, a[2]]], K); // (its frame)
      const bb = poly(scr, c, [[a[0], 0.4, a[2]], [b[0], 0.4, b[2]], [b[0], 0.95, b[2]], [a[0], 0.95, a[2]]], front ? adStyle(bd.ad).bg : S);
      if (bb && !front) { line3(scr, c, [a[0], 0.67, a[2]], [b[0], 0.67, b[2]], M); line3(scr, c, wp(bd.p, lat, 0.4), wp(bd.p, lat, 0.95), M); } // (from behind: its struts)
      if (bb) boardText(scr, c, wp(bd.p, lat, 0.675), rightOf(TR.at(bd.p).h).map((v) => -v * bd.side), 2.6, 0.55, bd.ad, bb);
    });
  }
  // the bridge over the back straight
  if (BRIDGE) { const [r, l] = TR.edges(BRIDGE.p), z = seen(wp(BRIDGE.p, 0)); if (z != null) pp.add(z, () => {
    for (const lat of [r + 0.5, l - 0.5]) { const o = wp(BRIDGE.p - 0.3, lat); box(scr, c, o, fwdOf(TR.at(BRIDGE.p).h), rightOf(TR.at(BRIDGE.p).h), 0.6, 0.3, 0, 1.6, { top: E, side: M, end: M }); }
    const a = wp(BRIDGE.p, r + 0.8), b = wp(BRIDGE.p, l - 0.8), bb = poly(scr, c, [[a[0], 1.25, a[2]], [b[0], 1.25, b[2]], [b[0], 1.65, b[2]], [a[0], 1.65, a[2]]], adStyle(BRIDGE.ad).bg);
    if (bb) boardText(scr, c, wp(BRIDGE.p, 0, 1.45), fwdOf(TR.at(BRIDGE.p).h).map((v) => -v), r - l + 1.6, 0.4, BRIDGE.ad, bb);
    line3(scr, c, [a[0], 1.25, a[2]], [b[0], 1.25, b[2]], K); line3(scr, c, [a[0], 1.65, a[2]], [b[0], 1.65, b[2]], K); line3(scr, c, [a[0], 1.72, a[2]], [b[0], 1.72, b[2]], M); // (its rail)
  }); }
  // the garages behind the pit lane, doors open
  for (let p = TR.PIT.from - 1; p < TR.PIT.to + 1; p += 1.5) {
    const [, l] = TR.edges(p), z = seen(wp(p, l - 1.6)); if (z == null) continue;
    pp.add(z + 0.5, () => {
      const o = wp(p, l - 1.6), h = TR.at(p).h, f = fwdOf(h), out = rightOf(h).map((v) => -v); box(scr, c, o, f, out, 1.4, 0.9, 0, 0.6, { top: H, side: E, end: E });
      // the open door on the face to the pit lane (seen only from that side)
      if ((c.at[0] - o[0]) * -out[0] + (c.at[2] - o[2]) * -out[2] > 0) { const q = (a, y) => [o[0] + f[0] * a - out[0] * 0.01, y, o[2] + f[2] * a - out[2] * 0.01]; poly(scr, c, [q(0.25, 0), q(1.15, 0), q(1.15, 0.45), q(0.25, 0.45)], K); poly(scr, c, [q(0.25, 0.45), q(1.15, 0.45), q(1.15, 0.5), q(0.25, 0.5)], W); poly(scr, c, [q(0.4, 0), q(1.0, 0), q(1.0, 0.16), q(0.4, 0.16)], S); } // (the door, its lintel, the gear inside)
    });
  }
  growth(pp, scr, c); tram(pp, scr, c, sec); skybridge(pp, scr, c);

  // the gantry over the line: a post each side beyond the walls, a truss across, the camera's mast on top of it (not
  // drawn for the camera that stands on it, nor in the photo of the finish, where a post would stand on the line)
  { const [r, l] = TR.edges(0), z = seen(wp(0, 0)), mine = Math.hypot(c.at[0] - wp(0, 0)[0], c.at[2] - wp(0, 0)[2]) < 0.6 && c.at[1] > 1.2; if (z != null && !mine && !NO_GANTRY) pp.add(z - 0.1, () => {
    const y0 = 1.45, y1 = 1.63, a = r + 0.75, b = l - 0.95, n = 12;
    for (const lat of [a, b]) { line3(scr, c, wp(0, lat, 0), wp(0, lat, y1), K); line3(scr, c, wp(0.06, lat, 0), wp(0.06, lat, y1), S); }
    line3(scr, c, wp(0, a, y0), wp(0, b, y0), K); line3(scr, c, wp(0, a, y1), wp(0, b, y1), K);
    for (let k = 0; k < n; k++) { const u = a + ((b - a) * k) / n, v = a + ((b - a) * (k + 1)) / n; line3(scr, c, wp(0, u, k % 2 ? y1 : y0), wp(0, v, k % 2 ? y0 : y1), S); }
    line3(scr, c, wp(0, 0, y1), wp(0, 0, TR.GANTRY_Y), K); // (the camera's mast)
  }); }
  // (VF-3 the marshals: a post on the outside of every real corner, beyond the wall, a flag on its pole furled while the
  // race runs and waved, two-handed and big, through a caution)
  for (const x of TR.SECTIONS) {
    if (!((x.kind === 'hard' && x.turn >= 45) || (x.kind === 'soft' && x.turn >= 90))) continue;
    const pm = (x.from + x.to) / 2, [r0, l0] = TR.edges(pm), side = x.dir === 'right' ? -1 : 1, lat = (side > 0 ? r0 : l0) + side * 1.6, z = seen(wp(pm, lat)); if (z == null) continue;
    pp.add(z, () => {
      const h = TR.at(pm).h; box(scr, c, wp(pm - 0.25, lat - 0.25), fwdOf(h), rightOf(h), 0.5, 0.5, 0, 0.8, { top: W, side: S, end: S });
      const pole = onScreen(c, wp(pm, lat, 0.8)), tip = onScreen(c, wp(pm, lat, 1.6)); if (!pole || !tip) return;
      scr.line(pole[0], pole[1], tip[0], tip[1], K, 1); const s2 = Math.max(1, Math.round((c.F * 0.25) / tip[2])), fx = Math.round(tip[0]), fy = Math.round(tip[1]);
      if (flag !== 'caution') { scr.rect(fx, fy, 1, s2 * 2, H); return; } // (furled down the pole)
      const sw = Math.round(wave(sec, 7, pm) * s2 * 0.8); for (let y = 0; y < s2; y++) for (let q = 0; q < s2 * 1.5; q++) scr.set(fx + sw + q, fy + y + Math.round(wave(sec * 1.0 + q * 0.6, 11) * s2 * 0.15), (q + y) % 4 < 2 ? W : H);
    });
  }
  // the starter's stand over the line, and its flag
  { const [, l] = TR.edges(0), lat = l - 0.75, z = seen(wp(0, lat)); if (z != null) pp.add(z - 0.05, () => {
    const h = TR.at(0).h, o = wp(-0.3, lat); box(scr, c, o, fwdOf(h), rightOf(h), 0.6, 0.6, 0, 1.3, { top: W, side: S, end: S });
    if (!flag) return;
    const pole = onScreen(c, wp(0, lat + 0.5, 1.3)), tip = onScreen(c, wp(0, lat + 0.5, 1.9)); if (!pole || !tip) return;
    const s = Math.max(2, Math.round((c.F * 0.32) / tip[2])), fx = Math.round(tip[0]), fy = Math.round(tip[1]);
    scr.line(pole[0], pole[1], tip[0], tip[1], K, 1);
    for (let y = 0; y < s; y++) for (let x = 0; x < s * 1.5; x++) { const yy = fy + y + Math.round(wave(sec * 1.0 + x * 0.6, 9) * s * 0.12); const fold = wave(sec * 1.0 + x * 0.6, 9) < -0.3, col = flag === 'green' ? (fold ? M : E) : flag === 'white' ? (fold ? H : W) : flag === 'caution' ? ((x + y) % 4 < 2 ? W : fold ? E : H) : ((Math.floor(x / Math.max(1, s / 3)) + Math.floor(y / Math.max(1, s / 3))) & 1 ? K : W); scr.set(fx + x, yy, col); }
  }); }
}
// what grows (or stands) round the track: trees of its kind, or the city's blocks; the plateaus out in the sand
function growth(pp, scr, c) {
  const plant = THEME().plant;
  for (const tr of TREES) {
    const v = toView(c, tr.pt); if (v[2] < 0.3 || v[2] > FAR || Math.abs(v[0]) > v[2] * 1.4 + 2) continue;
    pp.add(v[2], () => drawPlant(scr, c, plant, tr, v[2]));
  }
  // the resort's hotels, each with its pool in front of it
  for (const ho of RESORT) {
    const v = toView(c, ho.mid); if (v[2] < 0.5 || v[2] > FAR || Math.abs(v[0]) > v[2] * 1.4 + 6) continue;
    pp.add(v[2] + 1.5, () => { const pool = [ho.at(-ho.w * 0.35, -1.4), ho.at(ho.w * 0.35, -1.4), ho.at(ho.w * 0.35, -0.3), ho.at(-ho.w * 0.35, -0.3)].map((q) => [q[0], 0.004, q[2]]);
      poly(scr, c, pool, W); poly(scr, c, [ho.at(-ho.w * 0.3, -1.3), ho.at(ho.w * 0.3, -1.3), ho.at(ho.w * 0.3, -0.4), ho.at(-ho.w * 0.3, -0.4)].map((q) => [q[0], 0.006, q[2]]), (x, y) => ((x + y * 2) % 5 === 0 ? W : y % 3 === 0 ? H : E)); // (the pool: its white edge, the water)
      const face = (x, y) => (y % 3 === 0 ? M : x % 4 === 0 ? E : W), dark = (x, y) => (y % 3 === 0 ? S : x % 4 === 0 ? M : H);
      box(scr, c, ho.at(-ho.w / 2, 0), ho.f, ho.r, ho.w, ho.dp, 0, ho.hgt, { top: H, side: face, end: face, dark }); }); // (white walls, balconies along each floor)
  }
  // the plateaus out in the sand: sheer banded sides, the sunny ones lighter, flat tops
  for (const m of MESAS) {
    const v = toView(c, m.pt); if (v[2] < 0.5 || v[2] > FAR * 1.5 || Math.abs(v[0]) > v[2] * 1.4 + m.w * 2) continue;
    pp.add(v[2] + m.w, () => { const f = [Math.cos(m.h), 0, -Math.sin(m.h)], r2 = [Math.sin(m.h), 0, Math.cos(m.h)], o = [m.pt[0] - f[0] * m.w / 2 - r2[0] * m.d / 2, 0, m.pt[2] - f[2] * m.w / 2 - r2[2] * m.d / 2];
      const band = (x, y) => (y % 5 === 0 ? S : y % 5 === 3 && (x + y) % 2 ? E : M), dark = (x, y) => (y % 5 === 0 ? K : S);
      box(scr, c, o, f, r2, m.w, m.d, 0, m.hgt, { top: H, side: band, end: band, dark }); });
  }
}
// One of the things beside the road, by the track's look
function drawPlant(scr, c, kind, tr, z) {
  if (kind === 'block') { // (a city block: a tower on its lot, lit window by window, stepping back as it rises (one or two setbacks), a sign along its top now and then; the side turned from the sun darker, its windows dimmer)
    const f = [Math.cos(tr.h), 0, -Math.sin(tr.h)], r2 = [Math.sin(tr.h), 0, Math.cos(tr.h)], w = tr.w ?? tr.size ?? 1.4 + tr.r, dp = tr.dpt ?? w, hgt = tr.tall ? 1.2 + tr.tall * 3 : 1.6 + tr.seed * 3.2;
    const lit = (x, y) => ((x % 3 === 1 && y % 3 === 1) ? ((x * 7 + y * 3) % 5 ? W : H) : S), dim = (x, y) => ((x % 3 === 1 && y % 3 === 1) ? ((x * 7 + y * 3) % 5 ? H : E) : K);
    const at = (u, v) => [tr.pt[0] + f[0] * u + r2[0] * v, 0, tr.pt[2] + f[2] * u + r2[2] * v];
    let y0 = 0, ww = w, dd = dp, top = hgt; const tiers = tr.tiers || 0;
    for (let t2 = 0; t2 <= tiers; t2++) {
      const y1 = t2 === tiers ? top : y0 + (top - y0) * (0.45 + 0.15 * hash(tr.seed * 99 + t2)); // (each tier up to a setback, the last to the top)
      box(scr, c, at(-ww / 2, (dp - dd) / 2), f, r2, ww, dd, y0, y1, { top: M, side: lit, end: lit, dark: dim });
      y0 = y1; ww *= 0.62 + 0.12 * hash(tr.seed * 31 + t2); dd *= 0.62 + 0.12 * hash(tr.seed * 47 + t2); top = t2 + 1 === tiers ? hgt * (1.15 + 0.4 * hash(tr.seed * 7)) : top; // (narrower and on up)
    }
    if (tr.seed > 0.6) { const a = onScreen(c, [tr.pt[0] + r2[0] * dp / 2, y0 + 0.25, tr.pt[2] + r2[2] * dp / 2]); if (a) { const sw = Math.max(2, Math.round((c.F * ww * 0.8) / a[2])), hh = Math.max(1, Math.round((c.F * 0.2) / a[2])); scr.rect(Math.round(a[0] - sw / 2), Math.round(a[1] - hh), sw, hh, (Math.floor(tr.seed * 99) % 2) ? W : H); if (hh > 1) scr.rect(Math.round(a[0] - sw / 2), Math.round(a[1] - 1), sw, 1, E); } }
    else if (tiers && tr.seed < 0.25) { const a = onScreen(c, [tr.pt[0] + r2[0] * dp / 2, y0, tr.pt[2] + r2[2] * dp / 2]), b = onScreen(c, [tr.pt[0] + r2[0] * dp / 2, y0 + 0.9, tr.pt[2] + r2[2] * dp / 2]); if (a && b) { scr.line(a[0], a[1], b[0], b[1], S, 1); scr.set(Math.round(b[0]), Math.round(b[1]), W); } } // (a mast with its light)
    return;
  }
  const base = onScreen(c, tr.pt), top = onScreen(c, [tr.pt[0], tr.tall + tr.r, tr.pt[2]]); if (!base || !top) return;
  const rr = Math.max(1, Math.round((c.F * tr.r) / z)), bx = Math.round(base[0]), tx = Math.round(top[0]), ty = Math.round(top[1]);
  // its shadow on the ground, away from the sun
  { const sh = onScreen(c, [tr.pt[0] - SUN[0] * tr.r * 1.5, 0, tr.pt[2] - SUN[2] * tr.r * 1.5]); if (sh && rr > 1) scr.toneEllipse(Math.round(sh[0]), Math.round(sh[1]), rr + 1, Math.max(1, Math.round(rr / 3)), 1); }
  if (kind === 'palm') { // (a curved trunk, ringed; fronds drooping from the top, the upper ones in the sun)
    const lean = Math.round(rr * (tr.seed - 0.5)), tw = Math.max(1, Math.round(rr / 3)); scr.line(bx, base[1], tx + lean, ty, K, tw); if (tw > 1) scr.line(bx, base[1], tx + lean, ty, S, 1);
    for (const [dx, dy, col] of [[-1, 0.6, S], [1, 0.6, S], [-0.7, 0.2, M], [0.7, 0.2, S], [0, -0.3, M]]) { scr.line(tx + lean, ty, tx + lean + Math.round(dx * rr * 1.6), ty + Math.round(dy * rr * 1.2), col, tw); if (tw > 1 && col === M) scr.line(tx + lean, ty - 1, tx + lean + Math.round(dx * rr * 1.6), ty - 1 + Math.round(dy * rr * 1.2), E, 1); }
    return;
  }
  if (kind === 'pine') { // (a tall dark spire of a tree on a short trunk, in tiers, its sunny side a tone up)
    const hgt = Math.max(rr * 3, Math.round(base[1] - ty - Math.max(1, rr * 0.5)));
    for (let y = 0; y <= hgt; y++) { const tier = (y % Math.max(3, Math.round(hgt / 4))) / Math.max(3, Math.round(hgt / 4)), w = Math.round(((y / hgt) * 0.75 + tier * 0.35) * rr * 1.1); scr.rect(tx - w, ty - rr + y, w * 2 + 1, 1, K); if (w > 0) scr.rect(tx - w, ty - rr + y, Math.max(1, Math.round(w * 0.6)), 1, tier < 0.3 ? M : S); }
    scr.line(bx, base[1], bx, ty - rr + hgt, K, 1); return;
  }
  if (kind === 'desert') return drawPlant(scr, c, tr.seed < 0.45 ? 'cactus' : 'rock', tr, z); // (cactus and boulders in the sand)
  if (kind === 'cactus') { // (a saguaro: a column and two arms, ribbed, lit down one side)
    const t = Math.max(1, Math.round(rr / 2)), arm = (x0, y0, x1, y1) => { scr.line(x0, y0, x1, y1, S, t); if (t > 1) scr.line(x0 - Math.floor((t - 1) / 2), y0 - Math.floor((t - 1) / 2), x1 - Math.floor((t - 1) / 2), y1 - Math.floor((t - 1) / 2), M, 1); };
    arm(bx, base[1], tx, ty); arm(tx - rr, ty + rr * 2, tx - rr, ty + rr); arm(tx - rr, ty + rr * 2, tx, ty + rr * 2); arm(tx + rr, ty + rr * 3, tx + rr, ty + rr * 2); arm(tx + rr, ty + rr * 3, tx, ty + rr * 3); return;
  }
  if (kind === 'rock') { const cy = Math.round(base[1] - rr * 0.6); scr.disc(bx, cy, rr + 1, K); scr.disc(bx, cy, rr, S); if (rr > 1) scr.disc(bx - Math.round(rr / 3), cy - Math.round(rr / 3), Math.max(1, Math.round(rr * 0.6)), M); if (rr > 2) { scr.rect(bx - rr + 1, cy - Math.round(rr * 0.5), rr, 1, E); scr.line(bx, cy + 1, bx + rr - 1, cy - 1, K, 1); } return; } // (a boulder: its top in the sun, a crack across it)
  scr.line(base[0], base[1], base[0], top[1] + rr, K, Math.max(1, Math.round(rr / 3))); scr.disc(tx, Math.round(top[1] + rr * 0.6), rr + 1, K); scr.disc(tx, Math.round(top[1] + rr * 0.6), rr, S); if (rr > 1) scr.disc(Math.round(top[0] - rr / 4), Math.round(top[1] + rr * 0.4), Math.max(1, Math.round(rr * 0.65)), M); if (rr > 2) scr.disc(Math.round(top[0] - rr / 3), Math.round(top[1] + rr * 0.25), Math.max(1, rr >> 1), E);
}
// A board's ad, painted on its face in the world: the name across it, read from the front (the face's normal, n, points
// out of the front), seen in perspective with the board; from behind, nothing; too far to read, a stripe.
// Each advertiser's board its own: a ground colour, the name in a colour that stands out on it, and some of them a
// band top and bottom, stripes at the ends, a light panel behind the name, or a mark beside it (a diamond, a ring, a
// star). All painted on the board's face in the world, seen in perspective with it.
const AD_STYLES = [
  { bg: W, ink: K, stripes: M }, { bg: K, ink: W, band: E }, { bg: S, ink: W, mark: 'diamond', markCol: H }, { bg: H, ink: K, stripes: S },
  { bg: K, ink: H, mark: 'ring', markCol: W }, { bg: M, ink: K, panel: W }, { bg: E, ink: W, mark: 'star', markCol: K, band: S }, { bg: W, ink: S, band: M },
  { bg: K, ink: W, mark: 'star', markCol: H }, { bg: M, ink: W, stripes: K }, { bg: K, ink: W, panel: S, band: H },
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
// A step's crowd: a band of people standing along it, painted pixel by pixel from where each pixel lands on the band in
// the world (so the crowd stays put on the stand as the camera moves, and never crawls): a person every so often
// along the stand, a head over a coat, each in the animals' colours by chance; up on their feet, bobbing, when it is
// loud. Far off, neighbours are taken together, so a person is never less than a pixel and a half wide.
const STAND_STEP = 0.5, CROWD_DENS = 14, CROWD_H = 0.13;
function crowdBand(scr, c, p, q, am, bm, y, row, sec, hype, under) {
  const P = wp(p, am, y), Q = wp(q, bm, y), ux = Q[0] - P[0], uz = Q[2] - P[2], ul = Math.hypot(ux, uz) || 1, nx = -uz / ul, nz = ux / ul;
  const mid = toView(c, [(P[0] + Q[0]) / 2, y, (P[2] + Q[2]) / 2]); if (mid[2] < 0.3) return;
  const colPx = (c.F * (q - p) / CROWD_DENS / Math.max(1e-3, q - p)) / mid[2]; let lod = 1; while ((colPx * lod) < 1.5 && lod < 64) lod *= 2;
  const loud = hype > 0.6, hb = CROWD_H, { F, cx, cy, at } = c, den = (q - p);
  const fill = (x, yy) => {
    const dx = (x + 0.5 - cx) / F, dy = -(yy + 0.5 - cy) / F, d0 = c.f[0] + c.r[0] * dx + c.u[0] * dy, d1 = c.f[1] + c.r[1] * dx + c.u[1] * dy, d2 = c.f[2] + c.r[2] * dx + c.u[2] * dy;
    const dn = d0 * nx + d2 * nz; if (Math.abs(dn) < 1e-6) return K;
    const k = ((P[0] - at[0]) * nx + (P[2] - at[2]) * nz) / dn, X = at[0] + d0 * k, Y = at[1] + d1 * k, Z = at[2] + d2 * k;
    const u = ((X - P[0]) * ux + (Z - P[2]) * uz) / (ul * ul), g = (p + den * u) * CROWD_DENS / lod, col = Math.floor(g), fr = g - col, n = hash(col * 13 + row * 101 + lod * 7);
    const bob = loud ? Math.max(0, wave(sec, 9 + n * 4, n * 6)) * 0.3 : 0, hh = (Y - y) / hb - bob;
    if (lod === 1 && (fr < 0.12 || fr > 0.88)) return under ? S : M; // (between two people)
    const lit = n > 0.75 ? W : n > 0.55 ? H : n > 0.35 ? E : n > 0.18 ? M : K, coat = [M, S, E, K][Math.floor(n * 97) % 4];
    const out = hh > 0.62 ? lit : hh < 0 ? (under ? S : M) : coat; return under ? darker(out) : out;
  };
  poly(scr, c, [wp(p, am, y), wp(q, bm, y), wp(q, bm, y + hb * (loud ? 1.3 : 1)), wp(p, am, y + hb * (loud ? 1.3 : 1))], fill);
}

// ---------- the cars ----------
// An open-wheeler, in its own frame (x forward, y up, z right; a car about 0.8 long): the needle nose and front wing,
// the tub and sidepods, the airbox over the helmet, the engine cover, the rear wing on its struts, four wheels standing
// out. Each part a box in the livery's colours, the pattern laid on as more boxes or a fill.
function livery(dr) {
  const lv = dr.livery, body = lv.body === 'light' ? W : M, acc = lv.accent === 'ever' ? E : lv.body === 'light' ? S : W;
  return { body, acc, helmet: lv.body === 'light' ? E : W, num: lv.body === 'light' ? K : W, pattern: lv.pattern };
}
function carParts(dr) {
  const L = livery(dr), b = L.body, a = L.acc, pat = L.pattern;
  const top = (fill) => ({ top: fill, side: fill }), side = pat === 'checks' ? checker(b, a, 1) : pat === 'dots' ? dots(b, a) : pat === 'halves' ? a : b;
  const nose = pat === 'nose' || pat === 'chevron' ? a : b, pod = (fill) => ({ top: fill, side: fill, end: K }); // (a sidepod: its intake dark)
  const parts = [
    // [x0, x1, z0, z1, y0, y1, colours]
    [0.24, 0.42, -0.028, 0.028, 0.035, 0.07, top(nose)], // nose
    [0.42, 0.48, -0.015, 0.015, 0.03, 0.055, top(nose)], // its tip, lower and finer
    [0.36, 0.44, -0.15, 0.15, 0.012, 0.032, top(nose)], // front wing
    [0.345, 0.45, -0.158, -0.148, 0.012, 0.062, top(a)], [0.345, 0.45, 0.148, 0.158, 0.012, 0.062, top(a)], // its endplates
    [-0.06, 0.26, -0.055, 0.055, 0.03, 0.095, top(b)], // tub
    [0.04, 0.15, -0.032, 0.032, 0.095, 0.098, top(K)], // the cockpit's opening
    [-0.2, 0.06, -0.11, -0.055, 0.03, 0.08, pod(pat === 'sash' ? a : side)], // sidepods
    [-0.2, 0.06, 0.055, 0.11, 0.03, 0.08, pod(side)],
    [-0.4, -0.2, -0.085, 0.085, 0.02, 0.04, top(K)], // the floor and diffuser, low behind
    [-0.32, -0.06, -0.042, 0.042, 0.035, 0.115, top(pat === 'halves' ? a : b)], // engine cover
    [-0.15, -0.03, -0.024, 0.024, 0.095, 0.15, { ...top(pat === 'halves' ? a : b), end: K }], // airbox (its mouth dark)
    [-0.34, -0.15, -0.006, 0.006, 0.115, 0.148, top(a)], // the fin down the engine cover
    [-0.02, 0.05, -0.027, 0.027, 0.095, 0.14, { top: L.helmet, side: L.helmet, end: K, helmet: true }], // helmet
    [-0.44, -0.37, -0.13, 0.13, 0.13, 0.165, top(a)], // rear wing
    [-0.455, -0.355, -0.14, -0.13, 0.085, 0.175, top(b)], [-0.455, -0.355, 0.13, 0.14, 0.085, 0.175, top(b)], // its endplates
    [-0.43, -0.39, -0.012, 0.012, 0.07, 0.13, top(K)], // its strut
  ];
  if (pat === 'stripe' || pat === 'chevron') parts.push([-0.32, 0.42, -0.012, 0.012, 0.0951, 0.118, top(a)]);
  if (pat === 'twin') { parts.push([-0.32, 0.4, -0.038, -0.022, 0.0951, 0.117, top(a)]); parts.push([-0.32, 0.4, 0.022, 0.038, 0.0951, 0.117, top(a)]); }
  // the wheels: fat at the back, each with its hub
  for (const [x0, x1, w] of [[0.2, 0.31, 0.055], [-0.35, -0.22, 0.065]]) for (const s of [-1, 1]) {
    parts.push([x0, x1, s > 0 ? 0.105 : -0.105 - w, s > 0 ? 0.105 + w : -0.105, 0, 0.1, { top: K, side: K }]);
    parts.push([x0 + 0.035, x1 - 0.035, s > 0 ? 0.105 + w : -0.105 - w - 0.004, s > 0 ? 0.105 + w + 0.004 : -0.105 - w, 0.03, 0.07, { top: M, side: M, end: M }]);
  }
  return { parts, L };
}
const PARTS = DRIVERS.map(carParts);
// A car drawn: at progress p, lane (fractional), heading h (with any steer), on the road or (pit) down the pit lane;
// near enough, its number on the sidepod and a black outline. mark: a scratch buffer for the outline.
// A crashed car is drawn turned over (roll: about its length) or in the air (lift), and may have lost a wheel (lose:
// 0 … 3, front left, front right, rear left, rear right).
// pitch: the body on its springs (nose down +), the wheels left on the road; the helmet carried forward under it
function drawCar(scr, c, dr, pos, h, mark, { roll = 0, lift = 0, lose = -1, pitch = 0, lean = 0 } = {}) {
  const { parts, L } = PARTS[dr], f = fwdOf(h), r0 = rightOf(h), tumbled = roll !== 0 || lift > 0;
  const cr = Math.cos(roll), sr = Math.sin(roll), r = tumbled ? [r0[0] * cr, sr, r0[2] * cr] : r0, u = tumbled ? [-r0[0] * sr, cr, -r0[2] * sr] : [0, 1, 0];
  const v = toView(c, pos), near = v[2] < 9;
  let bb = null;
  // its shadow on the road, thrown away from the sun
  if (v[2] < 30) { const g = (x, z) => [pos[0] + f[0] * x + r0[0] * z - SUN[0] * (0.07 + lift), 0.002, pos[2] + f[2] * x + r0[2] * z - SUN[2] * (0.07 + lift)]; poly(scr, c, [g(-0.46, -0.17), g(0.46, -0.17), g(0.46, 0.17), g(-0.46, 0.17)], shadowFill(scr)); }
  // far parts first: sorted by the camera's distance to each part's middle
  const skip = lose >= 0 ? parts.length - 8 + lose * 2 : -9; // (the wheel torn off: its tyre and its hub)
  const order = parts.map((q, i) => { const mx = (q[0] + q[1]) / 2, mz = (q[2] + q[3]) / 2, my = (q[4] + q[5]) / 2 + lift, m = [pos[0] + f[0] * mx + r[0] * mz + u[0] * my, r[1] * mz + u[1] * my, pos[2] + f[2] * mx + r[2] * mz + u[2] * my]; return [Math.hypot(m[0] - c.at[0], m[1] - c.at[1], m[2] - c.at[2]), i]; }).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (i === skip || i === skip + 1) continue;
    const q0 = parts[i], mx = (q0[0] + q0[1]) / 2, mz = (q0[2] + q0[3]) / 2, q = inShade(pos[0] + f[0] * mx + r0[0] * mz, pos[2] + f[2] * mx + r0[2] * mz) ? [...q0.slice(0, 6), dimCols(q0[6])] : q0; // (in a shadow on the course: a tone down, part by part as it drives in and out)
    const got = tumbled ? obox(scr, c, [pos[0] + f[0] * q[0] + r[0] * q[2] + u[0] * (q[4] + lift), r[1] * q[2] + u[1] * q[4] + lift + (1 - u[1]) * 0.09, pos[2] + f[2] * q[0] + r[2] * q[2] + u[2] * (q[4] + lift)], f, r, u, q[1] - q[0], q[3] - q[2], q[5] - q[4], q[6], near ? mark : null)
      : (() => { const dy = (pitch || lean) && i < parts.length - 8 ? Math.max(0.004 - q[4], -pitch * mx - lean * mz) : 0, x0 = q[0] + (q[6].helmet ? pitch * 0.6 : 0); // (the sprung body pitched about its middle, never into the road)
        return box(scr, c, [pos[0] + f[0] * x0 + r[0] * q[2], 0, pos[2] + f[2] * x0 + r[2] * q[2]], f, r, q[1] - q[0], q[3] - q[2], q[4] + dy, q[5] + dy, q[6], near ? mark : null); })();
    if (got) bb = bb ? [Math.min(bb[0], got[0]), Math.min(bb[1], got[1]), Math.max(bb[2], got[2]), Math.max(bb[3], got[3])] : got;
  }
  if (!bb) return;
  if (near) outline(scr, mark, bb);
  // its number on the side facing the camera, once it is big enough to carry it
  if (!tumbled && bb[2] - bb[0] > 34) {
    const sideSign = (c.at[0] - pos[0]) * r[0] + (c.at[2] - pos[2]) * r[2] > 0 ? 1 : -1, nrm = r.map((v) => v * sideSign);
    text3(scr, c, [pos[0] - f[0] * 0.07 + nrm[0] * 0.112, 0.056, pos[2] - f[2] * 0.07 + nrm[2] * 0.112], [nrm[2], 0, -nrm[0]], [0, 1, 0], String(DRIVERS[dr].num), 0.0095, L.num);
  }
}
// where a car is in the world, and which way it points: along the road (round a bend with it); a lane change or a pass
// is a drift across, the car still pointing down the road. A car in the pits is where it has driven: down the road in,
// the pit lane, its box, the road out (its lane number past lane 7)
function placeCar(car) {
  const lat = TR.laneLat(car.lane), base = TR.at(car.p, lat);
  return { pos: [base.x, 0, -base.z], h: base.h };
}
// The pit crew round a car stopped in its box: a tyre changer at each wheel, kneeling and working, and one standing at
// the nose with the board; in helmets (nobody's face is seen). Small figures, scaled to the camera.
const CREW = { skin: W, suit: E, legs: S, shoes: K };
const KNEEL = [[0, -13], [0, -11], [-1, -6], [2, -9], [4, -7], [1, -9], [3, -6], [2, -3], [3, 0], [-2, -2], [-4, 0]];
// (from slow-motion pit-stop reference: down on one knee right at the wheel, the gun held at the hub; gun on, the wheel
// pulled off leaning back, the new one pushed on leaning in, gun on again; then up and away. KNEEL is the gun on)
const KNEEL_PULL = KNEEL.map(([x, y], i) => (i <= 1 ? [x - 2, y + 1] : i === 3 || i === 5 ? [x - 2, y] : i === 4 || i === 6 ? [x - 3, y] : [x, y]));
const KNEEL_PUSH = KNEEL.map(([x, y], i) => (i <= 1 ? [x + 1, y] : i === 4 || i === 6 ? [x + 1, y] : [x, y]));
const mixJ = (a, b, k) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);
const easeJ = (k) => k * k * (3 - 2 * k);
// a changer's pose at u (0 … 1 through the time at the car), and whether the gun is on
function changing(u) {
  const keys = [[0, KNEEL], [0.22, KNEEL], [0.38, KNEEL_PULL], [0.5, KNEEL_PULL], [0.64, KNEEL_PUSH], [0.74, KNEEL], [1, KNEEL]];
  for (let n = 1; n < keys.length; n++) if (u <= keys[n][0]) { const [t0, a] = keys[n - 1], [t1, b] = keys[n]; return [mixJ(a, b, easeJ((u - t0) / Math.max(1e-6, t1 - t0))), u < 0.22 || (u > 0.74 && u < 0.92)]; }
  return [KNEEL, false];
}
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
// Where the crew are round their box (along, across: from the box, forward and to the right; the pit lane's fast lane
// is to the right, the garage to the left). They wait by the garage as the car comes in, run to the wheels and the
// nose once it has stopped (the two on the far side round its nose and its tail), and as the work is done run clear
// before it pulls out: the far side's two back behind it (it leaves forwards), the rest to the garage.
const WAIT = [[0.62, -0.62], [0.3, -0.62], [-0.62, -0.62], [-0.3, -0.65], [0.85, -0.55]];
const AT_WORK = [[0.27, 0.3, KNEEL, -1], [0.27, -0.3, KNEEL, 1], [-0.28, 0.32, KNEEL, -1], [-0.28, -0.32, KNEEL, 1], [0.62, -0.15, STAND, -1]];
const VIA_IN = [[0.66, 0.3], null, [-0.66, 0.32], null, null], DONE = [[-0.74, 0.34], [0.3, -0.62], [-0.88, 0.05], [-0.3, -0.65], [0.85, -0.55]];
const RUN_IN = 0.45, RUN_OUT = 0.4; // (seconds: to the car once it stops; clear, before it pulls out)
const along2 = (a, via, b2, k) => { if (!via) return [a[0] + (b2[0] - a[0]) * k, a[1] + (b2[1] - a[1]) * k]; const m = k < 0.5 ? [a, via, k * 2] : [via, b2, k * 2 - 1]; return [m[0][0] + (m[1][0] - m[0][0]) * m[2], m[0][1] + (m[1][1] - m[0][1]) * m[2]]; };
function crew(scr, c, pos, h, sec, animal = 'owl', box = null) {
  const f = fwdOf(h), r = rightOf(h), t0 = box ? box.t0 : -1, t1 = box ? box.t1 : 9;
  const kin = Math.max(0, Math.min(1, t0 / RUN_IN)), kout = Math.max(0, Math.min(1, (RUN_OUT + 0.05 - t1) / RUN_OUT));
  AT_WORK.forEach(([wa, wb, wpose, face], k) => {
    const [a, b] = kout > 0 ? along2([wa, wb], null, DONE[k], kout) : along2(WAIT[k], VIA_IN[k], [wa, wb], kin), running = (kin > 0 && kin < 1) || (kout > 0 && kout < 1), working = kin >= 1 && kout === 0;
    const pt = [pos[0] + f[0] * a + r[0] * b, 0, pos[2] + f[2] * a + r[2] * b], s = onScreen(c, pt); if (!s) return;
    const z = (c.F * 0.22) / s[2] / 21; if (z < 0.2) return;
    if (z < 0.45) { scr.rect(Math.round(s[0]), Math.round(s[1] - 2), 1, 2, E); scr.set(Math.round(s[0]), Math.round(s[1] - 3), E); return; }
    const dir = r[0] * (c.at[0] - pt[0]) + r[2] * (c.at[2] - pt[2]) > 0 ? -face : face;
    const stride = Math.sin(sec * 22 + k * 1.7), runPose = STAND.map((q, i) => (i === FB || i === KB ? [q[0] - stride * 3, q[1] - (stride > 0 ? 2 : 0)] : i === FF || i === KF ? [q[0] + stride * 3, q[1] - (stride < 0 ? 2 : 0)] : i === HB ? [q[0] + stride * 2, q[1]] : i === HF ? [q[0] - stride * 2, q[1]] : q));
    // (at the car: a changer's cycle, the gun shaking their hands while it is on; arriving, the run eased down onto the knee
    // over its last stretch, and up off it again as the run out begins: no snap between the run and the work)
    const total = box ? box.t0 + box.t1 : 3, uw = Math.max(0, Math.min(1, (t0 - RUN_IN) / Math.max(0.3, total - RUN_IN - RUN_OUT))), [work, gun] = k < 4 ? changing(uw) : [wpose, false];
    const into = kout > 0 ? 1 - Math.min(1, kout / 0.3) : Math.max(0, Math.min(1, (kin - 0.7) / 0.3)), pose = working ? work : mixJ(runPose, wpose, easeJ(into));
    const j = place(pose, s[0], s[1] - (running ? Math.abs(stride) * z * (1 - into) : 0), dir, z).map(([x, y], i) => (working && gun && (i === 4 || i === 6) ? [x, y + Math.round(Math.sin(sec * 40 + k) * 0.6 * z)] : [x, y]));
    figure(scr, snap(j), CREW, z, helmetOf(animal, z >= 0.75, dir));
  });
}

// ---------- the cameras ----------
// A static camera (track.js CAMERAS). Locked, most of them: a fixed composition of its stretch of track, worked out
// once, the cars driving into and out of it. Framed on the road itself (both its edges), turned and zoomed until the
// road's outline fills the picture between the bug at the top and the bar at the bottom, to its sides or to its top
// and bottom, whichever it meets first. The end of the stretch nearer the camera is where the cars come into the
// picture or leave it, big and quick, so the last eighth of it there is left to run out of the frame (and a little of
// the far end; track.js camEnds()): held in, it would take half the picture and leave the rest of the stretch a thin band. A stretch that
// still comes out a band (seen from low down, side on) sits below the middle of the picture, so what is left over is
// the stands and the land beyond it, not the empty ground in front.
// A turning camera (pan: true) instead follows the car it is on, zoomed so it reads at its distance.
const FRAME = { x0: 4, x1: SW - 4, y0: 20, y1: 100, low: 0.38 }; // (y0: under the bug, its two rows) // (the picture's room, and how far below its middle a thin band sits)
export function lockedCam(id) {
  sync(); if (LOCKED.has(id)) return LOCKED.get(id);
  const cam = TR.CAMERAS.find((x) => x.id === id) || TR.CAMERAS[0], [cp, lat] = TR.camSpot(cam), at = wp(cp, lat, cam.y);
  const [a, b] = cam.cover, len = TR.wrap(b - a) || TR.LAP, pts = [];
  const ends = TR.camEnds(cam);
  for (let k = 0; k <= 24; k++) { const p = a + len * (ends[0] + ((1 - ends[0] - ends[1]) * k) / 24), [r, l] = TR.edges(p); pts.push(wp(p, r, 0.05), wp(p, l, 0.05), wp(p, 0, 0.3)); }
  let look = [0, 1, 2].map((k) => pts.reduce((s2, q) => s2 + q[k], 0) / pts.length), fov = 1, c = camera(at, look, fov);
  const fw = FRAME.x1 - FRAME.x0, fh = FRAME.y1 - FRAME.y0, mid = (FRAME.y0 + FRAME.y1) / 2;
  for (let pass = 0; pass < 8; pass++) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of pts) { const v = toView(c, q); if (v[2] < 0.25) continue; const tx = Math.max(-2.5, Math.min(2.5, v[0] / v[2])), ty = Math.max(-2.5, Math.min(2.5, v[1] / v[2])); x0 = Math.min(x0, tx); x1 = Math.max(x1, tx); y0 = Math.min(y0, ty); y1 = Math.max(y1, ty); }
    if (x0 > x1) break;
    const F = Math.max(SW / 2 / Math.tan(1.35 / 2), Math.min(SW / 2 / Math.tan(0.3 / 2), fw / Math.max(1e-3, x1 - x0), fh / Math.max(1e-3, y1 - y0)));
    const yc = mid + Math.max(0, fh - F * (y1 - y0)) * FRAME.low, tx = (x0 + x1) / 2, ty = (y0 + y1) / 2 - (c.cy - yc) / F;
    look = [0, 1, 2].map((k) => at[k] + (c.f[k] + c.r[k] * tx + c.u[k] * ty) * 10); fov = 2 * Math.atan(SW / 2 / F); c = camera(at, look, fov);
  }
  LOCKED.set(id, c); return c;
}
// F1 a section camera in the race keeps its place by the track but turns and zooms with the car it is on: a long lens
// holding the car at a size that reads (about a sixth of the picture across), never wider than its own framing of the
// whole stretch. (Framed on the whole stretch, a car on it was a few pixels long most of the time.)
const TRACK_HALF = 3.2;
function trackedCam(id, look) {
  const cam = TR.CAMERAS.find((x) => x.id === id) || TR.CAMERAS[0]; if (cam.pan) return staticCam(id, look);
  const [cp, lat] = TR.camSpot(cam), at = wp(cp, lat, cam.y), lk = lockedCam(id), fov0 = 2 * Math.atan(SW / 2 / lk.F), d = Math.hypot(look[0] - at[0], look[1] - at[1], look[2] - at[2]);
  return camera(at, look, Math.max(0.08, Math.min(fov0, 2 * Math.atan(TRACK_HALF / Math.max(1, d)))));
}
function staticCam(id, look) {
  const cam = TR.CAMERAS.find((x) => x.id === id) || TR.CAMERAS[0]; if (!cam.pan) return lockedCam(id);
  if (cam.id === 'gantry') return gantryCam(look);
  // (a tower looks down on the car and the cars round it: a wider view than a camera at the wall's)
  const [cp, lat] = TR.camSpot(cam), at = wp(cp, lat, cam.y), dist = Math.hypot(look[0] - at[0], look[1] - at[1], look[2] - at[2]);
  return camera(at, look, Math.max(0.1, Math.min(cam.close ? 1.3 : 1.2, 2 * Math.atan((cam.close ? 2.6 : 1.7) / Math.max(1, dist)))));
}
// The gantry's camera, over the middle of the road on the line: it watches a car come up the straight (zoomed so the
// car and what is round it read), tips down as it nears and follows it under, until it is looking almost straight
// down at the line as the car crosses it. It never turns round: past the line the car runs out of the bottom of the
// picture. Cars crossing together are seen from above, side by side on the line.
const NOSE = 0.48; // (a car's nose ahead of its middle, in increments)
const GANTRY_UNDER = 0.3; let NO_GANTRY = false; // (how close to under itself it will look, in increments short of the line)
function gantryCam(look) {
  const at = wp(0, 0, TR.GANTRY_Y), f = fwdOf(TR.at(0).h), d = (look[0] - at[0]) * f[0] + (look[2] - at[2]) * f[2], k = d > -GANTRY_UNDER ? -GANTRY_UNDER - d : 0;
  // (as it tips under, it squares up to the road: the line comes level across the picture)
  const rt = rightOf(TR.at(0).h), side = (look[0] - at[0]) * rt[0] + (look[2] - at[2]) * rt[2], sq = side * 0.85 * (1 - Math.max(0, Math.min(1, (-d - GANTRY_UNDER) / 2)));
  const lk = [look[0] + f[0] * k - rt[0] * sq, look[1], look[2] + f[2] * k - rt[2] * sq], dist = Math.hypot(lk[0] - at[0], lk[1] - at[1], lk[2] - at[2]);
  return camera(at, lk, Math.max(0.16, Math.min(1.35, 2 * Math.atan(2.1 / Math.max(1, dist)))));
}
// a chase camera behind a car (following the track round, a little above), or alongside it, panning with it
// F4 onboard: on the car's roof, a little ahead of its middle, looking up the road (the car itself left out of the
// picture: the lens is on it); the horizon tips with the car through a banked corner
export function onboardCam(p, lane, back = false) { const lat = TR.laneLat(lane), s = back ? -1 : 1, c = camera(wp(p + 0.2 * s, lat, 0.3), wp(p + 3 * s, lat, 0.16), 0.95); c.onboard = true; return c; }
function chaseCam(p, lane) { const lat = TR.laneLat(lane); return camera(wp(p - 2.4, lat * 0.6, 0.75), wp(p + 1.4, lat, 0.1), 1.05); }
// (alongside: on the car's side of the road on a straight, always on the outside of a corner, so it never stands past
// the corner's middle)
function sideCam(p, lane) {
  const lat = TR.laneLat(lane), sec = TR.sectionAt(p), side = sec.kind !== 'straight' ? (sec.dir === 'right' ? -1 : 1) : lat > 0 ? 1 : -1, [er, el] = TR.edges(p + 0.6);
  // (never past the wall: a stand may be right behind it. Nearer the car than it would like, it takes a wider lens)
  const from = Math.max(el - 0.4, Math.min(er + 0.4, lat + side * 2.4)), d = Math.abs(from - lat);
  return camera(wp(p + 0.6, from, 0.42), wp(p - 0.05, lat, 0.06), Math.max(0.7, Math.min(1.3, 2 * Math.atan(0.9 / Math.max(0.3, d)))));
}
// The blimp: high over the infield, off to one side, the whole track laid out below, slowly circling. focus: a point
// (world) to lean the picture towards (a car on its lap), the track still all in it.
// The blimp: high over the circuit, looking well down on it from the side that shows it biggest. The picture is the
// track and little else: its far edge at the top of the picture's room (y0: just under the bug), its near edge at the
// bottom (y1: on the bar), centred across, the ends of a long track let run out at the sides rather than stand further
// off. u (0 … 1, how far through the shot) moves it smoothly: it swings a little round the circuit and drifts in
// (push 1) or out (push −1). Fitted once per track and room: at three points of the swing, eased between.
const BLIMP_FIT = new Map(), BLIMP_SWING = 0.3, BLIMP_UP = 1.8, BLIMP_FOV = 1.2;
function blimpFit(y0, y1) {
  const key = `${TR.TRACK.id}:${y0}:${y1}`; let fit = BLIMP_FIT.get(key);
  if (fit) return fit;
  const pts = []; for (let p = 0; p < TR.LAP; p += 0.5) for (const d of TR.edges(p)) pts.push(wp(p, d));
  const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[2]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2], ext = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
  const camAt = (a, m, lk) => camera([lk[0] + Math.cos(a) * ext * m, BLIMP_UP * ext * m, lk[2] + Math.sin(a) * ext * m], lk, BLIMP_FOV);
  const box = (c) => { let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity; for (const p of pts) { const o = onScreen(c, p); if (!o) return null; bx0 = Math.min(bx0, o[0]); bx1 = Math.max(bx1, o[0]); by0 = Math.min(by0, o[1]); by1 = Math.max(by1, o[1]); } return [bx0, bx1, by0, by1]; };
  // centre the track in the room: slide the camera and its aim together across the ground
  const centre = (a, m) => { let lk = mid.slice(), b = null;
    for (let n = 0; n < 6; n++) { const c = camAt(a, m, lk); b = box(c); if (!b) return null; const d = Math.hypot(...c.at.map((v, k) => v - lk[k])), px = d / c.F, g = Math.hypot(c.f[0], c.f[2]) || 1;
      const ex = (b[0] + b[1]) / 2 - SW / 2, ey = (y0 + y1) / 2 - (b[2] + b[3]) / 2, up = Math.abs(c.f[1]) || 0.5;
      lk = [lk[0] + c.r[0] * ex * px + (c.f[0] / g) * (ey * px) / up, 0, lk[2] + c.r[2] * ex * px + (c.f[2] / g) * (ey * px) / up]; }
    return { lk, b: box(camAt(a, m, lk)) }; };
  // as close as the track's depth allows (its width may run out at the sides, by up to a tenth each)
  const need = (a) => { for (let m = 0.25; m < 3; m += 0.02) { const o = centre(a, m); if (o && o.b && o.b[3] - o.b[2] <= y1 - y0 && o.b[1] - o.b[0] <= SW * 1.2) return { m, lk: o.lk }; } return { m: 3, lk: mid }; };
  // (by day from the sun's side, the sun at its back: its shadow then falls on the ground in the picture, BLIMP_SHADOW;
  // by night from wherever shows the track biggest)
  const night = THEME().night, tries = night ? Array.from({ length: 12 }, (_, k) => (k / 12) * Math.PI * 2) : Array.from({ length: 7 }, (_, k) => SUN_A + (k - 3) * 0.14);
  let best = null;
  for (const a of tries) { const s = [-1, 0, 1].map((v) => need(a + (v * BLIMP_SWING) / 2)), m = Math.max(...s.map((x) => x.m)); if (!best || m < best.m) best = { a, m, s }; }
  fit = { a: best.a, m: best.m, lks: best.s.map((x) => x.lk), camAt }; BLIMP_FIT.set(key, fit);
  return fit;
}
function blimpCam(u, { focus = null, push = 0, y0 = 15, y1 = 108 } = {}) {
  const f = blimpFit(y0, y1), e = u * u * (3 - 2 * u), a = f.a + (e - 0.5) * BLIMP_SWING, m = f.m * (push > 0 ? 1.06 - 0.06 * e : push < 0 ? 1 + 0.15 * e : 1);
  const h = e * 2, [la, lb] = h < 1 ? [f.lks[0], f.lks[1]] : [f.lks[1], f.lks[2]], w = h < 1 ? h : h - 1, lk = [la[0] + (lb[0] - la[0]) * w, 0, la[2] + (lb[2] - la[2]) * w];
  const c0 = f.camAt(a, m, lk), c = focus ? camera(c0.at, [lk[0] * 0.92 + focus[0] * 0.08, 0, lk[2] * 0.92 + focus[2] * 0.08], BLIMP_FOV) : c0;
  c.blimp = { a }; return c; // (the blimp's own shadow is drawn on the ground under it: scene())
}
function blimpMark(scr, c, car) {
  const q = onScreen(c, wp(car.p, TR.laneLat(car.lane), 0.1)); if (!q) return;
  const x = Math.round(q[0]), y = Math.round(q[1]) - 3; for (let k = 0; k < 3; k++) scr.rect(x - k, y - k, 2 * k + 1, 1, W);
  const nm = `${DRIVERS[car.dr ?? car.i].num}`; scr.rect(x - Math.ceil(textWidth(nm) / 2) - 1, y - 10, textWidth(nm) + 2, 7, K); scr.text(nm, x - Math.ceil(textWidth(nm) / 2), y - 9, W);
}
// The track guide's view of one section: from high up beside it (outside a corner, the infield side of a straight),
// drifting along it; and the section picked out on the road, a run of light dots down the middle moving along it.
// (by default outside a corner, the right of a straight; else the other side, or higher, whichever sees the most of the
// section's road clear of the stands, the garages and the bridge: where the track folds back, the next part of the
// lap and its pits can stand in between)
const TOUR_SPOT = new Map();
function sectionCam(sec, u) {
  const mid = sec.from + sec.len / 2, key = `${TR.TRACK.id}:${sec.id}`, [er, el] = TR.edges(mid);
  const spot = (side, lift) => { const off = (side > 0 ? er : el) + side * (3 + sec.len * 0.18), y = (3.2 + sec.len * 0.2) * lift; return [(v) => wp(mid - sec.len * 0.55 + v * sec.len * 0.3, off, y), (v) => wp(mid + (v - 0.5) * sec.len * 0.3, 0, 0)]; };
  let pick = TOUR_SPOT.get(key);
  if (!pick) {
    const first = sec.kind === 'straight' ? 1 : sec.dir === 'right' ? -1 : 1; let best = -1;
    for (const [side, lift] of [[first, 1], [-first, 1], [first, 1.5], [-first, 1.5]]) {
      const [at] = spot(side, lift); let ok = 0, n = 0; for (const v of [0, 0.5, 1]) { const a = at(v); if (inBlocker(a, 0.3)) { n += 9; continue; } for (let k = 0; k <= 8; k++) { n++; if (sightClear(a, wp(sec.from + (sec.len * k) / 8, 0, 0.1))) ok++; } }
      if (ok / n > best + 0.05) { best = ok / n; pick = [side, lift]; } if (best >= 0.95) break;
    }
    TOUR_SPOT.set(key, pick);
  }
  const [at, look] = spot(...pick); return camera(at(u), look(u), 1.15);
}
function markSection(scr, c, sec, t2) {
  for (let x = sec.from; x <= sec.to; x += 0.35) {
    if ((Math.round(x / 0.35) + Math.floor(t2 * 8)) % 4 === 0) continue;
    const q = onScreen(c, wp(x, 0, 0.03)); if (!q || q[1] > 106) continue; const r2 = q[2] < 12 ? 1 : 0;
    scr.rect(Math.round(q[0]) - r2, Math.round(q[1]) - r2, 1 + r2, 1 + r2, W);
  }
}
// what the commentator says of a section
function sectionLine(sec, k, n) {
  const name = t(`tv.fc.sec.${TR.TRACK.id}.${sec.id}`), narrowC = sec.width < TR.LANES ? t('tv.fc.tourNarrow') : '', narrowS = sec.width < TR.LANES ? t('tv.fc.tourNarrowSt') : '';
  if (k === 0) return t('tv.fc.tourLine', { name, len: sec.len });
  if (k === n - 1) return t('tv.fc.tourHome', { name, len: sec.len });
  if (sec.kind === 'straight') return t('tv.fc.tourStraight', { name, len: sec.len, narrow: narrowS, tow: (TR.PIT.from >= sec.from && TR.PIT.from < sec.to ? t('tv.fc.tourPits') : sec.len >= 12 ? t('tv.fc.tourTow') : '') });
  return t(sec.kind === 'hard' ? 'tv.fc.tourHard' : 'tv.fc.tourSoft', { name, dir: t(`tv.fc.${sec.dir}`), turn: sec.turn, narrow: narrowC });
}
// a wreck: from a crane over the road behind it, looking down the road at it (the field coming by underneath)
// (never in the bridge or Neon's skybridge: lower or higher, whichever clears it and sees the wreck)
function wreckCam(car) {
  const lat = TR.laneLat(car.lane), look = wp(car.p + 0.6, lat * 0.9, 0.1);
  const at = [1.5, 1.05, 2.1, 0.8].map((y) => wp(car.p - 3.6, lat * 0.35, y)).find((q) => !inBlocker(q) && sightClear(q, look)) || wp(car.p - 3.6, lat * 0.35, 1.5);
  return camera(at, look, 0.95);
}
const inBlocker = (q, pad = 0.15) => { sync(); return BLOCKERS.some((b) => { const dx = q[0] - b.o[0], dz = q[2] - b.o[2], u = dx * b.along[0] + dz * b.along[2], w = dx * b.across[0] + dz * b.across[2]; return u >= -pad && u <= b.len + pad && w >= -pad && w <= b.wid + pad && q[1] >= b.y0 - pad && q[1] <= b.y1 + pad; }); };
// the wrecks on the track at beat vb: by car, { w, t (seconds since the crash), slide (seconds it slid), clearIn
// (seconds till it is gone: towed away) }; none once it has gone
function wrecksAt(r, vb) {
  const bs = beatSecs(), out = new Map();
  for (const w of r.wrecks || []) { if (w.b > vb) continue; const clearIn = w.clear > 0 ? (w.clear - vb) * bs : Infinity; if (clearIn < -1.2) continue; out.set(w.car, { w, t: (vb - w.b) * bs, slide: ((w.rest > 0 ? w.rest : w.b + 8) - w.b) * bs, clearIn }); }
  return out;
}
// the pit box: close, from the edge of the pit lane in front of the garages, the car and its crew
function pitCam(car) { const [, l] = TR.edges(car.p); return camera(wp(car.p + 1.5, l + 0.05, 0.85), wp(car.p, TR.laneLat(car.lane), 0.08), 0.95); } // (up on the pit wall, ahead of it, looking back down the pit lane at it)

// One picture of the track: the camera, the cars at a moment (carsAt()), and what flag the starter shows.
const MARK = new Uint8Array(SW * SH);
function scene(scr, c, cars, sec, { hype = 0.3, flag = null, wrecks = null, marks = null, vb = 0, fx = null } = {}) {
  sync(); FAR = Math.max(70, c.at[1] * 2.4);
  backdrop(scr, c, sec);
  const flat = painter(); flats(flat, scr, c); flat.flush();
  const pp = painter(); scenery(pp, scr, c, sec, hype, flag);
  if (marks) { // the marks on the road (AF-2): the last couple of laps' worth, darker the fresher
    let lo = 0, hi = marks.length; while (lo < hi) { const m2 = (lo + hi) >> 1; if (marks[m2].b < vb - MARK_AGE) lo = m2 + 1; else hi = m2; }
    const shade1 = shadowFill(scr), shade2 = shadowFill(scr, 2);
    for (let k = lo; k < marks.length && marks[k].b <= vb; k++) { const mk = marks[k], z = toView(c, wp(mk.p, mk.lat))[2]; if (z < 0.2 || z > 34) continue;
      const fill = vb - mk.b < MARK_AGE * 0.3 ? shade2 : shade1;
      pp.add(z + 0.12, () => { for (const o of [-0.12, 0.12]) poly(scr, c, [wp(mk.p - mk.len, mk.lat + o - 0.025, 0.002), wp(mk.p, mk.lat + o - 0.025, 0.002), wp(mk.p, mk.lat + o + 0.025, 0.002), wp(mk.p - mk.len, mk.lat + o + 0.025, 0.002)], fill); }); }
  }
  if (fx) drawFx(pp, scr, c, fx);
  for (const car of cars) {
    if (car.st === OUT) { const info = wrecks?.get(car.i); if (info) drawWreck(pp, scr, c, car, info, sec); continue; } // (a wreck, until it is towed away)
    const { pos, h } = placeCar(car);
    const v = toView(c, pos); if (v[2] < 0.15 || v[2] > FAR || Math.abs(v[0]) > v[2] * 1.4 + 1.5) continue;
    { const sp = onScreen(c, pos), px = (c.F * 1.0) / v[2]; if (sp && scr.note('actor', Math.round(sp[0]), Math.round(sp[1]), { side: car.i, h: px, bench: px < 4 })) continue; } // (HL-12; left out for the camera check. bench: a car a speck far off, not what a graphic must keep off, A-13)
    pp.add(v[2], () => drawCar(scr, c, car.dr ?? car.i, pos, h, MARK, { pitch: car.pitch || 0, lean: car.lean || 0 }));
    // its crew, at its box while it is coming in, stopped or pulling away: at work round it only while it is stood still
    if (car.st === PITTING && Math.abs(TR.wrap(car.p) - TR.pitBox(car.i)) < 1.6) {
      const at2 = wp(TR.pitBox(car.i), TR.laneLat(TR.PIT_BOX)), bh = TR.at(TR.pitBox(car.i)).h, v2 = toView(c, at2), bx = car.box ?? null, working = bx && bx.t0 >= RUN_IN && bx.t1 > RUN_OUT;
      if (v2[2] > 0.15 && v2[2] < FAR) pp.add(v2[2] - (working ? 0.3 : -0.2), () => crew(scr, c, at2, bh, sec, DRIVERS[car.dr ?? car.i]?.animal, bx));
    }
  }
  pp.flush(); if (c.blimp) blimpShadow(scr, c); nightfall(scr);
}
// The blimp's shadow (FB-30), on the ground under it in its own picture: thrown away from the sun as every shadow is
// (SHADOW_LEN for each unit of height), so with the sun at its back it lies out ahead in the picture, a long hull with
// its tail fins, lying along the way it is going round; over the road, the stands, the
// cars and all. None by night.
const BLIMP_LEN = 18, BLIMP_WID = 4.6; // (bigger than life, so it reads from up there)
function blimpShadow(scr, c) {
  if (THEME().night || hour(THEME()).dark > 0.6) return;
  const k = c.at[1] * SHADOW_LEN, o = [c.at[0] - SUN[0] * k, 0.01, c.at[2] - SUN[2] * k], a = c.blimp.a, f = [-Math.sin(a), 0, Math.cos(a)], r = [Math.cos(a), 0, Math.sin(a)];
  const at = (u, v) => [o[0] + f[0] * u + r[0] * v, 0.01, o[2] + f[2] * u + r[2] * v], hull = [];
  for (let i = 0; i < 20; i++) { const t2 = (i / 20) * Math.PI * 2, u = Math.cos(t2) * BLIMP_LEN / 2, w = Math.sin(t2) * (BLIMP_WID / 2) * (Math.cos(t2) < 0 ? 0.85 : 1); hull.push(at(u, w)); } // (the tail a little finer than the nose)
  const fill = (x, y) => { const v = scr.px[y * scr.w + x]; return v === K || v === S ? K : S; }, fins = [[-BLIMP_LEN * 0.36, 0], [-BLIMP_LEN * 0.52, 1.5], [-BLIMP_LEN * 0.56, 1.5], [-BLIMP_LEN * 0.48, 0]];
  poly(scr, c, hull, fill); // (one flat tone, the ground's own pattern gone under it: a crisp shape that reads from up there)
  for (const sd of [1, -1]) poly(scr, c, fins.map(([u, v]) => at(u, v * sd)), fill);
}
// ---------- crashes ----------
// A wreck at a moment: how it lies (yaw against the road, roll, lift off the ground, a wheel gone), from what kind of
// crash it was (fastcar.js wrecks) and t, seconds since it began, over the slide (seconds it took to come to rest).
const ease2 = (u) => 1 - (1 - u) ** 2;
function wreckPose(w, t, slide) {
  const u = Math.max(0, Math.min(1, t / Math.max(0.3, slide))), e = ease2(u), d = w.dir;
  if (w.kind === 'spin') return { yaw: d * (w.turns * Math.PI * 2 + 0.5) * e };
  if (w.kind === 'wall') return { yaw: d * (0.8 * Math.sin((Math.min(1, u * 2.5) * Math.PI) / 2) - 0.35 * Math.max(0, u - 0.4)) };
  if (w.kind === 'wheel') return { yaw: d * (0.3 * Math.sin(t * 11) * (1 - e) + 0.55 * e), lose: d > 0 ? 1 : 0 };
  // over: up in the air and rolling, down on its back
  const air = Math.min(slide * 0.6, 1.3), k = Math.min(1, t / air);
  return { yaw: d * 0.5 * e, roll: d * Math.PI * (2 * w.turns - 1) * k, lift: t < air ? 0.5 * Math.sin(Math.PI * k) : 0 };
}
// A wreck drawn, and what goes on round it: sparks and debris as it slides, smoke once it stops, the torn-off wheel
// bouncing on down the road; the driver climbing out and waving (all right); then, as the field comes round under the
// caution, the tow truck pulling up beside it, the crew hooking it on, and the truck towing it away.
const TRUCK = (k) => ({ top: k, side: k, end: K });
function drawWreck(pp, scr, c, car, info, sec) {
  const { w, t, slide, clearIn } = info, ps = wreckPose(w, t, slide), lat0 = TR.laneLat(car.lane), side = w.side > 0 ? -1 : 1; // (side: which way across is towards the road, world units: lanes count leftwards)
  const tIn = CLEAR_SECS - clearIn, tow = tIn > 3.5 ? 2.5 * (tIn - 3.5) ** 2 : 0, toLat = lat0 + side * 0.55, k2 = Math.max(0, Math.min(1, tIn - 3.5));
  const p = car.p + tow, lat = lat0 + (toLat - lat0) * k2 * 0.6, base = TR.at(p, lat), pos = [base.x, 0, -base.z], h = base.h + ps.yaw;
  const v = toView(c, pos); if (v[2] < 0.15 || v[2] > FAR || Math.abs(v[0]) > v[2] * 1.4 + 1.5) return;
  pp.add(v[2], () => {
    drawCar(scr, c, car.dr ?? car.i, pos, h, MARK, ps);
    const z = v[2], sliding = t < slide;
    if (sliding) for (let i = 0; i < 6; i++) { const q = onScreen(c, [pos[0] + Math.sin(sec * 31 + i * 2.1) * 0.25, 0.02 + hash(Math.floor(sec * 20) + i) * 0.15, pos[2] + Math.cos(sec * 29 + i) * 0.25]); if (q) scr.set(Math.round(q[0]), Math.round(q[1]), i % 2 ? W : H); } // (sparks)
  });
  // the wheel torn off: on ahead of the car, bouncing, to rest by the wall
  if (ps.lose != null && tIn < 3.5) {
    const u = Math.min(1, t / Math.max(0.3, slide * 1.2)), f = fwdOf(TR.at(car.p).h), wl = [pos[0] + f[0] * (0.4 + 2.2 * ease2(u)), 0.05 + 0.3 * Math.abs(Math.sin(t * 7)) * (1 - u), pos[2] + f[2] * (0.4 + 2.2 * ease2(u))], q = onScreen(c, wl);
    if (q) pp.add(q[2], () => { const rr = Math.max(1, Math.round((c.F * 0.05) / q[2])); scr.disc(Math.round(q[0]), Math.round(q[1]), rr, K); if (rr > 1) scr.disc(Math.round(q[0]), Math.round(q[1]), Math.max(1, rr >> 1), M); });
  }
  // the driver: out of the car, beside its nose, a fist in the air
  if (t > slide + 0.7 && tIn < 1.2) person(pp, scr, c, TR.at(car.p + 0.62, lat0 - side * 0.05), sec, 'pump', DRIVERS[car.dr ?? car.i]);
  // the tow truck, and its crew
  if (tIn > 0) {
    const tp = tIn < 2 ? car.p - 6 + 7.3 * ease2(tIn / 2) : car.p + 1.3 + tow, tb = TR.at(tp, toLat), to = [tb.x, 0, -tb.z], tv = toView(c, to);
    if (tv[2] > 0.15 && tv[2] < FAR) pp.add(tv[2], () => {
      const f = fwdOf(tb.h), r = rightOf(tb.h), at = (a, b2) => [to[0] + f[0] * a + r[0] * b2, 0, to[2] + f[2] * a + r[2] * b2];
      for (const [a, b2] of [[-0.32, -0.17], [-0.32, 0.13], [0.22, -0.17], [0.22, 0.13]]) box(scr, c, at(a, b2), f, r, 0.14, 0.04, 0, 0.1, TRUCK(K));
      box(scr, c, at(-0.5, -0.15), f, r, 0.95, 0.3, 0.06, 0.13, TRUCK(S)); // (the chassis)
      box(scr, c, at(-0.5, -0.15), f, r, 0.58, 0.3, 0.13, 0.2, TRUCK(H)); // (the bed)
      box(scr, c, at(0.1, -0.14), f, r, 0.32, 0.28, 0.13, 0.42, { top: W, side: W, end: K }); // (the cab, its windscreen dark)
      line3(scr, c, [at(-0.45, 0)[0], 0.2, at(-0.45, 0)[2]], [at(-0.62, 0)[0], 0.45, at(-0.62, 0)[2]], K); // (the boom)
      const bc = onScreen(c, [at(0.26, 0)[0], 0.46, at(0.26, 0)[2]]); if (bc) scr.set(Math.round(bc[0]), Math.round(bc[1]), wave(sec, 9) > 0 ? W : E); // (its light, flashing)
    });
    if (tIn > 2 && tIn < 3.6) for (const [a, b2] of [[0.1, 0.32], [-0.35, 0.3]]) person(pp, scr, c, TR.at(car.p + a, lat0 + side * b2), sec, 'crew');
  }
}
// someone standing on the track: the driver (pump: a fist in the air, in its overalls and helmet) or the crew
function person(pp, scr, c, at, sec, how, dr = null) {
  const pt = [at.x, 0, -at.z], s2 = onScreen(c, pt); if (!s2) return;
  pp.add(s2[2] - 0.05, () => {
    const z = (c.F * 0.22) / s2[2] / 21; if (z < 0.2) return;
    if (z < 0.45) { scr.rect(Math.round(s2[0]), Math.round(s2[1] - 2), 1, 2, how === 'pump' ? W : E); scr.set(Math.round(s2[0]), Math.round(s2[1] - 3), how === 'pump' ? W : E); return; }
    const up = wave(sec, 7) > 0, pose = how === 'pump' ? PUMP.map((q, i) => (i === HB ? [q[0], q[1] + (up ? 0 : 4)] : i === EB ? [q[0], q[1] + (up ? 0 : 2)] : q)) : STAND;
    const j = place(pose, s2[0], s2[1], 1, z);
    if (how === 'pump') { figure(scr, snap(j), SUIT, z, helmetOf('owl', z >= 0.75, 1).filter((q) => q[1] > -3 || z < 0.75)); return; }
    figure(scr, snap(j), CREW, z, helmetOf('owl', z >= 0.75, 1));
  });
}
const PUMP = [[0, -19], [0, -16], [0, -9], [2, -20], [3, -25], [3, -13], [4, -9], [-1, -5], [-1, 0], [1, -5], [1, 0]];
// AF-1 particles, drawn into the picture like everything else (so the screen's own look goes over them). Each is let go
// into the world where its car was at that moment and stays there (a trail of smoke left behind a car braking, not a
// cloud carried along with it), growing, rising and drifting as it ages, paling and thinning out (fewer of its pixels
// drawn) until it is gone. How many are let go rises and falls with what makes them, eased in and out, never switched:
// tyre smoke with how hard a car is braking (and the wheelspin at the start and away from its box); a wreck's dust with
// how fast it is sliding; its smoke, building once it has stopped and dying away over the caution; the air guns, a
// quick burst at each wheel as the crew start work. fxAt() works them out for a moment of the race; drawFx() draws them.
const FX_DT = 0.12; // (beats between one particle and the next a source may let go)
const FX = { tyre: { life: 2.2, grow: 0.16, rise: 0.12, drift: 0.25, r0: 0.05, tones: [W, H, E, M] }, dust: { life: 2.6, grow: 0.3, rise: 0.25, drift: 0.5, r0: 0.07, tones: [H, E, E, M] },
  smoke: { life: 4, grow: 0.26, rise: 1.3, drift: 0.3, r0: 0.06, tones: [S, M, E, H] }, gun: { life: 0.6, grow: 0.08, rise: 0.05, drift: 0.05, r0: 0.035, tones: [W, W, H, E] } };
const lerpAt = (arr, n, i, bf, B) => { const b0 = Math.max(0, Math.min(B, Math.floor(bf))), b1 = Math.min(B, b0 + 1), k = Math.max(0, Math.min(1, bf - b0)); return arr[b0 * n + i] * (1 - k) + arr[b1 * n + i] * k; };
// where car i was at beat bf, in the world (D and Y between beats), and which way it pointed
function carWorld(r, i, bf) { const p = lerpAt(r.D, r.n, i, bf, r.B), y = lerpAt(r.Y || r.L, r.n, i, bf, r.B), at = TR.at(p, TR.laneLat(y)); return { pos: [at.x, 0, -at.z], h: at.h, p }; }
const speedAt = (r, i, bf) => lerpAt(r.D, r.n, i, bf + 0.5, r.B) - lerpAt(r.D, r.n, i, bf - 0.5, r.B);
const smooth01 = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
// how hard car i is making tyre smoke at beat bf, 0 … 1: braking hard (eased in from a firm stop to a heavy one), the
// wheelspin away from the grid and from its box
function tyreSmoke(r, i, bf) {
  const b = Math.floor(bf), st = r.S[Math.max(0, Math.min(r.B, b)) * r.n + i]; if (st === OUT) return 0;
  const dec = speedAt(r, i, bf - 0.5) - speedAt(r, i, bf + 0.5), brake = smooth01((dec - 0.55) / 0.9);
  const grid = bf < 4 ? 1 - smooth01(bf / 4) : 0, box = st === PITTING ? boxPull(r, i, bf) : 0;
  return Math.max(brake, grid * 0.9, box);
}
// The body on its springs (the reference: a pit launch squats the tail and lifts the nose a few degrees, the helmet
// pressed back; braking dips the nose and throws the helmet forward; a race car's springs are stiff, so it is slight).
// → a pitch, nose down +, eased in and out with what makes it, as the tyre smoke is
function pitchOf(r, i, bf) {
  const b = Math.floor(bf), st = r.S[Math.max(0, Math.min(r.B, b)) * r.n + i]; if (st === OUT) return 0;
  const dec = speedAt(r, i, bf - 0.5) - speedAt(r, i, bf + 0.5), dive = smooth01((dec - 0.2) / 1.0), squat = Math.max(smooth01((-dec - 0.2) / 1.0), bf < 4 ? 1 - smooth01(bf / 4) : 0, st === PITTING ? boxPull(r, i, bf) : 0);
  return 0.045 * dive - 0.036 * squat; // (about 2.5° and 2°: a pixel or two on the near cameras)
}
// VF-1 the body rolled onto its outside springs in a corner: by how fast the car is turning and how fast it is going
// (the turn's pull), the outside dipped and the inside lifted, eased as the pull is; slight, as stiff springs have it
export function leanOf(r, i, bf) {
  const b = Math.floor(bf), st = r.S[Math.max(0, Math.min(r.B, b)) * r.n + i]; if (st === OUT || st === PITTING) return 0;
  let dh = carWorld(r, i, bf + 0.3).h - carWorld(r, i, bf - 0.3).h; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  const pull = dh * speedAt(r, i, bf); return Math.max(-0.05, Math.min(0.05, pull * 0.022));
}
// the wheelspin pulling out of the box: strong as it goes, fading over a beat and a half
function boxPull(r, i, bf) { const n = r.n, at = (bb) => bb >= 0 && bb <= r.B && Math.abs(r.Y[bb * n + i] - TR.PIT_BOX) < 1e-3, b = Math.floor(bf); for (let k = 0; k <= 2; k++) if (at(b - k) && !at(b - k + 1)) { const x = bf - (b - k); return x < 0 ? 0 : 1 - smooth01(x / 1.6); } return 0; }
// the particles alive at beat vb (each: where it is, its size in the world, its tone, how thinned out)
function fxAt(r, vb) {
  const out = [], n = r.n;
  const emit = (kind, seed, from, upTo, rate, srcAt, power) => { // (a source: its particles let go from beat `from` to vb, at most `rate` a slot)
    const F2 = FX[kind], lifeB = F2.life / beatSecs(), lo = Math.max(from, vb - lifeB, 0);
    for (let s0 = Math.ceil(lo / FX_DT); s0 * FX_DT <= Math.min(vb, upTo); s0++) {
      const te = s0 * FX_DT, pw = power(te); if (pw <= 0.02) continue;
      for (let k = 0; k < rate; k++) {
        if (hash(seed * 7919 + s0 * 31 + k * 977) > pw) continue;
        const src = srcAt(te, k); if (!src) continue;
        const age = (vb - te) / lifeB, jx = hash(seed + s0 * 13 + k) - 0.5, jz = hash(seed * 3 + s0 * 7 + k) - 0.5, f = fwdOf(src.h);
        out.push({ kind, pos: [src.pos[0] - f[0] * age * F2.drift + jx * (0.1 + age * F2.grow), src.pos[1] + 0.03 + age * F2.rise * (0.7 + 0.6 * hash(s0 + k * 5)), src.pos[2] - f[2] * age * F2.drift + jz * (0.1 + age * F2.grow)], rad: F2.r0 + age * F2.grow, age, seed: s0 * 17 + k });
      }
    }
  };
  for (let i = 0; i < n; i++) {
    // the tyres: off the rear wheels, both sides
    const rear = (te, k) => { const w = carWorld(r, i, te), f = fwdOf(w.h), rt = rightOf(w.h), side = k & 1 ? 1 : -1; return { pos: [w.pos[0] - f[0] * 0.33 + rt[0] * side * 0.14, 0, w.pos[2] - f[2] * 0.33 + rt[2] * side * 0.14], h: w.h }; };
    emit('tyre', i + 1, 0, vb, 2, rear, (te) => tyreSmoke(r, i, te));
  }
  for (const w of r.wrecks || []) {
    if (w.b > vb) continue; const restB = w.rest > 0 ? w.rest : w.b + 8, gone = w.clear > 0 ? w.clear : Infinity;
    const at = (te) => carWorld(r, w.car, te);
    // dust thrown up as it slides, with its speed; smoke from it once it stops, building and dying away
    emit('dust', 500 + w.car, w.b, Math.min(restB + 2, gone), 3, (te) => at(te), (te) => smooth01(Math.abs(speedAt(r, w.car, te)) / 1.5) * (te < restB + 1.5 ? 1 : 0));
    emit('smoke', 900 + w.car, restB - 1, gone - 4, 1, (te) => at(Math.max(te, restB)), (te) => smooth01((te - restB + 1) / 3) * (1 - smooth01((te - restB - 25) / 40)));
  }
  // the air guns: a quick burst at each wheel in turn, as the crew get to the car in its box
  for (const x of stopsOf(r)) {
    const bt = boxTimes(r, x.car, Math.min(vb, x.b1)); if (!bt || bt.t0 < 0) continue; const b0 = vb - bt.t0 / beatSecs();
    for (let wh = 0; wh < 4; wh++) { const tw = b0 + (RUN_IN + 0.3 + wh * 0.45) / beatSecs(), len = 0.35 / beatSecs();
      emit('gun', 1300 + x.car * 4 + wh, tw, tw + len, 2, () => { const bx = TR.pitBox(x.car), at2 = wp(bx + (wh < 2 ? 0.3 : -0.3), TR.laneLat(TR.PIT_BOX) + (wh & 1 ? 0.18 : -0.18) * -1); return { pos: at2, h: TR.at(bx).h }; }, (te) => (te >= tw && te <= tw + len ? 1 : 0)); }
  }
  return out;
}
// the particles drawn: a soft round blob each, its size from how far off it is, its tone by its age, thinned out (only
// some of its pixels, scattered) as it nears the end
function drawFx(pp, scr, c, fx) {
  for (const q of fx) {
    const pt = onScreen(c, q.pos); if (!pt || pt[2] < 0.3 || pt[2] > 45) continue;
    const F2 = FX[q.kind], rad = Math.max(0.6, (q.rad * c.F) / pt[2]); if (rad > 14) continue;
    pp.add(pt[2] - 0.02, () => {
      const tone = F2.tones[Math.min(3, Math.floor(q.age * 4))], keep = 1 - q.age * q.age, cx = pt[0], cy = pt[1], R = Math.ceil(rad);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d2 = (x * x + y * y) / (rad * rad); if (d2 > 1) continue;
        const px = Math.round(cx + x), py = Math.round(cy + y);
        if (hash(px * 7 + py * 131 + q.seed) > keep * (1.15 - d2 * 0.6)) continue; // (thinner at its edge, and as it ages)
        scr.set(px, py, d2 < 0.3 && q.age < 0.4 && F2.tones[0] !== K ? F2.tones[0] : tone);
      }
    });
  }
}
// AF-2 the marks left on the road: dark streaks where a car braked hard, a start's launch, a stop's pull-away; each from
// the race itself (so the same at any moment of it), staying on the road and fading over a couple of laps
const MARKS = new WeakMap(), MARK_DECEL = 1.45, MARK_AGE = 110;
function marksOf(r) {
  let m = MARKS.get(r); if (m) return m; m = []; const n = r.n;
  for (let b = 1; b < r.B - 1; b++) for (let i = 0; i < n; i++) {
    const st = r.S[b * n + i]; if (st === OUT) continue;
    const v0 = r.D[b * n + i] - r.D[(b - 1) * n + i], v1 = r.D[(b + 1) * n + i] - r.D[b * n + i];
    if (v0 - v1 > MARK_DECEL || (b < 3 && v1 > v0 + 0.3) || (st === PITTING && v1 > v0 + 0.6 && v0 < 0.3)) m.push({ b, p: r.D[b * n + i], lat: TR.laneLat((r.Y || r.L)[b * n + i]), len: Math.min(1.3, Math.max(0.4, Math.abs(v0 - v1) * 0.45)) });
  }
  MARKS.set(r, m); return m;
}
// whether a car is on the brakes hard, or spinning its wheels away, at beat bf → 'tyre' or null
function tyresAt(r, i, bf) {
  const n = r.n, b = Math.max(1, Math.min(r.B - 2, Math.floor(bf))), v0 = r.D[b * n + i] - r.D[(b - 1) * n + i], v1 = r.D[(b + 1) * n + i] - r.D[b * n + i], st = r.S[b * n + i];
  return st !== OUT && (v0 - v1 > MARK_DECEL || (b < 3 && bf < 3) || (st === PITTING && v1 > v0 + 0.6 && v0 < 0.3)) ? 'tyre' : null;
}

// ---------- the overlay ----------
const nameOf = (dr) => DRIVERS[dr].name.toUpperCase(), tag = (dr) => `${DRIVERS[dr].num} ${nameOf(dr)}`;
const eventTitle = () => t('tv.fc.event', { track: t(`tv.fc.track.${TR.TRACK.id}`) }).toUpperCase();
const pad2 = (n) => String(n).padStart(2, ' ');
const secs = (x) => `${x.toFixed(1)}S`;
const lapTime = (x) => x.toFixed(3);
// The status bar: two lines along the bottom. In the race and qualifying it is short (BAR_W), beside the running order
// and the map, which come down to the bottom right corner, so the overlay covers as little of the picture as it can. In
// the race the play-by-play crawls along its top line, the ticker (js/ui/crawl.js: each call on whole from the right,
// queued behind the one before).
const BAR_W = 93, BAR_Y = SH - SAFE_Y - 12; // (the running order beside it wide enough for every name in full, and a move's arrow)
// The play-by-play line (the ticker) on top, the lap, the leader and the gap under it.
function bar(scr, left, mid, right, line, lineCol = W, blink = false, sec = 0, w = SW) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  // (its words inside the safe area, BC-23: the bar runs on to the edges, what is written on it keeps clear of them. The
  // ticker ({ plan, at }: the race's calls) crawls in its own lane, the bar's top line inside the safe area. A title
  // too long for one line goes onto two, whole words, the bar standing a line taller for it, A-4)
  const R = w === SW ? SW - SAFE_X : w - 2, max = Math.floor((R - SAFE_X + 1) / 4), tick = line && typeof line === 'object' && line.plan;
  const lines = tick ? [] : line ? wrapLine(String(line), max).split('\n') : [], up = Math.max(0, lines.length - 1) * 6;
  const y = BAR_Y - up, ty = y + 2, ly = y + 7 + up; scr.rect(0, y, w, SH - y, K); scr.rect(0, y, w, 1, E); scr.rect(0, y + 1, w, 1, S);
  scr.text(left, SAFE_X, ly, W); if (mid) scr.text(mid, Math.round((w - textWidth(mid)) / 2), ly, W);
  if (right && (!blink || wave(sec, 6) > -0.3)) scr.text(right, R - textWidth(right), ly, H);
  if (tick) crawl(scr, line.plan, line.at, SAFE_X, R, ty, lineCol);
  lines.forEach((l, n) => (w === SW ? centred(scr, l, ty + n * 6, lineCol) : scr.text(l, SAFE_X, ty + n * 6, lineCol)));
}
// The race's state, up top between the bug and LIVE when it is not plain racing: the caution (flashing, a yellow
// flag's stripes either side), the last lap (a white flag), the chequered flag
function stateTag(scr, state, sec) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  if (!state) return;
  const word = t(`tv.fc.state.${state}`).toUpperCase(), w = textWidth(word) + 16, x = Math.round((SW - w) / 2), on = state !== 'caution' || wave(sec, 5) > -0.4;
  const y0 = SAFE_Y - 2; scr.rect(x, 0, w, y0 + 9, K); scr.rect(x, y0 + 8, w, 1, state === 'caution' ? (on ? W : E) : H);
  for (const fx of [x + 2, x + w - 7]) for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 5; xx++) scr.set(fx + xx, y0 + 2 + yy, state === 'caution' ? ((xx + yy) % 3 === 0 ? K : on ? W : H) : state === 'final' ? W : ((xx >> 1) + (yy >> 1)) % 2 ? K : W);
  if (on) scr.text(word, x + 8, y0 + 2, W);
}
// the running order in the bottom right corner: four at a time, turning over; rows: [pos label, driver, mark]
const ORDER = { x: BAR_W, y: SH - SAFE_Y - 28 }, ORDER_ROWS = 3; // (qualifying's tower four rows, the last inside the safe area; the race's running order three a page)
// gained a place: a triangle pointing up, in the lightest tone; lost one: pointing down, a tone darker
function arrow(scr, x, y, dir) {
  const art = dir > 0 ? ['..x..', '.xxx.', 'xxxxx'] : ['xxxxx', '.xxx.', '..x..'], col = dir > 0 ? W : H;
  art.forEach((row, k) => { for (let dx = 0; dx < 5; dx++) if (row[dx] === 'x') scr.set(x + dx, y + 1 + k, col); });
}
function orderBox(scr, rows, sec, every = 2.6) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  // (three rows a page, A-13: the box a row shorter than it was, so less of the road under it where the cars come round)
  const R = ORDER_ROWS, { x } = ORDER, y = SH - SAFE_Y - 4 - R * 6, w = SW - x, pages = Math.max(1, Math.ceil(rows.length / R)), pg = Math.floor(sec / every) % pages;
  scr.rect(x, y, w, SH - y, K); scr.rect(x, y, w, 1, E); scr.rect(x, y, 1, SH - y, E);
  for (let i = 0; i < pages; i++) scr.set(x + 3 + i * 3, y + 2, i === pg ? W : M);
  rows.slice(pg * R, pg * R + R).forEach(([pos, dr, mk], k) => {
    const yy = y + 4 + k * 6, nm = nameOf(dr), mv = rows[pg * R + k][3] || 0;
    scr.text(pos, x + 2, yy, mk === 'out' ? M : W); scr.text(pad2(DRIVERS[dr].num), x + 16, yy, mk === 'out' ? M : H); scr.text(nm, x + 26, yy, mk === 'out' ? M : W);
    if (mv) arrow(scr, x + 10, yy, mv); // (up or down a place: until its next challenge leaves it where it is)
    if (mk === 'fin') { for (let a = 0; a < 3; a++) for (let b2 = 0; b2 < 4; b2++) scr.set(SW - SAFE_X - 3 + a, yy + b2, (a + b2) % 2 ? K : W); } // (taken the chequered flag)
    else if (mk) scr.text(mk === 'pit' ? 'P' : mk === 'wait' ? '-' : 'X', SW - SAFE_X - 3, yy, E);
  });
}
// The pit clocks, over the bar on the left: each car in the pits (the two nearest the front), its number and how long
// it has been in, counting; held a moment once it is back out
function pitClocks(scr, r, bf, drOf, order) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const bs = beatSecs(), stops = stopsOf(r), now = stops.filter((x) => bf >= x.b0 && bf <= x.b1 + 2.5 / bs).sort((a, c) => order.indexOf(a.car) - order.indexOf(c.car)).slice(0, 2);
  now.forEach((x, k) => {
    const y = BAR_Y - 10 - k * 8, secs2 = (Math.min(bf, x.b1) - x.b0) * bs, done2 = bf > x.b1, txt = `${DRIVERS[drOf(x.car)].num}`, tm = `${secs2.toFixed(1)}S`;
    scr.rect(0, y, SAFE_X + 44, 8, K); scr.rect(SAFE_X - 4, y, 2, 8, done2 ? W : E); scr.text('PIT', SAFE_X, y + 2, E); scr.text(txt, SAFE_X + 13, y + 2, W); scr.text(tm, SAFE_X + 42 - textWidth(tm), y + 2, done2 ? W : H);
  });
}
// the beat each car took its chequered flag (Infinity: not yet, or never)
const HOMES = new WeakMap();
function homeBy(r) { let h = HOMES.get(r); if (h) return h; h = new Float64Array(r.n).fill(Infinity); for (const e of r.events) if (e.kind === 'home') h[e.car] = e.b; HOMES.set(r, h); return h; }
// each stop a car made: from the road in (b0) to back on the track (b1)
const STOPS = new WeakMap();
function stopsOf(r) {
  let s2 = STOPS.get(r); if (s2) return s2; s2 = [];
  for (const e of r.events) if (e.kind === 'pit') { const o = r.events.find((x) => x.kind === 'pitout' && x.car === e.car && x.b > e.b); s2.push({ car: e.car, b0: e.b, b1: o ? o.b : r.B }); }
  STOPS.set(r, s2); return s2;
}
// a car in its box: seconds since it stopped there (t0) and till it pulls out (t1), or null
function boxTimes(r, i, bf) {
  const n = r.n, b = Math.max(0, Math.min(r.B, Math.round(bf))), at = (bb) => bb >= 0 && bb <= r.B && Math.abs(r.Y[bb * n + i] - TR.PIT_BOX) < 1e-3;
  let k = b; if (!at(k)) { let f = -1; for (let d2 = 1; d2 <= 8 && f < 0; d2++) { if (at(b + d2)) f = b + d2; else if (at(b - d2)) f = b - d2; } if (f < 0) return null; k = f; }
  let b0 = k, b1 = k; while (at(b0 - 1)) b0--; while (at(b1 + 1)) b1++;
  const bs = beatSecs(); return { t0: (bf - b0) * bs, t1: (b1 + 0.6 - bf) * bs };
}
// the track from above, over the running order: every car a dot (no numbers), the leader a
// ring, cars in the pits hollow, the caution a flag
function trackMap(scr, cars, lead, caution, sec) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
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
// the bug: the sport's name top left, LIVE or REPLAY top right (also Beast Racing's); FastCar's with the race under
// it on the right (the Paradise 100)
// The bug, top left: one box of a fixed width, two rows: the series (FastCar) over the race (*Paradise 100*, or in a
// replay the race it is from, *From Paradise*), the same width whatever the track so it never jumps between shots;
// Live or Replay on the right.
let BUG_W = 0;
const bugW = () => BUG_W ||= Math.max(textWidth(t('tuner.fastcar').toUpperCase()), ...TR.CIRCUIT.flatMap((id) => [t('tv.fc.race', { track: t(`tv.fc.track.${id}`) }), t('tv.fc.replayOf', { track: t(`tv.fc.track.${id}`) })].map((x) => textWidth(x.toUpperCase())))) + 5;
// compact: the race live, the series' name alone in one row (A-13: the far end of the road comes down the top of the
// picture from the static cameras; the race's name is on the build-up, the replays and the cards)
export function bug(scr, sec, live = true, replay = false, name = null, compact = false) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  // (inside the safe area, BC-23: the box runs on to the corner, its words clear of the glass's edge)
  const b = (name ?? t('tuner.fastcar')).toUpperCase();
  if (name != null || (compact && !replay)) { scr.rect(0, 0, SAFE_X + textWidth(b) + 3, SAFE_Y + 7, K); scr.text(b, SAFE_X, SAFE_Y, W); }
  else { const w = SAFE_X - 2 + bugW(), race = (replay ? t('tv.fc.replayOf', { track: t(`tv.fc.track.${TR.TRACK.id}`) }) : t('tv.fc.race', { track: t(`tv.fc.track.${TR.TRACK.id}`) })).toUpperCase();
    scr.rect(0, 0, w, SAFE_Y + 7, K); scr.text(b, SAFE_X, SAFE_Y, W); scr.rect(0, SAFE_Y + 7, w, 7, S); scr.rect(0, SAFE_Y + 13, w, 1, K); scr.rect(w - 1, SAFE_Y + 7, 1, 7, K); scr.text(race, SAFE_X, SAFE_Y + 8, H); }
  if (live) { const l = t('tv.live').toUpperCase(), lx = SW - SAFE_X - textWidth(l); scr.rect(lx - 8, 0, SW - lx + 8, SAFE_Y + 7, K); if (wave(sec, 4) > -0.5) scr.disc(lx - 4, SAFE_Y + 2, 1, W); scr.text(l, lx, SAFE_Y, W); }
  if (replay) { const l = t('tv.replay').toUpperCase(), lx = SW - SAFE_X - textWidth(l); scr.rect(lx - 3, 0, SW - lx + 3, SAFE_Y + 7, W); scr.text(l, lx, SAFE_Y, K); }
}
// a card over the picture: a title and lines
function card(scr, title, lines, cols = 1) {
  const h = Math.min(100, 14 + Math.ceil(lines.length / cols) * 6), y = Math.max(4, Math.round((106 - h) / 2));
  scr.tone(6, y + 2, SW - 8, h, 1); scr.rect(4, y, SW - 8, h, K); scr.rect(4, y, SW - 8, 1, W); scr.rect(4, y + 1, SW - 8, 1, M); scr.rect(4, y + 9, SW - 8, 1, S); centred(scr, title, y + 3, W);
  const per = Math.ceil(lines.length / cols);
  lines.forEach((l, i) => scr.text(l, 8 + Math.floor(i / per) * ((SW - 16) / cols), y + 11 + (i % per) * 6, i === 0 ? W : H));
}
// a list of drivers on a card (a result, the grid): place, number, name; the bar under it
function listCard(scr, sec, title, drivers, left, line, lineCol = W, live = true) {
  scr.fill(S); for (let y = 0; y < 108; y++) for (let x = 0; x < SW; x++) if ((x + y) % 12 < 5) scr.px[y * SW + x] = (x + y) % 12 === 0 ? E : M; // (the card's ground: the series' stripes)
  card(scr, title, drivers.map((dr, k) => `${pad2(k + 1)} ${pad2(DRIVERS[dr].num)} ${nameOf(dr)}`), 2);
  bar(scr, left, '', '', line, lineCol); bug(scr, sec, live);
}
// a channel: a show read at each moment, its commercial breaks drawn the same way for every segment kind
function channelOf(show, total, drawSeg, replay = false) {
  // (BR-2, ED-4 the station's stinger over every cut to a moment again and back to the race)
  const sh = replay ? [] : show.shots || [], edges = sh.filter((x, i) => i && (x.why === 'replay') !== (sh[i - 1].why === 'replay')).map((x) => show.t0 + x.t0);
  return { total, show, finale: show.finale, draw(scr, sec) { TR.useTrack(show.track); DAY = dayOf(show, sec); const f = frame(show, sec); if (f.seg.kind === 'ad') { if (f.k > 0.5) blimpFit(15, 108); return commercial(scr, f.seg, f.k, sec); } /* (the blimp's framing worked out during a break, before it is wanted) */ drawSeg(scr, sec, f, f.seg); if (f.seg.kind === 'race') { const u = stingerAt(edges, sec); if (u != null) stinger(scr, u); } } };
}
// what a call says, filled from the drivers it names
function callText(call) {
  if (!call) return '';
  const c = call.cars || [];
  return t(call.key, { car: c[0] != null ? tag(c[0]) : '', car2: c[1] != null ? `${DRIVERS[c[1]].num}` : '', cars: c.map((x) => `${DRIVERS[x].num}`).join(' & '), turn: call.turn ? t(`tv.fc.turn.${TR.TRACK.id}.${call.turn}`) : '', secs: call.secs != null ? secs(call.secs) : '' }).toUpperCase();
}

// ---------- the podium ----------
const SUIT = { skin: W, suit: H, legs: H, shoes: K, sleeve: H };
function podium(scr, order, sec, s = 0) {
  scr.fill(S);
  // the stands behind, on their feet: the rows higher up darker, under the roof
  for (let y = 4; y < 60; y += 2) for (let x = 0; x < SW; x++) { const n = hash(x * 3 + y * 7), lit = n > 0.85 ? (wave(sec, 8 + n * 5, n * 9) > 0.5 ? E : K) : n > 0.6 ? M : n > 0.35 ? S : K; scr.set(x, y, y < 22 ? darker(lit, lit === K ? 0 : 1) : lit); } // (in the dark beyond the lights: the champagne shows against it)
  scr.rect(0, 0, SW, 4, K); scr.rect(0, 3, SW, 1, M);
  // the floor: lit where the podium stands, darker out to the sides and toward the camera
  scr.rect(0, 60, SW, 48, E); scr.rect(0, 60, SW, 1, K); scr.rect(0, 61, SW, 1, M);
  scr.relight(0, 62, SW - 1, 107, (x, y) => { const d = Math.abs(x - 80) / 80 + (y - 62) / 110; return d > 0.9 ? 1 : d > 0.7 && (x + y) % 2 === 0 ? 1 : d < 0.25 && (x + y) % 2 === 0 ? -1 : 0; });
  const spots = [[80, 62, 0], [46, 70, 1], [114, 76, 2]];
  // three spotlights down onto the steps
  for (const [x] of spots) scr.relight(x - 26, 4, x + 26, 59, (px, py) => (Math.abs(px - x) < 4 + (py - 4) * 0.36 && (px + py * 2) % 4 === 0 ? -1 : 0));
  for (const [x, top, place_] of spots) {
    const dr = order[place_]; if (dr == null) continue;
    // the step: its front in the light, its right side and its foot in shade, the top's edge bright
    scr.tone(x - 13, 106, 34, 2, 1); scr.rect(x - 15, top, 31, 108 - top, W); scr.rect(x + 12, top, 4, 108 - top, H); scr.rect(x - 15, top, 31, 1, K); scr.rect(x - 15, top + 1, 27, 1, W); scr.rect(x - 15, top + 2, 27, 1, H);
    scr.relight(x - 15, 96, x + 15, 107, (px, py) => (py > 102 || (px + py) % 2 === 0 ? 1 : 0));
    scr.text(String(place_ + 1), x - 1, top + 5, K);
    const up = place_ === 0 ? (wave(sec, 3) > 0 ? -2 : 0) : 0, j = place(place_ === 0 ? POSE.champ : POSE.stand, x, top + up, 1, 1.5);
    figure(scr, snap(j), SUIT, 1.5, null, true, { kind: 'front' });
    const [hx, hy] = snap(j)[0], shell = livery(DRIVERS[dr]).helmet === W ? W : E; scr.disc(hx, hy, 3, K); scr.disc(hx, hy, 2, shell); scr.set(hx + 1, hy - 1, darker(shell)); scr.set(hx - 1, hy - 2, shell === W ? W : H); scr.rect(hx - 2, hy, 5, 1, K); scr.set(hx - 1, hy, M); // (a helmet, visor down, a glint on it)
    const nm = `${DRIVERS[dr].num}`; scr.text(nm, x - Math.round(textWidth(nm) / 2), top + 13, M);
    champagne(scr, snap(j), place_, x, s, sec);
  }
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash(i) * SW), y = Math.floor((hash(i + 50) * 100 + sec * (14 + hash(i + 9) * 10)) % 100); scr.set(x + Math.round(wave(sec + i, 3) * 2), y, [W, H, E, W][i % 4]); if (i % 5 === 0) scr.set(x + Math.round(wave(sec + i, 3) * 2) + 1, y, H); } // (confetti)
}
// The champagne: each of the three with a bottle; after a few seconds the winner's cork goes, then all three spray,
// the winner at the other two in turn, the other two at the winner and up into the air: arcs of foam, falling.
const POP = 3.2;
function champagne(scr, j, place_, x, s, sec) {
  const [hx, hy0] = j[HF], hy = hy0 - 3, open = s >= POP + (place_ === 0 ? 0 : 0.7), top = [hx, hy - 8];
  scr.rect(hx - 2, hy - 6, 5, 8, K); scr.rect(hx - 1, hy - 5, 3, 6, S); scr.rect(hx - 1, hy - 3, 3, 2, H); scr.rect(hx, hy - 8, 1, 2, K); scr.set(hx, hy - 9, open ? K : W); // (the bottle, in the fist: dark glass, its label, the foil till it is open) // (the bottle: dark glass, its label, the foil till it is open)
  if (place_ === 0 && s >= POP && s < POP + 1.4) { const u = (s - POP) / 1.4; scr.rect(Math.round(top[0] + u * 16), Math.round(top[1] - 26 * u + 30 * u * u), 2, 2, W); } // (the cork)
  if (!open) return;
  // the spray: streams of foam in an arc towards the target, broken as it comes in bursts, drops falling off it
  const aim = place_ === 0 ? (Math.floor((s - POP) / 1.6) % 2 ? 36 : -36) : place_ === 1 ? 32 : -32, up = place_ === 0 ? 26 : 30, reach = Math.min(1, (s - POP) * 2.5);
  for (let k = -1; k <= 1; k++) {
    let last = null;
    for (let u = 0; u <= reach + 1e-6; u += 0.03) {
      const px = top[0] + (aim + k * 4) * u, py = top[1] - up * u + (up + 10) * u * u + k, on = (u * 30 - sec * 14 + k * 5) % 4 > -1.2 + (((u * 30 - sec * 14) % 4 + 4) % 4 < 1 ? 9 : 0);
      if (last && on) scr.line(Math.round(last[0]), Math.round(last[1]), Math.round(px), Math.round(py), k ? H : W, 1);
      last = [px, py];
    }
  }
  for (let i = 0; i < 14; i++) { const u = hash(i * 13 + Math.floor(sec * 6)) * reach, px = top[0] + aim * u + (hash(i + 3) - 0.5) * 8, py = top[1] - up * u + (up + 10) * u * u + ((sec * 30 + i * 7) % 16); if (py < 106) scr.set(Math.round(px), Math.round(py), W); } // (drops, falling)
}
const POSE = { stand: [[0, -19], [0, -16], [0, -9], [-3, -13], [-4, -9], [3, -13], [4, -9], [-1, -5], [-2, 0], [1, -5], [2, 0]], champ: [[0, -19], [0, -16], [0, -9], [-4, -18], [-5, -23], [4, -18], [5, -23], [-1, -5], [-2, 0], [1, -5], [2, 0]] };

// ---------- the race show ----------
// show: raceShow(); field: the drivers in grid order (driver indexes, pole first).
// The grid's cards for a row (FB-31): one panel along the bottom (no bar under it), the two drivers either side of one
// column of labels: their place on the grid, number and name; their points this season; and at this track their best
// finish, best lap, best race and races. cards: driverCard() by name (run.js).
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH'}`;
const raceClock = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
function gridCards(scr, row, pair, cards, season) {
  const rows = [['pts', (c) => [`${c.pts}`]], null, ['best', (c) => [c.best ? ordinal(c.best) : '-']], ['lap', (c) => (c.lap ? [c.lap.toFixed(2), 'S'] : ['-'])], ['racet', (c) => (c.race ? [raceClock(c.race)] : ['-'])], ['races', (c) => [`${c.races}`]]];
  const h = 9 + rows.length * 6 + 1, y = SH - h, mid = SW / 2;
  scr.rect(0, y, SW, h, K); scr.rect(0, y, SW, 1, E); scr.rect(0, y + 8, SW, 1, S);
  pair.forEach((dr, side) => { if (dr == null) return; const d = DRIVERS[dr], pl = `P${row * 2 + 1 + side}`, nm = `${d.num} ${d.name}`.toUpperCase();
    if (side === 0) { scr.text(pl, 2, y + 2, H); scr.text(nm, 6 + textWidth(pl), y + 2, W); } else { scr.text(nm, SW - 2 - textWidth(nm), y + 2, W); scr.text(pl, SW - 6 - textWidth(nm) - textWidth(pl), y + 2, H); } });
  rows.forEach((r2, k) => { const yy = y + 11 + k * 6;
    if (!r2) { const at = t('tv.fc.card.at', { track: t(`tv.fc.track.${TR.TRACK.id}`) }).toUpperCase(); scr.rect(4, yy + 2, SW - 8, 1, S); scr.rect(Math.round(mid - textWidth(at) / 2) - 3, yy, textWidth(at) + 6, 5, K); scr.text(at, Math.round(mid - textWidth(at) / 2), yy, M); return; } // (the rest: at this track)
    const [key, val] = r2, lab = (key === 'pts' ? t('tv.fc.card.pts') : t(`tv.fc.card.${key}`)).toUpperCase(); scr.text(lab, Math.round(mid - textWidth(lab) / 2), yy, E);
    pair.forEach((dr, side) => { if (dr == null) return; const c = cards?.[DRIVERS[dr].name]; const [v, u] = c ? val(c) : ['-'], w = textWidth(v) + (u ? textWidth(u) + 1 : 0), x = side === 0 ? 30 - w : SW - 30;
      scr.text(v, x, yy, W); if (u) scr.text(u, x + textWidth(v) + 1, yy, E); }); });
}
export function fastcarChannel(show, field, { replay = false, cards = null, season = 1, cams = false, angle = 0, on = null } = {}) { // (cams: HL-14 the highlights' and the classics' replay cameras on the race, with the car: behind it (angle 0) or alongside (1); on: [{ t0, t1, car }] the car a stretch is about)
  const bug = (scr, sec, live = true, rp = false, name = null, compact = false) => liveBug(scr, sec, live && !replay, rp || replay, name, compact); // (replay: the race shown again, in the highlights)
  const r = show.r, bs = beatSecs(), drOf = (i) => field[i];
  const withDr = (cs) => cs.map((c) => ({ ...c, dr: drOf(c.i) }));
  const white0 = r.events.find((e) => e.kind === 'white')?.b ?? -1;
  const grid = withDr(carsAt(r, 0)), cautionAt = (b) => !!r.C[Math.max(0, Math.min(r.B, Math.floor(b)))];
  const flagAt = (rs) => { const b = rs / bs; if (rs < 2.2) return 'green'; if (cautionAt(b)) return 'caution'; const w = r.events.find((e) => e.kind === 'white'); if (w && b >= w.b) return b >= r.finish.b ? 'chequered' : 'white'; return null; };
  // (the race's calls as the ticker runs them, worked out once: js/ui/crawl.js)
  let plan = null; const ticker = () => (plan ??= crawlPlan(show.calls.map((c) => ({ t: c.t, pri: c.pri, text: callText({ ...c, cars: (c.cars || []).map(drOf) }) })), { key: 0, keep: 5 }));
  const wins = callText({ key: 'tv.fc.wins', cars: [drOf(show.order[0])] }), deskCast = [ANIMALS[(r.seed >>> 0) % ANIMALS.length], ANIMALS[((r.seed >>> 0) + 5) % ANIMALS.length]];
  return channelOf(show, show.total, (scr, sec, f, seg) => {
    if (seg.kind === 'podium') { podium(scr, show.order.map(drOf), sec, f.s); bar(scr, t('tv.fc.podium').toUpperCase(), '', '', wins); return bug(scr, sec); }
    if (seg.kind === 'result') return listCard(scr, sec, t('tv.fc.result').toUpperCase(), show.order.slice(0, 10).map(drOf), t('tv.final').toUpperCase(), wins);
    if (seg.kind === 'blimp' || seg.kind === 'blimpOut') {
      // the blimp: the whole track, the field on the grid, drifting in at the start of the build-up and pulling out
      // into the last break before the start
      const out = seg.kind === 'blimpOut', c = blimpCam(f.k, { push: out ? -1 : 1 });
      scene(scr, c, grid, sec, { hype: 0.3 });
      if (!out && f.k * seg.dur < 2.5) { scr.rect(0, 16, SW, 15, K); centred(scr, eventTitle(), 18, W); centred(scr, t('tv.fc.blimp').toUpperCase(), 25, E); } // (the title, briefly: the picture is the track, top to bottom)
      bar(scr, t('tv.fc.laps', { n: r.laps }).toUpperCase(), '', '', (out ? t('tv.fc.blimpOut') : t('tv.fc.guideIn', { track: t(`tv.fc.track.${TR.TRACK.id}`), n: TR.SECTIONS.filter((x) => x.kind !== 'straight').length, straights: TR.SECTIONS.filter((x) => x.kind === 'straight').length - 1 })).toUpperCase());
      return bug(scr, sec);
    }
    if (seg.kind === 'tour') {
      // the track guide: each corner and straight in turn, named, the commentator saying what it asks of a driver; the
      // grid stood on the line all through
      const n = TR.SECTIONS.length, s = f.k * n, k = Math.min(n - 1, Math.floor(s)), u = s - k, x = TR.SECTIONS[k], c = sectionCam(x, u);
      scene(scr, c, grid, sec, { hype: 0.3 }); markSection(scr, c, x, sec);
      const kind = x.kind === 'straight' ? t('tv.fc.straightIs', { len: x.len }) : `${t(x.kind === 'hard' ? 'tv.fc.hardIs' : 'tv.fc.softIs', { dir: t(`tv.fc.${x.dir}`) })} ${x.turn} ${t('tv.fc.deg')}`;
      scr.rect(0, 16, SW, 15, K); centred(scr, t(`tv.fc.sec.${TR.TRACK.id}.${x.id}`).toUpperCase(), 18, W); centred(scr, kind.toUpperCase(), 25, E);
      bar(scr, t('tv.fc.guide').toUpperCase(), '', `${k + 1}/${n}`, sectionLine(x, k, n).toUpperCase());
      return bug(scr, sec);
    }
    if (seg.kind === 'grid') {
      // the grid introduced: the whole field from the grandstand; each row in turn, each from its own angle (alongside
      // from either side, three-quarters from the front and from behind, from above); then from the front, looking back
      // down the whole field
      const s = f.k * seg.dur, rowT = (seg.dur - 10) / 12, mid = TR.gridSpot(11)[0] / 2, [gr, gl] = TR.edges(mid);
      let c, row = -1;
      if (s < 4) c = camera(wp(mid + 0.9 + s * 0.3, gl - 2.4, 2.4), wp(mid - 0.5, 0.4, 0), 1.3);
      else if (s >= seg.dur - 6) { const u = (s - (seg.dur - 6)) / 6; c = camera(wp(3.6 - u * 0.6, 0.2, 0.75), wp(mid * 1.6, 0, 0), 0.95); }
      else {
        row = Math.min(11, Math.floor((s - 4) / rowT)); const u = (s - 4 - row * rowT) / rowT, rp = TR.gridSpot(row * 2)[0], drift = u * 0.4;
        c = [() => camera(wp(rp + 0.3 + drift, gr + 0.35, 1.05), wp(rp, 0, 0.05), 0.95), () => camera(wp(rp + 1.7, 1.5 - drift, 0.36), wp(rp, 0, 0.06), 0.8),
          () => camera(wp(rp - 0.9 + drift, 0.3, 2.4), wp(rp + 0.2, 0, 0), 0.9), () => camera(wp(rp - 1.3 + drift, gl - 0.8, 0.9), wp(rp + 0.2, 0, 0.06), 0.8),
          () => camera(wp(rp + 0.3 - drift, gl - 0.3, 1.05), wp(rp, 0.5, 0.05), 0.95)][row % 5](); // (alongside from up over the road's edges: the walls and the stands stand just beyond them)
      }
      scene(scr, c, grid, sec, { hype: 0.4 });
      if (row >= 0) { gridCards(scr, row, [drOf(row * 2), drOf(row * 2 + 1)], cards, season); return bug(scr, sec); } // (the row's two drivers and their cards, held for the row, no bar: FB-31)
      else { scr.rect(0, 16, SW, 15, K); centred(scr, eventTitle(), 18, W); centred(scr, t('tv.fc.grid').toUpperCase(), 25, E); }
      bar(scr, t('tv.fc.grid').toUpperCase(), '', '', t('tv.fc.laps', { n: r.laps }).toUpperCase());
      return bug(scr, sec);
    }
    if (seg.kind === 'build') {
      // the build-up: over the whole field from the back to the front, the grandstand behind the cars on the line, then
      // the starter's flag going up
      const s = f.k * seg.dur, shot = s < 5 ? 0 : s < 8.5 ? 1 : 2, hype = 0.5 + f.k * 0.5, u = s / 5;
      const back = TR.gridSpot(23)[0], c = shot === 0 ? camera(wp(back - 2 + u * (2 - back), 0.4, 2.6), wp(back + 2 + u * (2 - back), 0, 0), 1.1) : shot === 1 ? camera(wp(7, 0.6, 4.4), wp(back / 2, -0.2, 0), 1.1) : camera(wp(1.6, 2.9, 0.55), wp(-0.6, 0, 0.12), 0.75);
      scene(scr, c, grid, sec, { hype, flag: shot === 2 ? 'green' : null });
      bar(scr, t('tv.fc.laps', { n: r.laps }).toUpperCase(), '', '', shot === 0 ? eventTitle() : (shot === 2 ? t('tv.fc.engines') : t('tv.fc.build')).toUpperCase(), shot === 2 ? W : E);
      return bug(scr, sec);
    }
    // the race (and the cool-down after the flag)
    const rs = sec - show.t0, bf = Math.min(r.B, rs / bs), shot0 = shotAt(show, rs), mine = cams && on?.find((x) => sec >= x.t0 && sec <= x.t1);
    // (the replay's cameras: the race at this moment, not what the broadcast had on, the chase or the side camera on the
    // moment's car (else the one the director had), as the broadcast's own replays shoot it)
    const shot = cams && !['ad', 'photo', 'desk', 'blimp'].includes(shot0.cam) ? { ...shot0, cam: angle ? 'side' : 'chase', car: mine ? mine.car : shot0.car, from: null } : shot0;
    // a commercial break under the caution: the race runs on, off screen
    if (shot.cam === 'ad') return commercial(scr, { ads: shot.ads, dur: shot.t1 - shot.t0 }, (rs - shot.t0) / Math.max(0.01, shot.t1 - shot.t0), sec);
    // a photo finish: the still at the line, from the top of the infield wall and square to it, a line down the winner's nose
    if (shot.cam === 'photo') {
      const w = r.finish.winner, o2 = shot.photo.second, goal = r.laps * TR.LAP - NOSE, k = (rs - shot.t0) / Math.max(0.01, shot.t1 - shot.t0);
      let lo = Math.max(0, r.finish.b - 3), hi = Math.min(r.B, r.finish.b + 2); for (let n = 0; n < 24; n++) { const mid = (lo + hi) / 2; if (carsAt(r, mid)[w].p >= goal) hi = mid; else lo = mid; } // (the moment its nose is on the line)
      const cars = withDr(carsAt(r, hi)); cars[o2].p = Math.min(cars[o2].p, cars[w].p - Math.max(0.03, shot.photo.gap)); // (the margin as the race had it)
      const [er] = TR.edges(0), mid = (TR.laneLat(cars[w].lane) + TR.laneLat(cars[o2].lane)) / 2, at = wp(0, er + 0.45, 0.42), lk = wp(-0.2, mid, 0.08), d = Math.hypot(at[0] - lk[0], at[2] - lk[2]), c = camera(at, lk, 2 * Math.atan(SW / 2 / (84 * d)));
      NO_GANTRY = true; scene(scr, c, cars, 0.3, { hype: 0.9, flag: 'chequered' }); NO_GANTRY = false;
      const ln = onScreen(c, wp(0, TR.laneLat(cars[w].lane), 0)); if (ln && k > 0.3) scr.rect(Math.round(ln[0]), 0, 1, 108, W);
      const fo = show.order, frows = fo.map((i, n) => [pad2(n + 1), drOf(i), null]); orderBox(scr, frows, 0);
      bar(scr, `${t('tv.fc.lap').toUpperCase()} ${r.laps}/${r.laps}`, '', '', (k > 0.5 ? t('tv.fc.photoBy', { car: tag(drOf(w)), secs: shot.photo.secs.toFixed(3) }) : t('tv.fc.photo')).toUpperCase(), W, false, sec, BAR_W);
      return bug(scr, sec, false, true);
    }
    // a replay shows the moment again (the bar, the order and the map stay live)
    const vb = shot.from != null ? Math.min(r.B, (shot.from + rs - shot.t0) / bs) : bf, cars = withDr(carsAt(r, vb)), live = shot.from != null ? withDr(carsAt(r, bf)) : cars;
    for (const cr of cars) { if (cr.st === PITTING) cr.box = boxTimes(r, cr.i, vb); cr.pitch = pitchOf(r, cr.i, vb); cr.lean = leanOf(r, cr.i, vb); } // (the crew's timing; the body on its springs)
    const target = cars[shot.car] || cars[0], caution = cautionAt(bf);
    let c;
    if (shot.cam === 'desk') { const cm = TR.CAMERAS.find((x) => x.id !== 'pits' && TR.camCovers(x, target.p)) || TR.CAMERAS[0]; c = staticCam(cm.id, wp(target.p + 0.6, TR.laneLat(target.lane), 0.05)); } // (the race live behind the desk)
    else if (shot.cam === 'chase') c = chaseCam(target.p, target.lane);
    else if (shot.cam === 'onboard') c = onboardCam(target.p, target.lane, !!shot.back);
    else if (shot.cam === 'pits' && target.st === PITTING) c = pitCam(target);
    else if (shot.cam === 'side') c = sideCam(target.p, target.lane);
    else if (shot.cam === 'wreck') c = wreckCam(target);
    else if (shot.cam === 'blimp') c = blimpCam((rs - shot.t0) / Math.max(0.01, shot.t1 - shot.t0), { push: shot.push || 0 }); // (into a break and back from it: FB-25)
    else { const look = target.st === PITTING ? placeCar(target).pos : wp(target.p + 0.6, TR.laneLat(target.lane), 0.05); c = trackedCam(shot.cam, look); }
    // (A-13 framed clear of the graphics: every car near enough to read kept off the bug's band at the top and the bar
    // and the running order at the bottom, js/ui/compose.js; not the cameras whose framing is the point: the blimp's
    // whole track, the desk, the pit wall, the onboard, the gantry over the line)
    if (!['blimp', 'desk', 'wreck', 'pits', 'onboard', 'gantry'].includes(shot.cam)) c = composeAround(c, cars.filter((x) => x.st !== OUT && (c.F * 1.0) / Math.max(0.1, toView(c, placeCar(x).pos)[2]) >= 4).map((x) => ({ foot: placeCar(x).pos, tall: 0.45 })), { top: 11, bot: 86 });
    const hype = 0.3 + (shot.pri || 0) * 0.1, wrecks = wrecksAt(r, vb), fx = fxAt(r, vb);
    scene(scr, c, c.onboard ? cars.filter((x) => x !== target) : cars, sec, { hype, flag: flagAt(vb * bs), wrecks, marks: marksOf(r), vb, fx }); // (onboard: the lens is on the car)
    if (shot.cam === 'desk') anchors(scr, rs - shot.t0, sec, deskCast, t('tv.fc.desk').toUpperCase(), 80); // (the Paradise Sports desk, in front of it)
    if (shot.cam === 'blimp') { blimpMark(scr, c, cars[orderAt(r, Math.floor(bf))[0]]); if (shot.why === 'break') { const msg = t('tv.fc.rightBack').toUpperCase(); scr.rect(0, 16, SW, 9, K); centred(scr, msg, 18, W); } } // (the leader marked; going out: we'll be right back)
    // the bar: lap, leader, gap; the play-by-play; the running order and the map
    const b = Math.floor(bf), order = orderAt(r, b), lead = order[0], lap = lapOf(live[lead].p);
    const mv = movesAt(r, b), home = homeBy(r), rows = order.map((i, k) => [pad2(k + 1), drOf(i), r.S[b * r.n + i] === OUT ? 'out' : home[i] <= b ? 'fin' : r.S[b * r.n + i] === PITTING ? 'pit' : null, r.S[b * r.n + i] === OUT ? 0 : mv[i]]);
    // (A-3 the desk: its own line along the bottom, the lap and who leads; no running order, bar or bug over it)
    if (shot.cam === 'desk') { bottomLine(scr, `${t('tv.fc.lap').toUpperCase()} ${lap}/${r.laps}  ${tag(drOf(lead))}`); return; }
    // (A-13 from the blimp the whole track is the picture, the cars on all of it: no running order over it; the leader
    // is marked on the track and named on the bar)
    if (shot.cam !== 'blimp') { orderBox(scr, rows, sec); pitClocks(scr, r, bf, drOf, order); }
    if (SHOW_MAP) trackMap(scr, live, lead, caution, sec);
    // (the ticker: every call of the race, queued; at the flag, the winner still)
    const line = seg.kind === 'flag' ? wins : { plan: ticker(), at: rs };
    bar(scr, `${t('tv.fc.lap').toUpperCase()} ${lap}/${r.laps}`, '', caution ? t('tv.fc.yellow').toUpperCase() : `${DRIVERS[drOf(lead)].num} +${secs(gapAt(r, bf))}`, line, W, caution, sec, BAR_W);
    bug(scr, sec, shot.from == null, shot.from != null, null, true);
    stateTag(scr, bf >= r.finish.b ? 'flag' : caution ? 'caution' : white0 >= 0 && bf >= white0 ? 'final' : null, sec);
  }, replay);
}

const liveBug = (...a) => bug(...a);
// ---------- qualifying, before the bet ----------
// show: qualiShow() (its q holds the times by driver). The timing tower on the right: the drivers who have their time,
// quickest first (the pole's time, the rest's gap to it), and the car on its lap under them, its time running and its
// gap to the pole at each split; nobody who has not run yet (the session is not given away before it is done). The bar
// on the left: the car on track. The session runs on under the replays the set shows between its breaks, the tower
// and the bar over them (overlay), so it is never behind; only a commercial covers it.
const QBAR_W = 76, QROWS = 4, QPAGE = 3;
function qualiTower(scr, q, done, who, run, sec) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const x = QBAR_W, y = ORDER.y, w = SW - x, st = standings(q, done), pole = st.run[0], timed = st.run.map((dr, k) => [pad2(k + 1), dr, k === 0 ? lapTime(q.times[dr]) : `+${(q.times[dr] - q.times[pole]).toFixed(3)}`, false]);
  // (pages of the times, the car on track kept on the last row)
  const per = run ? QROWS - 1 : QROWS, pages = Math.max(1, Math.ceil(timed.length / per)), pg = Math.floor(sec / QPAGE) % pages, rows = timed.slice(pg * per, pg * per + per);
  if (run) rows.push(run);
  scr.rect(x, y, w, SH - y, K); scr.rect(x, y, w, 1, E); scr.rect(x, y, 1, SH - y, E);
  for (let i = 0; i < pages; i++) scr.set(x + 3 + i * 3, y + 2, i === pg ? W : M);
  rows.forEach(([pos, dr, tm, live], k) => {
    const yy = y + 4 + k * 6, tx2 = SW - SAFE_X - textWidth(tm), nm = nameOf(dr);
    if (live) scr.rect(x + 1, yy - 1, w - 1, 6, S);
    scr.text(pos, x + 2, yy, W); scr.text(pad2(DRIVERS[dr].num), x + 11, yy, H);
    let shown = nm; while (shown.length && x + 21 + textWidth(shown) > tx2 - 2) shown = shown.slice(0, -1); scr.text(shown, x + 21, yy, live ? W : H);
    scr.text(tm, tx2, yy, live ? W : k === 0 && pg === 0 ? W : E);
  });
}
// what the session shows at second b of its own clock: the tower, the bar and the bug (nothing in a break)
// over: drawn over the replays the set shows between its breaks (the picture under it is not live: its own bug, Replay
// and the race it is from, stays); once every driver has run there is nothing live to keep up, and nothing is drawn
// over them
function qualiOverlay(scr, show, b, sec, over = false) {
  const q = show.q, f = frame(show, b), seg = f.seg; if (seg.kind === 'ad') return;
  if (over && (b >= show.loopFrom || seg.kind === 'qfinal')) return;
  const n = q.runOrder.length, who = seg.who, done = seg.done ?? n;
  let run = null, line;
  if (seg.kind === 'qfinal') line = t('tv.fc.qresult');
  else if (seg.kind === 'qout') line = t('tv.fc.rightBack');
  else if (seg.kind === 'qin') { const nx = q.runOrder[seg.k + 1]; line = nx != null ? t('tv.fc.next', { car: tag(nx) }) : t('tv.fc.qresult'); }
  else if (seg.kind === 'qintro') { line = t('tv.fc.next', { car: tag(who) }); run = ['--', who, '0.000', true]; }
  else if (seg.kind === 'qdone') { const place_ = standings(q, done).run.indexOf(who) + 1; line = t('tv.fc.qtime', { time: lapTime(q.times[who]), n: place_ }); }
  else {
    // on its lap: the clock running, and its gap to the pole at the splits as it passes them
    const into = f.k * q.times[who], split = q.splits[who], at = into >= split[1] ? 1 : into >= split[0] ? 0 : -1, pole = standings(q, done).run[0];
    if (at < 0) line = t('tv.fc.onTrack');
    else { const mine = split[at], best = pole != null ? q.splits[pole][at] : null, d = best == null ? null : mine - best; line = t('tv.fc.split', { n: at + 1, gap: d == null ? lapTime(mine) : `${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(3)}` }); }
    run = ['--', who, at >= 0 && pole != null ? (() => { const d = split[at] - q.splits[pole][at]; return `${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(2)}`; })() : into.toFixed(1), true];
  }
  qualiTower(scr, q, done, who, run, sec);
  const solo = who != null && !['qfinal', 'qout', 'qin'].includes(seg.kind); // (a driver on the bar: not at the result, nor on the blimp between drivers)
  bar(scr, t('tv.fc.qualifying').toUpperCase(), '', solo ? `${DRIVERS[who].num}` : '', `${solo ? `${tag(who)}  ` : ''}${line.toUpperCase()}`, W, false, sec, QBAR_W);
  if (!over) bug(scr, sec); // (over a replay, the replay's own bug: Replay, and which race it is)
}
export function qualiChannel(show) {
  const q = show.q;
  const ch = channelOf(show, Infinity, (scr, sec, f, seg) => {
    if (seg.kind === 'qout' || seg.kind === 'qin') { // (into the break from the blimp, pulling out, and back from it, drifting in: the track empty between drivers)
      const c = blimpCam(f.k, { push: seg.kind === 'qout' ? -1 : 1, y1: 94 }); scene(scr, c, [], sec, { hype: 0.2 });
      if (seg.kind === 'qout') { const msg = t('tv.fc.rightBack').toUpperCase(); scr.rect(0, 16, SW, 9, K); centred(scr, msg, 18, W); }
      return qualiOverlay(scr, show, sec, sec);
    }
    if (seg.kind === 'qfinal') return listCard(scr, sec, t('tv.fc.qresult').toUpperCase(), q.grid, t('tv.fc.qualifying').toUpperCase(), t('tv.fc.gridSet').toUpperCase(), E, false);
    const who = seg.who, lap = show.laps[who], rate = (lap.B1 - lap.B0) / lap.dur; // (beats of the run a second of the lap shows)
    // the car: coming up to the line at the end of its out lap, round its flying lap flat out, then easing off past the line
    const bq = seg.kind === 'qintro' ? lap.B0 - (1 - f.k) * seg.dur * rate : seg.kind === 'qlap' ? lap.B0 + f.k * (lap.B1 - lap.B0) : lap.B1 + f.s * rate * 0.7;
    const car = { ...carsAt(lap.r, Math.max(0, Math.min(lap.r.B, bq)))[0], i: who, dr: who };
    const cam = TR.CAMERAS.find((x) => x.id !== 'pits' && TR.camCovers(x, car.p + 1)), look = wp(car.p + 0.6, TR.laneLat(car.lane), 0.05);
    // (coming up to the line: from the gantry over it, watching it come; over it, the line's camera)
    const fromBlimp = seg.kind === 'qlap' && seg.k % 3 === 1 && f.k > 0.35 && f.k < 0.7; // (now and then, the whole lap from the blimp, the car marked on it)
    const c = fromBlimp ? blimpCam((f.k - 0.35) / 0.35, { y1: 94 }) : seg.kind === 'qintro' ? staticCam('gantry', look) : seg.kind === 'qdone' ? staticCam('line', look) : cam && Math.floor(car.p / 33) % 2 === 0 ? staticCam(cam.id, look) : (Math.floor(car.p / 20) % 2 ? chaseCam(car.p, car.lane) : sideCam(car.p, car.lane));
    scene(scr, c, [car], sec, { hype: 0.25 + (seg.kind === 'qdone' ? 0.4 : 0) }); if (fromBlimp) blimpMark(scr, c, car);
    qualiOverlay(scr, show, sec, sec);
  });
  // (drawn over whatever the set shows instead, at the session's own second b)
  ch.overlay = (scr, b) => { TR.useTrack(show.track); qualiOverlay(scr, show, b, b, true); };
  return ch;
}
export { scene, staticCam, chaseCam, sideCam, blimpCam, wreckCam, pitCam, sectionCam, placeCar };
