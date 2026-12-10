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
// - stood about, never still: breathing, the weight from foot to foot, the hands to the hips, the arms folded, bent on
//   the knees, each their own way and pace;
// - a throw as a throw: the gather, the arm back, let go, over and through; a catch reached for before it comes.
import { runPoseM } from './runcycle.js';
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

// ---- stood about: never still ----
const IDLES = ['stand', 'hips', 'stand', 'fold', 'stand', 'knees', 'lookUp'];
function idlePose(t, seed) {
  const L = 1.8 + 1.6 * hsh(seed), f = (t + hsh(seed + 3) * 9) / L, i = Math.floor(f), u = f - i, at = (j) => MP[IDLES[Math.floor(hsh(j * 7 + seed * 31) * IDLES.length)]];
  let Pz = mixP(at(i - 1), at(i), ease(u / 0.3)); // (the next way of standing eased in over its first third)
  // (the weight from foot to foot, the hips over the one that has it; the breath in the shoulders)
  const sw = Math.sin((t + seed) * (0.9 + 0.5 * hsh(seed + 5)) * Math.PI), br = Math.sin((t + seed * 0.7) * 2.2);
  Pz = Pz.map((p, i) => (i === FB || i === FF ? p : i === KB || i === KF ? [p[0] + sw * 0.35, p[1]] : [p[0] + sw * 0.7, p[1] + (i === HEAD || i === NECK || i === EB || i === EF ? br * 0.25 : 0)]));
  return Pz;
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
  if (m.prev && m.prev !== keyNow && (m.s ?? 0) < MINI_BLEND) { const was = now(m.prev, (m.ps ?? 0) + (m.s ?? 0)); if (was && top) top = mixP(was, top, ease((m.s ?? 0) / MINI_BLEND)); else if (was && !top) top = was; }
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
