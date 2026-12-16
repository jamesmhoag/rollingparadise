// Animation by state (docs/ANIMATION.md, AN-1, AN-4, AN-6, AN-7, AN-26): one actor's moves as a run of states, each
// entered when something in the play says so (a time, or a distance: within so many pixels of a bag, of the ball, of a
// man), and each blended out of the pose the actor is actually in at that moment, whatever the last state left them in,
// never out of a stored one. Deterministic: the pose at any moment is worked out from the states alone, so a scrubbed
// or replayed shot looks the same.
//
// A track is [{ pose, at?, when?, blend?, windup?, settle?, plant?, vary? }, …] in order:
//   pose: a pose (11 joints), a pose's name, or a function of the seconds into the shot → a pose (a run: gait(v))
//   at: the seconds it begins; after: so long after the state before it began; or when: (s) => true once it should (a distance check: the trigger is found by stepping
//     the clock until it holds, so it lands on the frame it first does)
//   blend: seconds to come out of the pose they were in (eased); windup: a load before it, { secs, kind } from WINDUPS
//   (a crouch to jump, a lean back to stop, a draw back to strike); settle: how far past it the body carries and comes
//   back (0 … 0.3); plant: feet that are down when it starts stay where they are on the ground until it has blended
//   (needs x: the actor's position on the screen at a time, and scale: pixels a pose unit); vary: a seed, to take one of
//   the pose's variants (VARIANTS: at least three of every move that repeats)
import { mix, HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from './pix.js';
import { minBlend } from './animcheck.js';

const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const UPPER = [HEAD, NECK, EB, HB, EF, HF];
const shift = (P, idx, dx, dy) => { const o = P.map((p) => p.slice()); for (const i of idx) { o[i][0] += dx; o[i][1] += dy; } return o; };

// AN-6 the shared wind-ups: what a body does just before a move, so it reads as coming from somewhere. Each takes the
// pose it is loading out of and how far into the load (0 … 1) → the loaded pose.
export const WINDUPS = {
  crouch: (P, w) => { const o = shift(P, [HEAD, NECK, HIP, EB, HB, EF, HF], 0, 2.5 * w); o[KB][0] += 1.2 * w; o[KF][0] += 1.2 * w; return o; }, // (sinking to spring: a jump, a header, a leap)
  leanBack: (P, w) => shift(shift(P, UPPER, -2 * w, 0.5 * w), [HIP], -0.8 * w, 0), // (against a stop, or to lift one)
  drawBack: (P, w) => { const o = shift(P, UPPER, -1.2 * w, 0); o[FF][0] -= 3 * w; o[FF][1] -= 2 * w; o[KF][0] -= 1.5 * w; return o; }, // (the kicking leg drawn back to strike)
  dip: (P, w) => shift(P, [HEAD, NECK, HIP, EB, HB, EF, HF], 0.8 * w, 1.5 * w), // (a shoulder dropped before a cut or a dive)
  reachBack: (P, w) => { const o = P.map((p) => p.slice()); o[HB][0] -= 3 * w; o[HF][0] -= 3 * w; o[HB][1] += 1 * w; o[HF][1] += 1 * w; return o; }, // (the arms back to throw, to swing up)
};

// AN-7 a move's variants: the drawn pose, and two more made from it (a lower, wider one; a more upright one with the arms
// carried higher), so no move that repeats in a match looks the same each time
export const VARIANTS = (P) => [P, (() => { const o = shift(P, [HEAD, NECK, HIP, EB, HB, EF, HF], 0, 1); o[FB][0] -= 1; o[FF][0] += 1; o[KB][0] -= 0.5; o[KF][0] += 0.5; return o; })(), (() => { const o = shift(P, [HEAD, NECK], 0.6, -0.6); o[HB][1] -= 1.5; o[HF][1] -= 1.5; o[EB][1] -= 0.7; o[EF][1] -= 0.7; return o; })()];
const hashN = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const variant = (P, seed) => VARIANTS(P)[Math.floor(hashN(seed) * 3)];

// when a state begins: its at, or the first moment its trigger holds (looked for in steps of a 60th, from the one before)
function starts(track, from = 0, until = 30) {
  const t = []; let prev = from;
  for (const st of track) {
    if (st.at != null) t.push(Math.max(prev, st.at));
    else if (st.after != null) t.push(prev + st.after); // (so long after the state before it began)
    else if (st.when) { let s = prev; while (s < until && !st.when(s)) s += 1 / 60; t.push(s); }
    else t.push(prev);
    prev = t.at(-1);
  }
  return t;
}

// the pose a state shows on its own at s (its variant, if it has one)
function own(st, s, F) {
  const p = typeof st.pose === 'string' ? F[st.pose] : typeof st.pose === 'function' ? st.pose(s) : st.pose;
  const P = typeof p === 'string' ? F[p] : p;
  return st.vary != null ? variant(P, st.vary) : P;
}

// AN-1 the pose of a track at s: the state it is in, blended out of whatever the body was actually doing when that
// state began (the state before it at that moment, itself blended: so a move broken off part-way is left from part-way)
export function poseOf(track, s, F, o = {}) {
  const T = o.times || starts(track), at = (i, t) => {
    const st = track[i], P = own(st, t, F), d = t - T[i];
    if (i === 0) return P;
    const before = at(i - 1, T[i]); // (where the body was when this began: never a stored pose)
    // (AN-43 never rushed: the blend no shorter than a body needs to get there, every joint within its speed (animcheck.js
    // minBlend), as long as the time before the next state allows)
    const room = i + 1 < track.length ? Math.max(0.05, T[i + 1] - T[i]) : Infinity, b = Math.min(Math.max(st.blend ?? 0.18, minBlend(before, P)), Math.max(st.blend ?? 0.18, room));
    let out = d >= b ? P : mix(before, P, ease(clamp(d / b, 0, 1)));
    let landing = null;
    // (impact.js: a state that takes the body from up off the ground down onto it (the hips from above 7 units to under 5)
    // lands it: marked with how long since it hit and how hard, for the drawer's squash, rebound and dust)
    if (st.land !== false && P[HIP][1] > -5 && before[HIP][1] < -7) { const hit = b * 0.65, v = clamp(((P[HIP][1] - before[HIP][1]) * 0.095) / Math.max(0.08, hit) * 1.3, 2, 9); if (d >= hit) landing = { t: d - hit, v }; }
    if (st.settle && d >= b) { const k = (d - b) / 0.25; if (k < 1) out = mix(P, mix(before, P, 1 + st.settle), Math.sin(Math.PI * k) * (1 - k)); } // (AN-6 carried past it, and back)
    // AN-4 a foot down when it began stays where it was on the ground until this state has it lifted
    if (st.plant && o.x && d < b) for (const f of [FB, FF]) if (before[f][1] > -0.8 && P[f][1] > -0.8) { const ground = o.x(T[i]) + before[f][0] * (o.dir ?? 1) * o.scale; out[f] = [(ground - o.x(t)) / ((o.dir ?? 1) * o.scale), Math.max(out[f][1], -0.2)]; }
    if (landing) { const o2 = out.slice(); for (const k of Object.keys(out)) if (isNaN(k)) o2[k] = out[k]; o2.land = landing; out = o2; } // (its marks kept: the rig pose, a mix's pair)
    return out;
  };
  let i = 0; while (i < track.length - 1 && T[i + 1] <= s) i++;
  // AN-6 the wind-up of the next state, if it is close: a load out of this one, just before it begins
  const P = at(i, s), nx = track[i + 1];
  if (nx?.windup && s >= T[i + 1] - nx.windup.secs) { const w = ease(clamp((s - (T[i + 1] - nx.windup.secs)) / nx.windup.secs, 0, 1)); return (WINDUPS[nx.windup.kind] || WINDUPS.crouch)(P, w); }
  return P;
}
export const startsOf = starts;

// AN-26 out of a sprint into a dive: the last stride pushed off one foot, the body laid out flat with the arms reaching,
// down on the chest and forearms sliding, then up a knee at a time. Poses in the close-ups' format, facing right.
export const DIVE = {
  launch: [[7, -14], [5, -12], [0, -7], [8, -11], [11, -12], [8, -10], [11, -10], [-3, -5], [-6, -2], [3, -4], [5, 0]],
  flight: [[11, -9], [8, -9], [0, -8], [11, -11], [15, -11], [11, -10], [15, -10], [-4, -8], [-8, -8], [-4, -9], [-8, -9]],
  chest: [[10, -4], [7, -4], [0, -4], [10, -3], [13, -2], [9, -3], [12, -2], [-4, -3], [-8, -2], [-4, -2], [-8, -1]],
};
