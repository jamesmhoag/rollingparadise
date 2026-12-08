// Moves on the sport rig (js/ui/moves.js) and Kickball's own (js/ui/kbmoves.js): docs/ANIMATION.md, "Kickball: the roll".
// Every delivery at every speed, by either hand: the planted feet held on their prints, nothing under the ground, every
// joint in its range, nothing faster than a body moves; the roll let go low and on through to the target.
import { rollMove, kickMove, KICK_START, KICK_AT, catchUpper } from '../js/ui/kbmoves.js';
import { gaitRun } from '../js/ui/sportbody.js';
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
// MV-7 … MV-10 the kick, by kind and foot, met low and met on a bounce
for (const foot of ['R', 'L']) for (const kind of ['air', 'line', 'low', 'push']) for (const h of [1.4, 4]) {
  const tc = 2, m = kickMove(tc, kind, h, foot), name = `the ${kind} kick, ${foot === 'R' ? 'right' : 'left'}-footed, met ${(h / M).toFixed(2)} m up`, sup = foot === 'R' ? 'L' : 'R';
  let slip = 0, under = 0, range = [], fast = 0, prev = null;
  for (let t = tc - KICK_START; t <= tc + 0.6 + 1e-9; t += 1 / 120) {
    const P = m(t).rig, J = fk(P, body).joints;
    for (const s of ['L', 'R']) { if (P.downs[s]) { const pv = pivotOf(body, J, s); slip = Math.max(slip, Math.abs(pv.at[0] - (P.downs[s][0] + pv.fromHeel)), Math.abs(pv.at[1] - P.downs[s][1])); } under = Math.min(under, lowOf(P, body, s)); }
    for (const c of check(P)) range.push(`${c.joint}.${c.what}`);
    // (the trunk and head as a body moves; the kicking foot no faster than a kick's: 13.6 ± 1.7 m/s at contact in youth
    // players, about 20 in adults: 22 at the most)
    if (prev) for (const [j, lim] of [['pelvis', 6], ['head', 6], [`ankle${foot}`, 22]]) { const v = Math.hypot(J[j][0] - prev[j][0], J[j][1] - prev[j][1], J[j][2] - prev[j][2]) * 120 / M; if (v > lim) fast = Math.max(fast, v); }
    prev = J;
  }
  ok(slip < 0.1 && under > -0.05, `MV-7 ${name}: the planted feet held (${slip.toFixed(3)}), nothing under the ground (${(-under).toFixed(2)})`);
  ok(!range.length, `MV-7 ${name}: every joint in its range (${[...new Set(range)].join(', ')})`);
  ok(!fast, `MV-8 ${name}: no faster than a kick (${fast.toFixed(1)} m/s)`);
  // (the contact: the foot's top behind the ball's middle where it was aimed; the support foot down beside the ball,
  // its heel 5–20 cm behind the ball's middle and 10–30 cm to the side (Hay's 5–10 cm behind, 5–28 cm beside, from the
  // foot's middle))
  const C = m(tc).rig, JC = fk(C, body).joints, sg = foot === 'R' ? 1 : -1, r = 0.11 * M, aim = [KICK_AT[0] - r - 0.06 * M, Math.max(r, h) + 0.05 * M, KICK_AT[1] * sg];
  const miss = Math.hypot(JC[`ball${foot}`][0] - aim[0], JC[`ball${foot}`][1] - aim[1], JC[`ball${foot}`][2] - aim[2]) / M, ps = C.downs[sup];
  ok(miss < 0.06, `MV-9 ${name}: the foot on the ball at contact (${(miss * 100).toFixed(1)} cm off)`);
  ok(ps && KICK_AT[0] - ps[0] > 0.05 * M && KICK_AT[0] - ps[0] < 0.2 * M && Math.abs(KICK_AT[1] * sg - ps[2]) > 0.1 * M && Math.abs(KICK_AT[1] * sg - ps[2]) < 0.3 * M, `MV-9 ${name}: the support foot planted beside the ball`);
  // (on through: a kick in the air near chest height, a liner past the hip, one kept down about hip height, a bunt low)
  const T = fk(m(tc + 0.22).rig, body).joints, rise = (T[`ankle${foot}`][1] - T.pelvis[1]) / M;
  const want = { air: [0, 0.7], line: [-0.15, 0.5], low: [-0.35, 0.25], push: [-1, -0.45] }[kind];
  ok(rise > want[0] && rise < want[1], `MV-10 ${name}: the follow-through's height (the foot ${rise.toFixed(2)} m against the hips)`);
}
// MV-11 the catch on the run: a run pulled up (the gaits, stopping at the catch), the arms catching over it. When the
// ball arrives the hands are together where it is taken: over the head for one dropping from high, at the chest for
// one flatter, at the belly for one sinking low; then it is pulled in to the chest, and the run's feet stay its own
{ const pxm = 40.765, run = gaitRun((t) => (t < 0.6 ? 180 : t < 1 ? 180 * (1 - (t - 0.6) / 0.4) : 0), { pxm, pxu: 3.1 }), at = 1.05;
  for (const [h, where] of [[1, 'over the head'], [0.65, 'at the chest'], [0.1, 'at the belly']]) {
    const m = catchUpper(run, at, h), J = fk(m(at).rig, body).joints, R = fk(run(at).rig, body).joints, gap = Math.hypot(...[0, 1, 2].map((i) => J.knucklesL[i] - J.knucklesR[i])) / M;
    const hy = (J.knucklesL[1] + J.knucklesR[1]) / 2, ok1 = where === 'over the head' ? hy > J.crown[1] : where === 'at the chest' ? hy > J.pelvis[1] && hy < J.crown[1] : hy < J.notch[1] && hy > J.pelvis[1] - 0.15 * M;
    const T = fk(m(at + 0.35).rig, body).joints, tuck = Math.hypot(...[0, 1, 2].map((i) => (T.knucklesL[i] + T.knucklesR[i]) / 2 - T.notch[i])) / M;
    const feet = ['ankleL', 'ankleR'].every((a) => Math.hypot(...[0, 1, 2].map((i) => J[a][i] - R[a][i])) < 1e-6);
    ok(ok1 && gap < 0.3 && tuck < 0.4 && feet, `MV-11 a catch ${where}: the hands together there as it arrives (${gap.toFixed(2)} m apart), pulled in to the chest after (${tuck.toFixed(2)} m from it), the run's feet its own`); } }
if (failed) { console.log(`${failed} move check(s) failed`); process.exit(1); }
console.log('ok, the moves: their curves; the roll by every delivery, pace and hand; the kick by kind, foot and height (held feet, ranges, speeds, contact, follow-through); the catch on the run');
