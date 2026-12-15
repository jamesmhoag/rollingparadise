// The sport rig in the sports (docs/ANIMATION.md, "Into the games"): the athletes drawn with the anatomical body
// (body.js) instead of the eleven-point figure (athlete.js), every pose the sports already make taken across to it.
//
// The sports pose a figure as eleven points on the picture (pix.js: head, neck, hips, the elbows, hands, knees and
// feet), and athlete.js's rig() turns those into a skeleton in three dimensions: the hips where the pose puts them, the
// spine leaning its way, each foot and hand where the pose has it, the knees and elbows solved toward where it puts
// them. fromOld() reads that skeleton into the sport rig's joints: the pelvis turned and dropped as it is, the spine
// bent and twisted to the same line, the head on the same neck, each leg and arm reached to the same foot and hand
// with its knee or elbow the same way, each foot pitched as it was. Lengths are the sport rig's own (a real athlete's),
// so an arm reaches as far along the same line, not to the same point.
//
// drawSport() is athlete()'s stand-in: the same options (x, y, z, dir, plane, yaw, pitch, build, pat, accent, near,
// dry, head3), the same eleven points back.
import { rig as oldRig, BUILDS, HEIGHT } from './athlete.js';
import { pose as rigPose, retrunk, fk, legTo, armTo, draw as drawBody, bodyOf, LIMITS, mixPose } from './body.js';
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from './pix.js';
import { vsub, vdot, vcross, vlen, vnorm, clamp } from '../util.js';
import { weighted, heftBody } from './weight.js';

// whether the sports draw with the sport rig (the lab can turn it off to compare)
export const RIG = { on: !(typeof process !== 'undefined' && process.env && process.env.RP_OLDRIG) }; // (RP_OLDRIG=1: the old figure, to compare)
const D = 180 / Math.PI, add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = vsub, dot = vdot, len = vlen, norm = vnorm, cross = vcross;
// the sport rig's build for each sport's (athlete.js BUILDS key → body.js BODIES kind)
const KIND = { globall: 'globall', kickball: 'kickball', hoops: 'hoops', gridiron: 'gridiron', packing: 'packing' };
const kindOf = (B) => Object.keys(BUILDS).find((k) => BUILDS[k] === B) || 'globall';
const bodies = new Map(); export const bodyFor = (B) => { const k = KIND[kindOf(B)] || 'globall'; if (!bodies.has(k)) bodies.set(k, bodyOf(k)); return bodies.get(k); };

// a line's lean in a frame: forward (toward f) and to the side (toward r) from straight up (u), degrees
const leanOf = (v, f, u, r) => [Math.atan2(dot(v, f), dot(v, u)) * D, Math.atan2(dot(v, r), dot(v, u)) * D];
const pitchOf = (J, s) => footPitch(J, s); // (bodyanim.js's, along the foot's own heading)

// the old skeleton (athlete.js rig()) → a sport rig pose standing where it stood
export function fromOld(sk, body, o = {}) {
  const up = [0, 1, 0], latH = norm([sk.latP[0], 0, sk.latP[2]]), fwd = cross(up, latH);
  const spec = { root: { yaw: Math.atan2(-fwd[2], fwd[0]) * D, roll: Math.asin(Math.max(-1, Math.min(1, sk.latP[1]))) * D, tilt: 8, x: sk.pelvis[0], y: sk.pelvis[1], z: sk.pelvis[2] }, hand: o.hand || 'relaxed' };
  // the spine: bent and twisted until the line from the hips to the neck's root, and the shoulders' line, are the old ones
  const wantS = leanOf(norm(sk.spine), fwd, up, latH), latC = norm(sk.latC), wantT = Math.atan2(dot(latC, fwd), dot(latC, latH)) * D;
  spec.spine = { flex: 0, side: 0, twist: wantT };
  const P0 = rigPose(spec); // (the limbs as the spec has them; only the trunk is turned in the searches)
  for (let it = 0; it < 4; it++) {
    const J = fk(retrunk(P0, spec), body, 'trunk').joints, now = leanOf(norm(sub(J.notch, J.pelvis)), fwd, up, latH), sh = norm(sub(J.shoulderR, J.shoulderL)), tw = Math.atan2(dot(sh, fwd), dot(sh, latH)) * D;
    spec.spine.flex += wantS[0] - now[0]; spec.spine.side += wantS[1] - now[1]; spec.spine.twist += wantT - tw;
  }
  // the head: on the neck the old head is on
  { const wantH = norm(sub(sk.head, sk.chest)); spec.look = { flex: 0, side: 0 };
    for (let it = 0; it < 3; it++) { const sk2 = fk(retrunk(P0, spec), body, 'trunk'), J = sk2.joints, cf = sk2.frames.chest, cfw = [cf[0][0], cf[0][1], cf[0][2]], cup = [cf[1][0], cf[1][1], cf[1][2]], crt = [cf[2][0], cf[2][1], cf[2][2]];
      const w = leanOf(wantH, cfw, cup, crt), now = leanOf(norm(sub(J.crown, J.notch)), cfw, cup, crt); spec.look.flex += w[0] - now[0]; spec.look.side += w[1] - now[1]; } }
  let P = retrunk(P0, spec);
  // the legs: each ankle the old one's way from its hip, as far as the old leg's share of its length (the sport rig's
  // legs are longer than the old figure's, by up to an eighth: pinned to the old ankles they would crouch); the knee the
  // old knee's way; the foot pitched as the old foot was
  const B = sk.B, oldLeg = B.thigh + B.shin, newLeg = body.L.thigh + body.L.shin;
  for (const g of sk.legs) { const s = g.s < 0 ? 'L' : 'R', pole = add(sub(g.knee, mul(add(g.root, g.ankle), 0.5)), mul(fwd, 0.35)), skP = fk(P, body), hip = skP.joints[`hip${s}`]; // (the old knee's way; a straight leg's, forward: no flip as it straightens)
    P = legTo(P, body, s, add(hip, mul(sub(g.ankle, g.root), newLeg / oldLeg)), pole, skP);
    const want = Math.atan2(g.toe[1], Math.hypot(g.toe[0], g.toe[2]));
    for (let it = 0; it < 3; it++) pitchTo(P, body, s, want, pitchOf);
    if (want < -0.2 && !g.air) P[`toe${s}`] = { up: Math.min(55, -want * D * 0.9) }; } // (up on the toes, the toes flat on the grass)
  // the arms: each hand along the same line from its shoulder as the old, as far along it as the old arm's share of
  // its reach; the elbow the old elbow's way
  const oldArm = B.upper + B.fore, newArm = body.L.upper + body.L.fore;
  for (const g of sk.arms) { const s = g.s < 0 ? 'L' : 'R', skP = fk(P, body), J = skP.joints, sh = J[`shoulder${s}`], want = add(sh, mul(sub(g.wrist, g.root), newArm / oldArm)), pole = add(sub(g.elbow, mul(add(g.root, g.wrist), 0.5)), mul(add(mul(fwd, -1), [0, -0.5, 0]), 0.3)); // (the old elbow's way; a straight arm's, back and down)
    P = armTo(P, body, s, want, pole, skP); }
  // on the ground as the old one was, or held where it was in the air
  if (o.grounded) P.root = { ...P.root, y: undefined };
  return P;
}

// the eleven points on the rig (fromOld), stood on the ground or held where it is in the air, its hips' height given
// (level of detail: a figure is converted from its points rounded to a third of a pixel at the size it is drawn, and a
// conversion already made from the same rounded points is used again: a man ten pixels tall in a wide shot, stood or
// walking back, comes up the same pose picture after picture, and the search that turns the rig to it is paid once. Up
// close the rounding is finer than anything the eye can see. STEP: set by drawSport from the figure's size)
let STEP = 0; const CONV = new Map(), CONV_MAX = 3000, ids = new WeakMap(); let idN = 0;
const idOf = (x) => { let i = ids.get(x); if (i == null) ids.set(x, (i = ++idN)); return i; };
function convert(pose, body, B, plane, hand, sk = null) {
  const grounded = B.snap !== false && pose && !pose.free && Math.min(...pose.map((q) => -q[1])) < 1.2;
  if (sk || !STEP) return fromOld(sk || oldRig(pose, plane, B), body, { grounded, hand });
  const r = 1 / STEP, q = pose.map(([x, y]) => [Math.round(x * r) * STEP, Math.round(y * r) * STEP]); q.free = pose.free; q.pitch = pose.pitch;
  let key = `${idOf(body)}.${idOf(B)}.${plane}.${hand || ''}.${grounded ? 1 : 0}.${pose.free ? 1 : 0}.${STEP}`; for (const [x, y] of q) key += `,${x},${y}`; if (pose.pitch) key += `p${pose.pitch.map((v) => (v == null ? '-' : Math.round(v * 20))).join('.')}`;
  let P = CONV.get(key);
  if (!P) { P = fromOld(oldRig(q, plane, B), body, { grounded, hand }); if (CONV.size >= CONV_MAX) CONV.delete(CONV.keys().next().value); CONV.set(key, P); }
  return { ...P, root: { ...P.root } };
}
// a pose as the rig has it: its own (a run's), or a mix of two (pose.pair: [a, b, share], from pix.js mix), each in turn
// its own, a mix, or converted. In a mix out of a run, a foot the run has down stays where the run has it, and once
// the move is most of the way in, steps (lifted) to where the move puts it: no slide into a pose
function rigOf(pose, body, B, plane, hand) {
  if (pose.rig) return sited(pose.rig, body); // (a pose written on the rig stands where its own lowest point puts it)
  if (!pose.pair) return sited(convert(pose, body, B, plane, hand), body);
  const [a, b, w] = pose.pair, A = sited(rigOf(a, body, B, plane, hand), body), Bp = sited(rigOf(b, body, B, plane, hand), body);
  const bare = (Q) => { const { downs, dirs, world, headSway, ...rest } = Q; return rest; }; // (a run's or a move's own marks, not joints)
  let P = mixPose(bare(A), bare(Bp), w); P.downs = w < 0.5 ? A.downs : Bp.downs; P.world = w < 0.5 ? A.world : Bp.world; P.headSway = A.headSway;
  let JA = null, JB = null; const jA = () => (JA ??= fk(A, body).joints), jB = () => (JB ??= fk(Bp, body).joints); // (each worked out once, if at all)
  if (STEP >= 0.5) return P; // (level of detail: a figure under about sixteen pixels tall, whose feet's steps through a blend are under half a pixel, mixed without them)
  for (const s of ['L', 'R']) {
    const down = (Q, J) => Q.downs ? !!Q.downs[s] : lowOf(Q, body, s, J()) < 0.3, inA = down(A, jA), inB = down(Bp, jB); if (!inA || !inB) continue;
    const a0 = jA()[`ankle${s}`], b0 = jB()[`ankle${s}`], r = clamp((w - 0.45) / 0.55, 0, 1), e = r * r * (3 - 2 * r), d = vlen(sub(b0, a0));
    // (AN-43 the foot lifted and set down on a smooth arc: the square root here sprang it up and slammed it down at once,
    // a jump of the knee in a frame at the start of every step)
    const lift = d > 0.4 ? Math.min(1.5, 0.4 + d * 0.4) * Math.sin(Math.PI * e) : 0;
    P = legTo(P, body, s, [a0[0] + (b0[0] - a0[0]) * e, a0[1] + (b0[1] - a0[1]) * e + lift, a0[2] + (b0[2] - a0[2]) * e]);
    const want = footPitch(JA, s) + (footPitch(JB, s) - footPitch(JA, s)) * e; for (let it = 0; it < 2; it++) pitchTo(P, body, s, want);
  }
  return P;
}
// the small things a scene does to a pose (drawAt): carried more upright or hunched (carriage, VA-3), the arms longer or
// shorter (size), the head nodded toward what they watch (nod, radians, VA-6), a hand put on a point (hand: { side
// 'B' | 'F' | 'both', at: [x, y] in the eleven points' units, facing forward })
export function touched(P, t, body, B) {
  const Q = { ...P }, add = (j, k, v) => { Q[j] = { ...(Q[j] || {}), [k]: (Q[j]?.[k] ?? 0) + v }; };
  if (t.carriage) { add('chest', 'flex', -t.carriage * 5.4); add('neck', 'flex', -t.carriage * 2.5); }
  if (t.size && t.size !== 1) { Q.stretch = { ...(Q.stretch || {}) }; for (const k of ['upperL', 'upperR', 'foreL', 'foreR']) Q.stretch[k] = (Q.stretch[k] ?? 1) * t.size; }
  if (t.nod) { add('neck', 'flex', t.nod * D * 0.5); add('head', 'flex', t.nod * D * 0.5); }
  if (t.hand) {
    const J = fk(Q, body).joints, legS = B.legS ?? (B.thigh + B.shin + B.ankle) / 9.2, armS = B.armS ?? (B.upper + B.fore + B.hand * 0.5) / 7, n2 = [J.notch[0] / legS, -J.notch[1] / legS];
    for (const s of t.hand.side === 'both' ? ['L', 'R'] : [t.hand.side === 'B' ? 'L' : 'R']) {
      const w = J[`wrist${s}`], at = [J.notch[0] + (t.hand.at[0] - n2[0]) * armS, J.notch[1] - (t.hand.at[1] - n2[1]) * armS, w[2]];
      const sh = J[`shoulder${s}`], pole = norm(sub(J[`elbow${s}`], mul(add2(sh, w), 0.5))); Object.assign(Q, armTo(Q, body, s, at, len(pole) > 0.1 ? pole : [0, -1, 0]));
    }
  }
  return Q;
}
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// athlete()'s stand-in: pose (the eleven points) or o.sk (the old skeleton), look, o → the eleven points on the picture
export function drawSport(scr, pose, look, o = {}) {
  const B = o.build || BUILDS.globall, plane = o.plane || 'side', body = o.heft != null ? heftBody(bodyFor(B), o.heft) : bodyFor(B); // (o.heft: his flesh by his weight, weight.js)
  // (the pose on the rig: a run's own, drawn as it is; a mix with one in it, mixed on the rig; else the eleven points
  // converted, through the old skeleton the caller made of them if it did)
  STEP = o.z > 0 ? 2 ** Math.floor(Math.log2(0.35 / o.z)) : 0; // (a third of a pixel at his size, to the power of two under it)
  let P = pose && (pose.rig || pose.pair) ? rigOf(pose, body, B, plane, o.hand) : convert(pose, body, B, plane, o.hand, o.sk);
  STEP = 0;
  if (pose && pose.touch) P = touched(P, pose.touch, body, B);
  if (o.wt) { P = weighted(P, o.z > 0 && o.wt.x == null ? { ...o.wt, x: clamp(1 + (32 - HEIGHT * o.z) / 30, 1, 1.6) } : o.wt, body); /* (exaggerated by how small he is drawn: weight.js X) */ const lift = P.lift ?? 0; delete P.lift; P = sited(P, body); if (lift) P = { ...P, root: { ...P.root, y: P.root.y + lift } }; } // (the weight put into it: weight.js)
  const yaw = o.yaw ?? (plane === 'front' ? Math.PI / 2 : plane === 'back' ? -Math.PI / 2 : 0);
  const at = { x: o.x, y: o.y, z: o.z, dir: o.dir, yaw, pitch: o.pitch, body, join: o.join, hold: o.hold, pb: o.pb, pat: o.pat, accent: o.accent, print: o.print, head3: o.head3, head3size: o.head3size, prop: o.prop };
  // (the sport's cut of kit, which the old figure took from its build: long shorts to the knee, socks from just under it)
  if ((B.shorts != null && look.shortsAt == null) || (B.sock != null && look.sockAt == null)) look = { ...look, shortsAt: look.shortsAt ?? B.shorts, sockAt: look.sockAt ?? B.sock, baggy: look.baggy ?? (B.shorts > 0.6) };
  const sk = fk(P, body), J = drawBody(scr, P, look, { ...at, sk, dry: true }), out = []; // (the skeleton worked out once, for both)
  const put = (i, k) => { out[i] = o.exact ? [J[k][0], J[k][1]] : [Math.round(J[k][0]), Math.round(J[k][1])]; }; // (o.exact: not rounded to the pixel, for the animation checks)
  put(HEAD, 'head'); put(NECK, 'notch'); put(HIP, 'pelvis'); put(EB, 'elbowL'); put(HB, 'knucklesL'); put(EF, 'elbowR'); put(HF, 'knucklesR'); put(KB, 'kneeL'); put(FB, 'ankleL'); put(KF, 'kneeR'); put(FF, 'ankleR');
  if (o.dry) return out;
  drawBody(scr, P, look, { ...at, sk });
  return out;
}

// ---------- the runs: the gaits (gaits.js) going by the speed the play gives ----------
// gaitRun(vAt, o) → (s) → a pose: vAt(s) the speed on the picture (pixels a second), o.pxm the picture's pixels a
// metre (what makes it a walk, a jog, a run or a sprint), o.pxu its pixels a unit of the body as drawn (what keeps a
// foot on its spot of the picture's ground), o.phi0 where in the stride it starts, o.back the arms swept back, o.build.
// The pose is the eleven points (for everything that mixes poses, follows a hand or checks a foot) with the sport
// rig's own pose on it (pose.rig), which drawSport draws as it is. The run is worked out from the start once (a
// foot's spot depends on every step before it) and kept, a 120th of a second at a time.
import { locomotion, pitchOf as footPitch, pivotOf, pitchTo, lowOf, flatten, unflatten, sited } from './bodyanim.js';
import { gaitSet, warmGaits, M_UNIT } from './gaits.js';
import { idleTask } from './spare.js';
import { HEADS3, roundVolume } from './heads3d.js';
import { stepRate, FOOT } from './runcycle.js';
const RUNS = new Map(), RUN_FPS = 120; // (a run worked out 60 times a second, and mixed between: the TV shows 24)
export function gaitRun(vAt, o = {}) {
  const B = o.build || BUILDS.globall, body = bodyFor(B), gs = gaitSet(body), fps = RUN_FPS;
  // (the scenes make their runs afresh each frame, so a run is known by what it does: its speeds through its first
  // seconds, its scale and where it starts in the stride; worked out once and kept for every frame after)
  const sig = [o.pxm, o.pxu, o.phi0 ?? 0, kindOf(B), ...Array.from({ length: 33 }, (_, i) => Math.round(vAt(i * 0.125) * 10))].join(',');
  // (worked out lazily: only as far as the moment asked for, carrying on from there as the scene goes on)
  let run = RUNS.get(sig); if (!run) { run = locomotion(gs, { body, fps, lazy: true, vAt: (t) => Math.max(0, vAt(t)) / o.pxm, uAt: (t) => Math.max(0, vAt(t)) / o.pxu, stepRate, phi0: o.phi0 ?? 0 }); RUNS.set(sig, run); if (RUNS.size > 400) RUNS.delete(RUNS.keys().next().value); }
  return Object.assign((s) => {
    run.upTo(Math.max(0, s));
    // (between two of the kept moments, the two mixed: a foot held on its spot stays on it between them too)
    const frames = run.frames, q = Math.max(0, s) * fps, i0 = Math.max(0, Math.min(frames.length - 2, Math.floor(q))), u = Math.max(0, Math.min(1, q - i0)), A = frames[i0].P, Bp = frames[i0 + 1].P;
    const fa = flatten(A), fb = flatten(Bp), m = {}; for (const k of Object.keys(fa)) m[k] = fb[k] == null ? fa[k] : fa[k] + (fb[k] - fa[k]) * u;
    let P = unflatten(A, m); P.downs = u < 0.5 ? A.downs : Bp.downs; P.world = A.world + (Bp.world - A.world) * u; P.headSway = A.headSway; if (o.back) P = { ...P, shoulderL: { ...P.shoulderL, flex: -65, abd: 25 }, shoulderR: { ...P.shoulderR, flex: -65, abd: 25 }, elbowL: { flex: 12 }, elbowR: { flex: 12 }, hand: 'open', handL: 'open', handR: 'open' }; // (the arms flung back, the celebrating sprint)
    return toOld(P, body, B);
  }, { along: true, rig: true });
}
// a sport rig pose as the eleven points the sports' poses are (side on: x along, y up negative, in the pose's units), the
// feet that are down marked with their pitch (pose.pitch, heel up +), the pose putting itself on the ground (pose.free)
export function toOld(P, body, B = BUILDS.globall) {
  const J = fk(P, body).joints, legS = B.legS ?? (B.thigh + B.shin + B.ankle) / 9.2, armS = B.armS ?? (B.upper + B.fore + B.hand * 0.5) / 7;
  const pt = (q) => [q[0] / legS, -q[1] / legS], neck = pt(J.notch), arm = (q) => [neck[0] + (q[0] - J.notch[0]) / armS, neck[1] - (q[1] - J.notch[1]) / armS];
  const out = []; out[HEAD] = pt(J.head); out[NECK] = neck; out[HIP] = pt(J.pelvis);
  out[EB] = arm(J.elbowL); out[HB] = arm(J.knucklesL); out[EF] = arm(J.elbowR); out[HF] = arm(J.knucklesR);
  out[KB] = pt(J.kneeL); out[FB] = pt(J.ankleL); out[KF] = pt(J.kneeR); out[FF] = pt(J.ankleR);
  out.free = true; out.pitch = ['L', 'R'].map((s) => (P.downs && P.downs[s] ? -footPitch(J, s) : null)); out.rig = P;
  out.hold = ['L', 'R'].map((s) => { if (!(P.downs && P.downs[s])) return null; const pv = pivotOf(body, J, s); return (pv.at[0] - pv.fromHeel + body.L.heel + body.L.ball) / legS; }); // (where each planted foot's print holds the ground: the ball's spot on it, whichever way the foot is rolled)
  // (and a planted foot's point put where the sports' poses put it for that hold, its ball a foot's length on at its
  // pitch: so a blend out of the run, made on these points, holds the same spot the run did)
  for (const [i, s, k] of [[0, 'L', FB], [1, 'R', FF]]) if (out.hold[i] != null) out[k] = [out.hold[i] - FOOT * Math.cos(Math.max(0, out.pitch[i])), out[k][1]];
  return out;
}

// a sport's runs made ready in the TV's spare time (spare.js): its body's gaits laid out a slice a frame from when its
// channel is made, so the first runner on air does not stall for them (about 0.8 s at once)
export const warmSport = (B) => { if (RIG.on) idleTask(`gaits:${kindOf(B)}`, (ms) => warmGaits(bodyFor(B), ms), true);
  // (and every animal's head in the round, sized by how much of it there is: worked out at the first sight of each, a
  // wide shot of the field with a score of them at once stalled for half a second the first time)
  idleTask('heads', (ms) => { const t0 = Date.now(); for (const a of Object.keys(HEADS3)) { if (Date.now() - t0 > ms) return false; roundVolume(a); } return true; }, true); };
