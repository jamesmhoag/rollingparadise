// The high camera's players (Kickball's live overhead, KB-54): stick figures about ten pixels tall, the old eleven-point
// body (HEAD … FF, pix.js) posed afresh every frame of 24, never a flip book of a few drawings. Each is driven by how it
// is moving, read from the beat's own motion (kbStrides' grid: where they are a 24th of a second at a time, behind and
// ahead of the moment shown), and by what they are doing (the key the play gives them, and when it changed):
//
// - the run by the ground covered (runcycle.js), the arms swung wider than life (exaggeration);
// - leaning into a start and sat back braking, then carried on over the feet after it and settling (follow-through,
//   overlapping action: a damped spring on the acceleration);
// - crouched before they go (anticipation: the motion ahead is known), stretched as they push off, squashed as they
//   stop or land (squash and stretch);
// - one doing into the next eased over eight frames and more, from the pose they are really in (slow in, slow out);
// - turned through the front, not flipped (the width of the body through nothing and out the other side);
// - stood about, never still: on one leg and then the other, the feet apart and planted, the hips over the leg with
//   the weight and the shoulders back over them, breathing, the hands to the hips, the arms folded, bent on the knees,
//   each their own way and pace;
// - a throw as a throw: the gather, the arm back, let go, over and through; a catch reached for before it comes.
import { runPoseM } from './runcycle.js';
import { minBlend } from './animcheck.js';
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF, K } from './pix.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const P_ = (s) => s.split(' ').map((p) => p.split(',').map(Number));
const mixP = (a, b, w) => (w <= 0 ? a : w >= 1 ? b : a.map((p, i) => [p[0] + (b[i][0] - p[0]) * w, p[1] + (b[i][1] - p[1]) * w]));
export const MINI_BLEND = 8 / 24 + 0.005; // (one doing into the next: eight frames at least)
const UPPER = [HEAD, NECK, EB, HB, EF, HF];

// the poses (units: a body 19 tall, feet at 0, +x the way they face)
export const MP = {
  stand: P_('0,-19 0,-16 0,-9 -1,-12 -1,-9 1,-12 1,-9 1,-5 1,0 -1,-5 -1,0'),
  hips: P_('0,-19 0,-16 0,-9 -3,-13 -2,-10 3,-13 2,-10 1,-5 1,0 -1,-5 -1,0'), // hands on the hips (elbows out)
  fold: P_('0,-19 0,-16 0,-9 -2,-13 2,-14 2,-13 -2,-14 1,-5 1,0 -1,-5 -1,0'), // arms folded
  knees: P_('2,-15 1,-13 -1,-8 2,-10 3,-6 2,-10 4,-6 2,-4 2,0 -1,-4 -1,0'), // bent over, hands on the knees
  ready: P_('1,-16 1,-13 0,-7 -1,-10 2,-6 3,-10 5,-6 3,-4 3,0 -3,-4 -3,0'), // the infielder's set: wide, low, hands out at the knees
  watch: P_('0,-18 0,-15 0,-8 -1,-11 1,-8 2,-11 3,-8 2,-4 2,0 -2,-4 -2,0'), // the outfielder's: higher, hands in front of the thighs
  low: P_('4,-11 3,-9 -1,-6 4,-6 6,-2 5,-6 7,-2 3,-3 4,0 -3,-3 -3,0'), // down on a ground ball: hips back and down, the glove on the dirt
  up: P_('0,-19 0,-16 0,-9 -1,-18 1,-22 2,-18 3,-22 1,-5 1,0 -1,-5 -1,0'), // both hands up, a target or under a fly
  chest: P_('0,-19 0,-16 0,-9 2,-14 4,-15 2,-14 4,-15 1,-5 1,0 -1,-5 -1,0'),
  tuck: P_('1,-20 1,-17 0,-11 -1,-17 0,-22 2,-17 2,-22 3,-8 1,-6 -1,-8 -2,-6'), // in the air, the knees up
  show: P_('0,-19 0,-16 0,-9 -1,-12 -1,-9 2,-19 3,-24 1,-5 1,0 -1,-5 -1,0'), // the ball held up
  gather: P_('0,-19 0,-16 0,-9 1,-13 2,-14 1,-13 2,-14 1,-5 2,0 -1,-5 -2,0'), // the ball at the chest in both hands
  cock: P_('-2,-18 -2,-15 0,-9 2,-13 6,-14 -4,-15 -6,-19 3,-5 5,0 -2,-5 -4,0'), // side on, the arm back and up, the glove at the target
  release: P_('3,-18 2,-15 0,-9 -1,-12 -2,-10 5,-16 9,-16 3,-5 5,0 -2,-5 -5,-1'), // let go: over the front foot, the arm out
  through: P_('5,-15 4,-12 1,-8 1,-9 0,-6 4,-8 3,-3 4,-4 5,0 -1,-5 -1,-2'), // and through, bent over the front knee, the back foot up
  stretch: P_('5,-13 4,-11 1,-6 7,-10 11,-10 7,-9 11,-9 5,-3 8,0 -2,-3 -4,0'), // at the bag, out to the throw: the front foot reaching, hips down, the hands out ahead
  tag: P_('4,-14 3,-12 0,-8 3,-9 6,-5 4,-8 9,-4 3,-4 5,0 -2,-4 -4,0'),
  dive: P_('10,-6 7,-6 0,-5 11,-7 15,-7 11,-6 15,-6 -4,-5 -9,-5 -4,-6 -9,-7'), // laid out
  chestDown: P_('9,-3 6,-2 0,-2 9,-2 13,-3 10,-2 14,-3 -5,-2 -9,-2 -5,-1 -10,-2'),
  hook: P_('-4,-12 -3,-10 0,-2 -1,-7 2,-10 -2,-7 1,-11 3,-2 5,-1 5,-2 11,-1'),
  flat: P_('-9,-3 -6,-3 0,-2 -6,-1 -9,0 -4,-4 -2,-6 4,-4 6,0 4,-2 9,-1'),
  getup: P_('3,-13 2,-11 0,-5 3,-8 4,-4 2,-8 4,-3 3,-3 1,0 4,-3 2,0'),
  kickBack: P_('-1,-18 -1,-15 -1,-9 3,-13 6,-12 -4,-14 -7,-13 2,-5 2,0 -3,-6 -7,-9'),
  kickHit: P_('2,-17 1,-14 0,-8 4,-12 7,-13 -4,-13 -8,-14 2,-4 1,0 3,-6 6,-2'),
  kickThru: P_('0,-20 0,-17 0,-10 -3,-14 -6,-12 3,-15 6,-17 0,-5 -1,-1 4,-11 7,-16'),
  arms: P_('0,-19 0,-16 0,-9 -3,-17 -4,-22 3,-17 4,-22 1,-5 2,0 -1,-5 -2,0'),
  clap: P_('0,-19 0,-16 0,-9 -3,-13 0,-14 3,-13 0,-14 1,-5 2,0 -1,-5 -2,0'),
  pump: P_('1,-19 1,-16 0,-9 -2,-13 -3,-10 3,-17 5,-22 2,-5 4,0 -2,-5 -4,-1'),
  head: P_('0,-19 0,-16 0,-9 -3,-17 -1,-21 3,-17 1,-21 1,-5 1,0 -1,-5 -1,0'), // hands on the head
  slump: P_('2,-16 2,-13 0,-8 1,-10 2,-7 2,-10 3,-7 1,-4 1,0 -1,-4 -1,0'),
  lookUp: P_('-1,-19 0,-16 0,-9 -2,-12 -1,-9 2,-12 1,-9 1,-5 1,0 -1,-5 -1,0'),
  roll: P_('0,-14 0,-12 0,-6 -3,-9 -4,-5 3,-7 4,-2 -3,-3 -5,0 3,-3 5,0'),
};

// ---- stood: weight on a leg (KB-60) ----
// No one stands with the feet together and the trunk tipped to hold them up. A body at rest stands on one leg: the
// feet apart (the stance seen side on, one a little ahead), the hips over the foot with the weight and that leg
// straight, the other knee unlocked and bent, the foot on it light; the trunk back over the hips the other way (the
// counterpoise: hips one way, shoulders the other), the head over the standing foot. The legs are solved to the feet
// where they stand (two bones, the knee forward), so the feet never slide as the weight goes across.
const THIGH = 4.3, SHIN = 5.0;
function knee(H, F, bend = 1) {
  const dx = F[0] - H[0], dy = F[1] - H[1], d0 = Math.hypot(dx, dy), d = Math.min(d0, THIGH + SHIN - 0.02), ux = dx / (d0 || 1), uy = dy / (d0 || 1);
  const al = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), h = Math.sqrt(Math.max(0, THIGH * THIGH - al * al)), bx = H[0] + ux * al, by = H[1] + uy * al;
  const a = [bx - uy * h, by + ux * h], b = [bx + uy * h, by - ux * h]; return (a[0] - b[0]) * bend > 0 ? a : b;
}
// arms from the shoulders (the neck): [elbow back, hand back, elbow front, hand front], units off the neck
export const ARMS = {
  hang: [[-0.7, 3.4], [-0.6, 6.7], [0.6, 3.4], [0.9, 6.6]],
  hips: [[-3, 3], [-1.9, 6.1], [3, 3], [1.9, 6.1]],
  hip1: [[-2.9, 3.1], [-1.8, 6.2], [0.6, 3.4], [1, 6.7]], // (the one hand on the hip, the other hung)
  fold: [[-2, 3], [2, 2.2], [2, 3], [-2, 2.2]],
  behind: [[-1.3, 3.3], [-2.2, 5.9], [-0.7, 3.3], [-1.7, 6]], // (hands clasped at the back)
  chest: [[2, 2], [4, 1], [2, 2], [4, 1]],
  show: [[-1, 4], [-1, 7], [2, -3], [3, -8]],
  up: [[-1, -2], [1, -6], [2, -2], [3, -6]],
  arms: [[-3, -1], [-4, -6], [3, -1], [4, -6]],
  clap: [[-3, 3], [0, 2], [3, 3], [0, 2]],
  head: [[-3, -1], [-1, -5], [3, -1], [1, -5]],
  knees: [[1.6, 3.3], [3.4, 6.4], [2.6, 3.2], [4.4, 6.3]],
};
const mixA = (a, b, w) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * w, p[1] + (b[i][1] - p[1]) * w]);
// w: where the weight is, -1 all on the back foot … +1 all on the front; o: { feet [back x, front x], arms (a set or
// its points), bend (the trunk forward, radians), dip (down into both knees), look (the head up -1 … down +1), breath }
export function standBody(w = 0.6, o = {}) {
  const [fb, ff] = o.feet ?? [-2.2, 2.3], A = Array.isArray(o.arms) ? o.arms : ARMS[o.arms ?? 'hang'], L = THIGH + SHIN - 0.15;
  const on = w >= 0 ? ff : fb, other = w >= 0 ? fb : ff, aw = Math.abs(w);
  // (the hips over the standing foot as the weight goes on it, the leg under them straight: as high as it reaches)
  // (bent over, the hips go back to keep the weight over the feet)
  const hx = (fb + ff) / 2 + (on - (fb + ff) / 2) * (0.25 + 0.6 * aw) + 0.25 - (o.bend ?? 0) * 2.4, hy = -Math.sqrt(Math.max(1, L * L - (hx - on) ** 2)) + (o.dip ?? 0);
  // (the free foot light: the heel up, the knee forward and unlocked; both feet where they stand, only the heel lifts)
  const free = (x) => [x, -0.9 * aw], H = [hx, hy], FB_ = w > 0 ? free(fb) : [fb, 0], FF_ = w < 0 ? free(ff) : [ff, 0], bentFree = (F) => { const k = knee(H, F); return [k[0] + 0.5 * aw, k[1] + 0.2 * aw]; };
  const lean = (o.bend ?? 0) - w * 0.05, trunk = 7, nx = hx + Math.sin(lean) * trunk - w * 0.45, ny = hy - Math.cos(lean) * trunk + (o.breath ?? 0);
  const look = o.look ?? 0, head = [nx + 0.15 - w * 0.25 + look * 0.8 + Math.sin(lean) * 1.5, ny - 3 + Math.abs(look) * 0.4];
  const out = [head, [nx, ny], H, null, null, null, null, w > 0 ? bentFree(FB_) : knee(H, FB_), FB_, w < 0 ? bentFree(FF_) : knee(H, FF_), FF_];
  // (the arms hang from the shoulders whatever the trunk does; a set held to the body turns with it)
  out[EB] = [nx + A[0][0], ny + A[0][1]]; out[HB] = [nx + A[1][0], ny + A[1][1]]; out[EF] = [nx + A[2][0], ny + A[2][1]]; out[HF] = [nx + A[3][0], ny + A[3][1]];
  // (the hands on the knees, the elbows bowed out between: wherever the knees have gone)
  const tk = o.toKnees ?? (o.arms === 'knees' ? 1 : 0);
  if (tk > 0) for (const [e, h, kn, side] of [[EB, HB, KB, -1], [EF, HF, KF, 1]]) {
    const hand = [out[kn][0] + 0.4, out[kn][1] - 0.6], elb = [(nx + hand[0]) / 2 + side * 0.4 + 0.8, (ny + hand[1]) / 2 - 0.2];
    out[h] = [out[h][0] + (hand[0] - out[h][0]) * tk, out[h][1] + (hand[1] - out[h][1]) * tk]; out[e] = [out[e][0] + (elb[0] - out[e][0]) * tk, out[e][1] + (elb[1] - out[e][1]) * tk];
  }
  return out;
}
Object.assign(MP, {
  stand: standBody(0.6), hips: standBody(-0.7, { arms: 'hips' }), fold: standBody(0.7, { arms: 'fold' }), head: standBody(0.5, { arms: 'head', look: -0.6 }),
  lookUp: standBody(-0.6, { look: -1 }), slump: standBody(0.4, { bend: 0.32, look: 1, dip: 0.6 }), clap: standBody(0.5, { arms: 'clap' }),
  arms: standBody(0.3, { arms: 'arms', look: -0.5 }), chest: standBody(0.6, { arms: 'chest' }), show: standBody(0.6, { arms: 'show' }), up: standBody(0.2, { arms: 'up', look: -1 }),
  knees: standBody(0.1, { arms: 'knees', bend: 0.55, dip: 1.8, feet: [-2.6, 2.6], look: -0.3 }),
});

// ---- small ways to bend a body ----
const shiftUp = (Pz, ids, dx, dy) => Pz.map((p, i) => (ids.includes(i) ? [p[0] + dx, p[1] + dy] : p));
// down into the knees by d (the feet where they are, the knees forward, the trunk after them)
function crouch(Pz, d) {
  if (Math.abs(d) < 1e-3) return Pz;
  return Pz.map((p, i) => (i === FB || i === FF ? p : i === KB || i === KF ? [p[0] + d * 0.55, p[1] + d * 0.45] : [p[0] - d * 0.15, p[1] + d]));
}
// the trunk tipped about the hips by a (radians, + forward)
function lean(Pz, a) {
  if (Math.abs(a) < 1e-3) return Pz; const h = Pz[HIP], c = Math.cos(a), s = Math.sin(a);
  return Pz.map((p, i) => { if (!UPPER.includes(i)) return p; const x = p[0] - h[0], y = p[1] - h[1]; return [h[0] + x * c - y * s, h[1] + x * s + y * c]; });
}
// the arms' swing about the neck wider (k > 1)
function armsWide(Pz, k) { const n = Pz[NECK]; return Pz.map((p, i) => ([EB, HB, EF, HF].includes(i) ? [n[0] + (p[0] - n[0]) * k, n[1] + (p[1] - n[1]) * (1 + (k - 1) * 0.4)] : p)); }
// squashed (k < 1) or stretched (k > 1) up and down, the feet on the ground and the width the other way
function squash(Pz, k) { if (Math.abs(k - 1) < 1e-3) return Pz; const w = 1 / Math.sqrt(k); return Pz.map((p) => [p[0] * w, p[1] * k]); }
// the upper body of one over the legs of another (a throw or a catch on the run)
function upperOver(legs, top) { const dx = legs[HIP][0] - top[HIP][0], dy = legs[HIP][1] - top[HIP][1]; return legs.map((p, i) => (UPPER.includes(i) ? [top[i][0] + dx, top[i][1] + dy] : p)); }

// ---- stood about: never still (KB-60) ----
// The weight goes from leg to leg every few seconds (each their own pace): the hips carried across over the better part
// of a second, slow out and slow in, a little past and back (follow-through), the knees giving as it goes over the
// middle; the arms after the hips, an eighth of a second late (overlap), and now and then a new way of holding them as
// the weight goes over; now and then bent on the knees for a breather. The breath a slow lift in the shoulders.
const IDLE_ARMS = ['hang', 'hip1', 'hang', 'fold', 'behind', 'hips', 'hang'];
const idleSeg = (seed, i) => ({ w: (i % 2 ? -1 : 1) * (0.65 + 0.35 * hsh(seed * 5 + i * 3.1)), arms: IDLE_ARMS[Math.floor(hsh(i * 7 + seed * 31) * IDLE_ARMS.length)], knees: hsh(i * 11 + seed * 17) < 0.07, look: hsh(i * 13 + seed) < 0.12 ? -0.9 : 0, T: 0.6 + 0.35 * hsh(i + seed * 3) });
function idlePose(t, seed) {
  const L = 2.6 + 2.4 * hsh(seed), tt = t + hsh(seed + 3) * 40, j = (i) => hsh(i * 3.7 + seed) * 0.35 * L;
  let i = Math.floor(tt / L); if (tt < i * L + j(i)) i--;
  const a = idleSeg(seed, i - 1), b = idleSeg(seed, i), u = tt - (i * L + j(i));
  const q = clamp(u / b.T, 0, 1), e = ease(q), over = Math.sin(clamp((u - b.T * 0.75) / (b.T * 0.6), 0, 1) * Math.PI) * 0.12; // (past it and back)
  const w = a.w + (b.w - a.w) * (e + over), ua = ease((u - 0.12) / b.T), dip = Math.sin(q * Math.PI) * 0.45; // (the arms an eighth late)
  const breath = Math.sin((t + seed * 1.3) * 2 * Math.PI / (3.4 + hsh(seed + 9))) * 0.22;
  const kA = a.knees ? 1 : 0, kB = b.knees ? 1 : 0, kw = kA + (kB - kA) * ease((u - 0.05) / 0.7);
  const arms = mixA(ARMS[a.arms], ARMS[b.arms], ua);
  return standBody(w * (1 - kw * 0.85), { arms, toKnees: kw, breath, dip: dip + kw * 1.8, bend: kw * 0.55, look: a.look + (b.look - a.look) * ua - kw * 0.3, feet: [-2.2 - kw * 0.4 - 0.3 * hsh(seed + 1), 2.3 + kw * 0.3 + 0.3 * hsh(seed + 2)] });
}

// ---- the doings, each a pose at s seconds into it (o: what more it needs) ----
function doing(key, s, t, o) {
  switch (key) {
    case 'stand': case 'idle': case 'watch0': return idlePose(t, o.seed);
    case 'ready': case 'set': return crouch(MP.ready, Math.sin((t + o.seed) * 2 * Math.PI * 1.3) * 0.35); // (on the toes, a bob)
    case 'watch': return crouch(MP.watch, Math.sin((t + o.seed) * 2 * Math.PI * 0.8) * 0.25);
    case 'low': case 'swipe': return MP.low;
    case 'up': return MP.up;
    case 'target': return mixP(MP.watch, MP.chest, 0.75); // (at the bag for the throw: set, the hands out at the chest to it)
    case 'chest': return MP.chest;
    case 'show': return MP.show;
    case 'jump': { const u = clamp(s / 0.55, 0, 1); return mixP(MP.up, MP.tuck, Math.sin(u * Math.PI)); }
    case 'stretch': case 'lunge': case 'reach': return mixP(MP.ready, MP.stretch, ease(s / 0.3));
    case 'tag': return MP.tag;
    case 'stab': return mixP(MP.stretch, MP.low, 0.55 + 0.25 * Math.sin(Math.min(1, s / 0.3) * Math.PI)); // (down and out at one going by)
    case 'grab': { const u = clamp(s / 0.5, 0, 1); return mixP(MP.up, MP.tuck, Math.sin(u * Math.PI) * 0.5); }
    case 'dive': return s < 0.45 ? mixP(MP.dive, MP.chestDown, ease((s - 0.25) / 0.2)) : MP.chestDown;
    case 'getup': return mixP(MP.chestDown, MP.getup, ease(s / 0.5));
    case 'hook': return MP.hook;
    case 'down': case 'flat': return MP.flat;
    case 'slide': return MP.chestDown;
    case 'gone': return mixP(MP.lookUp, MP.hips, ease((s - 0.6) / 0.5));
    case 'head': return MP.head;
    case 'slump': return MP.slump;
    case 'arms': return MP.arms; case 'clap': return MP.clap; case 'pump': return MP.pump;
    case 'point': { // the throw: s from the start of the gather; let go at o.rel (0.45 s by default)
      const r = o.rel ?? 0.45, g = s - r;
      return g < -0.3 ? mixP(MP.gather, MP.cock, ease((s) / (r - 0.3))) : g < 0 ? mixP(MP.cock, MP.release, ease((g + 0.3) / 0.3) ** 1.6) : g < 0.12 ? mixP(MP.release, MP.through, ease(g / 0.12)) : mixP(MP.through, MP.stand, ease((g - 0.25) / 0.4)); }
    case 'kickcycle': case 'kick': { // a practice kick, round and round: back, through it, the leg on up, down and set
      const u = ((t * 0.55 + o.seed * 0.13) % 1 + 1) % 1;
      return u < 0.35 ? mixP(MP.stand, MP.kickBack, ease(u / 0.35)) : u < 0.45 ? mixP(MP.kickBack, MP.kickHit, ease((u - 0.35) / 0.1)) : u < 0.6 ? mixP(MP.kickHit, MP.kickThru, ease((u - 0.45) / 0.15)) : mixP(MP.kickThru, MP.stand, ease((u - 0.6) / 0.4)); }
    case 'wave': { // the base coach's arm round and round (the near arm), the other out: a windmill, never two drawings
      const a = (t * 1.7 + o.seed * 0.1) * 2 * Math.PI, n = MP.stand[NECK], Pz = MP.stand.map((p) => p.slice());
      Pz[EF] = [n[0] + Math.sin(a) * 3.4, n[1] - Math.cos(a) * 3.4]; Pz[HF] = [n[0] + Math.sin(a) * 6.8, n[1] - Math.cos(a) * 6.8]; Pz[EB] = [-3, -14]; Pz[HB] = [-5, -12]; return lean(Pz, Math.sin(a) * 0.08); }
    case 'hold2': return mixP(MP.stand, MP.up, 0.85);
    case 'shake': return mixP(MP.stand, MP.chest, 0.5 + 0.2 * Math.sin(t * 6 + o.seed)); // (a hand out down the line) // (the coach's both hands up: hold)
    case 'bounce': { // a celebration's jumps: down, up off the ground stretched, the knees up, down on them squashed
      const u = ((t * 1.5 + o.seed * 0.37) % 1 + 1) % 1, air = u > 0.3 && u < 0.8, h = air ? Math.sin(((u - 0.3) / 0.5) * Math.PI) * 4.5 : 0;
      const Pz = air ? mixP(MP.arms, MP.tuck, Math.sin(((u - 0.3) / 0.5) * Math.PI) * 0.6) : crouch(MP.arms, (u < 0.3 ? Math.sin((u / 0.3) * Math.PI) : Math.sin(((u - 0.8) / 0.2) * Math.PI)) * 2.2);
      return Pz.map((p) => [p[0], p[1] - h]); }
    default: return MP[key] ?? idlePose(t, o.seed);
  }
}
const ACTIONS = new Set(['point', 'jump', 'dive', 'stretch', 'lunge', 'reach', 'low', 'up', 'tag', 'hook', 'slide', 'stab', 'grab']);

// The body for one figure at this moment. m: { key, s (into it), prev (the key before), ps (into that at the change),
// t (seconds, for the idles), seed, ms (speed, m/s), ph (stride phase), acc (m/s² along their way: + speeding up),
// accH [the last half second of it, newest first, a 24th apart], next (a key coming within 0.3 s), tn (how soon),
// msNext (speed 0.25 s on), turn (0…1 through a turn, null if none) }. → pose (units), lift (units off the ground)
export function miniPose(m) {
  const o = { seed: m.seed ?? 0, rel: m.rel }, moving = (m.ms ?? 0) > 0.35;
  const loco = (k) => (k === 'run' || /^run|^step/.test(k));
  const keyNow = loco(m.key) && !moving ? 'stand' : m.key;
  // the doing, eased in from the one before over eight frames (the one before as it was at the change, carried on)
  const now = (k, s) => (loco(k) ? null : doing(k, s, m.t, o));
  let top = now(keyNow, m.s ?? 0);
  // (AN-43 over eight frames at least, longer when the body has further to go than it can go in eight: no joint faster
  // than a body moves it, no elbow or knee folding faster than it can)
  if (m.prev && m.prev !== keyNow) { const was = now(m.prev, (m.ps ?? 0) + (m.s ?? 0)), bl = was && top ? Math.max(MINI_BLEND, minBlend(was, top)) : MINI_BLEND; if ((m.s ?? 0) < bl) { if (was && top) top = mixP(was, top, ease((m.s ?? 0) / bl)); else if (was && !top) top = was; } }
  // the legs: the run by the ground covered (and the arms with it, wider than life), unless the doing holds them
  let Pz;
  if (moving) {
    const run = armsWide(runPoseM(Math.min(m.ms, 9), m.ph ?? 0), 1.35);
    Pz = top && ACTIONS.has(keyNow) ? upperOver(run, top) : top && !ACTIONS.has(keyNow) && (m.s ?? 0) < MINI_BLEND ? mixP(top, run, ease((m.s ?? 0) / MINI_BLEND)) : run;
  } else Pz = top ?? idlePose(m.t, o.seed);
  // into a stop from a run: the run's last stride eased into the standing (no snap): moving a moment ago
  if (!moving && (m.msWas ?? 0) > 0.6 && m.stopS != null && m.stopS < MINI_BLEND) Pz = mixP(armsWide(runPoseM(Math.min(m.msWas, 9), m.ph ?? 0), 1.35), Pz, ease(m.stopS / MINI_BLEND));
  // weight: the trunk leant into the push and sat back on the brakes, carried on past and settled after (a damped
  // spring driven by the acceleration: follow-through and overlap); a hard stop or a landing squashes them; the push
  // off stretches them; anticipation: down into the knees just before they set off or leap
  let tip = 0, dip = 0;
  (m.accH ?? []).forEach((a, i) => { const tau = i / 24, h = Math.exp(-tau * 6) * Math.cos(tau * 14); tip += a * h * 0.012; if (a < -3) dip += -a * Math.exp(-tau * 7) * Math.sin(Math.min(Math.PI, tau * 11)) * 0.02; });
  tip = clamp(tip, -0.45, 0.55); dip = clamp(dip, 0, 2.6);
  if (m.next && m.tn != null && ['jump', 'dive', 'point', 'stab', 'grab'].includes(m.next)) dip += Math.sin(clamp(1 - m.tn / 0.3, 0, 1) * Math.PI * 0.5) * (m.next === 'jump' ? 2.4 : 1.4);
  if (!moving && (m.msNext ?? 0) > 1.5) { const w = clamp((m.msNext - (m.ms ?? 0)) / 4, 0, 1); dip += 1.6 * w; tip -= 0.12 * w; } // (about to go: down and back a touch, then out)
  if (m.key === 'jump' && (m.s ?? 0) > 0.5 && (m.s ?? 0) < 0.8) dip += Math.sin(((m.s - 0.5) / 0.3) * Math.PI) * 2.4; // (down on landing)
  Pz = lean(crouch(Pz, dip), tip);
  let st = 1; if ((m.acc ?? 0) > 3 && (m.ms ?? 0) < 4) st = 1 + Math.min(0.12, (m.acc - 3) * 0.02); if (dip > 0.6) st = Math.min(st, 1 - dip * 0.03);
  Pz = squash(Pz, st);
  // AN-42 never still: a breath and a hand's drift under every doing, each on its own rate (a held doing was the same
  // frame over and over)
  { const t = m.t ?? m.s ?? 0, sd = m.seed ?? 0, b = Math.sin(t * 1.9 + sd * 1.3), d = Math.sin(t * 2.3 + sd * 2.1), q = Pz.map((p) => p.slice());
    for (const j of [HEAD, NECK]) q[j][1] += 0.22 * b; for (const j of [EB, EF]) q[j][1] += 0.12 * b; q[HB][0] += 0.2 * d; q[HF][0] -= 0.2 * Math.cos(t * 2.3 + sd * 2.1); /* (a quarter beat apart: one hand always moving) */ q[HB][1] += 0.1 * b; q[HF][1] += 0.1 * b; Pz = q; }
  // the leap's height
  const lift = m.key === 'grab' ? Math.sin(clamp(m.s / 0.45, 0, 1) * Math.PI) * 2.5 : m.key === 'jump' ? Math.sin(clamp((m.s - 0.08) / 0.45, 0, 1) * Math.PI) * (m.leap ?? 3.5) : 0;
  return { Pz, lift };
}

// Drawn: the far leg and arm a shade darker, the trunk two pixels wide, the head a block of the head's colour. k: pixels
// a unit; turn: 1 facing the way dir says, -1 the other, through 0 side to side (a turn through the front).
export function drawMini(scr, Pz, x, y, dir, look, k = 0.5, turn = 1, lift = 0) {
  const sx = dir * turn, X = (i) => Math.round(x + Pz[i][0] * k * sx), Y = (i) => Math.round(y + (Pz[i][1] - lift) * k), px = [];
  const line = (a, b, c, w = 1) => { let x0 = X(a), y0 = Y(a); const x1 = X(b), y1 = Y(b), dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sxs = x0 < x1 ? 1 : -1, sys = y0 < y1 ? 1 : -1; let er = dx + dy;
    for (let n = 0; n < 40; n++) { px.push([x0, y0, c]); if (w > 1) px.push([x0 + 1, y0, c]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sxs; } if (e2 <= dx) { er += dx; y0 += sys; } } };
  const legs = look.legs ?? look.suit, suit = look.suit;
  line(HIP, KB, legs); line(KB, FB, legs); line(NECK, EB, suit); line(EB, HB, look.hand ?? suit);
  line(HIP, NECK, suit, Math.abs(turn) > 0.35 ? 2 : 1);
  line(HIP, KF, legs); line(KF, FF, legs); line(NECK, EF, suit); line(EF, HF, look.hand ?? suit);
  const hx = X(HEAD), hy = Y(HEAD), hl = hx - (sx > 0 ? 0 : 1); px.push([hl, hy - 1, look.head], [hl + 1, hy - 1, look.head], [hl, hy, look.head], [hl + 1, hy, look.head]);
  // (a shadow on the grass under them, smaller as they leave it; the figure outlined dark as the old drawings were, so
  // a light kit reads on light grass)
  const fy = Math.round(y), sh = Math.max(1, 4 - Math.round(lift * k)); scr.tone(Math.round(x) - 1, fy + 1, sh, 1, 1);
  for (const [a, b, c] of px) if (c !== K) { scr.set(a - 1, b, K); scr.set(a + 1, b, K); scr.set(a, b - 1, K); }
  for (const [a, b, c] of px) scr.set(a, b, c);
}
