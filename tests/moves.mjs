// Moves on the sport rig (js/ui/moves.js) and Kickball's own (js/ui/kbmoves.js): docs/ANIMATION.md, "Kickball: the roll".
// Every delivery at every speed, by either hand: the planted feet held on their prints, nothing under the ground, every
// joint in its range, nothing faster than a body moves; the roll let go low and on through to the target.
import { rollMove } from '../js/ui/kbmoves.js';
import { fk, check, bodyOf } from '../js/ui/body.js';
import { pivotOf, lowOf } from '../js/ui/bodyanim.js';
import { track } from '../js/ui/moves.js';

let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL ${m}`); } };
const body = bodyOf('kickball'), M = 23 / 1.8, BALL = [12.8 / 1.5, 12.8 / 1.15, 12.8 / 0.86];

// MV-1 the eased curve never goes past a key's value between keys, and rests where it turns
{ const f = track([0, 1, 2, 3], [0, 10, 4, 4]); let over = 0; for (let x = 0; x <= 3; x += 0.01) { const v = f(x); if (v > 10 + 1e-9 || v < -1e-9) over++; if (x > 2 && Math.abs(v - 4) > 1e-9) over++; }
  ok(!over && Math.abs(f(1) - 10) < 1e-9 && Math.abs(f(1.001) - f(0.999)) < 1e-3, 'MV-1 a move\'s curves pass through their keys and never past them'); }

// MV-2 … MV-6 the roll
for (const hand of ['R', 'L']) for (const del of [0, 1, 2]) for (const k of [0, 0.5, 1]) {
  const A = [1.1, 0.9, 0.72][Math.round(k * 2)], w = 2, m = rollMove(w, A, k, del, hand), name = `the ${['roll', 'spin', 'bounce'][del]} at ${['slow', 'moderate', 'fast'][Math.round(k * 2)]} pace, ${hand === 'R' ? 'right' : 'left'}-handed`;
  let slip = 0, under = 0, range = [], fast = 0, prev = null; const front = hand === 'R' ? 'L' : 'R', arm = hand;
  for (let t = w - A; t <= w + 0.9 + 1e-9; t += 1 / 120) {
    const P = m(t).rig, J = fk(P, body).joints;
    for (const s of ['L', 'R']) { if (P.downs[s]) { const pv = pivotOf(body, J, s); slip = Math.max(slip, Math.abs(pv.at[0] - (P.downs[s][0] + pv.fromHeel)), Math.abs(pv.at[1] - P.downs[s][1])); } under = Math.min(under, lowOf(P, body, s)); }
    for (const c of check(P)) range.push(`${c.joint}.${c.what}`);
    // (the trunk and the head no faster than 6 m/s, a swinging foot 16; the rolling hand no faster than its ball (the
    // game's: 12.8 m to the plate in 1.5, 1.15 and 0.86 s at the three paces, quicker off the hand than on average))
    if (prev) for (const [j, lim] of [['pelvis', 6], ['head', 6], [`ankle${front}`, 16], [`wrist${arm}`, BALL[Math.round(k * 2)] * 1.3]]) { const v = Math.hypot(J[j][0] - prev[j][0], J[j][1] - prev[j][1], J[j][2] - prev[j][2]) * 120 / M; if (v > lim) fast = Math.max(fast, v); }
    prev = J;
  }
  ok(slip < 0.1 && under > -0.05, `MV-2 ${name}: the planted feet held on their prints (${slip.toFixed(3)} units), nothing under the ground (${(-under).toFixed(2)})`);
  ok(!range.length, `MV-3 ${name}: every joint in its range (${[...new Set(range)].join(', ')})`);
  ok(!fast, `MV-4 ${name}: nothing faster than a body moves (${fast.toFixed(1)} m/s)`);
  // (let go low: the hand a hand off the ground for a roll, under the hip for the spin and the bounce; in front of the
  // back foot; and on up to the target after it: above the shoulder)
  const R = m(w).rig, JR = fk(R, body).joints, hy = JR[`knuckles${arm}`][1] / M, hip = JR.pelvis[1] / M; // (the knuckles: the ball leaves the fingers)
  const T = m(w + 0.22 + 0.12 * (1 - k)).rig, JT = fk(T, body).joints; // (at the follow-through's end: later for a softer roll)
  ok(del === 0 ? hy < 0.3 : hy < hip, `MV-5 ${name}: let go low (the hand ${hy.toFixed(2)} m up, the hips ${hip.toFixed(2)})`);
  // (the spin's finish is across the body: the hand over to the other side of the middle, about shoulder height)
  if (del === 1) { const across = (JT[`wrist${arm}`][2] - JT.notch[2]) * (arm === 'R' ? 1 : -1); ok(across < 0 && JT[`wrist${arm}`][1] > JT.pelvis[1], `MV-5 ${name}: on through across the body (the hand ${(-across / M).toFixed(2)} m over the middle)`); }
  else ok(JT[`wrist${arm}`][1] > JT[`shoulder${arm}`][1], `MV-5 ${name}: on through, the hand up past the shoulder at the target`);
  // (the roller comes up the strip: a step or two and the stride, from 1–2 m behind the rubber)
  const go = (m(w).rig.root.x - m(w - A).rig.root.x) / M; ok(go > 0.9 && go < 3.5, `MV-6 ${name}: up the strip ${go.toFixed(2)} m to the release`);
}
if (failed) { console.log(`${failed} move check(s) failed`); process.exit(1); }
console.log('ok, the moves: their curves, and the roll by every delivery, pace and hand (held feet, ranges, speeds, the release and the finish)');
