// A camera anywhere on a field, for the team sports' highlights (Globall, Kickball): the ground seen in perspective
// from wherever the camera stands (each pixel of the picture looked up on the ground, or on whatever stands round the
// field), and the athletes (ui/athlete.js) stood on it, each turned as that camera sees them, sized by how far off they
// are, with their heads in the round (ui/heads3d.js). The camera is ui/pix3d.js's: x and z across the ground, y up.
import { onScreen } from './pix3d.js';
import { athlete, HEIGHT } from './athlete.js';
import { head3 } from './heads3d.js';
import { K, S, M, E, H, W, darker } from './pix.js';
import { hash, roundSize } from './channels/packing.js';

// The ground and what is round it. toneAt(x, z, fp, vx, vz, se) → the ground's tone there, or −1 where the ground
// ends (fp: how much ground one pixel covers there, across the view; (vx, vz): the way we are looking along the ground;
// se: the sine of how steeply we look down on it: a pixel covers fp / se of ground away from us, so a line can be kept
// whole however flat we see it); beyond(ox, oy, oz, dx, dy, dz, px, py, k) → the tone of whatever a ray from (ox, oy, oz)
// along (dx, dy, dz) meets off the ground (a stand, a fence, the sky); a pixel covers k × the ray's t there.
// lineHalf(): how far either side of a line's middle to paint it, for a line whose normal is (nx, nz).
export const lineHalf = (fp, vx, vz, se, nx, nz, least = 0.09) => { const along = nx * vx + nz * vz; return Math.max(least, 0.55 * fp * Math.sqrt(1 - along * along + (along / Math.max(se, 0.05)) ** 2)); };
export function ground(scr, c, toneAt, beyond) {
  const { at, f, r, u, F, cx, cy } = c, w = scr.w;
  for (let py = 0; py < scr.h; py++) for (let px = 0; px < w; px++) {
    const a = px + 0.5 - cx, b = cy - py - 0.5, dx = f[0] * F + r[0] * a + u[0] * b, dy = f[1] * F + r[1] * a + u[1] * b, dz = f[2] * F + r[2] * a + u[2] * b;
    let tone = -1;
    const dl = Math.hypot(dx, dy, dz), gl = Math.hypot(dx, dz) || 1;
    if (dy < -1e-6) { const t = -at[1] / dy; tone = toneAt(at[0] + dx * t, at[2] + dz * t, (t * dl) / F, dx / gl, dz / gl, -dy / dl); }
    scr.px[py * w + px] = tone >= 0 ? tone : beyond(at[0], at[1], at[2], dx, dy, dz, px, py, dl / F);
  }
}
// One athlete stood on the ground at (x, z), facing along `heading` ([x, z]); unit: how long one of the body's units
// is in the world. o: athlete()'s own (build, pat, accent), animal, up (off the ground), headTurn. → its depth, or
// null when it is behind the camera or out of the picture
export function stood(scr, c, x, z, heading, unit, pose, look, o = {}) {
  const s = onScreen(c, [x, (o.up || 0), z]); if (!s) return null;
  const zoom = (c.F * unit) / s[2]; if (zoom < 0.2 || s[0] < -30 * zoom || s[0] > scr.w + 30 * zoom || s[1] < -4 || s[1] > scr.h + HEIGHT * zoom) return null;
  const tx = c.at[0] - x, tz = c.at[2] - z, tl = Math.hypot(tx, tz) || 1, hl = Math.hypot(heading[0], heading[1]) || 1, hx = heading[0] / hl, hz = heading[1] / hl, rl = Math.hypot(c.r[0], c.r[2]) || 1;
  const yaw = Math.atan2((hx * tx + hz * tz) / tl, (hx * c.r[0] + hz * c.r[2]) / rl), pitch = Math.atan2(c.at[1] - HEIGHT * unit * 0.5, tl);
  if (o.shadow !== false && !o.up) scr.toneEllipse(Math.round(s[0]) + 1, Math.round(s[1]) + 1, Math.max(2, Math.round(4.5 * zoom)), Math.max(1, Math.round(4 * zoom * Math.sin(pitch))), 1);
  athlete(scr, pose, look, { ...o, x: Math.round(s[0]), y: Math.round(s[1]), z: zoom, yaw, pitch, plane: 'side', head3: head3(o.animal, { turn: o.headTurn || 0, nod: o.nod || 0, size: o.headSize ?? roundSize(o.animal) }) });
  return s[2];
}
// One of a crowd in a stand, as a ray meets it: along: how far along the stand, h: how high up it (metres); far: too far
// off to make anyone out (a speckle); light: the colours they wear; lively(r) → what this one is doing now: nothing
// (false), on their feet (true, or 'up'), 'wave' (an arm up, swung from side to side: to put off a shooter) or 'jeer'
// (both arms out, rocking: a call they do not like). Each is a head and shoulders in their row, the dark of the stand
// between them. rough (0 … 1): how uneven the stand is (rows that do not line up, empty seats), so no pattern shows.
// the crowd leaving after the game (PO-2): this share of the seats empty, the edges first; set by the channel being drawn
let LEAVE = 0;
export const setLeaving = (x) => { LEAVE = Math.max(0, Math.min(1, x || 0)); };
// ST-1, ST-5 the house on the day: how full (empty seats in blocks along the rows), and who is sat where (the faces by the
// match's seed, not the seat's), set by the channel drawing the match (houseOf: from its seed and how big a match it is)
export const HOUSE = { full: 1, seed: 0 };
export const setHouse = (h) => { HOUSE.full = h?.full ?? 1; HOUSE.seed = h?.seed ?? 0; };
export const houseOf = (seed, big = 0) => ({ seed: ((seed >>> 0) % 997) * 7.31, full: Math.max(0.55, Math.min(1, 0.62 + 0.3 * hash((seed >>> 0) * 0.37 + 5) + 0.25 * big)) });
export const emptySeat = (row, block) => HOUSE.full < 1 && hash(row * 131 + block * 37 + HOUSE.seed * 3.1) > HOUSE.full;
export function crowd(along, h, far, px, py, light, lively, sec, rough = 0) {
  if (LEAVE > 0 && hash(Math.floor(along / 0.85) * 37 + Math.floor(h / 0.95) * 131 + 11) < LEAVE * (0.6 + 0.4 * Math.min(1, Math.abs(along) / 60))) return far ? K : S; // (an empty seat)
  if (far) { const r = hash(px * 7 + py * 131 + Math.floor(along / 3)); return r < 0.5 ? K : r < 0.82 ? S : r < 0.95 ? M : light ? H : E; }
  const row = Math.floor(h / 0.95), a = along / 0.85 + (rough ? hash(row * 71 + 3) * 3 : (row % 2) * 0.5), col = Math.floor(a), r = hash(row * 613 + col * 31 + 5 + HOUSE.seed);
  if (emptySeat(row, Math.floor(col / 4))) return S; // (ST-1 an empty seat: a block of them)
  if (rough && hash(row * 97 + col * 13 + 1) < rough * 0.22) return K; // (rough: rows that do not line up, empty seats, nobody quite in the middle of theirs)
  const mood = lively(r), up = mood === true || mood === 'up', beat = Math.sin(sec * (7 + r * 5) + r * 9);
  const u = a - col - 0.5 - (mood === 'jeer' ? beat * 0.06 : 0) + (rough ? (hash(col * 7 + row * 3) - 0.5) * 0.3 * rough : 0), v = h / 0.95 - row - (up && beat > 0 ? 0.14 : 0) + (rough ? (r - 0.5) * 0.24 * rough : 0);
  const c = r < 0.3 ? S : r < 0.62 ? M : r < 0.9 ? (light ? H : E) : light ? W : H;
  if (u * u + (v - 0.7) * (v - 0.7) < 0.07) return c;
  if (v < 0.46 && v > 0 && Math.abs(u) < 0.38) return darker(c, 1);
  if (mood === 'wave' && v > 0.4 && v < 1) { const side = r < 0.5 ? 1 : -1; return Math.abs(u - side * 0.36 - beat * 0.2 * ((v - 0.4) / 0.6)) < 0.09 ? c : K; }
  if (mood === 'jeer' && v > 0.16 && v < 0.4 && Math.abs(u) < 0.5) return c;
  return K;
}
// Everything stood on a field, drawn far to near. cast(): a list; .add(depth, draw); .ball(at, radius, put): a ball
// in the air at `at` ([x, y, z]), its shadow under it, drawn by put(x, y, r) in its turn (flat: in the turn of the spot
// on the ground under it, as everyone stood on the ground is: so a body nearer the camera hides it however high it
// is); .flush() draws them all.
export function cast(scr, c) {
  const list = [];
  return { add(depth, draw) { list.push([depth, draw]); },
    ball(at, radius, put, flat = false) { const s = onScreen(c, at), sh = onScreen(c, [at[0], 0, at[2]]); if (s) list.push([flat && sh ? sh[2] : s[2], () => { if (sh) scr.tone(Math.round(sh[0]) - 1, Math.round(sh[1]), 3, 1, 1); put(Math.round(s[0]), Math.round(s[1]), Math.max(1, Math.round((c.F * radius) / s[2]))); }]); },
    flush() { for (const [, draw] of list.sort((a, b) => b[0] - a[0])) draw(); } };
}
