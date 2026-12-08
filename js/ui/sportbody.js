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
import { rig as oldRig, BUILDS } from './athlete.js';
import { pose as rigPose, fk, legTo, armTo, draw as drawBody, bodyOf, LIMITS } from './body.js';
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from './pix.js';
import { vsub, vdot, vcross, vlen, vnorm } from '../util.js';

// whether the sports draw with the sport rig (the lab can turn it off to compare)
export const RIG = { on: !(typeof process !== 'undefined' && process.env && process.env.RP_OLDRIG) }; // (RP_OLDRIG=1: the old figure, to compare)
const D = 180 / Math.PI, add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = vsub, dot = vdot, len = vlen, norm = vnorm, cross = vcross;
// the sport rig's build for each sport's (athlete.js BUILDS key → body.js BODIES kind)
const KIND = { globall: 'globall', kickball: 'kickball', hoops: 'hoops', gridiron: 'gridiron', packing: 'packing' };
const kindOf = (B) => Object.keys(BUILDS).find((k) => BUILDS[k] === B) || 'globall';
const bodies = new Map(); const bodyFor = (B) => { const k = KIND[kindOf(B)] || 'globall'; if (!bodies.has(k)) bodies.set(k, bodyOf(k)); return bodies.get(k); };

// a line's lean in a frame: forward (toward f) and to the side (toward r) from straight up (u), degrees
const leanOf = (v, f, u, r) => [Math.atan2(dot(v, f), dot(v, u)) * D, Math.atan2(dot(v, r), dot(v, u)) * D];
const pitchOf = (J, s) => Math.atan2(J[`ball${s}`][1] - J[`heel${s}`][1], Math.hypot(J[`ball${s}`][0] - J[`heel${s}`][0], J[`ball${s}`][2] - J[`heel${s}`][2]));

// the old skeleton (athlete.js rig()) → a sport rig pose standing where it stood
export function fromOld(sk, body, o = {}) {
  const up = [0, 1, 0], latH = norm([sk.latP[0], 0, sk.latP[2]]), fwd = cross(up, latH);
  const spec = { root: { yaw: Math.atan2(-fwd[2], fwd[0]) * D, roll: Math.asin(Math.max(-1, Math.min(1, sk.latP[1]))) * D, tilt: 8, x: sk.pelvis[0], y: sk.pelvis[1], z: sk.pelvis[2] }, hand: o.hand || 'relaxed' };
  // the spine: bent and twisted until the line from the hips to the neck's root, and the shoulders' line, are the old ones
  const wantS = leanOf(norm(sk.spine), fwd, up, latH), latC = norm(sk.latC), wantT = Math.atan2(dot(latC, fwd), dot(latC, latH)) * D;
  spec.spine = { flex: 0, side: 0, twist: wantT };
  for (let it = 0; it < 4; it++) {
    const J = fk(rigPose(spec), body).joints, now = leanOf(norm(sub(J.notch, J.pelvis)), fwd, up, latH), sh = norm(sub(J.shoulderR, J.shoulderL)), tw = Math.atan2(dot(sh, fwd), dot(sh, latH)) * D;
    spec.spine.flex += wantS[0] - now[0]; spec.spine.side += wantS[1] - now[1]; spec.spine.twist += wantT - tw;
  }
  // the head: on the neck the old head is on
  { const wantH = norm(sub(sk.head, sk.chest)); spec.look = { flex: 0, side: 0 };
    for (let it = 0; it < 3; it++) { const sk2 = fk(rigPose(spec), body), J = sk2.joints, cf = sk2.frames.chest, cfw = [cf[0][0], cf[0][1], cf[0][2]], cup = [cf[1][0], cf[1][1], cf[1][2]], crt = [cf[2][0], cf[2][1], cf[2][2]];
      const w = leanOf(wantH, cfw, cup, crt), now = leanOf(norm(sub(J.crown, J.notch)), cfw, cup, crt); spec.look.flex += w[0] - now[0]; spec.look.side += w[1] - now[1]; } }
  let P = rigPose(spec);
  // the legs: each ankle the old one's way from its hip, as far as the old leg's share of its length (the sport rig's
  // legs are longer than the old figure's, by up to an eighth: pinned to the old ankles they would crouch); the knee the
  // old knee's way; the foot pitched as the old foot was
  const B = sk.B, oldLeg = B.thigh + B.shin, newLeg = body.L.thigh + body.L.shin;
  for (const g of sk.legs) { const s = g.s < 0 ? 'L' : 'R', pole = norm(sub(g.knee, mul(add(g.root, g.ankle), 0.5))), hip = fk(P, body).joints[`hip${s}`];
    P = legTo(P, body, s, add(hip, mul(sub(g.ankle, g.root), newLeg / oldLeg)), len(pole) > 0.1 ? pole : fwd);
    const want = Math.atan2(g.toe[1], Math.hypot(g.toe[0], g.toe[2]));
    for (let it = 0; it < 3; it++) pitchTo(P, body, s, want, pitchOf);
    if (want < -0.2 && !g.air) P[`toe${s}`] = { up: Math.min(55, -want * D * 0.9) }; } // (up on the toes, the toes flat on the grass)
  // the arms: each hand along the same line from its shoulder as the old, as far along it as the old arm's share of
  // its reach; the elbow the old elbow's way
  const oldArm = B.upper + B.fore, newArm = body.L.upper + body.L.fore;
  for (const g of sk.arms) { const s = g.s < 0 ? 'L' : 'R', J = fk(P, body).joints, sh = J[`shoulder${s}`], want = add(sh, mul(sub(g.wrist, g.root), newArm / oldArm)), pole = norm(sub(g.elbow, mul(add(g.root, g.wrist), 0.5)));
    P = armTo(P, body, s, want, len(pole) > 0.1 ? pole : mul(fwd, -1)); }
  // on the ground as the old one was, or held where it was in the air
  if (o.grounded) P.root = { ...P.root, y: undefined };
  return P;
}

// athlete()'s stand-in: pose (the eleven points) or o.sk (the old skeleton), look, o → the eleven points on the picture
export function drawSport(scr, pose, look, o = {}) {
  const B = o.build || BUILDS.globall, plane = o.plane || 'side', sk = o.sk || oldRig(pose, plane, B), body = bodyFor(B);
  const grounded = B.snap !== false && pose && !pose.free && Math.min(...pose.map((q) => -q[1])) < 1.2;
  const P = pose && pose.rig && !o.sk ? pose.rig : fromOld(sk, body, { grounded, hand: o.hand }); // (a run's own pose, drawn as it is)
  const yaw = o.yaw ?? (plane === 'front' ? Math.PI / 2 : plane === 'back' ? -Math.PI / 2 : 0);
  const at = { x: o.x, y: o.y, z: o.z, dir: o.dir, yaw, pitch: o.pitch, body, join: o.join, pat: o.pat, accent: o.accent, head3: o.head3, head3size: o.head3size };
  // (the sport's cut of kit, which the old figure took from its build: long shorts to the knee, socks from just under it)
  if ((B.shorts != null && look.shortsAt == null) || (B.sock != null && look.sockAt == null)) look = { ...look, shortsAt: look.shortsAt ?? B.shorts, sockAt: look.sockAt ?? B.sock, baggy: look.baggy ?? (B.shorts > 0.6) };
  const J = drawBody(scr, P, look, { ...at, dry: true }), out = [];
  const put = (i, k) => { out[i] = [Math.round(J[k][0]), Math.round(J[k][1])]; };
  put(HEAD, 'head'); put(NECK, 'notch'); put(HIP, 'pelvis'); put(EB, 'elbowL'); put(HB, 'knucklesL'); put(EF, 'elbowR'); put(HF, 'knucklesR'); put(KB, 'kneeL'); put(FB, 'ankleL'); put(KF, 'kneeR'); put(FF, 'ankleR');
  if (o.dry) return out;
  drawBody(scr, P, look, at);
  return out;
}

// ---------- the runs: the gaits (gaits.js) going by the speed the play gives ----------
// gaitRun(vAt, o) → (s) → a pose: vAt(s) the speed on the picture (pixels a second), o.pxm the picture's pixels a
// metre (what makes it a walk, a jog, a run or a sprint), o.pxu its pixels a unit of the body as drawn (what keeps a
// foot on its spot of the picture's ground), o.phi0 where in the stride it starts, o.back the arms swept back, o.build.
// The pose is the eleven points (for everything that mixes poses, follows a hand or checks a foot) with the sport
// rig's own pose on it (pose.rig), which drawSport draws as it is. The run is worked out from the start once (a
// foot's spot depends on every step before it) and kept, a 120th of a second at a time.
import { locomotion, pitchOf as footPitch, pivotOf, pitchTo, flatten, unflatten } from './bodyanim.js';
import { gaitSet, M_UNIT } from './gaits.js';
import { stepRate, FOOT } from './runcycle.js';
const RUNS = new Map();
export function gaitRun(vAt, o = {}) {
  const B = o.build || BUILDS.globall, body = bodyFor(B), gs = gaitSet(body), fps = 120;
  // (the scenes make their runs afresh each frame, so a run is known by what it does: its speeds through its first
  // seconds, its scale and where it starts in the stride; worked out once and kept for every frame after)
  const sig = [o.pxm, o.pxu, o.phi0 ?? 0, kindOf(B), ...Array.from({ length: 33 }, (_, i) => Math.round(vAt(i * 0.125) * 10))].join(',');
  let run = RUNS.get(sig); if (!run) { run = { frames: [] }; RUNS.set(sig, run); if (RUNS.size > 400) RUNS.delete(RUNS.keys().next().value); }
  const make = (dur) => { run.frames = locomotion(gs, { body, fps, dur, vAt: (t) => Math.max(0, vAt(t)) / o.pxm, uAt: (t) => Math.max(0, vAt(t)) / o.pxu, stepRate, phi0: o.phi0 ?? 0 }); };
  return Object.assign((s) => {
    if (!run.frames.length || s > run.frames[run.frames.length - 1].t) make(Math.max(4, s * 1.5 + 0.5));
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
