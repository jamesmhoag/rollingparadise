// Hitting the ground (15 December, the owner: "laying/falling has no impact on the ground ... the weight and physics
// of it"): a body that comes down onto the grass, the dirt or the mat lands with its weight, and the ground shows it.
//   the body   squashed on the hit (the trunk shortened toward the ground and spread), a rebound off it, and the
//              loose parts (the head, the hands, the feet) flung on past where they land and swung back, each a beat
//              after the trunk (follow-through and overlap); a big body comes down harder and settles slower, a light
//              one rebounds more. On the rig this is weight.js §4 (w.land); here the same for the eleven points the
//              old figures (Prize Packing) and the close-ups are posed in.
//   the ground dust thrown out low either side of the contact on the grass and the dirt (turf with it on grass), a
//              slap ring on the mat; growing, rising a little and thinning as it goes, in the six tones, a pixel at a
//              time like every other thing on the TV.
//   the camera a shake for a big hit, a pixel or two, gone in a fifth of a second.
// v: how hard (m/s coming down, about 2 a sit, 4 a fall, 7 a slam or a dive at speed); m: the body's heft 0 … 1.
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF, W, H, M, S, K } from './pix.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const spring = (t, tau, f) => Math.exp(-t / tau) * Math.sin(2 * Math.PI * f * t);
export const LAND_SECS = 0.8;

// the eleven points of a body that hit the ground t seconds ago (t < 0: not yet), in picture or pose units (u: units a
// pose unit, 1 for pose units, the zoom for the picture); y down is positive (the ground at gy). Returns a new pose.
export function landed(J, t, v = 4, m = 0.5, u = 1, gy = null) {
  if (t < 0 || t >= LAND_SECS) return J;
  const A = clamp(0.35 + 0.08 * v, 0.4, 1.2) * (0.8 + 0.4 * m), tau = 0.09 + 0.06 * m, f = 3.4 - 1.1 * m;
  const sq = A * Math.exp(-t / (tau * 0.7)) * (t < 0.04 ? t / 0.04 : 1); // (the squash, the moment it hits)
  const ground = gy ?? Math.max(...J.map((p) => p[1])), hip = J[HIP];
  const lag = (d) => (t >= d ? A * spring(t - d, tau * 1.6, f) : 0);
  const reb = 1.6 * u * A * Math.max(0, Math.sin(Math.PI * clamp((t - 0.05) / (0.2 - 0.05 * m), 0, 1))) * (1 - 0.5 * m); // (the rebound: up off the ground and back)
  const out = J.map((p) => p.slice());
  // squashed toward the ground, spread a touch along it
  for (const j of [HEAD, NECK, HIP, EB, EF, HB, HF, KB, KF]) { const p = out[j]; p[1] += (ground - p[1]) * 0.22 * sq; p[0] += (p[0] - hip[0]) * 0.1 * sq; }
  // the loose parts flung on and back (down toward the ground first: they were coming down)
  const fl = (j, d, k) => { out[j][1] += k * u * lag(d); };
  fl(HEAD, 0.03, 1.8); fl(NECK, 0.02, 0.9); fl(HB, 0.06, 2.4); fl(HF, 0.08, 2.2); fl(EB, 0.05, 1.2); fl(EF, 0.06, 1.1); fl(FB, 0.09, -1.8); fl(FF, 0.12, -1.6); fl(KB, 0.08, -0.9); fl(KF, 0.1, -0.8);
  if (reb) for (const p of out) p[1] -= reb * (p[1] < ground - 0.5 * u ? 1 : 0.4); // (the parts on the ground leave it last)
  return out;
}

// the dust (or the mat's slap) where a body hit the ground t seconds ago: x, y the contact on the picture; px a pose unit
// in pixels (the size it is drawn at); ground: 'grass' | 'dirt' | 'mat'
export function dust(scr, x, y, t, v = 4, px = 3, ground = 'grass', seed = 0) {
  if (t < 0 || t >= 0.75) return;
  const k = t / 0.75, n = Math.round(clamp(3 + v * 1.6, 4, 16) * Math.min(1, px / 2.5 + 0.35)), r = (i) => { const s = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return s - Math.floor(s); };
  if (ground === 'mat') { // (a slap ring on the mat: the mat pressed down and two lines running out either side)
    if (t < 0.25) { const w = Math.round((2 + 7 * k * 3) * Math.max(1, px / 3)), q = 1 - t / 0.25; if (q > 0.3) { scr.rect(Math.round(x - w), Math.round(y) + 1, 2, 1, W); scr.rect(Math.round(x + w - 1), Math.round(y) + 1, 2, 1, W); } }
  }
  for (let i = 0; i < n; i++) {
    const side = r(i) < 0.5 ? -1 : 1, sp = (0.6 + r(i + 7) * 1.4) * (0.6 + v / 6), up = r(i + 13) * 0.6 + 0.15, life = 0.45 + r(i + 21) * 0.3;
    if (t > life) continue; const q = t / life;
    if (r(i + 29) > 1 - q * 0.9) continue; // (thinning as it goes)
    const dx = side * sp * px * 4 * (1 - Math.exp(-t * 6)), dy = -up * px * 3 * Math.sin(Math.PI * Math.min(1, q * 1.4)) - q * px * 0.6;
    const c = ground === 'mat' ? W : ground === 'grass' ? (r(i + 37) < 0.3 ? K : r(i + 43) < 0.5 ? W : H) : r(i + 41) < 0.5 ? H : W; // (on grass: clods of turf (dark) and a spray of light)
    const size = px >= 2.5 && q < 0.55 ? 2 : 1;
    scr.rect(Math.round(x + dx), Math.round(y + dy), size, size, c);
  }
}

// how far the camera is shaken t seconds after a hit (pixels, x and y): only a big hit, and only a moment
export const shake = (t, v = 4) => (t < 0 || t > 0.22 || v < 5.5 ? [0, 0] : [Math.round(Math.sin(t * 90) * 1.4 * Math.exp(-t / 0.07) * (v / 7)), Math.round(Math.cos(t * 70) * 1.2 * Math.exp(-t / 0.07) * (v / 7))]);
export { M, K };
