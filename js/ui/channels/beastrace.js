// Beast Racing on the Sports Book's TV: draws a show (sport/beastrace-broadcast.js) at any moment, in six tones of
// green at 160 × 120, through the 3D renderer in ui/pix3d.js (docs/BEASTRACE.md, Stages 16 and 17). The world: Paradise Downs,
// the dirt oval with its rails, poles and wire, the infield with its lake and tote board, the grandstand and its
// spires, the gate; the runners, each a steed of its kind with its jockey up (ui/steed.js). Over it the broadcast's
// overlay: the bar, the call and the running order. Everything is a function of the moment.
import { wrapLine } from '../fitwords.js';
import { crawlPlan, crawl } from '../crawl.js';
import { stopPlan, shotIn } from '../cutaway.js';
import { stinger, stingerAt, replayEdges } from '../station.js';
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth, SAFE_X, SAFE_Y } from '../pix.js';
import { camera, poly, line3, onScreen, painter, outline, text3, shadowFill, dither, planeFill } from '../pix3d.js';
import { crowd as crowdAt } from '../fieldcam.js';
import * as CO from '../../sport/course.js';
import { runnersAt, orderAt, leaderAt, frame, shotAt, clockAt, fractionAt, toRun, tripAt, XFADE } from '../../sport/beastrace-broadcast.js';
import { segAt } from '../../sport/fastcar-broadcast.js';
import { beatSecs, marginOf, GOINGS, ASKED, SPENT, PULLED } from '../../sport/beastrace.js';
import { hashS } from '../../variety.js';
import { steed, draw as drawSteed, TONES } from '../steed.js';
import { commercial, anchors, studioWall, bottomLine, crowdHead, centred, headFor } from './packing.js';
import { figure, place, snap, screen } from '../pix.js';
import { bug as fcBug, wave, hash } from './fastcar.js';
import { ANIMALS } from '../../content/packers.js';
import { BEASTS, styleOf } from '../../content/beasts.js';
import { JOCKEYS, SILKS } from '../../content/jockeys.js';
import { t } from '../../text.js';

const PIC_H = 97; // the picture above the overlay (the bar and the running order take the rest)
const C = (x, y, zc) => [x, y, -zc]; // a place on the course's own ground (x east, zc north) in the world
// the people in a stand or along a rail, as every sport's crowd is drawn (ui/fieldcam.js crowd()): u along it and v up
// it in the world, a seat about half a unit wide; foot: how much of the world a pixel spans there (far: a speckle of seats)
const SEAT = 0.5, seats = (u, v, foot, lively, sec) => crowdAt(u / SEAT, v / SEAT, foot / SEAT > 1.1 && foot / SEAT / 0.85, 0, 0, true, lively, sec);
const wp = (p, lat, y = 0) => { const a = CO.at(p, lat); return [a.x, y, -a.z]; };
const fwdOf = (p, lat) => { const h = CO.at(p, lat).h; return [Math.cos(h), 0, -Math.sin(h)]; };
const up = (s) => String(s).toUpperCase();
// race time as the clock shows it: 1:14.3, or :49.6 under a minute
const clockText = (s) => { const m = Math.floor(s / 60), r = (s - m * 60).toFixed(1).padStart(4, '0'); return m ? `${m}:${r}` : `:${r}`; };
const marginText = (m) => (typeof m === 'number' ? t('tv.br.by.lengths', { n: m }) : t(`tv.br.by.${m}`));

// ---------- the world ----------
// The oval as strips of ground, built once for the track's size: each a place on the middle of the track, with the
// world points of the rail and the outside fence there.
let GEO = null;
function geo() {
  const key = `${CO.GOAL()}:${CO.pathGap()}`; if (GEO?.key === key) return GEO;
  const lap = CO.LAP(), p0 = CO.chute(), ring = [], R = CO.radius(), hw = lap / 8;
  for (let s = 0; s <= lap + 1e-6; s += lap / 96) ring.push(p0 + Math.min(s, lap - 1e-3));
  const pt = (p) => ({ p, in: wp(p, 0.35), out: wp(p, CO.PATHS + 0.65), mid: (() => { const a = CO.at(p, 0.35); return C(Math.max(-hw, Math.min(hw, a.x)), 0, 0); })() });
  GEO = { key, R, hw, ring: ring.map(pt), chute: [-CO.chute() * 0.6, 0, p0].map(pt), far: R + (CO.PATHS + 0.65 - CO.MID) * CO.pathGap() };
  return GEO;
}
const going = { dirt: H, wet: false };
// ST-7 the sky moving: a few clouds far off over the course, fixed in the world (so they hold still against the land as
// the camera pans, and slide past as it travels), drifting slowly downwind; now and then a few birds crossing. Their
// places from the day (its heat), so a race keeps its sky; for the look only (ST-2), the wind they drift on only read.
function clouds(scr, c, sec, day, hy) {
  const seed = hashS(String(day?.heat ?? 'zoo') + (day?.furlongs ?? 0)), n = 3 + Math.floor(hash(seed * 7) * 4), drift = (day?.wind ?? 0.3) * 0.004 + 0.0015;
  for (let i = 0; i < n; i++) {
    const az = hash(seed * 11 + i * 3) * Math.PI * 2 + sec * drift, el = 120 + hash(seed * 5 + i) * 380, d = 5000;
    const p = onScreen(c, [c.at[0] + Math.cos(az) * d, el, c.at[2] + Math.sin(az) * d]); if (!p || p[1] > hy - 4) continue;
    const w = Math.round(6 + hash(seed + i * 9) * 10), y = Math.round(p[1]);
    for (const [ox, oy, rx] of [[0, 0, w], [Math.round(w * 0.6), -1, Math.round(w * 0.6)], [-Math.round(w * 0.55), 1, Math.round(w * 0.5)]]) scr.ellipse(Math.round(p[0]) + ox, y + oy, rx, 2, W);
    scr.tone(Math.round(p[0]) - w + 1, y + 1, w * 2 - 2, 1, 1, (x) => x % 2 === 0); // (a softer underside)
  }
  const cycle = 40, u = ((sec + hash(seed) * cycle) % cycle) / 9; // (a few birds across, one pass in each 40 seconds, 9 seconds long)
  if (u < 1) for (let b = 0; b < 3; b++) { const x = Math.round(-10 + u * (SW + 20) + b * 5), y = Math.round(10 + hash(seed + b) * 6 + b * 2 + Math.sin(sec * 3 + b) * 1.2); if (y < hy - 2) { const f = Math.floor(sec * 8 + b) % 2; scr.set(x - 1, y - f, S); scr.set(x, y, S); scr.set(x + 1, y - f, S); } }
}
function world(scr, c, sec, o = {}) {
  const G = geo(), off = o.day?.going | 0, dirt = off >= 3 ? dither(E, H, 3) : off === 2 ? dither(H, E, 4) : off === 1 ? H : dither(H, W, 5);
  // the sky, haze along the horizon, the ground
  const fg = Math.hypot(c.f[0], c.f[2]) || 1, far = onScreen(c, [c.at[0] + (c.f[0] / fg) * 6000, 0, c.at[2] + (c.f[2] / fg) * 6000]), hy = far ? Math.max(0, Math.min(SH, Math.round(far[1]))) : c.f[1] < 0 ? 0 : SH;
  scr.rect(0, 0, SW, hy, H); for (let y = Math.max(0, hy - 5); y < hy; y++) for (let x = 0; x < SW; x++) if (y >= hy - 2 || (x + y) % 2 === 0) scr.px[y * SW + x] = W;
  clouds(scr, c, sec, o.day, hy);
  scr.rect(0, hy, SW, SH - hy, M);
  // the land beyond: the casino's towers past the backstretch, low hills round the rest
  for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2, d = 520, x = Math.cos(a) * d, z = Math.sin(a) * d, tall = a > 0.9 && a < 2.3, h = tall ? 60 + hash(k) * 90 : 14 + hash(k) * 16, w = tall ? 22 + hash(k + 9) * 16 : 150;
    const r = [c.r[0] * w / 2, 0, c.r[2] * w / 2], b = C(x, 0, z); poly(scr, c, [[b[0] - r[0], 0, b[2] - r[2]], [b[0] + r[0], 0, b[2] + r[2]], [b[0] + r[0], h, b[2] + r[2]], [b[0] - r[0], h, b[2] - r[2]]], tall ? (px, py) => (py % 4 === 1 && (px + k) % 3 === 0 ? W : S) : E); }
  // the infield (grass, a lake), then the track's dirt, strip by strip
  const strips = [...G.ring.slice(0, -1).map((a, k) => [a, G.ring[k + 1]]), [G.chute[0], G.chute[1]], [G.chute[1], G.chute[2]]];
  for (const [a, b] of G.ring.slice(0, -1).map((x, k) => [x, G.ring[k + 1]])) poly(scr, c, [a.in, b.in, b.mid, a.mid], E);
  { const lake = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; lake.push(C(-G.hw * 0.35 + Math.cos(a) * G.hw * 0.5, 0, Math.sin(a) * G.R * 0.36 + G.R * 0.1)); } poly(scr, c, lake, dither(H, E, 2)); }
  text3(scr, c, C(G.hw * 0.2, 0.02, -G.R * 0.42), [1, 0, 0], [0, 0, -1], up(t('tv.br.track')), 1.6, S); // (the name in clipped hedge)
  for (const [a, b] of strips) poly(scr, c, [a.in, b.in, b.out, a.out], dirt);
  poly(scr, c, [C(-G.hw * 0.55, 0.01, -(G.far + 0.2)), C(G.hw * 1.05, 0.01, -(G.far + 0.2)), C(G.hw * 1.05 - 4, 0.01, -(G.far - 2.1)), C(-G.hw * 0.55 - 4, 0.01, -(G.far - 2.1))], shadowFill(scr, 1)); // (the stand's shadow across the outside of the stretch)
  if (off >= 2) for (let k = 0; k < 40; k++) { const pt = onScreen(c, wp(CO.chute() + hash(k) * CO.LAP(), 0.6 + hash(k + 70) * CO.PATHS, 0)); if (pt && pt[2] < 120) scr.rect(pt[0], pt[1], Math.max(1, Math.round(c.F / pt[2] * 0.8)), 1, M); } // (puddles)
  // the wire, the rails and their posts, the poles
  const wire = CO.wireAt(); line3(scr, c, wp(wire, 0.35, 0.02), wp(wire, CO.PATHS + 0.65, 0.02), S);
  for (const [a, b] of strips) { for (const side of ['in', 'out']) { const A = a[side], B = b[side]; line3(scr, c, [A[0], 0.45, A[2]], [B[0], 0.45, B[2]], W); line3(scr, c, A, [A[0], 0.45, A[2]], side === 'in' ? W : H); } }
  for (let d = 0; d < CO.LAP() - 1; d += CO.furlong()) { const p = wire - d, a = wp(p, 0.2), tall = d === CO.furlong() || d === 2 * CO.furlong() ? 2.4 : 1.6; for (let y = 0; y < tall; y += 0.4) line3(scr, c, [a[0], y, a[2]], [a[0], y + 0.4, a[2]], Math.round(y / 0.4) % 2 ? W : K); }
  { const a = wp(wire, 0.1), top = onScreen(c, [a[0], 3.2, a[2]]); line3(scr, c, a, [a[0], 3.2, a[2]], K); if (top) scr.disc(Math.round(top[0]), Math.round(top[1]), Math.max(1, Math.round((c.F * 0.3) / top[2])), W); }
  // things that stand up, far to near: the tote board, the grandstand, the gate, the runners
  const pp = painter(), depth = (pt) => { const v = onScreen(c, pt); return v ? v[2] : -1; };
  { const b = C(G.hw * 0.25, 0, -G.R * 0.8), wd = 20, hgt = 4.5, d = depth(b);
    if (d > 0) pp.add(d, () => { poly(scr, c, [[b[0] - wd / 2, 1.5, b[2]], [b[0] + wd / 2, 1.5, b[2]], [b[0] + wd / 2, 1.5 + hgt, b[2]], [b[0] - wd / 2, 1.5 + hgt, b[2]]], K); for (const s of [-1, 1]) line3(scr, c, [b[0] + s * wd * 0.4, 0, b[2]], [b[0] + s * wd * 0.4, 1.5, b[2]], K);
      if (c.at[2] < b[2]) return; text3(scr, c, [b[0], 4.6, b[2]], [1, 0, 0], [0, 1, 0], up(t('tv.br.track')), 0.3, W); if (o.board) text3(scr, c, [b[0], 2.6, b[2]], [1, 0, 0], [0, 1, 0], o.board, 0.45, wave(sec, 5) > 0 || !o.flash ? H : K); }); }
  { const z0 = G.far + 3, z1 = G.far + 20, x0 = -G.hw * 0.55, x1 = G.hw * 1.05, hgt = 11, d = depth(C((x0 + x1) / 2, 0, -z0)), lively = (r) => o.hype > 0.6 && r < o.hype * 0.7, crowd = planeFill(c, C(x0, 0.8, -z0), C(x1 - x0, 0, 0), [0, hgt - 0.8, -(z1 - z0)].map((v, i) => (i === 2 ? -v : v)), (u, v, foot) => seats(u, v, foot, lively, sec)); // (the crowd fixed to the stand's steps: it pans with the stand, never with the picture)
    if (d > 0 && !(c.at[2] > z0 - 1 && c.f[2] < 0)) pp.add(d + 6, () => { // (not from a camera stood in it, looking out)
      poly(scr, c, [C(x0, 0.8, -z0), C(x1, 0.8, -z0), C(x1, hgt, -z1), C(x0, hgt, -z1)], crowd); // (the steps of the stand, full of crowd)
      poly(scr, c, [C(x0, hgt + 3, -z0 - 4), C(x1, hgt + 3, -z0 - 4), C(x1, hgt + 4, -z1), C(x0, hgt + 4, -z1)], K); // (the roof)
      for (const x of [x0, x1]) poly(scr, c, [C(x, 0, -z0), C(x, 0, -z1), C(x, hgt + 4, -z1), C(x, hgt + 3, -z0 - 4), C(x, 0.8, -z0)], S);
      for (const x of [G.hw * 0.35, G.hw * 0.62]) { poly(scr, c, [C(x - 2, hgt + 4, -z1 + 2), C(x + 2, hgt + 4, -z1 + 2), C(x, hgt + 15, -z1 + 2)], W); poly(scr, c, [C(x - 2, hgt + 4, -z1 + 2), C(x + 2, hgt + 4, -z1 + 2), C(x + 2, hgt + 7, -z1 + 2), C(x - 2, hgt + 7, -z1 + 2)], H); } // (the twin spires)
      poly(scr, c, [C(x0, 0, -z0 + 0.6), C(x1, 0, -z0 + 0.6), C(x1, 0.9, -z0 + 0.6), C(x0, 0.9, -z0 + 0.6)], planeFill(c, C(x0, 0, -z0 + 0.6), C(x1 - x0, 0, 0), [0, 0.9, 0], (u, v, foot) => seats(u, v + 0.3, foot, () => false, sec))); // (the crowd on the rail)
    }); }
  if (o.gate) { const n = Math.max(8, o.stalls || 12), tow = typeof o.gate === 'number' ? o.gate : 0, d = depth(wp(-0.7, CO.MID + tow)); // (tow: paths it has been drawn off to the outside, once the field is away)
    if (d > 0) pp.add(d - 0.3, () => { for (let k = 0; k <= n; k++) { const a = wp(-0.75, 0.5 + tow + (k * CO.PATHS) / n), b2 = wp(0.35, 0.5 + tow + (k * CO.PATHS) / n); line3(scr, c, a, [a[0], 1.5, a[2]], K); line3(scr, c, [a[0], 1.5, a[2]], [b2[0], 1.5, b2[2]], S); line3(scr, c, b2, [b2[0], 1.5, b2[2]], K); }
      const l = wp(0.35, 0.5 + tow), r = wp(0.35, CO.PATHS + 0.5 + tow); poly(scr, c, [[l[0], 1.5, l[2]], [r[0], 1.5, r[2]], [r[0], 1.9, r[2]], [l[0], 1.9, l[2]]], K); });
    // (VR-4, EX-4 the start's people: the starter up on his stand off the inside of the gate, the flag held up until the
    // field is away; an assistant starter at each end of the gate, watching down the stalls, stepping back once it opens)
    if (!tow) { const st = wp(-2.2, -1.6), ds = depth(st); if (ds > 0) pp.add(ds, () => { const b0 = [st[0], 0, st[2]], H0 = 0.55; for (const [dx, dz, col] of [[0, -0.35, S], [0.35, 0, M]]) poly(scr, c, [[b0[0] - 0.35 + dx, 0, b0[2] + dz], [b0[0] + dx + (dx ? 0 : 0.35), 0, b0[2] + dz + (dx ? 0.35 : 0)], [b0[0] + dx + (dx ? 0 : 0.35), H0, b0[2] + dz + (dx ? 0.35 : 0)], [b0[0] - 0.35 + dx, H0, b0[2] + dz]], col); poly(scr, c, [[b0[0] - 0.45, H0, b0[2] - 0.45], [b0[0] + 0.45, H0, b0[2] - 0.45], [b0[0] + 0.45, H0, b0[2] + 0.45], [b0[0] - 0.45, H0, b0[2] + 0.45]], W); person(scr, c, [b0[0], H0, b0[2]], true, sec); });
      for (const lat of [0.1, CO.PATHS + 0.9]) { const q = wp(0.8, lat), dq = depth(q); if (dq > 0) pp.add(dq - 0.1, () => person(scr, c, q, false, sec)); } }
  }
  return { pp, depth };
}

// a little official seen from the infield cameras: legs, body in a dark coat, a pale head; flag: the arm up with it
function person(scr, c, at, flag, sec) {
  // (flat, turned to face the camera: across its right, so it reads as a body from any of the infield cameras)
  const [x, y, z] = at, rl = Math.hypot(c.r[0], c.r[2]) || 1, rx = c.r[0] / rl, rz = c.r[2] / rl, P = (a, h) => [x + rx * a, y + h, z + rz * a];
  poly(scr, c, [P(-0.17, 0), P(0.17, 0), P(0.14, 0.85), P(-0.14, 0.85)], K); // (the legs, dark trousers)
  poly(scr, c, [P(-0.21, 0.82), P(0.21, 0.82), P(0.19, 1.42), P(-0.19, 1.42)], S); // (the coat, dark)
  const hd = onScreen(c, P(0, 1.56)); if (hd) { const r = Math.max(1, Math.round((c.F * 0.12) / hd[2])); scr.disc(Math.round(hd[0]), Math.round(hd[1]), r, W); }
  if (flag) { const top = P(0.25, 2.1), tp = onScreen(c, top); line3(scr, c, P(0.18, 1.35), top, K); if (tp) { const s = Math.max(1, Math.round((c.F * 0.2) / tp[2])), sw = Math.round(Math.sin(sec * 6) * 0.6); scr.rect(Math.round(tp[0]) + sw, Math.round(tp[1]), s * 2, s, W); } }
  else { line3(scr, c, P(0.19, 1.38), P(0.3, 0.92), S); line3(scr, c, P(-0.19, 1.38), P(-0.3, 0.92), S); }
}
// ---------- the runners ----------
// who: { runners: [{ name, kind, num, silks, jockey: { name, animal }, … }] in post order, day }
const headTone = (animal) => [W, H, E, H, M, H, W, E, H, S, E, S][Math.max(0, ANIMALS.indexOf(animal))];
const OUTRIDER = [0, 1].map((n) => ({ kind: 'horse', num: '', silks: { body: 'shade', pattern: 'plain', accent: 'shade' }, jockey: { animal: n ? 'owl' : 'emu' } }));
const gaitOf = (x) => x.gait || (x.gear === ASKED ? 'drive' : x.gear === SPENT ? 'tire' : x.gear === PULLED ? 'pull' : 'run');
const MARK = new Uint8Array(SW * SH);
// near enough for a jockey's own head to be built (nine pixels a length and up): further off it is a ball in its tone
const res9 = (c, pos) => { const v = onScreen(c, [pos[0], 0.5, pos[2]]); return !!v && c.F / v[2] >= 9; };
function runner(scr, c, who, x, sec, pp, depth) {
  const info = x.info || who.runners[x.i], pos = x.pos || wp(x.p, x.lat), d = depth(pos); if (d <= 0 || d > 420) return;
  if (!x.info) { const sp = onScreen(c, [pos[0], 0.8, pos[2]]); if (sp && scr.note('actor', Math.round(sp[0]), Math.round(sp[1]), { side: x.i })) return; } // (HL-12; not for the outriders)
  pp.add(d, () => {
    const gait = gaitOf(x), fwd = x.fwd || fwdOf(x.p, x.lat), rate = gait === 'stand' ? 0.5 : gait === 'walk' ? 1 : 1.2 + (x.v ?? 4) * 0.28;
    const brk = x.gear != null && x.p != null ? Math.max(0, Math.min(1, x.p / 3.5)) : 1; // (out of the gate: the break, over the first lengths)
    // (VA-7 pulling up or walking, the tail let down with the speed, not dropped at once)
    const trail = gait === 'pull' || gait === 'walk' ? Math.max(0, Math.min(1, ((x.v ?? 1) - 1.2) / 3)) : undefined;
    const model = steed(info.kind, { phase: (sec * rate + x.i * 0.37) % 1, gait, brk, trail, flourish: x.flourish, garland: x.garland, low: x.low, mud: x.mud ?? (going.wet && x.p != null ? Math.min(1, Math.max(0, x.p) / CO.GOAL()) * (going.wet > 1 ? 1 : 0.6) : 0), jockey: x.jockey === false ? null : { silks: info.silks, animal: res9(c, pos) ? info.jockey?.animal : null, head: headTone(info.jockey?.animal), way: Math.floor(hashS(`${info.jockey?.name ?? x.i}|${who.day?.heat ?? ''}`) * 4), t: sec, seed: x.i * 2.3, pose: x.pose || (gait === 'drive' ? 'drive' : gait === 'walk' || gait === 'stand' || gait === 'pull' ? 'sit' : 'crouch') } });
    const rt = [-fwd[2], 0, fwd[0]], sh = [[0.5, 0.2], [0.5, -0.2], [-0.5, -0.2], [-0.5, 0.2]].map(([a, b]) => [pos[0] + fwd[0] * a + rt[0] * b, 0.01, pos[2] + fwd[2] * a + rt[2] * b]);
    poly(scr, c, sh, shadowFill(scr, 1)); // (its shadow on the dirt: under a flier, clear of it)
    const res = drawSteed(scr, c, model, pos, fwd, MARK);
    if (res.px >= 9) outline(scr, MARK, res.box); else if (res.box) { const [x0, y0, x1, y1] = res.box; for (let y = y0; y <= y1; y++) MARK.fill(0, y * SW + x0, y * SW + x1 + 1); }
    // the dirt it kicks up; close in, the number on its cloth and its jockey's own head
    if (!model.flier && (gait === 'run' || gait === 'drive') && res.px >= 4) for (let k = 0; k < (going.wet > 1 ? 6 : 3) + Math.round(5 * (1 - brk)); k++) { const pt = res.at([-0.55 - hash(k + Math.floor(sec * 12) + x.i) * 0.5, hash(k * 3 + Math.floor(sec * 12)) * (going.wet > 1 ? 0.5 : 0.25), (hash(k * 7 + x.i) - 0.5) * 0.3]); if (pt) scr.set(pt[0], pt[1], going.wet ? (k % 3 ? M : W) : W); } // (dust on a fast track; mud and a splash on an off one)
    if (res.px >= 24) { const cp = res.at([model.seat[0] - 0.04, model.seat[1] - 0.12, (c.r[0] * rt[0] + c.r[2] * rt[2] > 0 ? -1 : 1) * 0.2]); if (cp) { const s = String(info.num); scr.text(s, Math.round(cp[0] - textWidth(s) / 2), Math.round(cp[1]) - 2, K); } }
  });
}
function scene(scr, c, who, xs, sec, o = {}) {
  going.wet = Math.max(0, (who.day?.going | 0) - 1); // (1 muddy, 2 sloppy)
  const { pp, depth } = world(scr, c, sec, { stalls: who.runners.length, ...o, day: who.day });
  for (const x of xs) runner(scr, c, who, x, sec, pp, depth);
  pp.flush();
}

// ---------- the cameras ----------
// The pan camera, high in the grandstand on the wire: turns with the front of the field (the leader to the sixth
// runner), tighter when they are bunched, wider when they are strung out, never so wide that a runner is a blob (a
// length is at least PAN.min pixels: the back markers run out of the picture first). The rest stand where the table
// in docs/BEASTRACE.md puts them, each on a lens that shows a runner at the size given here (pixels a length).
// ED-1 the cutaways before the off: the field cantering away to the gate first, then the grandstand from the rail, the tote board
export const JOG_BANK = ['jog', 'stands', 'board'];
const PAN = { min: 5.2, max: 12.5, fit: 150, tight: 1.3 }, CLOSE = { turn: 13, back: 15, over: 12, head: [9, 20, 3900], gate: 0.9, wire: 0.72 };
const lensFor = (px, d) => 2 * Math.atan(SW / 2 / (px * d)); // the lens that shows a length `px` pixels long at distance d
function panCam(xs, lead, tight = 1) {
  const G = geo(), at = C(G.hw * 0.75, 15, -(G.far + 16)), ps = xs.map((x) => x.p).sort((a, b) => b - a), front = ps[0], back = ps[Math.min(ps.length - 1, 5)];
  const mid = wp((front + back) / 2 - 0.5, 3), d = Math.hypot(mid[0] - at[0], mid[2] - at[2], at[1]), px = Math.max(PAN.min, Math.min(PAN.max * tight, PAN.fit / Math.max(6, front - back + 4)));
  return camera(at, [mid[0], 0.8, mid[2]], lensFor(px, d), SW, PIC_H);
}
function camFor(cam, xs, lead) {
  const G = geo(), L = xs[lead] || xs[0], look = wp(L.p - 1.5, 3, 0.6), W_ = SW, Hh = PIC_H, f = CO.furlong();
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  if (cam === 'gate') return camera(wp(11, -3.2, 1), wp(1.5, 3.6, 0.5), CLOSE.gate, W_, Hh);
  if (cam === 'turn') { const at = wp(CO.firstWire() + 62, CO.PATHS + 5, 3.2); return camera(at, look, lensFor(CLOSE.turn, dist(at, look)), W_, Hh); }
  if (cam === 'back') { const at = wp(L.p + 1.5, CO.PATHS + 9, 1.8), lk = wp(L.p - 1.2, 2.2, 0.5); return camera(at, lk, lensFor(CLOSE.back, dist(at, lk)), W_, Hh); }
  if (cam === 'over') { const lk = wp(L.p - 4, 3, 0), a = CO.at(L.p - 4, 3), at = C(a.x + a.out[0] * 14, 44, a.z + a.out[1] * 14); return camera(at, lk, lensFor(CLOSE.over, dist(at, lk)), W_, Hh); }
  if (cam === 'head') { const at = C(G.hw * 1.3, 2.6, -(G.R + CO.pathGap() * 0.5)), lk = [look[0], 0.6, -(-(G.R))]; return camera(at, lk, lensFor(Math.max(CLOSE.head[0], Math.min(CLOSE.head[1], CLOSE.head[2] / (dist(at, lk) + 60))), dist(at, lk)), W_, Hh); }
  if (cam === 'wire') { const wx = CO.at(CO.wireAt()).x, at = C(wx + 0.5, 1.1, -(G.far + 6)), lk = C(wx - 2.5, 0.55, -(G.R)); return camera(at, lk, CLOSE.wire, W_, Hh); }
  return panCam(xs, lead, cam === 'tight' ? PAN.tight : 1);
}

// ---------- changes of scene ----------
// A change of place dissolves, a moment of the old picture breaking up into the new (an ordered dither), so the set never
// jumps from one place to another. A cut that keeps the place (the gate's loading to its break, the race to its gallop
// out, one runner to the next round the paddock ring: there the camera pans) is left as it is.
const CONT = new Set(['load>race', 'race>gallop', 'walk>walk']), AGAIN = new Set(['replay', 'wire', 'inquiry']);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let XBUF = null;
// draw(scr, sec) with a dissolve at each change of segment: segsAt(sec) → { segs, x (the show's clock), i (the segment) }
// BP-2 how far into the dissolve into segment i the show's clock x is: 0 … 1 while it dissolves, null when it does not
// (no dissolve on a cut to or from the race again: that has the stinger instead)
export function dissolveAt(segs, i, x) {
  const seg = segs[i], s = x - seg.t, prev = segs[i - 1];
  if (!prev || s >= XFADE || CONT.has(`${prev.kind}>${seg.kind}`) || prev.dur < XFADE || AGAIN.has(prev.kind) !== AGAIN.has(seg.kind)) return null;
  return s / XFADE;
}
function xfaded(segsAt, draw) {
  return (scr, sec) => {
    draw(scr, sec);
    const { segs, x, i } = segsAt(sec), seg = segs[i], s = x - seg.t, k = dissolveAt(segs, i, x);
    if (k == null) return;
    const a = (XBUF ||= screen(SW, SH)); draw(a, sec - s - 1e-3);
    const th = k * 16;
    for (let y = 0; y < SH; y++) for (let x2 = 0; x2 < SW; x2++) if (BAYER[(y & 3) * 4 + (x2 & 3)] >= th) scr.px[y * SW + x2] = a.px[y * SW + x2];
  };
}
const smooth = (k) => { const u = Math.max(0, Math.min(1, k)); return u * u * (3 - 2 * u); };
const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// ---------- the overlay ----------
// the bug: LIVE or REPLAY as FastCar's; PHOTO and INQUIRY blinking, OFFICIAL and PADDOCK steady, in its place
function bug(scr, sec, mode = 'live') {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  fcBug(scr, sec, mode === 'live', mode === 'replay', t('tuner.beast')); if (mode === 'live' || mode === 'replay' || !mode) return;
  const l = up(t(`tv.br.bug.${mode}`)), lx = SW - SAFE_X - textWidth(l), on = mode === 'official' || mode === 'paddock' || wave(sec, 6) > -0.2; scr.rect(lx - 3, 0, SW - lx + 3, SAFE_Y + 7, on ? W : K); scr.text(l, lx, SAFE_Y, on ? K : W);
}
// the running order along the bottom: every saddle-cloth number in the order they run, leader on the left, a gap in
// the row where the field has a gap of three lengths or more (hold: the first three, lit, after the wire). Up to
// fourteen a square each with room round it; a bigger field (to twenty) packs them edge to edge, a gap shown as a
// bright tick between two squares.
const ORDER_Y = SH - SAFE_Y - 8; // (the running order's squares: their numbers clear of the bottom, BC-23)
// X-5 every number in its own box with a gap: a field too big for one row (a box 9 wide, two digits in it, and a pixel
// between) takes two, the first row the leaders, the bar standing a row higher for it (ROW2)
const BOX = 10, PER_ROW = Math.floor((SW - SAFE_X * 2 + 1) / BOX), ROW2 = 8;
function orderRow(scr, who, order, gaps = [], hold = 0, mark = -1) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const two = order.length > PER_ROW; if (PENDING && PENDING[0] === scr) { const a = PENDING; PENDING = null; barNow(...a, two ? ROW2 : 0); }
  // (inside the safe area, BC-23: the row's squares fit between its sides, the numbers clear of the bottom)
  const wide = order.length * 11 + 12 <= SW - SAFE_X * 2, cw = wide ? 11 : BOX, per = two ? Math.ceil(order.length / 2) : order.length;
  scr.rect(0, ORDER_Y - 1 - (two ? ROW2 : 0), SW, SH - ORDER_Y + 1 + (two ? ROW2 : 0), K);
  let x = SAFE_X, y = ORDER_Y - (two ? ROW2 : 0);
  order.forEach((i, k) => {
    if (k === per) { x = SAFE_X; y = ORDER_Y; }
    else if (k && gaps[k]) { if (wide) x += 2; else scr.rect(x - 1, y, 1, 7, W); }
    const info = who.runners[i], bg = TONES[info.silks?.body] ?? W, fg = bg === W || bg === H ? K : W, s = String(info.num), lit = hold && k < hold;
    scr.rect(x, y, cw - 1, 7, hold && !lit ? S : bg === K ? S : bg); scr.text(s, x + Math.round((cw - 1 - textWidth(s)) / 2), y + 1, hold && !lit ? M : fg); if (lit || i === mark) scr.rect(x, y + 7, cw - 1, 1, W);
    x += cw;
  });
}
let PENDING = null; // (the bar waits for its running order: how many rows that takes says where the bar stands)
// the bar above it: the leader and its lead, the clock, the fraction or the distance to run; under them the call
// line: a title (too long for the bar: onto a second line at a word, the bar a line taller, A-4) or the ticker, { plan,
// at }: the race's calls crawling along their lane, each on whole from the right behind the one before (js/ui/crawl.js,
// B3: never two calls run together, never one cut short by the next)
function bar(scr, left, right, line, sec, lineCol = W) { if (!scr.clean) PENDING = [scr, left, right, line, sec, lineCol]; }
function barNow(scr, left, right, line, sec, lineCol = W, lift = 0) {
  const tick = line && typeof line === 'object' && line.plan;
  const lines = tick ? [] : line ? wrapLine(String(line), Math.floor((SW - SAFE_X * 2 + 1) / 4)).split('\n') : [], up = Math.max(0, lines.length - 1) * 6;
  const y = ORDER_Y - 15 - up - lift; scr.rect(0, y, SW, 14 + up, K); scr.rect(0, y, SW, 1, E);
  scr.text(left, SAFE_X, y + 2, W); if (right) scr.text(right, SW - SAFE_X - textWidth(right), y + 2, H);
  if (tick) crawl(scr, line.plan, line.at, SAFE_X, SW - SAFE_X, y + 8, lineCol);
  lines.forEach((l, n) => scr.text(l, SAFE_X, y + 8 + n * 6, lineCol));
}
// The track from above, in the corner of the picture over the running order: the oval, the wire, and a dot for every
// runner (the leader a bigger, brighter one), so where the whole field is can be seen while the camera is on the front
// of it. xs: the runners (as runnersAt gives them); lead: the leader.
// (bottom left, see-through: no box, the picture shows round the oval; scaled up so the dots in a bunch stand apart)
const MAP = { x: SAFE_X - 2, y: SH - SAFE_Y - 8 - 15 - 8 - 26, w: 72, h: 25 }; // (over the bar: ORDER_Y, BC-23; low, on the infield under the field's line: the runners are above it, A-13, X-6)
function trackMap(scr, xs, lead) {
  if (scr.clean) return; // (a classic's picture: the game without its broadcast's interface, HL-14)
  const G = geo(), X = G.hw + G.far + 1, Z = G.far + 1, k = Math.min((MAP.w - 4) / (2 * X), (MAP.h - 4) / (2 * Z)), cx = MAP.x + MAP.w / 2, cy = MAP.y + MAP.h / 2;
  const pt = (a) => [Math.round(cx + a.x * k), Math.round(cy - a.z * k)];
  for (let s = 0; s < 160; s++) { const [x, y] = pt(CO.at(CO.wireAt() + (s / 160) * CO.LAP(), CO.MID)); scr.set(x, y + 1, K); scr.set(x, y, M); }
  { const [x0, y0] = pt(CO.at(CO.wireAt(), 0)), [, y1] = pt(CO.at(CO.wireAt(), CO.PATHS + 1)); scr.rect(x0 - 1, Math.min(y0, y1) - 2, 3, Math.abs(y1 - y0) + 5, K); scr.rect(x0, Math.min(y0, y1) - 1, 1, Math.abs(y1 - y0) + 3, W); } // (the wire)
  // (spread across the track more than it is, so a bunch reads as a bunch; every rim drawn before any dot, so one dot's rim never covers another)
  // (and the gaps behind the leader drawn five times as long: at this scale the whole field is a few pixels long)
  const front = xs[lead]?.p ?? Math.max(...xs.map((x) => x.p));
  const at = xs.map((x) => { const a = CO.at(front - (front - x.p) * 5, CO.MID), sp = (x.lat - CO.MID) * 3.5 * CO.pathGap(); return pt({ x: a.x + a.out[0] * sp, z: a.z + a.out[1] * sp }); });
  const size = (i) => (i === lead ? 3 : 1), corner = (i) => (i === lead ? 1 : 0);
  for (const x of xs) { const [px, py] = at[x.i], c = corner(x.i); scr.rect(px - c - 1, py - c - 1, size(x.i) + 2, size(x.i) + 2, K); }
  for (const i of xs.map((x) => x.i).sort((a, b) => xs[a].p - xs[b].p)) { const [px, py] = at[i], c = corner(i); scr.rect(px - c, py - c, size(i), size(i), i === lead ? W : H); } // (back markers first, the leader on top)
}
const tag = (who, i) => `${who.runners[i].num} ${up(who.runners[i].name)}`;
const raceOf = (who) => up(t('tv.br.raceOf', { n: (who.race ?? 0) + 1, of: who.of ?? 1 }));
const heatOf = (who) => up(t(`tv.br.heatShort.${who.heat || who.day?.heat || 'zoo'}`));
function callText(who, call) {
  if (!call) return '';
  return up(t(`tv.br.call.${call.key}`, { a: call.i != null ? tag(who, call.i) : '', b: call.y != null ? up(who.runners[call.y].name) : '', n: call.n ?? '', time: call.secs != null ? clockText(call.secs) : '', by: call.margin != null ? marginText(call.margin) : '' }));
}
function card(scr, title, lines, y0 = 8) {
  const h = 14 + lines.length * 7; scr.tone(8, y0 + 2, SW - 12, h, 1); scr.rect(6, y0, SW - 12, h, K); scr.rect(6, y0, SW - 12, 1, W); scr.rect(6, y0 + 1, SW - 12, 1, M); scr.rect(6, y0 + 9, SW - 12, 1, S); centred(scr, title, y0 + 3, W);
  lines.forEach((l, i) => scr.text(l, 10, y0 + 12 + i * 7, i === 0 ? W : H));
}
// the bugler: stood, the near arm up to the horn (the figure's eleven joints, ui/pix.js)
const BUGLER = [[0, -19], [0, -16], [0, -9], [-3, -13], [-4, -9], [4, -15], [6, -18], [-1, -5], [-2, 0], [1, -5], [2, 0]];
const ordinal = (k) => t(`tv.br.place.${Math.min(k, 3)}`, { n: k + 1 });
const goingOf = (who) => t(`tv.br.going.${GOINGS[who.day?.going | 0]}`);
const furlongsOf = (who) => { const f = who.day?.furlongs ?? who.furlongs ?? CO.GOAL() / CO.furlong(); return `${f}F`; }; // (the TV's font has no ½: 9.5F)
// the race's card over the track (its place on the card, the heat, the distance, the going, the field), the camera
// drifting slowly across the infield to the tote board
function titleCard(scr, who, sec, k, board = '') {
  const G = geo(), bx = G.hw * 0.25, c = camera(C(bx - 30 + k * 14, 6, -(G.R * 0.8 + 40)), C(bx - 4 + k * 6, 2.6, -(G.R * 0.8)), 0.9, SW, PIC_H);
  scene(scr, c, who, [], sec, { hype: 0.3, board });
  const wind = t(`tv.br.wind.${(who.day?.wind | 0) + 1}`);
  card(scr, up(t(`tv.br.heat.${who.heat || who.day?.heat || 'zoo'}`)), [raceOf(who), up(`${furlongsOf(who)} - ${goingOf(who)} - ${wind}`), up(t('tv.br.runners', { n: who.runners.length }))], 14);
  bar(scr, heatOf(who), raceOf(who), up(t('tv.br.toPost', { n: 3 + (who.race ?? 0) })), sec); orderRow(scr, who, [...Array(who.runners.length).keys()]); bug(scr, sec);
}
// a race from round the meet, as a highlight: its stretch run from the pan camera, then the wire
const CLIPS = new Map();
function clipWho(seg) {
  if (!CLIPS.has(seg.r)) { if (CLIPS.size > 12) CLIPS.clear(); CLIPS.set(seg.r, { heat: seg.card.heat, day: { ...seg.card }, runners: seg.card.runners.map((x, k) => ({ name: BEASTS[x.beast].name, kind: BEASTS[x.beast].kind, num: k + 1, silks: SILKS[k % SILKS.length], jockey: JOCKEYS[x.jockey] })) }); }
  return CLIPS.get(seg.r);
}
function meetClip(scr, seg, s, sec) {
  const w2 = clipWho(seg);
  CO.withRace(seg.card, () => {
    const bf = seg.from + s / beatSecs(), xs = runnersAt(seg.r, bf), lead = orderAt(seg.r, bf)[0];
    scene(scr, camFor(toRun(xs[lead].p) < 0.25 ? 'wire' : 'tight', xs, lead), w2, xs, sec, { hype: 0.9 });
    bar(scr, up(t('tv.highlights')), clockText(clockAt(seg.r, bf)), up(t('tv.br.desk.0', { going: t(`tv.br.going.${GOINGS[seg.card.going | 0]}`) })), sec); orderRow(scr, w2, orderAt(seg.r, bf)); bug(scr, sec, 'replay');
  });
}
// the desk: the two announcers, the line along the bottom
function desk(scr, s, sec, cast, line) {
  scr.fill(K); studioWall(scr, sec); scr.rect(54, 12, 52, 32, K); scr.rect(56, 14, 48, 28, E); scr.rect(56, 14, 48, 1, H); up(t('tuner.beast')).split(' ').forEach((w, i) => centred(scr, w, 19 + i * 8, W));
  anchors(scr, s, sec, cast, up(t('tv.bug'))); bottomLine(scr, line);
}
const castFor = (who) => { const n = who.runners.reduce((a, x) => a + x.num * 7 + x.name.length, 0); return [ANIMALS[n % 12], ANIMALS[(n + 5) % 12]]; };

// ---------- the runner's card ----------
// The introductions (the paddock, the post parade, the gate) drop the bar and the running order: the picture runs to
// the bottom of the tube and one card in its lower left carries the runner and its jockey, in the words and figures a
// form guide uses (a hand learns them by reading them): the number, name and price; the kind, its style and its form;
// career and season as starts, then wins-places-shows; its last finishes this season, newest first; then the jockey,
// their animal, rides and wins with the win rate as a racing paper prints it (.146), and their season. A stripe down its
// edge in the runner's silks. Slid in from the left over its first moments (k: 0 … 1 of that).
const wps = (r) => `${r.wins}-${r.places}-${r.shows}`, rate = (w, n) => (n ? (w / n).toFixed(3).replace(/^0/, '') : '.000');
export const CARD_W = 100;
export function introCard(scr, who, i, k = 1) {
  const x = who.runners[i], rec = x.record || [0, 0, 0, 0], se = x.season || { starts: 0, wins: 0, places: 0, shows: 0, last: [] }, js = x.jstats || { rides: x.jockey?.rides || 0, wins: x.jockey?.wins || 0, season: { rides: 0, wins: 0, places: 0, shows: 0 } };
  const form = x.form > 0 ? `+${x.form}` : `${x.form || 0}`, last = se.last?.length ? se.last.map(([p]) => p).join(' ') : t('tv.br.ic.none');
  const beast = [up(t('tv.br.ic.what', { kind: t(`tv.br.kind.${x.kind}`), style: t(`tv.br.style.${x.style}`), form })), up(t('tv.br.ic.career', { n: rec[0], rec: `${rec[1]}-${rec[2]}-${rec[3]}` })), up(t('tv.br.ic.season', { n: se.starts, rec: wps(se) })), up(t('tv.br.ic.last', { last }))];
  const rider = [up(t('tv.br.ic.rides', { n: js.rides, w: js.wins, pct: rate(js.wins, js.rides) })), up(t('tv.br.ic.season', { n: js.season.rides, rec: wps(js.season) }))];
  // (B1 on by a wipe from its left edge, not a slide: its words never come on cut at the picture's edge)
  const h = 10 + beast.length * 7 + 10 + rider.length * 7 + 2, y0 = SH - SAFE_Y - h + 1, x0 = 0, shown = Math.round(CARD_W * smooth(Math.max(0, Math.min(1, k))));
  if (shown < 2) return;
  const keep = shown < CARD_W ? scr.px.slice() : null;
  const tone = TONES[x.silks?.body] ?? W;
  scr.rect(x0, y0, CARD_W, h, S); scr.rect(x0, y0, CARD_W, 9, K); scr.rect(x0 + CARD_W - 1, y0, 1, h, M); scr.rect(x0, y0, 3, h, tone === K ? M : tone); // (the card; its silks stripe)
  const tx0 = x0 + SAFE_X + 2;
  scr.text(`${x.num} ${up(x.name)}`, tx0, y0 + 2, W);
  beast.forEach((l, j) => scr.text(l, tx0, y0 + 11 + j * 7, H));
  const yj = y0 + 11 + beast.length * 7; scr.rect(x0 + 3, yj, CARD_W - 4, 1, M); // (the jockey under a rule)
  scr.text(up(t('tv.br.ic.jockey', { jockey: x.jockey.name, animal: t(`packing.animal.${x.jockey.animal}`) })), tx0, yj + 3, W);
  rider.forEach((l, j) => scr.text(l, tx0, yj + 10 + j * 7, H));
  if (keep) for (let y = y0; y < SH; y++) for (let xx = shown; xx < CARD_W; xx++) scr.px[y * SW + xx] = keep[y * SW + xx]; // (the wipe: what is past its edge not drawn yet)
  if (keep && shown > 0) scr.rect(shown - 1, y0, 1, h, W);
}
// The camera on a runner for its introduction, the picture to the bottom of the tube: aimed off the runner, so the
// runner stands in the upper right of the picture, clear of its card in the lower left.
function introCam(at, look, lens, side = 1) {
  const f = [look[0] - at[0], look[1] - at[1], look[2] - at[2]], d = Math.hypot(...f), fl = Math.hypot(f[0], f[2]) || 1, right = [-f[2] / fl, 0, f[0] / fl], off = d * Math.tan(lens / 2) * 0.62;
  return camera(at, [look[0] - right[0] * off * side, look[1] - off * 0.75, look[2] - right[2] * off * side], lens, SW, SH);
}
// B1 the runner clear of its card: how far back the camera stands for this runner, found once by drawing the runner
// alone through the camera and moving back (in steps of a tenth) until no pixel of it is on the card's rectangle (the
// card of this runner, lines and all) or as far as twice as far. Cached by the runner's kind and the card's height.
const FIT = new Map(), FIT_A = screen(SW, SH), FIT_B = screen(SW, SH);
function fitBack(who, k, xs, camAt, sec) {
  const x = who.runners[k], key = `${x.kind}`; if (FIT.has(key)) return FIT.get(key);
  FIT_A.clean = FIT_B.clean = true; const h = cardH(), y0 = SH - SAFE_Y - h + 1;
  let m = 1;
  for (; m < 2; m += 0.1) { const c = camAt(m); scene(FIT_A, c, who, [], sec, { hype: 0.3 }); scene(FIT_B, c, who, [xs[k]], sec, { hype: 0.3 });
    let hit = false; for (let y = y0; y < SH && !hit; y++) for (let xx = 0; xx < CARD_W + 2; xx++) if (FIT_A.px[y * SW + xx] !== FIT_B.px[y * SW + xx]) { hit = true; break; }
    if (!hit) break; }
  FIT.set(key, m); return m;
}
const cardH = () => 10 + 4 * 7 + 10 + 2 * 7 + 2; // (introCard's height: four lines of the beast, two of the rider)
// ---------- the race show ----------
// show: raceShow(); who: the field ({ runners, day, heat, race, of }), in post order. o.replay: the race shown again
// (the highlights); o.xfade false: no dissolves of its own (a card show does them across its races).
export function beastChannel(show, who, { replay = false, xfade = true, cams = false, angle = 0, on = null } = {}) { // (cams: HL-14 the highlights' and the classics' replay cameras on the race, close on the moment's runner: alongside it (angle 0) or the tight pan (1); on: [{ t0, t1, car }])
  const bug = (scr, sec, mode = 'live') => liveBug(scr, sec, replay && (mode === 'live' || !mode) ? 'replay' : mode); // (replay: the race shown again, in the highlights)
  const r = show.r, bs = beatSecs(), fin = r.finish, off = fin.official, winner = off[0], n = r.n, all = [...Array(n).keys()], day = r.day;
  const xsAt = (bf) => runnersAt(r, bf), gapsOf = (b, order) => order.map((i, k) => k > 0 && r.P[b * r.n + order[k - 1]] - r.P[b * r.n + i] >= 3);
  // (the race's calls as the ticker runs them, worked out once)
  let plan = null; const ticker = () => (plan ??= crawlPlan(show.calls.map((c) => ({ t: c.t, pri: c.pri, text: callText(who, c) })), { key: 0, keep: 3 }));
  const wins = up(t('tv.br.call.wins', { a: tag(who, winner), heat: t(`tv.br.heatShort.${who.heat || day?.heat || 'zoo'}`) })), title = heatOf(who);
  const overlay = (scr, sec, bf, call, mode, hold = 0) => {
    const b = Math.max(0, Math.min(r.B, Math.floor(bf))), order = hold ? off : orderAt(r, b), L = leaderAt(r, bf), fr = fractionAt(r, bf), lead = hold ? winner : L.lead;
    const left = hold ? `${tag(who, winner)}` : bf < 2 ? title : `${tag(who, lead)} ${up(marginText(marginOf(L.by)))}`;
    const run = toRun(r.P[b * r.n + order[0]]), right = `${fr && bf - fr.b < 5 / bs ? clockText(fr.secs) : clockText(clockAt(r, bf))} ${run > 0 ? `${run.toFixed(run < 2 ? 1 : 0)}F` : ''}`.trim();
    bar(scr, left.slice(0, 26), right, call, sec); orderRow(scr, who, order, gapsOf(b, order), hold); bug(scr, sec, mode);
  };
  const favs = up(`${raceOf(who)} ${furlongsOf(who)}`); // (the infield board before the race: the race and its distance)
  // where the post parade walks: out from the horse path under the stands (beyond the outside fence, off the picture) onto
  // the track before the stands, then along it past them, in post order
  const P0 = () => CO.firstWire() - 100, paradeAt = (i, s) => { const p = P0() + s * 1.1 - i * 3.2, out = Math.max(0, Math.min(1, (P0() + 4 - p) / 6)); return { p, lat: 3 + out * 5.5 }; };
  const draw = (scr, sec) => CO.withRace(day, () => {
    const f = frame(show, sec), seg = f.seg, s = f.s;
    if (seg.kind === 'ad') return commercial(scr, seg, f.k, sec);
    if (seg.kind === 'title') return titleCard(scr, who, sec, f.k, favs);
    if (seg.kind === 'bugle') {
      // the call to the post: a bugler in the infield, in front of the tote board
      const G = geo(), bx = G.hw * 0.25, c = camera(C(bx - 5, 1.6, -(G.R * 0.8 + 24)), C(bx, 3.2, -(G.R * 0.8)), 0.95, SW, PIC_H);
      scene(scr, c, who, [], sec, { hype: 0.4, board: favs });
      const j = snap(place(BUGLER, 58, 96, 1, 2).map(([x, y], k) => (k === 6 ? [x + Math.round(wave(sec, 9) * 0.6), y] : [x, y]))), an = who.runners[0].jockey?.animal ? ANIMALS[(ANIMALS.indexOf(who.runners[0].jockey.animal) + 5) % 12] : 'owl';
      scr.toneEllipse(58, 97, 14, 2, 1); figure(scr, j, { skin: H, suit: K, legs: W, shoes: K, sleeve: K }, 2, headFor(an, j, 1, 'stand', sec, 2));
      const [hx, hy] = j[6]; scr.line(hx, hy, hx + 16, hy - 5, W, 2); scr.disc(hx + 18, hy - 6, 3, W); scr.disc(hx + 19, hy - 6, 1, H); // (the horn, and its bell)
      if (wave(sec, 7) > 0) for (let k = 0; k < 3; k++) scr.set(hx + 24 + k * 4, hy - 9 - k * 2 + Math.round(wave(sec, 5, k)), W);
      bar(scr, title, up(goingOf(who)), up(t('tv.br.bugle')), sec); orderRow(scr, who, all); return bug(scr, sec);
    }
    if (seg.kind === 'parade') {
      // the post parade: the field walks out onto the track from the horse path, into a still picture from off its left
      // edge; then each runner in turn close up, the camera panning back along the line from one to the next
      const each = seg.each, intro = seg.intro, k = s < intro ? -1 : Math.min(n - 1, Math.floor((s - intro) / each));
      const xs = who.runners.map((_, i) => ({ i, ...paradeAt(i, s), gait: 'walk', v: 1.2 }));
      // (EX-4, VR-4 the outriders: one leading the field out, one bringing up the rear, red coats on plain horses)
      for (const [n, at] of [[0, paradeAt(-1.6, s)], [1, paradeAt(who.runners.length + 0.6, s)]]) xs.push({ i: 90 + n, ...at, lat: at.lat + 1.2, gait: 'walk', v: 1.2, info: OUTRIDER[n] });
      const G = geo(), look = P0() + 9;
      let c;
      if (k < 0) c = camera(C(CO.at(look, 3).x, 9, -(G.far + 14)), wp(look - 1, 3, 0.5), 0.7, SW, PIC_H);
      else { const into = s - intro - k * each, from = k ? xs[k - 1].p : look, pan = smooth(into / Math.min(1, each * 0.45)), p = from + (xs[k].p - from) * pan, a = CO.at(p, 3);
        // (the camera m times as far from the runner as it would stand: B1, fitBack)
        const back = (pt, up, out) => (mm) => { const lk = C(pt.x, 0.55, pt.z), at = C(pt.x + 0.4, 0.95 + up, -(G.far + 1.6 + out)); return introCam([lk[0] + (at[0] - lk[0]) * mm, lk[1] + (at[1] - lk[1]) * mm, lk[2] + (at[2] - lk[2]) * mm], lk, 0.8); };
        const settledAt = intro + k * each + each * 0.6, settled = back(CO.at(paradeAt(k, settledAt).p, 3), 0, 0);
        c = back(a, k ? 0 : (1 - pan) * 6, k ? 0 : (1 - pan) * 10)(fitBack(who, k, who.runners.map((_, i) => ({ i, ...paradeAt(i, settledAt), gait: 'walk', v: 1.2 })), settled, 0)); }
      scene(scr, c, who, xs, sec, { hype: 0.3, board: favs });
      if (k >= 0) { introCard(scr, who, k, (s - intro - k * each - 0.5) / 0.35); return bug(scr, sec); } // (each runner close up with its card: no bar)
      bar(scr, title, up(goingOf(who)), up(t('tv.br.parade')), sec); orderRow(scr, who, all); return bug(scr, sec);
    }
    if (seg.kind === 'jog') {
      // they turn and canter away, back up the stretch toward the gate: the picture stays put and they leave it; ED-1
      // cut with the grandstand down the stretch and the tote board (not when the race is shown again)
      const sh = replay ? { name: 'jog' } : shotIn(stopPlan(seg.dur, JOG_BANK, Math.round(seg.t * 10)), s), G = geo(), bx = G.hw * 0.25;
      const end = (frame(show, seg.t - 1e-3).seg.dur), xs = who.runners.map((_, i) => { const at = paradeAt(i, end), p = at.p - Math.max(0, s - 0.6) * 3.6 - Math.min(s, 0.6) * 0.4; return { i, p, lat: 3 + (i % 2) * 0.8, gait: s < 0.6 ? 'walk' : 'pull', v: 2.6, fwd: fwdOf(p, 3).map((v) => -v) }; });
      const look = paradeAt(0, end).p - 2, c = sh.name === 'stands' ? camera(C(-G.hw * 0.7 + sh.k * 2, 7, -(G.far - 6)), C(G.hw * 0.6, 3.5, -(G.far + 5)), 0.85, SW, PIC_H)
        : sh.name === 'board' ? camera(C(bx - 9, 2.2, -(G.R * 0.8 + 30)), C(bx, 4.2, -(G.R * 0.8)), 0.8, SW, PIC_H) : camera(C(CO.at(look, 3).x + 1, 6, -(G.far + 10)), wp(look, 3, 0.5), 0.75, SW, PIC_H);
      scene(scr, c, who, sh.name === 'jog' ? xs : [], sec, { hype: 0.4, board: favs });
      bar(scr, title, up(furlongsOf(who)), up(t('tv.br.jog')), sec); orderRow(scr, who, all); return bug(scr, sec);
    }
    if (seg.kind === 'load') {
      const STALL_OFF = 0;
      // loading: they walk in round behind the gate from off the picture; then stall by stall from the rail out, the
      // camera with each as it goes in and held on it in its stall with its record, panning along to the next; the last
      // one balks before it is led in; then the gate from the front, "They're all in"
      const lead = seg.lead, per = seg.each, t1 = (i) => lead + i * per + (i === n - 1 ? 1.2 : 0), lat = (i) => 0.5 + ((i + 0.5) * CO.PATHS) / n;
      const xs = who.runners.map((_, i) => { const back = Math.max(0, t1(i) - s); return { i, p: -0.15 - back * 2.2 - (i === n - 1 && back > 0 && back < 1.2 ? Math.abs(wave(sec, 9)) * 0.3 : 0), lat: lat(i), gait: back > 0 ? 'walk' : 'stand', v: 1 }; });
      const k = Math.floor((s - lead + per * 0.35) / per), allIn = k >= n;
      const stall = (i) => ({ at: wp(4.2, lat(i) + STALL_OFF, 2.3), look: wp(-0.4, lat(i) + STALL_OFF, 0.8) }); // (B2: in front of the gate, stood back from it and above, looking into the stall: the runner and its jockey whole in the upper right, its card in the lower left; never in among the bars)
      let c;
      if (k < 0) c = camera(wp(-9, CO.PATHS + 7, 3.4), wp(-2, 3.6, 0.5), 0.9, SW, PIC_H);
      else if (allIn) c = camFor('gate', xs, 0);
      else { const into = s - (lead + k * per - per * 0.35), u = k ? smooth(into / Math.min(0.9, per * 0.35)) : 1, a = k ? stall(k - 1) : stall(0), b2 = stall(k); // (the first stall cut to, not flown to through the gate's roof)
        c = introCam(lerp3(a.at, b2.at, u), lerp3(a.look, b2.look, u), 0.58, 0.45); } // (less to the side: the stalls are close)
      scene(scr, c, who, xs, sec, { gate: true, hype: 0.5, board: favs });
      if (!allIn && k >= 0) { introCard(scr, who, k, (s - t1(k)) / 0.35); return bug(scr, sec); } // (each runner held in its stall with its card: no bar)
      bar(scr, allIn || k < 0 ? title : tag(who, k), allIn || k < 0 ? up(furlongsOf(who)) : up(t('tv.br.post', { n: k + 1 })), up(t(allIn ? 'tv.br.call.allIn' : 'tv.br.loading')), sec, allIn ? W : E); orderRow(scr, who, all, [], 0, allIn ? -1 : k); return bug(scr, sec);
    }
    if (seg.kind === 'race' || seg.kind === 'gallop') {
      const rs = sec - show.t0, bf = Math.min(r.B, rs / bs), xs = xsAt(bf), over = seg.kind === 'gallop', shot = over ? { cam: 'pan' } : shotAt(show, rs), L = leaderAt(r, bf);
      const mine = cams && !over && on?.find((x) => sec >= x.t0 && sec <= x.t1), c = cams && !over && rs > 3 ? camFor(mine?.kind === 'wire' ? (angle ? 'wire' : 'head') : angle ? 'tight' : 'back', xs, mine ? mine.car : L.lead) /* (the wire as the broadcast's own replays have it: head on down the stretch, then the camera on the line) */ : camFor(shot.cam === 'pan' && toRun(xs[L.lead].p) < 1.3 ? 'tight' : shot.cam, xs, over ? winner : L.lead), stretch = toRun(xs[L.lead].p) < 1.6;
      if (over) xs[winner].pose = 'win';
      scene(scr, c, who, xs, sec, { gate: rs < 3 ? true : rs < 12 ? (rs - 3) * 1.3 : 0, hype: over || stretch || rs < 4 ? 0.9 : 0.3, board: orderAt(r, bf).slice(0, 4).map((i) => who.runners[i].num).join(' ') });
      if (rs > 2 && !over && shot.cam !== 'wire' && shot.cam !== 'gate') trackMap(scr, xs, L.lead); // (the field from above, in the corner; not once they are past the wire, pulling up: the race is run, A-13)
      const call = over ? (fin.photo ? up(t('tv.br.call.photo')) : wins) : { plan: ticker(), at: rs };
      return overlay(scr, sec, bf, call, over && fin.photo ? 'photo' : 'live', over && !fin.photo ? 3 : 0);
    }
    if (seg.kind === 'photo') {
      // the photo: the still at the wire, a line down the winner's nose
      const bf = fin.times[fin.order[0]], xs = xsAt(bf), wx = CO.at(CO.wireAt()).x, lk = C(wx - 0.6, 0.5, -geo().R + (xs[fin.order[0]].lat - CO.MID) * CO.pathGap()), c = camera(C(wx - 0.2, 0.9, -(geo().far + 5)), lk, 0.55, SW, PIC_H);
      scene(scr, c, who, xs, 0.3, { hype: 0.9 }); scr.tone(0, 0, SW, PIC_H, 1, (x, y) => (x + y) % 2 === 0);
      const nose = onScreen(c, wp(xs[fin.order[0]].p, xs[fin.order[0]].lat, 0)); if (nose && f.k > 0.35) scr.rect(Math.round(nose[0]) + Math.round(c.F / nose[2] * 0.72), 0, 1, PIC_H, W);
      bar(scr, up(t('tv.br.photo')), '', f.k > 0.6 ? up(t('tv.br.call.byMargin', { a: tag(who, fin.order[0]), by: marginText(marginOf(fin.margins[1])) })) : up(t('tv.br.call.photo')), sec); orderRow(scr, who, off, [], f.k > 0.6 ? 3 : 0); return bug(scr, sec, 'photo');
    }
    if (seg.kind === 'replay' || seg.kind === 'wire' || seg.kind === 'inquiry') {
      const bf = seg.from + (seg.to - seg.from) * f.k, xs = xsAt(bf), lead = seg.kind === 'inquiry' ? fin.inquiry.on : orderAt(r, bf)[0];
      scene(scr, camFor(seg.kind === 'replay' ? 'head' : seg.kind === 'wire' ? 'wire' : f.k < 0.5 ? 'over' : 'head', xs, lead), who, xs, sec, { hype: 0.8 });
      const inq = fin.inquiry, line = seg.kind === 'inquiry' ? up(t('tv.br.call.inquiry', { a: who.runners[inq.by].num, b: who.runners[inq.on].num })) : wins;
      bar(scr, tag(who, seg.kind === 'inquiry' ? inq.by : winner), clockText(fin.secs), line, sec); orderRow(scr, who, off, [], seg.kind === 'inquiry' ? 0 : 3); return bug(scr, sec, seg.kind === 'inquiry' ? 'inquiry' : 'replay');
    }
    if (seg.kind === 'back') {
      // the beaten walked back past the stands, heads low: in from the right of a still picture (back from the turn,
      // where they pulled up) and out of the left
      const wire = CO.wireAt(), G = geo(), xs = off.slice(1).map((i, k) => { const p = wire + 9 + k * 3.1 - s * 1.9; return { i, p, lat: 3 + (k % 2) * 0.7, gait: 'walk', low: true, v: 1.1, fwd: fwdOf(p, 3).map((v) => -v) }; });
      const a = CO.at(wire - 2, 3), c = camera(C(a.x + 2, 5, -(G.far + 9)), C(a.x, 0.5, a.z), 0.75, SW, PIC_H);
      scene(scr, c, who, xs, sec, { hype: 0.4, board: off.slice(0, 4).map((i) => who.runners[i].num).join(' ') });
      bar(scr, tag(who, winner), clockText(fin.secs), up(t('tv.br.back')), sec); orderRow(scr, who, off, [], 3); return bug(scr, sec, fin.photo ? 'photo' : 'live');
    }
    // the cards: the stewards' ruling, the official order, the result
    if (seg.kind === 'ruling' || seg.kind === 'official' || seg.kind === 'result') {
      scr.fill(S); for (let y = 0; y < PIC_H; y++) for (let x = 0; x < SW; x++) if ((x - y + 400) % 14 < 5) scr.px[y * SW + x] = (x - y + 400) % 14 === 0 ? E : M;
      const inq = fin.inquiry, row = (i, k) => `${ordinal(k)} ${tag(who, i)}${k ? ` ${up(marginText(marginOf(fin.margins[fin.order.indexOf(i)] || 0.5)))}` : ''}`;
      if (seg.kind === 'ruling') card(scr, up(t('tv.br.stewards')), [up(t('tv.br.call.inquiry', { a: who.runners[inq.by].num, b: who.runners[inq.on].num })), inq.down ? up(t('tv.br.call.down', { a: tag(who, inq.by), n: off.indexOf(inq.by) + 1 })) : up(t('tv.br.call.stands'))], 26);
      else if (seg.kind === 'official') card(scr, `${up(t('tv.br.official'))}  ${clockText(fin.secs)}`, off.slice(0, 4).map(row), 18);
      else card(scr, up(t('tv.fc.result')), off.slice(0, 3).map((i, k) => row(i, k)).concat(r.fracs.length ? [up(t('tv.br.fractions', { times: r.fracs.map(clockText).join(' ') }))] : []), 18);
      bar(scr, title, up(t('tv.final')), seg.kind === 'ruling' ? up(t(inq.down ? 'tv.br.call.down' : 'tv.br.call.stands', { a: tag(who, inq.by), n: off.indexOf(inq.by) + 1 })) : wins, sec); orderRow(scr, who, off, [], 3); return bug(scr, sec, seg.kind === 'ruling' ? 'inquiry' : 'official');
    }
    // the winner's circle: the winner led in from off the picture, then the garland over the beast, the jockey's arm up,
    // the beast's own flourish
    // (B4 the camera back far enough for the whole of them, the jockey's arm up and all, clear of the bug; it pans with
    // the beast as it is led in, so it is in the picture from the first moment)
    const G = geo(), wx = CO.at(CO.wireAt()).x, walk = Math.max(0, 2.8 - s), px = wx - 6 - walk * 1.25, pos = C(px, 0, -(G.far - 1.5)), c = camera(C(px - 0.2 + Math.sin(f.k * 0.8) * 0.8, 1.05, -(G.far - 6.4)), C(px - 0.25, 0.98, -(G.far - 1.5)), 0.62, SW, PIC_H);
    scene(scr, c, who, [{ i: winner, pos, fwd: [1, 0, 0], gait: walk > 0 ? 'walk' : 'stand', v: 1.1, pose: walk > 0 ? 'sit' : wave(sec, 2.5) > -0.3 ? 'win' : 'sit', flourish: walk <= 0 && wave(sec, 1.3) > 0, garland: walk <= 0 }], sec, { hype: 0.9 });
    bar(scr, up(t('tv.br.circle')), clockText(fin.secs), wins, sec); orderRow(scr, who, off, [], 3); return bug(scr, sec, 'official');
  });
  // (BR-2, ED-4 the station's stinger over the cut to the race again, and back)
  const edges = replay ? [] : replayEdges(show.segs, (g) => AGAIN.has(g.kind)), faded = xfaded((sec) => { const f = frame(show, sec); return { segs: show.segs, x: sec, i: f.i }; }, draw);
  return {
    total: show.total, show, finale: show.finale,
    draw: (scr, sec) => { (xfade ? faded : draw)(scr, sec); const u = stingerAt(edges, sec); if (u != null) stinger(scr, u); },
  };
}

// ---------- the card show: the races bet on, one after another ----------
// show: cardShow(); whos: each race's field, by its place on the card. Each race is drawn by its own channel; between
// two races the desk and a race from round the meet; every change of scene across the whole card dissolves.
export function cardChannel(show, whos) {
  const chans = show.parts.map((p) => beastChannel(p.show, whos[p.race], { xfade: false })), last = show.parts.at(-1), cast = castFor(whos[last.race]);
  const raw = (scr, sec) => {
    const f = segAt(show, Math.max(0, Math.min(show.total - 1e-6, sec)), sec), seg = f.seg;
    if (seg.part >= 0) return chans[seg.part].draw(scr, sec - show.parts[seg.part].t);
    if (seg.kind === 'hl') return meetClip(scr, seg, f.s, sec);
    const nx = whos[seg.race]; return desk(scr, f.s, sec, cast, t('tv.br.nextUp', { n: seg.race + 1, heat: t(`tv.br.heatShort.${nx?.heat || 'zoo'}`) }));
  };
  return { total: show.total, show, finale: show.finale, draw: xfaded((sec) => { const x = Math.max(0, Math.min(show.total - 1e-6, sec)); return { segs: show.segs, x, i: segAt(show, x).i }; }, raw) };
}

// ---------- the paddock show, before the bet ----------
// show: paddockShow(); whos: each race's field. The paddock: a walking ring with its rails, the path from the barn at the
// back of it, the barn with its door open, trees and a crowd along the outer rail. Each race's runners leave the barn
// in groups, walk the ring and go back in (sport/beastrace-broadcast.js tripAt); the camera goes round outside the ring
// with the one whose card is up, panning to the next.
// a ring round the paddock's middle in n pieces: each(i, a, b) with the piece's two ends on the ground at radius r
const ringPieces = (n, r, each) => { for (let i = 0; i < n; i++) { const u = (i / n) * Math.PI * 2, v = ((i + 1) / n) * Math.PI * 2; each(i, [Math.cos(u) * r, 0, Math.sin(u) * r], [Math.cos(v) * r, 0, Math.sin(v) * r], u, v); } };
const BARN = { x: 3.4, z0: -7, z1: -11.5, h: 2.8, roof: 4.1, door: 1, doorH: 1.9 }, RAIL = { in: 2.5, out: 4.3, crowd: 7.6 };
function paddockWorld(scr, c, sec) {
  const fg = Math.hypot(c.f[0], c.f[2]) || 1, far = onScreen(c, [c.at[0] + (c.f[0] / fg) * 400, 0, c.at[2] + (c.f[2] / fg) * 400]), hy = far ? Math.max(0, Math.min(PIC_H, Math.round(far[1]))) : 30;
  scr.rect(0, 0, SW, hy, H); for (let y = Math.max(0, hy - 3); y < hy; y++) for (let x = 0; x < SW; x++) if ((x + y) % 2 === 0) scr.px[y * SW + x] = W;
  scr.rect(0, hy, SW, SH - hy, E);
  const pp = painter(), depth = (pt) => { const v = onScreen(c, pt); return v ? v[2] : -1; }, gapAt = (u) => Math.abs(((u + Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > Math.PI - 0.32; // (the gap in the rails where the path goes to the barn)
  // the ring's worn path, the path to the barn
  ringPieces(40, 2.6, (i, a, b) => poly(scr, c, [a, b, [b[0] * 3.6 / 2.6, 0, b[2] * 3.6 / 2.6], [a[0] * 3.6 / 2.6, 0, a[2] * 3.6 / 2.6]], dither(H, E, 3)));
  poly(scr, c, [[-0.6, 0, BARN.z0], [0.6, 0, BARN.z0], [0.6, 0, -2.6], [-0.6, 0, -2.6]], dither(H, E, 3));
  // the rails (white posts and a top rail) and the crowd along the outer one
  for (const rr of [RAIL.in, RAIL.out]) ringPieces(48, rr, (i, a, b, u, v) => { if (gapAt(u) || gapAt(v)) return; const d = depth([(a[0] + b[0]) / 2, 0.3, (a[2] + b[2]) / 2]);
    if (d > 0) pp.add(d, () => { line3(scr, c, [a[0], 0.5, a[2]], [b[0], 0.5, b[2]], W); if (i % 3 === 0) line3(scr, c, a, [a[0], 0.5, a[2]], W); }); });
  // (the crowd along the outer rail, fixed to the rail: each piece's people by where along the ring they stand)
  ringPieces(40, RAIL.crowd, (i, a, b, u) => { if (Math.sin(u) < -0.55 && Math.abs(Math.cos(u)) < 0.6) return; // (none by the barn)
    const d = depth([(a[0] + b[0]) / 2, 0.5, (a[2] + b[2]) / 2]); if (d > 0) pp.add(d, () => poly(scr, c, [a, b, [b[0], 1.1, b[2]], [a[0], 1.1, a[2]]], planeFill(c, a, [b[0] - a[0], 0, b[2] - a[2]], [0, 1.1, 0], (uu, v, foot) => seats(uu + i * Math.hypot(b[0] - a[0], b[2] - a[2]), v, foot, (r) => r < 0.15, sec)))); });
  // trees round the back
  for (let k = 0; k < 9; k++) { const u = Math.PI + (k / 8) * Math.PI, rr = 11 + hash(k) * 3, x = Math.cos(u) * rr, z = Math.sin(u) * rr - 2, d = depth([x, 1, z]); if (Math.abs(x) < BARN.x + 1 && z < -6) continue;
    if (d > 0) pp.add(d, () => { const base = onScreen(c, [x, 0, z]), top = onScreen(c, [x, 3.4, z]); if (!base || !top) return; const r2 = Math.max(2, Math.round(c.F / base[2] * 1.4)); scr.rect(Math.round(base[0]) - 1, Math.round(top[1]), 2, Math.round(base[1] - top[1]), K); scr.disc(Math.round(top[0]), Math.round(top[1]), r2, S); scr.disc(Math.round(top[0]) - Math.round(r2 / 3), Math.round(top[1]) - Math.round(r2 / 3), Math.max(1, Math.round(r2 / 2)), M); }); }
  // the barn: walls, a gabled roof, the door open on the dark inside, a lantern over it
  { const { x, z0, z1, h, roof, door, doorH } = BARN, d = depth([0, 1, z0]);
    if (d > 0) pp.add(d + 0.5, () => {
      for (const sx of [-x, x]) poly(scr, c, [[sx, 0, z0], [sx, 0, z1], [sx, h, z1], [sx, h, z0]], S);
      poly(scr, c, [[-x - 0.3, h, z0 + 0.3], [0, roof, z0 + 0.3], [0, roof, z1 - 0.3], [-x - 0.3, h, z1 - 0.3]], K); poly(scr, c, [[x + 0.3, h, z0 + 0.3], [0, roof, z0 + 0.3], [0, roof, z1 - 0.3], [x + 0.3, h, z1 - 0.3]], M);
      poly(scr, c, [[-x, 0, z0], [x, 0, z0], [x, h, z0], [0, roof, z0], [-x, h, z0]], (px, py) => (px % 4 === 0 ? M : E)); // (the boarded front)
      poly(scr, c, [[-door, 0, z0 + 0.01], [door, 0, z0 + 0.01], [door, doorH, z0 + 0.01], [-door, doorH, z0 + 0.01]], K); // (the open door, dark inside)
      for (const sx of [-1, 1]) line3(scr, c, [sx * door, 0, z0 + 0.02], [sx * door, doorH, z0 + 0.02], W); line3(scr, c, [-door, doorH, z0 + 0.02], [door, doorH, z0 + 0.02], W);
      const lamp = onScreen(c, [0, doorH + 0.45, z0 + 0.05]); if (lamp) scr.disc(Math.round(lamp[0]), Math.round(lamp[1]), Math.max(1, Math.round(c.F / lamp[2] * 0.12)), W);
    }); }
  return { pp, depth };
}
// the runners out on the paddock at show time t (those whose trip from the barn and back covers it)
function paddockRunners(show, race, t) {
  const out = []; for (const tr of show.trips) { if (tr.race !== race) continue; const at = tripAt(tr, t); if (at && !at.inside) out.push({ i: tr.who, pos: at.pos, fwd: at.fwd, gait: 'walk', v: 1.2, mud: 0 }); }
  return out;
}
function paddockScene(scr, c, who, xs, sec) {
  const { pp, depth } = paddockWorld(scr, c, sec);
  for (const x of xs) runner(scr, c, who, x, sec, pp, depth);
  pp.flush();
}
// the camera outside the ring, with a runner (at pos): stood off it toward the outer rail, a little above
const ringCam = (pos) => { const r2 = Math.hypot(pos[0], pos[2]), dir = r2 > 0.5 ? [pos[0] / r2, 0, pos[2] / r2] : [0, 0, 1]; return { at: [pos[0] + dir[0] * 3.3, 1.35, pos[2] + dir[2] * 3.3], look: [pos[0], 0.5, pos[2]] }; };
// the field board, close: the race's runners, two columns of number, name and career record (wins-places-shows)
function toteBoard(scr, who, sec) {
  scr.fill(K); scr.rect(4, 4, SW - 8, PIC_H - 8, S); scr.rect(6, 6, SW - 12, PIC_H - 12, K);
  centred(scr, `${heatOf(who)} - ${raceOf(who)}`, 9, W); scr.rect(8, 16, SW - 16, 1, M);
  const rows = Math.ceil(who.runners.length / 2);
  who.runners.forEach((x, k) => { const col = k < rows ? 0 : 1, row = k % rows, y = 20 + row * 7, x0 = 12 + col * 72, lit = wave(sec + k * 0.37, 3) > 0.92;
    scr.text(String(x.num).padStart(2, ' '), x0, y, lit ? W : H); scr.text(up(x.name).slice(0, 8), x0 + 11, y, E); const rc = x.record || [0, 0, 0, 0], o = `${rc[1]}-${rc[2]}-${rc[3]}`; scr.text(o, x0 + 66 - textWidth(o), y, lit ? H : W); });
}
const liveBug = (...a) => bug(...a);
export function paddockChannel(show, whos) {
  const list = Array.isArray(whos) ? whos : [whos], cast = castFor(list[0]);
  const raw = (scr, sec) => {
    const f = frame(show, sec), seg = f.seg, x = ((sec % show.loop) + show.loop) % show.loop, who = list[seg.race ?? 0] || list[0];
    if (seg.kind === 'ad') return commercial(scr, seg, f.k, sec);
    if (seg.kind === 'hl') return meetClip(scr, seg, f.s, sec);
    if (seg.kind === 'desk') return desk(scr, f.s, sec, cast, t(`tv.br.desk.${seg.line}`, { going: goingOf(who) }));
    if (seg.kind === 'title') return CO.withRace(who.day, () => titleCard(scr, who, sec, f.k));
    if (seg.kind === 'board') { toteBoard(scr, who, sec); bar(scr, up(t('tv.br.board')), up(goingOf(who)), up(t('tv.br.desk.2')), sec); orderRow(scr, who, [...Array(who.runners.length).keys()]); return bug(scr, sec, 'paddock'); }
    const xs = paddockRunners(show, seg.race, x);
    if (seg.kind === 'barn') { // the wide shot: the barn, its door, the ring, the group coming out
      const c = camera([4.8 - f.k * 1.2, 3.4, 8.6], [0, 0.6, -3.6], 1.05, SW, PIC_H); paddockScene(scr, c, who, xs, sec);
      bar(scr, heatOf(who), raceOf(who), up(t('tv.br.barn')), sec); orderRow(scr, who, [...Array(who.runners.length).keys()]); return bug(scr, sec, 'paddock');
    }
    // the walk: the camera with this runner round the ring, panning over from the last one
    const k = seg.who, me = tripAt(show.trips.find((tr) => tr.race === seg.race && tr.who === k), x), was = seg.prev != null ? tripAt(show.trips.find((tr) => tr.race === seg.race && tr.who === seg.prev), x) : null;
    const to = ringCam(me ? me.pos : [0, 0, -3]), from = was ? ringCam(was.pos) : { at: [4.8, 3.4, 8.6], look: [0, 0.6, -3.6] }, u = smooth(f.s / 1.4);
    const c = introCam(lerp3(from.at, to.at, u), lerp3(from.look, to.look, u), 0.95);
    paddockScene(scr, c, who, xs, sec);
    // (the runner's card up once the camera has come round to it; no bar, the picture to the bottom of the tube)
    introCard(scr, who, k, (f.s - 1.2) / 0.35); bug(scr, sec, 'paddock');
  };
  return { total: Infinity, show, draw: xfaded((sec) => { const x = ((sec % show.loop) + show.loop) % show.loop; return { segs: show.segs, x, i: segAt(show, x).i }; }, raw) };
}
// a card's field as the pictures need it, from the stable as it stands in the tables (the lab and the stills: the game
// builds its own with the records and the odds, run.js beastWho()). race, of: its place on the card.
export const castOf = (c, race = 0, of = 1) => ({ race, of, heat: c.heat || 'zoo', furlongs: c.furlongs, day: { going: c.going, wind: c.wind, furlongs: c.furlongs, heat: c.heat }, runners: c.runners.map((x, k) => { const b = BEASTS[x.beast]; return { name: b.name, kind: b.kind, num: k + 1, silks: SILKS[k % SILKS.length], jockey: JOCKEYS[x.jockey], record: [b.starts, b.wins, b.places, b.shows], season: labSeason(b.name), form: b.form, style: styleOf(b), odds: '', pays: [] }; }) });
// (the lab and the stills have no season counted: a made-up one from the name, so the card has something to show)
function labSeason(name) { let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const n = h % 7, last = [...Array(n).keys()].map((j) => { const f = 8 + ((h >>> (j + 3)) % 13); return [1 + ((h >>> j) % f), f]; });
  return { starts: n, wins: last.filter((x) => x[0] === 1).length, places: last.filter((x) => x[0] === 2).length, shows: last.filter((x) => x[0] === 3).length, last: last.slice(0, 6) }; }
export const castsOf = (M) => M.races.map((c, k) => castOf(c, k, M.races.length));
export { scene, camFor, world };
