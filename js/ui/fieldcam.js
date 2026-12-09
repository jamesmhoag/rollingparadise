// A camera anywhere on a field, for the team sports' highlights (Globall, Kickball): the ground seen in perspective
// from wherever the camera stands (each pixel of the picture looked up on the ground, or on whatever stands round the
// field), and the athletes (ui/athlete.js) stood on it, each turned as that camera sees them, sized by how far off they
// are, with their heads in the round (ui/heads3d.js). The camera is ui/pix3d.js's: x and z across the ground, y up.
import { onScreen } from './pix3d.js';
import { athlete, HEIGHT, BUILDS } from './athlete.js';
import { RIG, drawSport } from './sportbody.js';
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
  // (a man right at the lens, stood four pictures tall and more, is the camera's own blind: a hand-held on the sideline
  // has the men by it behind or beside it, not a shirt across the glass. He is left out; whoever is past him shows)
  const zoom = (c.F * unit) / s[2]; if (zoom < 0.2 || HEIGHT * zoom > scr.h * 4 || s[0] < -30 * zoom || s[0] > scr.w + 30 * zoom || s[1] < -4 || s[1] > scr.h + HEIGHT * zoom) return null;
  const tx = c.at[0] - x, tz = c.at[2] - z, tl = Math.hypot(tx, tz) || 1, hl = Math.hypot(heading[0], heading[1]) || 1, hx = heading[0] / hl, hz = heading[1] / hl, rl = Math.hypot(c.r[0], c.r[2]) || 1;
  const yaw = Math.atan2((hx * tx + hz * tz) / tl, (hx * c.r[0] + hz * c.r[2]) / rl), pitch = Math.atan2(c.at[1] - HEIGHT * unit * 0.5, tl);
  // (VA-6 o.lookAt: [x, z] on the ground they keep their eyes on, the ball: the head turned to it on the neck, measured as
  // the body's turn is, as far as a neck goes; behind them, as far as it goes)
  let turn = o.headTurn || 0;
  if (o.lookAt) { const lx = o.lookAt[0] - x, lz = o.lookAt[1] - z, ll = Math.hypot(lx, lz); if (ll > 0.5) { const ly = Math.atan2(((lx / ll) * tx + (lz / ll) * tz) / tl, ((lx / ll) * c.r[0] + (lz / ll) * c.r[2]) / rl); let d = ly - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn = Math.max(-1.1, Math.min(1.1, d)); } }
  if (o.shadow !== false && !o.up) shadowOf(scr, c, x, z, HEIGHT * unit * 0.85, Math.max(2, Math.round(3.6 * zoom)), Math.max(1, Math.round(4 * zoom * Math.sin(pitch)))); // (ST-3 cast from the sun)
  if (o.hidden) return s[2]; // (out of the shot or behind the men in front: his shadow on the grass, no body made)
  // (o.rig: a sport on the sport rig, sportbody.js, its wide figures drawn on it as its close-ups are)
  const hs = o.headSize ?? roundSize(o.animal);
  (o.rig && RIG.on ? drawSport : athlete)(scr, pose, look, { ...o, x: Math.round(s[0]), y: Math.round(s[1]), z: zoom, yaw, pitch, plane: 'side', head3: head3(o.animal, { turn, nod: o.nod || 0, size: hs, gear: o.headGear || null }), head3size: hs });
  return s[2];
}
// A figure's reach on the picture and its solid part, for the cast's flush: from its eleven points (y down, feet at 0,
// in the body's units) stood at (x, z), unit yards a unit, up off the grass: box, the whole of where it can draw
// (its points, the flesh round them and the helmet, turned any way); core, an upright man's trunk from just under the
// neck to just over the hips, a unit either side of his middle (narrower than any trunk from any side), or null
export function figureCull(c, x, z, unit, pose, up = 0, B = BUILDS.globall) {
  if (!Array.isArray(pose) || pose.length < 11) return null;
  const s = onScreen(c, [x, up, z]), su = onScreen(c, [x, up + unit, z]); if (!s || !su) return null;
  const k = B.legS ?? (B.thigh + B.shin + B.ankle) / 9.2, zoom = (c.F * unit) / s[2], vz = Math.max(0, s[1] - su[1]); let R = 0, top = 0, bot = 0; // (k: the points' units to the body's)
  for (const [px, py] of pose) { R = Math.max(R, Math.abs(px)); top = Math.min(top, py); bot = Math.max(bot, py); }
  R = R * k + 6; const box = [s[0] - R * zoom - 2, s[1] + (top * k - 7) * zoom - R * zoom * 0.7 - 2, s[0] + R * zoom + 2, s[1] + (bot * k + 4) * zoom + R * zoom * 0.7 + 2]; // (two pixels more for the outline)
  // (the core: the lower half of the trunk, from the hips to halfway up, half a unit either side of the middle: what a
  // lean, a turn or a sway leaves solid whatever the weight puts into him after)
  const hip = pose[2], neck = pose[1], upright = neck[1] < hip[1] - 5 && Math.abs(hip[0]) < 1 && Math.abs(neck[0] - hip[0]) < 2;
  const core = upright ? [s[0] - zoom * 0.5, s[1] + (hip[1] + (neck[1] - hip[1]) * 0.5) * k * vz, s[0] + zoom * 0.5, s[1] + hip[1] * k * vz] : null;
  return { box, core: core && core[3] - core[1] >= 1 && core[2] - core[0] >= 1 ? core : null };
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
// ST-3 the light from somewhere: the sun for the match, from its seed: which way the shadows fall across the ground
// ((sx, sz), a unit direction in the world), how long they are for a body's height (len: short near midday, long late in
// the day), and which way that is on a side-on close-up (side: −1 left, 1 right). For the look only (ST-2): no play
// reads it. Set by the channel drawing the match, as the house is.
// banks (indoors, DB-40): the lights hung over the floor instead of a sun, [x, z, height] each in the world: everything
// throws a short faint shadow away from each of them, so a foot has several, radiating, darkest where they cross.
export const LIGHT = { sx: 0.6, sz: 0.8, len: 0.45, side: 1, banks: null };
export const setLight = (l) => { LIGHT.sx = l?.sx ?? 0.6; LIGHT.sz = l?.sz ?? 0.8; LIGHT.len = l?.len ?? 0.45; LIGHT.side = l?.side ?? 1; LIGHT.banks = l?.banks ?? null; };
// where the shadow of a point h up over (x, z) falls on the ground, from each light: [[dx, dz], ...] (one for the sun)
export const shadowsOf = (x, z, h) => (LIGHT.banks ? LIGHT.banks.map(([bx, bz, bh]) => { const f = h / Math.max(1, bh - h); return [(x - bx) * Math.min(f, 1.2), (z - bz) * Math.min(f, 1.2)]; }) : [[LIGHT.sx * LIGHT.len * h, LIGHT.sz * LIGHT.len * h]]);
// away: [x, z], roughly the way the shadows must fall (the sun behind a ground's main stand), else any way
export const lightOf = (seed, away = null) => {
  const a = hash((seed >>> 0) * 0.71 + 13) * Math.PI * 2, len = 0.25 + 1.15 * hash((seed >>> 0) * 0.53 + 29) ** 1.5;
  let sx = Math.cos(a), sz = Math.sin(a); if (away) { sx = away[0] + sx * 0.6; sz = away[1] + sz * 0.6; const n = Math.hypot(sx, sz) || 1; sx /= n; sz /= n; }
  return { sx, sz, len, side: sx < 0 ? -1 : 1 };
};
// a shadow on the ground from a foot at (x, z) for something h high: a pool under the foot drawn out toward where the
// shadow of its top falls, thinning along the way
function shadowOf(scr, c, x, z, h, rx, ry) {
  const s = onScreen(c, [x, 0, z]); if (!s) return;
  if (LIGHT.banks) return bankShadows(scr, c, x, z, h, s, rx, ry);
  scr.toneEllipse(Math.round(s[0]) + 1, Math.round(s[1]) + 1, rx, ry, 1);
  const many = false, w = rx;
  for (const t of shadowEnds(c, x, z, h)) {
    const n = Math.min(6, Math.max(1, Math.round(Math.hypot(t[0] - s[0], t[1] - s[1]) / Math.max(1, w))));
    for (let i = many ? 2 : 1; i <= n; i++) { const u = i / n; scr.toneEllipse(Math.round(s[0] + (t[0] - s[0]) * u), Math.round(s[1] + (t[1] - s[1]) * u), Math.max(1, Math.round(w * (1 - 0.45 * u))), ry, 1); }
  }
}
// where each of a figure's shadows ends, on the picture (those off it left out)
const shadowEnds = (c, x, z, h) => shadowsOf(x, z, h).map(([dx, dz]) => onScreen(c, [x + dx, 0, z + dz])).filter(Boolean);
// DB-40 under banks of lights: a shadow away from each bank, each a solid tapering shape from the foot (no dither, so
// several do not break into speckle), the floor a step darker under one and two where they cross
function bankShadows(scr, c, x, z, h, s, rx, ry) {
  const hit = new Map(), x0 = Math.round(s[0]), y0 = Math.round(s[1]), w = Math.max(1, Math.round(rx * 0.6));
  const add = (set, cx, cy, ax, ay) => { for (let j = -ay; j <= ay; j++) for (let i = -ax; i <= ax; i++) if ((i * i) / (ax * ax + 0.3) + (j * j) / (ay * ay + 0.3) <= 1) set.add((cy + j) * 4096 + cx + i); };
  for (const t of shadowEnds(c, x, z, h)) {
    const one = new Set(), n = Math.max(1, Math.round(Math.hypot(t[0] - s[0], t[1] - s[1]) / Math.max(1, w * 0.7)));
    for (let i = 0; i <= n; i++) { const u = i / n; add(one, Math.round(s[0] + (t[0] - s[0]) * u), Math.round(s[1] + (t[1] - s[1]) * u), Math.max(1, Math.round(w * (1 - 0.5 * u))), Math.max(1, ry - (u > 0.6 ? 1 : 0))); }
    for (const k of one) hit.set(k, (hit.get(k) || 0) + 1);
  }
  for (const [k, n] of hit) { const py = Math.floor(k / 4096), px = k - py * 4096; scr.relight(px, py, px, py, () => Math.min(2, n)); }
  void x0; void y0;
}
// far: false (close enough for faces), or how many seats one pixel spans there (a number; true: two)
export function crowd(along, h, far, px, py, light, lively, sec, rough = 0) {
  if (LEAVE > 0 && hash(Math.floor(along / 0.85) * 37 + Math.floor(h / 0.95) * 131 + 11) < LEAVE * (0.6 + 0.4 * Math.min(1, Math.abs(along) / 60))) return far ? K : S; // (an empty seat)
  // (too far for faces: a speckle of heads and shirts fixed to the seats, not to the picture: a block of seats the size
  // of a pixel there (far: how many seats' width one pixel covers, rounded up to a power of two so the blocks hold still
  // as the camera moves and only change at a step of zoom) takes one seat's tone, so the stand pans with the stand)
  if (far) { const f = typeof far === 'number' ? far : 2, cell = 2 ** Math.max(0, Math.ceil(Math.log2(Math.max(1, f)))), col = Math.floor(along / (0.85 * cell)), row = Math.floor(h / (0.95 * cell)), r = hash(row * 613 + col * 31 + 5 + HOUSE.seed + cell * 977);
    return r < 0.45 ? K : r < 0.78 ? S : r < 0.93 ? M : light ? H : E; }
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
  return { add(depth, draw, cull = null) { list.push([depth, draw, cull]); },
    // (ST-3 the ball's shadow where the sun puts it: further off the higher it is)
    ball(at, radius, put, flat = false) { const s = onScreen(c, at), shs = shadowsOf(at[0], at[2], at[1]).map(([dx, dz]) => onScreen(c, [at[0] + dx, 0, at[2] + dz])); const under = flat ? onScreen(c, [at[0], 0, at[2]]) : null; if (s) list.push([flat && under ? under[2] : s[2], () => { for (const sh of shs) if (sh) scr.tone(Math.round(sh[0]) - 1, Math.round(sh[1]), 3, 1, 1); put(Math.round(s[0]), Math.round(s[1]), Math.max(1, Math.round((c.F * radius) / s[2]))); }]); },
    // (drawn far to near; a figure that says where it can reach on the picture (cull.box) and where it is solid
    // (cull.core: an upright man's trunk) is looked at near to far first: one whose whole reach is behind the solid
    // trunks of men nearer the lens, or off the picture, is not made at all (draw(true): only what he leaves on the
    // ground, his shadow), so the cost of a body goes on the bodies that show)
    flush() {
      list.sort((a, b) => b[0] - a[0]);
      const W = scr.w, H = scr.h; let cover = null; const hidden = new Set();
      for (let k = list.length - 1; k >= 0; k--) { const cu = list[k][2]; if (!cu) continue;
        const [x0, y0, x1, y1] = cu.box.map(Math.round);
        if (x1 < 0 || y1 < 0 || x0 >= W || y0 >= H) hidden.add(k);
        else if (cover) { let all = true; for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1) && all; y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) if (!cover[y * W + x]) { all = false; break; } if (all) hidden.add(k); }
        if (cu.core && !hidden.has(k)) { cover ||= new Uint8Array(W * H); const [c0, r0, c1, r1] = cu.core.map(Math.round); for (let y = Math.max(0, r0); y <= Math.min(H - 1, r1); y++) for (let x = Math.max(0, c0); x <= Math.min(W - 1, c1); x++) cover[y * W + x] = 1; } }
      for (let k = 0; k < list.length; k++) list[k][1](hidden.has(k));
    } };
}
