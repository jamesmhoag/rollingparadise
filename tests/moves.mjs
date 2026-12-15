// Moves on the sport rig (js/ui/moves.js) and Kickball's own (js/ui/kbmoves.js): docs/ANIMATION.md, "Kickball: the roll".
// Every delivery at every speed, by either hand: the planted feet held on their prints, nothing under the ground, every
// joint in its range, nothing faster than a body moves; the roll let go low and on through to the target.
import { rollMove, kickMove, KICK_START, KICK_AT, catchUpper, groundPose, throwMove, THROW_START, catcherPose, divePose, upPose, UPS, upSecs, reachPose } from '../js/ui/kbmoves.js';
import { gaitRun } from '../js/ui/sportbody.js';
import { fk, check, bodyOf } from '../js/ui/body.js';
import { pivotOf, lowOf, sited } from '../js/ui/bodyanim.js';
import { track } from '../js/ui/moves.js';
import { gaitSet, warmGaits } from '../js/ui/gaits.js';
import { runIdle, idleTask, idlePending } from '../js/ui/spare.js';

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
// MV-12 the plays on the dirt: every joint in range, set down on the ground and nothing under it; the hook slide sat on
// the backside with the lead leg out along the dirt (its heel down, the knee nearly straight); the head-first slide laid
// out low with the hands out ahead of the head (the head up off the dirt, eyes on the bag); the runner flat on their back; the stretch at first with both feet down,
// the glove leg's knee well bent and the hands out past it
{ const at = (n) => { const P = sited(groundPose(n), body); return { P, J: fk(P, body).joints }; }, y = (J, j) => J[j][1] / M;
  for (const n of ['headfirst', 'hook', 'flat', 'stretch']) { const { P, J } = at(n), low = Math.min(...Object.values(J).map((v) => v[1])) / M;
    ok(!check(P).length && low > -0.02 && low < 0.03, `MV-12 ${n}: in range (${check(P).map((c) => c.joint).join(',') || 'all'}), set on the ground (lowest ${low.toFixed(2)} m)`); }
  { const { P, J } = at('hook'); ok(y(J, 'pelvis') < 0.2 && y(J, 'heelL') < 0.05 && P.kneeL.flex < 15 && J.ankleL[0] - J.pelvis[0] > 0.6 * M, `MV-12 the hook: sat down (hips ${y(J, 'pelvis').toFixed(2)} m up), the lead leg out to the bag along the dirt`); }
  { const { J } = at('headfirst'); ok(y(J, 'pelvis') < 0.25 && y(J, 'crown') < 0.6 && J.knucklesL[0] > J.crown[0] && J.knucklesR[0] > J.crown[0], `MV-12 the head-first slide: laid out low (hips ${y(J, 'pelvis').toFixed(2)} m, head ${y(J, 'crown').toFixed(2)} m), the hands out ahead`); }
  { const { J } = at('flat'); ok(y(J, 'notch') < 0.3 && y(J, 'pelvis') < 0.25, `MV-12 flat on their back (chest ${y(J, 'notch').toFixed(2)} m)`); }
  { const { P, J } = at('stretch'); ok(['heelL', 'toeR'].every((j) => y(J, j) < 0.05) && P.kneeL.flex > 60 && J.knucklesL[0] > J.kneeL[0], `MV-12 the stretch: both feet down, the glove leg lunged (${P.kneeL.flex.toFixed(0)}°), the hands out past the knee`); } }
// MV-13 … MV-14 the throw, a flip to a heave, by either hand: the planted feet held, nothing under the ground, every joint
// in range, the throwing hand no faster than a thrown ball's 20 m/s (a kickball, not a baseball's 35); the glove arm out
// at the target as the front foot lands with the throwing hand up behind the head; let go ahead of and above the
// throwing shoulder; through across the body to below the hips on the glove side
for (const hand of ['R', 'L']) for (const len of [0, 0.5, 1]) {
  const tr = 2, m = throwMove(tr, len, hand), sg = hand === 'R' ? 1 : -1, G = hand === 'R' ? 'L' : 'R', name = `the throw ${['a flip', 'across the infield', 'a heave'][len * 2]}, ${hand === 'R' ? 'right' : 'left'}-handed`;
  let slip = 0, under = 0, range = [], fast = 0, prev = null;
  for (let t = tr - THROW_START; t <= tr + 0.6 + 1e-9; t += 1 / 120) {
    const P = m(t).rig, J = fk(P, body).joints;
    for (const s of ['L', 'R']) { if (P.downs[s]) { const pv = pivotOf(body, J, s), d = P.dirs?.[s] ?? [1, 0]; slip = Math.max(slip, Math.hypot(pv.at[0] - (P.downs[s][0] + pv.fromHeel * d[0]), pv.at[2] - (P.downs[s][2] + pv.fromHeel * d[1])), Math.abs(pv.at[1] - P.downs[s][1])); } under = Math.min(under, lowOf(P, body, s)); }
    for (const c of check(P)) range.push(`${c.joint}.${c.what}`);
    const k = J[`knuckles${hand}`]; if (prev) fast = Math.max(fast, Math.hypot(k[0] - prev[0], k[1] - prev[1], k[2] - prev[2]) * 120 / M); prev = k.slice();
  }
  // (the feet turn with the hips, pivoting on their balls, so a planted foot is held at its ball's spot whichever way it
  // points: measured across the ground as well as along it)
  ok(slip < 0.1 && under > -0.05, `MV-13 ${name}: the planted feet held (${slip.toFixed(3)}), nothing under the ground (${(-under).toFixed(2)})`);
  ok(!range.length, `MV-13 ${name}: every joint in its range (${[...new Set(range)].join(', ')})`);
  ok(fast < 20, `MV-13 ${name}: the hand no faster than a throw (${fast.toFixed(1)} m/s)`);
  const at = (t) => fk(m(t).rig, body).joints, C = at(tr - 0.12 * (0.75 + 0.35 * len)), R = at(tr), F = at(tr + 0.16 * (0.75 + 0.35 * len));
  const cocked = C[`knuckles${hand}`][1] > C[`shoulder${hand}`][1] && C[`knuckles${hand}`][0] < C[`shoulder${hand}`][0] && C[`knuckles${G}`][0] - C[`shoulder${G}`][0] > 0.3 * M;
  const let_ = R[`knuckles${hand}`][0] - R[`shoulder${hand}`][0] > 0.2 * M && R[`knuckles${hand}`][1] > R[`shoulder${hand}`][1];
  const across = F[`knuckles${hand}`][1] < F.pelvis[1] && (F[`knuckles${hand}`][2] - F.pelvis[2]) * sg < 0;
  ok(cocked && let_ && across, `MV-14 ${name}: cocked (the hand up behind, the glove out at the target: ${cocked}), let go ahead and high (${let_}), through across the body (${across})`);
}
// MV-15 the catcher: in the crouch and down on the ball, every joint in range and both feet flat on the dirt (heel and
// toe within 1.5 cm of it); the crouch with the hips about knee height (0.35–0.5 m) and both hands out ahead of the knees
// at their height; the scoop with both hands down on the dirt (within 10 cm) ahead of the feet
for (const n of ['crouch', 'scoop']) {
  const P = sited(catcherPose(n), body), J = fk(P, body).joints, y = (j) => J[j][1] / M;
  const flat = ['L', 'R'].every((s) => Math.abs(y(`heel${s}`)) < 0.015 && Math.abs(y(`toe${s}`)) < 0.015), hips = y('pelvis') > 0.35 && y('pelvis') < 0.5;
  const hands = n === 'crouch' ? ['L', 'R'].every((s) => J[`knuckles${s}`][0] > J[`knee${s}`][0] && Math.abs(y(`knuckles${s}`) - y(`knee${s}`)) < 0.15) : ['L', 'R'].every((s) => y(`knuckles${s}`) < 0.1 && J[`knuckles${s}`][0] > J[`toe${s}`][0]);
  ok(!check(P).length && flat && hips && hands, `MV-15 the catcher's ${n}: in range (${check(P).map((c) => c.joint).join(',') || 'all'}), feet flat (${flat}), hips ${y('pelvis').toFixed(2)} m, the hands where they go (${hands})`);
}
// MV-16 the diving catch: every joint in range; the launch on the push foot's toes (on the ground, the other foot well
// off it) with the hands out ahead of and above the head; laid out in the air, the trunk within 20° of level and the
// hands together out past the head; down on the chest (under 0.3 m) with the ball held up off the dirt (the hands over
// 0.2 m) and together
{ const at = (n) => { const P = sited(divePose(n), body); return { P, J: fk(P, body).joints }; }, gap = (J) => Math.hypot(...[0, 1, 2].map((i) => J.knucklesL[i] - J.knucklesR[i])) / M;
  { const { P, J } = at('launch'), toe = Math.min(J.toeR[1], J.ballR[1]) / M, other = Math.min(J.toeL[1], J.heelL[1]) / M;
    ok(!check(P).length && Math.abs(toe) < 0.02 && other > 0.15 && J.knucklesL[0] > J.crown[0] && J.knucklesL[1] > J.crown[1] - 0.3 * M, `MV-16 the dive's launch: on the push foot's toes (${toe.toFixed(2)} m), the other off (${other.toFixed(2)} m), reaching out ahead`); }
  { const { P, J } = at('flight'), lean = Math.atan2(J.notch[1] - J.pelvis[1], J.notch[0] - J.pelvis[0]) * 180 / Math.PI;
    ok(!check(P).length && Math.abs(lean) < 20 && gap(J) < 0.3 && J.knucklesL[0] > J.crown[0], `MV-16 laid out: the trunk ${lean.toFixed(0)}° off level, the hands together (${gap(J).toFixed(2)} m) past the head`); }
  { const { P, J } = at('chest'), hy = Math.min(J.knucklesL[1], J.knucklesR[1]) / M;
    ok(!check(P).length && J.notch[1] / M < 0.3 && hy > 0.2 && gap(J) < 0.3, `MV-16 down on the chest (${(J.notch[1] / M).toFixed(2)} m), the ball held up (${hy.toFixed(2)} m) in both hands (${gap(J).toFixed(2)} m apart)`); } }
// MV-18 down and up (AN-12): every way up starts from the pose it was down in and ends standing, each step in the
// body's ranges and set down on the dirt; on hands and knees the knees and hands down under hips and shoulders; the
// kneel on the back knee with the front foot flat; the pop-up risen over the tucked foot; the hips over the same spot all
// the way (no positional pop: under 0.3 m off it)
{ const at = (n) => { const P = sited(upPose(n), body); return { P, J: fk(P, body).joints }; }, mm = (v) => v / M;
  for (const [kind, keys] of Object.entries(UPS)) { const all = keys.map(([n]) => at(n)), drift = Math.max(...all.map(({ J }) => Math.hypot(mm(J.pelvis[0]), mm(J.pelvis[2]))));
    ok(all.every(({ P }) => !check(P).length) && mm(all.at(-1).J.notch[1]) > 1.3 && drift < 0.3 && upSecs(kind) > 0.4, `MV-18 up off the dirt (${kind}): in range, ends standing, the hips ${drift.toFixed(2)} m off their spot`); }
  { const { J } = at('push'); ok(Math.max(mm(J.kneeL[1]), mm(J.kneeR[1])) < 0.1 && Math.max(mm(J.knucklesL[1]), mm(J.knucklesR[1])) < 0.1, `MV-18 hands and knees: the knees (${mm(J.kneeL[1]).toFixed(2)} m) and hands down`); }
  { const { J } = at('kneel'); ok(mm(J.kneeR[1]) < 0.1 && Math.abs(mm(J.heelL[1]) - mm(J.toeL[1])) < 0.05 && mm(J.kneeL[1]) > 0.4, `MV-18 the kneel: the back knee down (${mm(J.kneeR[1]).toFixed(2)} m), the front foot flat`); }
  { const { J } = at('pop'); ok(Math.abs(mm(J.ankleR[0] - J.pelvis[0])) < 0.25 && mm(J.pelvis[1]) > 0.6, `MV-18 the pop-up: up over the tucked foot (${mm(J.ankleR[0] - J.pelvis[0]).toFixed(2)} m from under the hips)`); } }
// MV-19 the catch at any angle (FS-3): for a ball anywhere a fielder can reach standing (ahead of them, from the dirt to
// over the head, out to either side a long step away) the glove is at it (within a ball's width and a bit), in the
// body's ranges, the feet on the dirt (not under it by more than a few centimetres)
{ let worst = 0, bad = 0, sunk = 0;
  for (const a of [0.2, 0.5, 0.8]) for (const u of [0, 0.4, 0.8, 1.2, 1.6]) for (const r of [-1, -0.5, 0, 0.5, 1]) { const P = reachPose([a, u, r], 'L'), J = fk(P, body).joints, g = J.knucklesL;
    worst = Math.max(worst, Math.hypot(g[0] / M - a, g[1] / M - u, g[2] / M - r)); if (check(P).length) bad++; if (Math.min(J.heelL[1], J.toeL[1], J.heelR[1], J.toeR[1]) / M < -0.11) sunk++; }
  ok(worst < 0.4 && !bad && !sunk, `MV-19 the glove to the ball wherever it is in reach (the furthest off ${worst.toFixed(2)} m; ${bad} out of range, ${sunk} feet in the dirt)`); }
// MV-17 the gaits made ahead in the TV's spare time (idle.js, gaits.js warmGaits): in slices of a few milliseconds, none
// over 60 ms (the whole was about 800 at once at the first runner), and the same gaits as made at once
{ const A = gaitSet(bodyOf('packing')), body2 = bodyOf('packing'), now = () => performance.now(); let worst = 0, n = 0; // (timing: printed, not a check)
  idleTask('test-gaits', (ms) => warmGaits(body2, ms));
  while (idlePending() && n < 5000) { const t0 = now(); runIdle(2); worst = Math.max(worst, now() - t0); n++; }
  const B = gaitSet(body2); let diff = 0;
  for (const g of ['walk', 'jog', 'run', 'sprint']) for (let t = 0; t < 1; t += 0.13) { const a = fk(A[g].at(t), body2).joints, b = fk(B[g].at(t), body2).joints; for (const j of Object.keys(a)) diff = Math.max(diff, Math.hypot(a[j][0] - b[j][0], a[j][1] - b[j][1], a[j][2] - b[j][2])); }
  // (how long a slice takes is the machine's: printed, not checked; that the work is sliced, and comes out the same, is)
  ok(!idlePending() && n > 4 && diff < 1e-9, `MV-17 the gaits made ahead a slice at a time (${n} slices; the longest ${worst.toFixed(0)} ms here, not a check), the same as made at once (${diff.toExponential(1)})`); }
// MV-18 the kicker waiting and the kick, as one: in the stance from the start of the beat (rocking from foot to foot,
// never stood still), into the step and the kick with no frame that jumps; the tension arc at the cock (the chest
// turned against the hips by 20° or more, the trunk leant away from the kicking leg); the roller the same, waiting
// on the strip with the ball in the hand; a move ready in its first frame (worked out only around the moment asked for)
for (const foot of ['R', 'L']) { const sg = foot === 'R' ? 1 : -1, tc = 4, t0 = performance.now(), m = kickMove(tc, 'line', 1.4, foot, 1.07); m(0.02); const first = performance.now() - t0; // (timing: printed, not a check)
  let jump = 0, prev = null, lo = Infinity, hi = -Infinity;
  for (let t = 0.02; t <= tc + 0.1; t += 1 / 24) { const J = fk(m(t).rig, body).joints; if (prev) for (const j of ['head', 'pelvis', 'knucklesL', 'knucklesR', 'ankleL', 'ankleR']) if (t < tc - 0.5) jump = Math.max(jump, Math.hypot(J[j][0] - prev[j][0], J[j][1] - prev[j][1], J[j][2] - prev[j][2]) * 24 / M); prev = J; if (t < tc - 1) { lo = Math.min(lo, J.pelvis[2]); hi = Math.max(hi, J.pelvis[2]); } }
  const C = m(tc - 0.065 * 1.07).rig, twist = (C.chest.twist + C.lumbar.twist) * sg, side = (C.chest.side + C.lumbar.side) * sg;
  ok(jump < 4 && (hi - lo) / M > 0.03, `MV-18 the ${foot === 'R' ? 'right' : 'left'}-footed kicker: in the stance and rocking (${((hi - lo) * 100 / M).toFixed(1)} cm), into the step with nothing jumping (the fastest part up to the plant ${jump.toFixed(1)} m/s)`);
  ok(twist >= 20 && side <= -10, `MV-18 the tension arc at the cock: the chest turned ${twist.toFixed(0)}° against the hips, leant ${(-side).toFixed(0)}° away from the kicking leg`);
  if (foot === 'R') console.log(`(timing, not a check: MV-18 a kick ready for its first frame in ${first.toFixed(0)} ms)`);
  const r = rollMove(3, 1.1, 0.5, 0, foot); let rlo = Infinity, rhi = -Infinity, rj = 0, rp = null;
  for (let t = 0.02; t < 3; t += 1 / 24) { const J = fk(r(t).rig, body).joints; if (t < 1.6) { rlo = Math.min(rlo, J.pelvis[2]); rhi = Math.max(rhi, J.pelvis[2]); } if (rp) rj = Math.max(rj, Math.hypot(J.head[0] - rp.head[0], J.head[1] - rp.head[1], J.head[2] - rp.head[2]) * 24 / M); rp = J; }
  ok((rhi - rlo) / M > 0.03 && rj < 6, `MV-18 the roller waiting on the strip, rocking (${((rhi - rlo) * 100 / M).toFixed(1)} cm), into the approach (the head at most ${rj.toFixed(1)} m/s)`); }
if (failed) { console.log(`${failed} move check(s) failed`); process.exit(1); }
console.log('ok, the moves: their curves; the roll by every delivery, pace and hand; the kick by kind, foot and height (held feet, ranges, speeds, contact, follow-through); the catch on the run; the plays on the dirt; the throw by length and hand; the catcher; the diving catch; the gaits made ahead');
