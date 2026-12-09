// The sport rig (docs/ANIMATION.md, "The sport rig"): an athlete's skeleton as an anatomist would draw it, posed by
// the angles of its joints, and clothed in an athlete's muscle. The rig the team sports' moves are posed on before
// they are animated: start from poses on it that match the reference, then move between them by the principles of
// animation (squash and stretch is built into it: any bone can be lengthened, its flesh thinned to keep its volume).
//
// The skeleton (body space: x the way it faces, y up, z to its right; the ground at y 0):
//   the pelvis (where it is, turned, tilted forward or back, dropped to one side), a spine of two parts (the lower back
//   and the chest, each bending forward and back, to the side, and twisting), the neck and the head (the same three
//   ways each); the collarbones (raised, brought forward), the shoulders (raised forward, out to the side, turned in
//   or out), the elbows (bent) and the forearms (turned palm down or up), the wrists (bent, tipped to the thumb or the
//   little finger) and the hands (open, relaxed, a fist, spread, gripping); the hips (forward and back, out and in,
//   turned in and out), the knees (bent), the ankles (toe up or pointed, the sole turned in or out) and the toes (bent
//   up at the ball of the foot).
// Every joint has the range a fit body has (LIMITS: from the standard tables of joint motion, a little more for an
// athlete) and a pose is held to it. The lengths are an athlete's proportions of their height (the standard tables of
// body segments), by sport (BODIES): a footballer's legs, a basketball player's long arms, a lineman's shoulders.
//
//   pose(spec) → a full pose: every joint's angles in degrees, filled from rest, held to the limits; spec as POSE
//   fk(pose, body) → the skeleton: every joint's place and every bone's frame, the feet on the ground unless the pose
//     puts the body in the air (root.y)
//   legTo(pose, body, side, ankleAt), armTo(…, wristAt): the angles that put an ankle or a wrist where it is wanted
//   (two bones; the knee forward, the elbow back), so a planted foot or a grip can be held while the rest moves
//   draw(scr, pose, look, o): the athlete drawn (o: x, y on the picture; z pixels a unit; dir; yaw; pitch; body)
//   check(pose): the joints outside their range (none, from pose())
import { K, W, S } from './pix.js';
import { draw3, strokes, printer, patternAt } from './athlete.js';
import { vsub, vdot, vcross, vlen, vnorm, clamp } from '../util.js';

const R = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t; /* (degrees to radians; a mix) */
// ---------- vectors and frames (a frame: its three axes, x ahead, y up, z to the right) ----------
const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: vsub, mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: vdot, len: vlen, norm: vnorm, cross: vcross };
v3.mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export { v3 };
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const app = (m, v) => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
const mm = (a, b) => [app(a, b[0]), app(a, b[1]), app(a, b[2])];
const tr = (m) => [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]];
const rx = (t) => { const c = Math.cos(t), s = Math.sin(t); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
const ry = (t) => { const c = Math.cos(t), s = Math.sin(t); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
const rz = (t) => { const c = Math.cos(t), s = Math.sin(t); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
const at = (f, o, v) => v3.add(o, app(f, v)); // (a point v in frame f set at o)

// ---------- the bodies ----------
// Lengths as shares of the height (the standard segment tables: thigh 0.245, shank 0.246, ankle 0.039, foot 0.152,
// upper arm 0.186, forearm 0.146, hand 0.108, shoulders 0.259 across, hip joints 0.19 apart …), the height in units
// (a body 23 tall, as the TV's figures are). Widths and how full each muscle is, in units, per sport: an athlete's.
export const H = 23;
export const SHARE = { thigh: 0.245, shin: 0.246, ankle: 0.039, heel: 0.05, ball: 0.094, toes: 0.042, hipHalf: 0.052, lumbar: 0.115, chest: 0.16, neck: 0.052, head: 0.13, clav: 0.098, upper: 0.186, fore: 0.146, palm: 0.058, fingers: 0.05 };
export const FULL = { glute: 1.12, quad: 1.0, vast: 0.92, ham: 0.95, add: 0.85, thighR: 1.02, kneeR: 0.72, calf: 0.82, sol: 0.7, shinR: 0.56, ankleR: 0.42, footR: 0.5,
  hipW: 1.15, waistW: 0.82, waistR: 1.22, ribW: 0.98, ribR: 1.48, chestW: 1.12, chestR: 1.56, pec: 0.82, lat: 0.72, trap: 0.62, abs: 0.85,
  delt: 0.8, bicep: 0.6, tricep: 0.6, upperR: 0.55, elbowR: 0.46, foreR: 0.56, wristR: 0.38, palmR: 0.46, fingerR: 0.23, neckR: 0.76, headR: 1.45 };
// (the trunk's widths are half the breadth without the rounding of the flesh: a chest about 32 cm across, a waist 28,
// hips 35; its depth radii half the front-to-back: chest about 24 cm deep, waist 20)
export const BODIES = {
  // a footballer: the legs carry it, a lean trunk and arms
  globall: { height: 23, len: {}, full: { quad: 1.08, vast: 1.0, ham: 1.0, calf: 0.9, glute: 1.18 } },
  // a ball player: more in the shoulders, chest and arms
  kickball: { height: 23, len: { lumbar: 1.02 }, full: { chestW: 1.3, chestR: 1.6, delt: 0.92, bicep: 0.7, tricep: 0.7, foreR: 0.62, waistW: 0.95 } },
  // a basketball player: long in the arm and leg, lean
  hoops: { height: 25.5, len: { thigh: 1.02, shin: 1.03, upper: 1.04, fore: 1.04, palm: 1.06, fingers: 1.08 }, full: { quad: 0.98, ham: 0.92, calf: 0.78, thighR: 1.0, chestW: 1.15, delt: 0.84 } },
  // a footballer padded up: the shoulder pads broad, a big chest, strong legs
  gridiron: { height: 23.5, len: { clav: 1.12 }, full: { chestW: 1.55, chestR: 1.75, delt: 1.3, trap: 0.95, quad: 1.18, ham: 1.08, glute: 1.3, thighR: 1.15, waistW: 1.1, neckR: 0.78 } },
  // a wrestler: heavy shoulders, neck, arms and thighs, shorter in the leg
  packing: { height: 22.5, len: { thigh: 0.96, shin: 0.95, lumbar: 1.06 }, full: { chestW: 1.4, chestR: 1.68, delt: 1.0, trap: 0.95, bicep: 0.8, tricep: 0.78, foreR: 0.68, neckR: 0.82, quad: 1.14, thighR: 1.12, waistW: 1.05 } },
};
export function bodyOf(kind = 'globall') {
  const b = BODIES[kind] || BODIES.globall, L = {}, F = { ...FULL, ...b.full };
  for (const k of Object.keys(SHARE)) L[k] = SHARE[k] * b.height * (b.len[k] ?? 1);
  return { kind, height: b.height, L, F };
}

// ---------- the joints, their ranges, and rest ----------
// Degrees. Hip and shoulder: flex (forward), abd (out to the side), rot (turned in). Knee and elbow: flex. Ankle: flex
// (toes up; pointing is negative), inv (the sole turned in). Toe: up. Spine parts, neck, head: flex (forward), side
// (to the right), twist (the front turned to the left). Collarbone: elev (up), prot (forward). Forearm: pron (palm
// down; up is negative). Wrist: flex (to the palm), dev (to the little finger).
export const LIMITS = {
  hip: { flex: [-30, 130], abd: [-30, 55], rot: [-45, 50] }, knee: { flex: [0, 155] }, ankle: { flex: [-55, 40], inv: [-20, 35] }, /* (the toe up as far as a loaded shin goes over the foot: the weight-bearing lunge test, about 40° in athletes) */ toe: { up: [-35, 75] },
  lumbar: { flex: [-30, 55], side: [-28, 28], twist: [-15, 15] }, chest: { flex: [-25, 40], side: [-22, 22], twist: [-38, 38] },
  neck: { flex: [-40, 40], side: [-30, 30], twist: [-45, 45] }, head: { flex: [-35, 30], side: [-15, 15], twist: [-35, 35] },
  clav: { elev: [-10, 40], prot: [-25, 30] }, shoulder: { flex: [-65, 180], abd: [-30, 180], rot: [-80, 95] }, elbow: { flex: [0, 150] }, fore: { pron: [-85, 85] }, wrist: { flex: [-75, 80], dev: [-25, 35] },
};
export const SIDED = ['hip', 'knee', 'ankle', 'toe', 'clav', 'shoulder', 'elbow', 'fore', 'wrist', 'hand'];
// at rest: stood easy, an athlete's carriage (the knees and elbows soft, the arms a little out and forward)
export const REST = {
  root: { x: 0, z: 0, yaw: 0, tilt: 8, roll: 0 },
  lumbar: { flex: -8, side: 0, twist: 0 }, chest: { flex: 6, side: 0, twist: 0 }, neck: { flex: 6, side: 0, twist: 0 }, head: { flex: -6, side: 0, twist: 0 },
  hip: { flex: 10, abd: 4, rot: 0 }, knee: { flex: 4 }, ankle: { flex: 0, inv: 0 }, toe: { up: 0 }, // (the hips flexed as far as the pelvis tips forward: the legs plumb under it)
  clav: { elev: 0, prot: 0 }, shoulder: { flex: 6, abd: 8, rot: 10 }, elbow: { flex: 14 }, fore: { pron: 30 }, wrist: { flex: 8, dev: 0 }, hand: 'relaxed',
  stretch: {},
};
// a pose from a spec: the spec's joints over rest (a sided joint given once for both, or { L, R }), held to the limits.
// Spine: spec.spine { flex, side, twist } is shared between the lower back and the chest as a back bends (forward bend
// 55% low, twist 75% in the chest) unless they are given apart.
export function pose(spec = {}) {
  const P = { root: { ...REST.root, ...(spec.root || {}) }, stretch: { ...(spec.stretch || {}) }, plant: spec.plant ? { ...spec.plant } : null, free: !!spec.free };
  trunkInto(P, spec);
  for (const j of SIDED) {
    const v = spec[j], both = v && (v.L !== undefined || v.R !== undefined) ? null : v;
    for (const s of ['L', 'R']) { const one = both ?? (v ? v[s] : undefined); P[`${j}${s}`] = j === 'hand' ? (one ?? REST.hand) : { ...REST[j], ...(one || {}) }; }
  }
  return held(P);
}
// the spine and the head of a spec put on a pose (in place)
function trunkInto(P, spec) {
  for (const j of ['lumbar', 'chest', 'neck', 'head']) P[j] = { ...REST[j], ...(spec[j] || {}) };
  if (spec.spine) { const sp = spec.spine; for (const [k, lo] of [['flex', 0.55], ['side', 0.5], ['twist', 0.25]]) if (sp[k] != null) { if (!spec.lumbar || spec.lumbar[k] == null) P.lumbar[k] = REST.lumbar[k] + sp[k] * lo; if (!spec.chest || spec.chest[k] == null) P.chest[k] = REST.chest[k] + sp[k] * (1 - lo); } }
  if (spec.look) { const lk = spec.look; for (const [k, lo] of [['flex', 0.5], ['side', 0.5], ['twist', 0.5]]) if (lk[k] != null) { P.neck[k] = REST.neck[k] + lk[k] * lo; P.head[k] = REST.head[k] + lk[k] * (1 - lo); } }
  return P;
}
// a pose from a spec whose spine or head alone has changed since pose(spec) made P: the same as pose(spec) again, for
// the searches that turn the trunk until it lines up (sportbody.js fromOld), without building the limbs again
export function retrunk(P, spec) {
  const Q = trunkInto({ ...P }, spec);
  for (const j of ['lumbar', 'chest', 'neck', 'head']) { const q = Q[j]; for (const k in LIMITS[j]) { const [lo, hi] = LIMITS[j][k]; if (q[k] < lo) q[k] = lo; else if (q[k] > hi) q[k] = hi; } }
  return Q;
}
// each limited value in a pose: f(key, what, value, [lo, hi])
// (the limits laid out once, joint by joint: [key, [[what, [lo, hi]], …]])
const LIMITED = Object.entries(LIMITS).flatMap(([j, lim]) => (SIDED.includes(j) ? [`${j}L`, `${j}R`] : [j]).map((key) => [key, Object.entries(lim)]));
const eachLimit = (P, f) => { for (const [key, lim] of LIMITED) { const q = P[key]; if (q) for (const [k, r] of lim) if (q[k] != null) f(key, k, q[k], r); } };
// held to the limits (a copy, each joint its own copy)
export function held(P) {
  const Q = { ...P };
  for (const [key, lim] of LIMITED) { const q = P[key]; if (!q) continue; let c = null;
    for (const [k, [lo, hi]] of lim) { const v = q[k]; if (v != null && (v < lo || v > hi)) { if (!c) c = { ...q }; c[k] = v < lo ? lo : hi; } }
    Q[key] = c || { ...q }; }
  return Q;
}
// the joints outside their range: [{ joint, what, value, range }]
export function check(P) {
  const out = []; eachLimit(P, (joint, what, value, range) => { if (value < range[0] - 1e-6 || value > range[1] + 1e-6) out.push({ joint, what, value, range }); });
  return out;
}
// two poses mixed (each angle, the root's place), t 0 … 1
export function mixPose(A, B, t) {
  const O = { root: {}, stretch: {}, plant: t < 0.5 ? A.plant : B.plant, free: t < 0.5 ? A.free : B.free };
  for (const k of Object.keys(A.root)) O.root[k] = A.root[k] == null || B.root[k] == null ? (t < 0.5 ? A.root[k] : B.root[k]) : lerp(A.root[k], B.root[k], t);
  for (const k of new Set([...Object.keys(A.stretch), ...Object.keys(B.stretch)])) O.stretch[k] = lerp(A.stretch[k] ?? 1, B.stretch[k] ?? 1, t);
  for (const key of Object.keys(A)) { if (['root', 'stretch', 'plant', 'free'].includes(key)) continue; const a = A[key], b = B[key]; if (typeof a === 'string') O[key] = t < 0.5 ? a : b; else { O[key] = {}; for (const k of Object.keys(a)) O[key][k] = lerp(a[k], b[k] ?? a[k], t); } }
  return O;
}

// ---------- the skeleton ----------
// fk(pose, body) → { joints: named points, frames: named frames (each bone's: y along it from its root, x its front,
// z its outside for the right side), bones: [[name, from, to, length]] } in body space
// (a frame turned about its own axes, as mm(f, rz(t)) and the rest are, without building the turn: each is two of the
// frame's axes mixed. fk is asked for many times a picture (every figure sited, reached, weighted and drawn), so it
// is kept lean)
const turnZ = (f, t) => { const c = Math.cos(t), s = Math.sin(t), a = f[0], b = f[1]; return [[c * a[0] + s * b[0], c * a[1] + s * b[1], c * a[2] + s * b[2]], [c * b[0] - s * a[0], c * b[1] - s * a[1], c * b[2] - s * a[2]], f[2]]; };
const turnX = (f, t) => { const c = Math.cos(t), s = Math.sin(t), a = f[1], b = f[2]; return [f[0], [c * a[0] + s * b[0], c * a[1] + s * b[1], c * a[2] + s * b[2]], [c * b[0] - s * a[0], c * b[1] - s * a[1], c * b[2] - s * a[2]]]; };
const turnY = (f, t) => { const c = Math.cos(t), s = Math.sin(t), a = f[0], b = f[2]; return [[c * a[0] - s * b[0], c * a[1] - s * b[1], c * a[2] - s * b[2]], f[1], [s * a[0] + c * b[0], s * a[1] + c * b[1], s * a[2] + c * b[2]]]; };
const atY = (f, o, y) => [o[0] + f[1][0] * y, o[1] + f[1][1] * y, o[2] + f[1][2] * y]; // (at(f, o, [0, y, 0]))
// part: 'trunk' (the spine, the head and the shoulders only) or 'legs' (the spine and the legs, no arms), for the
// searches that turn one part until it lines up (fromOld, pitchTo): those points and frames where the whole pose
// would have them before it is set on the ground (only directions are wanted of them), no bones
export function fk(P, body = bodyOf(), part = null) {
  const L = body.L, st = P.stretch || {}, S = (k) => st[k] ?? 1, J = {}, Fr = {}, legs = part !== 'trunk', arms = part !== 'legs';
  const root = P.root, base = turnZ(turnX(turnY(I3, root.yaw * R), -root.roll * R), -root.tilt * R); // (turned, dropped to one side, tilted forward)
  const pel = [root.x ?? 0, root.y ?? 0, root.z ?? 0];
  J.pelvis = pel; Fr.pelvis = base;
  // the spine: the lower back from the middle of the pelvis (a little above the hips), then the chest to the neck's root
  const spineJ = (f, a) => turnZ(turnX(turnY(f, a.twist * R), a.side * R), -a.flex * R);
  const lum = spineJ(base, P.lumbar), l5 = at(base, pel, [-0.3, 0.5, 0]); Fr.lumbar = lum; J.l5 = l5;
  const t12 = atY(lum, l5, L.lumbar * S('lumbar')), che = spineJ(lum, P.chest); J.t12 = t12; Fr.chest = che;
  const notch = at(che, t12, [0.35, L.chest * S('chest'), 0]); J.notch = notch;
  const nek = spineJ(che, P.neck), skull = at(nek, notch, [-0.15, L.neck * S('neck'), 0]), hed = spineJ(nek, P.head); J.skull = skull; Fr.neck = nek; Fr.head = hed;
  J.head = at(hed, skull, [0.25, L.head * 0.38, 0]); J.crown = atY(hed, skull, L.head * 0.82);
  const bones = part ? null : [['lumbar', 'l5', 't12'], ['chest', 't12', 'notch'], ['neck', 'notch', 'skull']];
  for (const [s, sg] of [['L', -1], ['R', 1]]) {
    if (legs) {
      // the leg: the hip joint either side of the pelvis
      const hip = at(base, pel, [0, 0, sg * L.hipHalf]), h = P[`hip${s}`];
      const thighF = turnY(turnX(turnZ(base, h.flex * R), -sg * h.abd * R), sg * h.rot * R); Fr[`thigh${s}`] = thighF;
      const knee = atY(thighF, hip, -L.thigh * S(`thigh${s}`)), shinF = turnZ(thighF, -P[`knee${s}`].flex * R); Fr[`shin${s}`] = shinF;
      const ankle = atY(shinF, knee, -L.shin * S(`shin${s}`)), a = P[`ankle${s}`];
      const footF = turnX(turnZ(shinF, a.flex * R), sg * a.inv * R); Fr[`foot${s}`] = footF; // (the foot frame: x along the foot, y up off its sole)
      const heel = at(footF, ankle, [-L.heel, -L.ankle, 0]), ball = at(footF, ankle, [L.ball, -L.ankle, sg * 0.15]);
      const toeF = turnZ(footF, P[`toe${s}`].up * R); Fr[`toe${s}`] = toeF;
      const tip = at(toeF, ball, [L.toes, 0.05, sg * 0.05]);
      J[`hip${s}`] = hip; J[`knee${s}`] = knee; J[`ankle${s}`] = ankle; J[`heel${s}`] = heel; J[`ball${s}`] = ball; J[`toe${s}`] = tip;
      if (bones) bones.push([`thigh${s}`, `hip${s}`, `knee${s}`], [`shin${s}`, `knee${s}`, `ankle${s}`], [`foot${s}`, `heel${s}`, `ball${s}`], [`toes${s}`, `ball${s}`, `toe${s}`]);
    }
    if (!arms) continue;
    // the arm: the collarbone out from the notch to the shoulder, then the upper arm, the forearm, the hand
    const c = P[`clav${s}`], cd = v3.norm([Math.sin(c.prot * R) * Math.cos(c.elev * R) - 0.18, Math.sin(c.elev * R), sg * Math.cos(c.elev * R) * Math.cos(c.prot * R)]);
    const shoulder = v3.add(at(che, notch, v3.mul(cd, L.clav * S('clav'))), app(che, [0, -0.85, 0])); // (the joint under the point of the shoulder)
    if (!part) J[`clav${s}`] = [notch[0], notch[1], notch[2]];
    J[`shoulder${s}`] = shoulder; if (part) continue;
    const sh = P[`shoulder${s}`], upperF = turnY(turnX(turnZ(che, sh.flex * R), -sg * sh.abd * R), sg * sh.rot * R); Fr[`upper${s}`] = upperF;
    const elbow = atY(upperF, shoulder, -L.upper * S(`upper${s}`)), foreF = turnY(turnZ(upperF, P[`elbow${s}`].flex * R), sg * P[`fore${s}`].pron * R); Fr[`fore${s}`] = foreF;
    const wrist = atY(foreF, elbow, -L.fore * S(`fore${s}`)), w = P[`wrist${s}`], handF = turnX(turnZ(foreF, w.flex * R), -sg * w.dev * R); Fr[`hand${s}`] = handF;
    const knuckles = atY(handF, wrist, -L.palm);
    J[`elbow${s}`] = elbow; J[`wrist${s}`] = wrist; J[`knuckles${s}`] = knuckles;
    bones.push([`upper${s}`, `shoulder${s}`, `elbow${s}`], [`fore${s}`, `elbow${s}`, `wrist${s}`], [`palm${s}`, `wrist${s}`, `knuckles${s}`]);
  }
  if (part) return { joints: J, frames: Fr, body, pose: P, part };
  const sk = { joints: J, frames: Fr, bones: bones.map(([n, a, b]) => [n, a, b, v3.len(v3.sub(J[b], J[a]))]), body, pose: P };
  // on the ground: unless the pose puts the body in the air (root.y given), set down by its lowest point under the feet
  if (root.y == null) { let low = Infinity; for (const s of ['L', 'R']) low = Math.min(low, J[`heel${s}`][1] - body.F.footR * 0.7, J[`ball${s}`][1] - body.F.footR * 0.7, J[`toe${s}`][1] - body.F.footR * 0.45, J[`knee${s}`][1] - body.F.kneeR); for (const k in J) J[k] = [J[k][0], J[k][1] - low, J[k][2]]; sk.ground = -low; }
  return sk;
}

// ---------- reaching: two bones to a point ----------
// the angles at the hip and knee (or shoulder and elbow) that put the end of the limb at `want` (body space), the
// middle joint toward `pole` (a direction); the rest of the pose as it is. → a new pose
function twoBoneAngles(P0, body, side, want, pole, limb, sk0 = null) { // (sk0: P0's skeleton, if the caller has it)
  // (in the pose's own space: its root where fk sets it down, held there from now on)
  const P = P0.root.y == null ? { ...P0, root: { ...P0.root, y: fk(P0, body).ground ?? 0 } } : P0;
  const sg = side === 'R' ? 1 : -1, sk = sk0 && P === P0 ? sk0 : fk(P, body), L = body.L, st = P.stretch || {};
  const leg = limb === 'leg', a = leg ? L.thigh * (st[`thigh${side}`] ?? 1) : L.upper * (st[`upper${side}`] ?? 1), b = leg ? L.shin * (st[`shin${side}`] ?? 1) : L.fore * (st[`fore${side}`] ?? 1);
  const rootJ = sk.joints[leg ? `hip${side}` : `shoulder${side}`], parent = leg ? sk.frames.pelvis : sk.frames.chest;
  const d0 = v3.sub(want, rootJ), d = clamp(v3.len(d0), Math.abs(a - b) + 0.05, (a + b) * 0.999), u = v3.norm(d0);
  const ca = (a * a + d * d - b * b) / (2 * a * d), ang = Math.acos(clamp(ca, -1, 1)), side0 = v3.norm(v3.sub(pole, v3.mul(u, v3.dot(pole, u))));
  const d1 = v3.add(v3.mul(u, Math.cos(ang)), v3.mul(side0, Math.sin(ang))), mid = v3.add(rootJ, v3.mul(d1, a)), d2 = v3.norm(v3.sub(v3.add(rootJ, v3.mul(u, d)), mid));
  // (into the parent's frame: the first bone's direction gives the flex and the abduction; where the second bone lies
  // gives the turn and the bend)
  const l1 = app(tr(parent), d1), abd = Math.asin(clamp(sg * l1[2], -1, 1)), flex = Math.atan2(l1[0], -l1[1]);
  const f0 = mm(mm(parent, rz(flex)), rx(-sg * abd)), l2 = app(tr(f0), d2), bend = Math.acos(clamp(-l2[1], -1, 1));
  const rot = leg ? Math.atan2(l2[2], -l2[0]) * sg : Math.atan2(-l2[2], l2[0]) * sg;
  const Q = { ...P }, D = 1 / R;
  if (leg) { Q[`hip${side}`] = { ...P[`hip${side}`], flex: flex * D, abd: abd * D, rot: rot * D }; Q[`knee${side}`] = { flex: bend * D }; }
  else { Q[`shoulder${side}`] = { ...P[`shoulder${side}`], flex: flex * D, abd: abd * D, rot: rot * D }; Q[`elbow${side}`] = { flex: bend * D }; }
  return Q;
}
// the leg to an ankle at `want` (body space, the root where it is), the knee ahead (or toward pole)
export const legTo = (P, body, side, want, pole, sk = null) => twoBoneAngles(P, body, side, want, pole ?? app((sk ?? fk(P, body)).frames.pelvis, [1, 0, 0]), 'leg', sk);
// the arm to a wrist at `want`, the elbow back and out (or toward pole)
export const armTo = (P, body, side, want, pole, sk = null) => twoBoneAngles(P, body, side, want, pole ?? app((sk ?? fk(P, body)).frames.chest, [-1, -0.3, side === 'R' ? 0.5 : -0.5]), 'arm', sk);

// ---------- the body drawn ----------
// Each part is runs of spheres laid along its bone in the bone's own frame (its front x, its outside z), muscle by
// muscle, so it has the shape an athlete's has from whichever side it is seen: the glutes, the quads (the outer sweep,
// the teardrop over the inside of the knee), the hamstrings and the adductors, the kneecap; the calf's two heads high
// on the back of the shin, the Achilles thinning into the heel, the ankle bones; the foot from heel to ball to toes;
// a trunk that narrows to the waist and widens to the chest, the lats flaring under the arms, the pecs, the traps up to
// the neck; the deltoid capping the shoulder, the biceps and triceps, the forearm full below the elbow and thin at the
// wrist; a hand with a palm, fingers and a thumb. A stretched bone (squash and stretch) thins its flesh to keep its
// volume.
const PART = { head: 1, trunk: 2, thighL: 10, shinL: 11, footL: 12, thighR: 14, shinR: 15, footR: 16, upperL: 20, foreL: 21, handL: 22, upperR: 24, foreR: 25, handR: 26, prop: 28 };
export { PART };
// The hands' shapes: each finger's bend (radians) at its knuckle and at its middle joint (index, middle, ring, little),
// how far the fingers fan apart, and the thumb's swing across the palm: an open hand flat, a spread one fanned, a fist
// curled with the thumb over it, a grip curled round a ball or a bar (a C), a point with the index straight
export const HANDS = {
  relaxed: { k: [0.35, 0.45, 0.55, 0.65], m: [0.45, 0.55, 0.65, 0.75], fan: 0.05, thumb: 0.35 },
  open: { k: [0.05, 0.05, 0.05, 0.05], m: [0.05, 0.05, 0.05, 0.05], fan: 0.04, thumb: 0.2 },
  spread: { k: [0, 0, 0, 0], m: [0, 0, 0, 0], fan: 0.28, thumb: -0.25 },
  fist: { k: [1.45, 1.5, 1.5, 1.5], m: [1.5, 1.55, 1.55, 1.5], fan: 0, thumb: 0.95 },
  grip: { k: [0.75, 0.8, 0.85, 0.9], m: [0.9, 0.95, 1.0, 1.0], fan: 0.04, thumb: 0.55 },
  point: { k: [0.0, 1.45, 1.5, 1.5], m: [0.05, 1.55, 1.55, 1.5], fan: 0, thumb: 0.85 },
};
export function draw(scr, P, look, o = {}) {
  const body = o.body || bodyOf(), sk = o.sk || fk(P, body), J = sk.joints, Fr = sk.frames, F = body.F, L = body.L, st = P.stretch || {};
  const z = o.z ?? 2.6, dir = o.dir ?? 1, yaw = o.yaw ?? 0, ph = o.pitch || 0, ax = o.x ?? 80, ay = (o.y ?? 100) + 1;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(ph), sp = Math.sin(ph);
  const turn = (v) => { const d = v[0] * sy + v[2] * cy; return [dir * (v[0] * cy - v[2] * sy), -(v[1] * cp - d * sp), d * cp + v[1] * sp]; };
  const pr = (v) => { const t = turn(v); return [ax + t[0] * z, ay + t[1] * z, t[2] * z]; };
  const out = {}; for (const k of Object.keys(J)) out[k] = pr(J[k]);
  if (o.dry) return out;
  if (!o.join) draw3.layer(scr.w, scr.h); draw3.scale(z);
  // (AN-31 o.pb: this body's parts numbered apart from the others' drawn into the same layer (o.join), so where two
  // bodies touch each keeps its own outline: neither swallows the other, nor loses its own volume)
  const PB0 = o.pb || 0, ball = PB0 ? (x, y, zz, r, tone, part) => draw3.ball(x, y, zz, r, tone, part + PB0) : draw3.ball, thin = (k) => 1 / Math.sqrt(st[k] ?? 1), STR = strokes(pr, z, 1.4);
  const sph = PB0 ? (c, r, tone, part) => STR.sph(c, r, tone, part + PB0) : STR.sph, run = PB0 ? (a, b, ra, rb, tone, part) => STR.run(a, b, ra, rb, tone, part + PB0) : STR.run;
  // a mass on a bone from a to b in frame f: from t0 to t1 along it, set off ahead (x) and to the outside (zs: by side)
  // at each end, its radius r0 to r1
  const mass = (a, b, f, sg, t0, t1, x0, z0, x1, z1, r0, r1, tone, part, k = 1) => run(v3.add(v3.mix(a, b, t0), app(f, [x0 * k, 0, sg * z0 * k])), v3.add(v3.mix(a, b, t1), app(f, [x1 * k, 0, sg * z1 * k])), r0 * k, r1 * k, tone, part);
  const skin = look.skin ?? 2, shirt = look.suit ?? 0, shorts = look.thigh ?? shirt, socks = look.legs ?? W, boots = look.shoes ?? K, sleeve = look.sleeve ?? skin;
  const mid = pr(v3.mix(J.pelvis, J.notch, 0.5))[2];
  // ----- the legs -----
  for (const [s, sg] of [['L', -1], ['R', 1]]) {
    const pt = PART[`thigh${s}`], ps = PART[`shin${s}`], pf = PART[`foot${s}`], tf = Fr[`thigh${s}`], sf = Fr[`shin${s}`], ff = Fr[`foot${s}`];
    if (pr(J[`hip${s}`])[2] < mid - 0.4 * z && Math.abs(cy) > 0.3) { draw3.far(pt); draw3.far(ps); draw3.far(pf); }
    const hip = J[`hip${s}`], knee = J[`knee${s}`], ankle = J[`ankle${s}`], k = thin(`thigh${s}`), kk = thin(`shin${s}`), cut = look.shortsAt ?? 0.42;
    // the glute: from behind the hip on the pelvis, down onto the back of the thigh
    run(at(Fr.pelvis, J.pelvis, [-0.75, 0.25, sg * (L.hipHalf * 0.75)]), v3.add(v3.mix(hip, knee, 0.16), app(tf, [-0.5, 0, sg * 0.3])), F.glute, F.glute * 0.85, shorts, pt);
    const cloth = (t) => (t < cut ? shorts : skin);
    for (const [t0, t1] of [[0, cut], [cut, 1]]) {
      const c = cloth(t0);
      run(v3.mix(hip, knee, t0), v3.mix(hip, knee, t1), lerp(F.thighR * 1.08, F.kneeR, t0) * k, lerp(F.thighR * 1.08, F.kneeR, t1) * k, c, pt); // (the femur's core)
      const seg = (a, b, x0, z0, x1, z1, r0, r1) => { const s0 = Math.max(a, t0), s1 = Math.min(b, t1); if (s1 <= s0) return; const f = (t) => (t - a) / (b - a); mass(hip, knee, tf, sg, s0, s1, lerp(x0, x1, f(s0)), lerp(z0, z1, f(s0)), lerp(x0, x1, f(s1)), lerp(z0, z1, f(s1)), lerp(r0, r1, f(s0)), lerp(r0, r1, f(s1)), c, pt, k); };
      seg(0.1, 0.86, 0.42, 0.05, 0.36, 0, F.quad * 0.86, F.quad * 0.62); // (rectus femoris, down the front)
      seg(0.16, 0.82, 0.12, 0.5, 0.2, 0.36, F.vast, F.vast * 0.7); // (vastus lateralis: the outer sweep)
      seg(0.56, 0.9, 0.3, -0.42, 0.32, -0.2, F.vast * 0.95, F.kneeR * 0.75); // (vastus medialis: the teardrop inside the knee)
      seg(0.04, 0.5, 0.05, -0.5, 0, -0.32, F.add, F.add * 0.72); // (the adductors, high inside)
      seg(0.14, 0.86, -0.44, 0.05, -0.32, 0, F.ham, F.ham * 0.66); // (the hamstrings)
    }
    if (look.baggy) run(hip, v3.mix(hip, knee, cut), (F.thighR * 1.14 + F.quad * 0.2) * k, (F.thighR * 1.06 + F.quad * 0.2) * k, shorts, pt); // (long, loose shorts: cloth hanging off the thigh, not shaped to it)
    sph(v3.add(knee, app(tf, [0.5, 0.15, 0])), F.kneeR * 0.62 * k, skin, pt); // (the kneecap)
    // the shin: the tibia's edge, the calf's two heads high on the back, the soleus under, the Achilles into the heel
    const sockAt = look.sockAt ?? 0.18, sc = (t) => (t < sockAt ? skin : socks);
    run(knee, v3.mix(knee, ankle, sockAt), F.kneeR * kk, lerp(F.kneeR, F.shinR, 0.6) * kk, skin, ps); run(v3.mix(knee, ankle, sockAt), ankle, lerp(F.kneeR, F.shinR, 0.6) * kk, F.ankleR * kk, socks, ps);
    mass(knee, ankle, sf, sg, 0.1, 0.44, -0.5, 0.22, -0.42, 0.18, F.calf * 0.82, F.calf * 0.95, sc(0.3), ps, kk); // (the gastrocnemius, outer head)
    mass(knee, ankle, sf, sg, 0.12, 0.52, -0.5, -0.24, -0.4, -0.18, F.calf * 0.86, F.calf, sc(0.3), ps, kk); // (… and the inner, longer)
    mass(knee, ankle, sf, sg, 0.42, 0.78, -0.32, 0, -0.22, 0, F.sol, F.ankleR * 1.05, socks, ps, kk); // (the soleus)
    mass(knee, ankle, sf, sg, 0.76, 1, -0.24, 0, -0.42, 0, F.ankleR * 0.8, F.ankleR * 0.6, socks, ps, kk); // (the Achilles)
    mass(knee, ankle, sf, sg, 0.08, 0.5, 0.22, 0.2, 0.2, 0.12, F.shinR * 0.8, F.shinR * 0.6, sc(0.2), ps, kk); // (tibialis anterior, by the shin bone)
    for (const zs of [1, -1]) sph(v3.add(ankle, app(sf, [0, 0, sg * zs * 0.34])), F.ankleR * 0.55, socks, ps); // (the ankle bones)
    // the foot (boot): heel, arch, the ball, the toes bent where the toes bend
    const heel = J[`heel${s}`], ballJ = J[`ball${s}`], toe = J[`toe${s}`], up = (p, h) => v3.add(p, app(ff, [0, h, 0]));
    run(up(heel, F.footR * 0.75), up(ballJ, F.footR * 0.62), F.footR * 0.95, F.footR * 0.9, boots, pf);
    run(up(heel, F.footR * 1.15), v3.mix(ankle, up(ballJ, F.footR), 0.55), F.footR * 0.8, F.footR * 0.7, boots, pf); // (the instep, up to the ankle)
    run(up(ballJ, F.footR * 0.62), v3.add(toe, app(Fr[`toe${s}`], [0, F.footR * 0.42, 0])), F.footR * 0.85, F.footR * 0.55, boots, pf);
  }
  // ----- the trunk: rows across it, along a spine bent through the lower back and the chest -----
  const S0 = J.pelvis, S1 = J.t12, S2 = J.notch, spineAt = (u) => (u < 0.42 ? v3.mix(v3.add(S0, app(Fr.pelvis, [0, 0.4, 0])), S1, u / 0.42) : v3.mix(S1, S2, (u - 0.42) / 0.58));
  const frameAt = (u) => (u < 0.42 ? (u < 0.2 ? Fr.pelvis : Fr.lumbar) : Fr.chest);
  // [u, half width, depth radius, push ahead]
  const rows = [[0, F.hipW, F.waistR * 1.08, -0.15], [0.2, F.hipW * 0.92, F.waistR * 1.04, -0.02], [0.4, F.waistW, F.waistR, 0.08], [0.58, F.ribW, F.ribR, 0.16], [0.74, F.chestW, F.chestR, 0.22], [0.86, F.chestW * 0.86, F.chestR * 0.9, 0.12], [0.95, F.chestW * 0.55, F.chestR * 0.72, -0.05], [1, F.chestW * 0.3, F.neckR * 1.25, -0.15]];
  const rowAt = (u) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] <= u) i++; const a = rows[i], b = rows[i + 1], t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, j) => lerp(v, b[j], t)); };
  const pat = o.pat && o.pat !== 'plain' && o.accent != null ? o.pat : null, len0 = v3.len(v3.sub(S2, S0)); // (the kit's pattern: stripes, hoops, halves or a sash, in o.accent)
  const printAt = o.print && (o.print.num != null || o.print.kin) ? printer(o.print, len0 * 1.05) : null; // (GT-4c the shirt's print: the number, the kind, the mark)
  const kt = thin('lumbar') * 0.5 + thin('chest') * 0.5, nSteps = Math.max(6, Math.ceil(v3.len(v3.sub(S2, S0)) * z * 0.9));
  for (let i = 0; i <= nSteps; i++) {
    const u = (i / nSteps) * 0.97, [, hw, r, push] = rowAt(u), f = frameAt(u), c = v3.add(spineAt(u), app(f, [push, 0, 0])), lat = app(f, [0, 0, 1]), n = Math.max(2, Math.ceil(hw * 2 * z * 0.8));
    const cloth = u < 0.22 ? shorts : shirt, U = turn(lat), V = turn(v3.mul(v3.norm(v3.sub(S2, S0)), -1)), Wd = turn(app(f, [1, 0, 0])), v0 = (1 - u) * len0;
    for (let q = 0; q <= n; q++) { const w = ((q / n) * 2 - 1) * hw * kt, p = pr(v3.add(c, v3.mul(lat, w))), rr = r * kt;
      // (a singlet: the top of the chest and the shoulders bare but for a strap over each; the kit's pattern by where on
      // the shirt each pixel is, across it and down it, so it turns and folds with the body)
      const strap = look.bare && u > 0.66 && !(Math.abs(w) > hw * 0.34 && Math.abs(w) < hw * 0.78) && (u > 0.76 || Math.abs(w) >= hw * 0.78);
      const tone = strap ? skin : (pat || printAt) && cloth === shirt ? (nx, ny, nz) => { const nn = [nx, ny, nz], d3 = (a2, b2) => a2[0] * b2[0] + a2[1] * b2[1] + a2[2] * b2[2], uu = w + rr * d3(U, nn), vv = v0 + rr * d3(V, nn); if (printAt) { const pp = printAt(uu, vv, d3(Wd, nn)); if (pp != null) return pp; } if (!pat) return cloth; return patternAt(pat, uu, vv, len0, d3(Wd, nn), o.print?.scale, o.print?.width) ? o.accent : cloth; } : cloth;
      ball(p[0], p[1], p[2], rr * z, tone, PART.trunk); }
  }
  for (const sg of [-1, 1]) {
    run(at(Fr.chest, J.t12, [0.2, L.chest * 0.42, sg * F.ribW * 0.9]), at(Fr.chest, J.t12, [-0.2, L.chest * 0.82, sg * F.chestW * 0.88]), F.lat * 0.8, F.lat, shirt, PART.trunk); // (the lats, flaring up under the arm)
    sph(at(Fr.chest, J.t12, [F.chestR * 0.62, L.chest * 0.72, sg * F.chestW * 0.42]), F.pec, shirt, PART.trunk); // (the pecs)
    run(v3.add(v3.mix(J.notch, J.skull, 0.45), app(Fr.chest, [-0.45, 0, sg * 0.45])), at(Fr.chest, J.notch, [-0.3, -0.45, sg * L.clav * 0.8]), F.trap * 0.8, F.trap, shirt, PART.trunk); // (the traps, sloping from the neck down to the point of the shoulder)
  }
  // ----- the neck and the head -----
  run(J.notch, J.skull, F.neckR * 1.1, F.neckR, look.neck ?? skin, PART.trunk);
  // an animal's head in the round (heads3d.js head3()), set on this neck: its axes are the head joint's own (up its y,
  // out its x), so it nods, tips and turns with the neck and head as posed; o.head3size: its size (the sport's)
  if (o.head3) { const hf = Fr.head, up = app(hf, [0, 1, 0]), k = o.head3size ?? 1;
    o.head3({ sk: { chest: v3.sub(J.skull, up), head: v3.add(J.skull, v3.mul(up, 1.9 * k)), front: app(hf, [1, 0, 0]) }, turn: 0, pr, z, ball, part: PART.head, yaw: o.yaw ?? 0, dir }); }
  else {
    const hf = Fr.head, hc = J.head;
    sph(at(hf, hc, [-0.1, 0.35, 0]), F.headR, skin, PART.head); // (the cranium)
    run(at(hf, hc, [0.45, -0.35, 0]), at(hf, hc, [0.9, -0.9, 0]), F.headR * 0.62, F.headR * 0.45, skin, PART.head); // (the face to the jaw)
    sph(at(hf, hc, [1.35, 0.05, 0]), 0.32, skin, PART.head); // (the nose)
    if (look.hair != null) sph(at(hf, hc, [-0.3, 0.75, 0]), F.headR * 0.9, look.hair, PART.head);
  }
  // ----- the arms -----
  for (const [s, sg] of [['L', -1], ['R', 1]]) {
    const pu = PART[`upper${s}`], pf = PART[`fore${s}`], ph2 = PART[`hand${s}`], uf = Fr[`upper${s}`], ff = Fr[`fore${s}`], hf = Fr[`hand${s}`];
    if (pr(J[`shoulder${s}`])[2] < mid - 0.9 * z && Math.abs(cy) > 0.3) { draw3.far(pu); draw3.far(pf); draw3.far(ph2); }
    const sh = J[`shoulder${s}`], el = J[`elbow${s}`], wr = J[`wrist${s}`], k = thin(`upper${s}`), kf = thin(`fore${s}`), sl = look.sleeveAt ?? 0.4;
    // the deltoid: three heads over the shoulder, down to a point on the outside of the arm
    sph(v3.add(sh, app(Fr.chest, [0, 0.35, sg * 0.15])), F.delt * 0.95, sleeve, pu); // (the point of the shoulder, rounded over the joint)
    for (const [x0, z0] of [[0.32, 0.3], [0, 0.42], [-0.34, 0.28]]) mass(sh, el, uf, sg, -0.06, 0.44, x0, z0, x0 * 0.2, 0.3, F.delt * 0.8, F.bicep * 0.6, sleeve, pu, k);
    run(sh, v3.mix(sh, el, sl), F.upperR * k, lerp(F.upperR, F.elbowR, sl) * k, sleeve, pu); run(v3.mix(sh, el, sl), el, lerp(F.upperR, F.elbowR, sl) * k, F.elbowR * k, skin, pu);
    const ca = (t) => (t < sl ? sleeve : skin);
    mass(sh, el, uf, sg, 0.25, 0.8, 0.34, 0, 0.26, 0, F.bicep, F.bicep * 0.7, ca(0.5), pu, k); // (the biceps)
    mass(sh, el, uf, sg, 0.12, 0.78, -0.34, 0.05, -0.24, 0, F.tricep, F.tricep * 0.65, ca(0.45), pu, k); // (the triceps)
    // the forearm: full below the elbow (the brachioradialis on the thumb side), thin at the wrist
    run(el, v3.mix(el, wr, 0.4), F.elbowR * kf, F.foreR * kf, skin, pf); run(v3.mix(el, wr, 0.4), wr, F.foreR * kf, F.wristR * kf, skin, pf);
    mass(el, wr, ff, sg, 0.05, 0.5, 0.18, 0.25, 0.1, 0.15, F.foreR * 0.95, F.foreR * 0.6, skin, pf, kf);
    // the hand: the palm, the fingers (bent by the hand's shape), the thumb
    const hand = typeof P[`hand${s}`] === 'string' ? HANDS[P[`hand${s}`]] || HANDS.relaxed : P[`hand${s}`], kn = J[`knuckles${s}`], glove = look.glove ?? skin;
    // (the fingers: four from the knuckles, each its own bend, fanned; drawn close up as four, smaller as two pairs
    // whose bends are their mean, since four would run together at a pixel or two each)
    const four = z >= 5, groups = four ? [[0], [1], [2], [3]] : [[0, 1], [2, 3]], across = four ? [-0.33, -0.11, 0.11, 0.33] : [-0.22, 0.22];
    groups.forEach((g, gi) => { const kb = g.reduce((a2, q) => a2 + hand.k[q], 0) / g.length, mb = g.reduce((a2, q) => a2 + hand.m[q], 0) / g.length, zz = across[gi], fanA = (four ? [-1.5, -0.5, 0.5, 1.5][gi] : [-1, 1][gi]) * hand.fan * sg;
      const base = v3.add(kn, app(hf, [0, 0, zz])), f1 = mm(mm(hf, rx(fanA)), rz(kb)), mid1 = v3.add(base, app(f1, [0, -L.fingers * (gi === (four ? 3 : 1) ? 0.42 : 0.5), 0])), f2 = mm(f1, rz(mb)), tip = v3.add(mid1, app(f2, [0, -L.fingers * (gi === (four ? 3 : 1) ? 0.38 : 0.48), 0]));
      const r0 = F.fingerR * (four ? 0.95 : 1.15); run(base, mid1, r0, r0 * 0.92, glove, ph2); run(mid1, tip, r0 * 0.92, r0 * 0.78, glove, ph2); });
    run(v3.add(wr, app(hf, [0, 0, -0.18])), v3.add(kn, app(hf, [0, 0, -0.2])), F.palmR * 0.75, F.palmR * 0.8, glove, ph2); run(v3.add(wr, app(hf, [0, 0, 0.18])), v3.add(kn, app(hf, [0, 0, 0.2])), F.palmR * 0.75, F.palmR * 0.8, glove, ph2); // (the palm, flat: broader than it is thick)
    const tb = at(hf, wr, [0.35, -L.palm * 0.3, -sg * 0.3]), tt = at(mm(hf, rx(sg * hand.thumb)), tb, [0.45 + 0.35 * Math.max(0, hand.thumb - 0.6), -L.fingers * (0.65 - 0.35 * Math.max(0, hand.thumb - 0.6)), -sg * 0.2]); // (folded over the curled fingers in a fist, not hanging below them)
    run(tb, tt, F.fingerR * 1.25, F.fingerR, glove, ph2); // (the thumb)
  }
  // ----- a ball held (o.prop: { hand: 'L' | 'R' | 'both', r: its radius in units, tone, shape: 'football', how: 'tuck', m: units a metre }) -----
  // drawn in the same pass as the body, so the fingers curl over it where they are in front and the body never shows
  // through it: in one hand, in front of the palm (a hand's fingers curl to its frame's +x) and down along the fingers;
  // in both, between the two, or in the nearer one if the hands are too far apart to hold it together
  if (o.prop) { const r = o.prop.r ?? 1.53, inHand = (s) => v3.add(J[`knuckles${s}`], app(Fr[`hand${s}`], [r * 0.9, -L.fingers * 0.35, 0]));
    let c; if (o.prop.hand === 'both') { const a = inHand('L'), b = inHand('R'); c = v3.len(v3.sub(a, b)) < r * 2.6 ? v3.mix(a, b, 0.5) : pr(a)[2] < pr(b)[2] ? a : b; } else c = inHand(o.prop.hand === 'L' ? 'L' : 'R');
    if (o.prop.shape !== 'football') sph(c, r, o.prop.tone ?? W, PART.prop);
    else { // (a football: 11 inches long, a prolate leather egg with a lace along its top; o.prop.how: 'tuck' along the
      // carrying forearm, its nose in the hand and its back end against the elbow, high and tight; else held out in the
      // hand or hands, its nose forward from the chest)
      const s = o.prop.hand === 'L' ? 'L' : 'R', half = 0.14 * (o.prop.m ?? 12.7), rad = 0.085 * (o.prop.m ?? 12.7);
      let ax, ctr;
      if (o.prop.how === 'tuck') { ax = v3.norm(v3.sub(J[`knuckles${s}`], J[`elbow${s}`])); ctr = v3.add(J[`knuckles${s}`], v3.mul(ax, -half * 0.75)); ctr = v3.add(ctr, app(Fr.chest, [0, 0, s === 'R' ? -rad * 0.4 : rad * 0.4])); }
      else { ax = v3.norm(app(Fr.chest, [1, 0.15, 0])); ctr = c; }
      const n = 7; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, q = v3.add(ctr, v3.mul(ax, u * half)); sph(q, rad * Math.sqrt(Math.max(0.05, 1 - u * u)), o.prop.tone ?? S, PART.prop); }
      const up = app(Fr.chest, [0, 1, 0]); for (const u of [-0.25, 0, 0.25]) sph(v3.add(v3.add(ctr, v3.mul(ax, u * half)), v3.mul(up, rad * 0.95)), rad * 0.2, W, PART.prop); } } // (the lace)
  draw3.soft((a, b) => (a === PART.trunk && (b === PART.thighL || b === PART.thighR)) || (b === PART.trunk && (a === PART.thighL || a === PART.thighR)));
  // (an arm across the trunk or a thigh always parted from it by its line of shadow, close as a hanging arm lies to the
  // body's side: else a sleeve the shirt's colour is lost in the shirt at the size the TV shows a player)
  const limb = (k) => k % 32 >= PART.upperL && k % 32 <= PART.handR, under = (k) => k % 32 === PART.trunk || (k % 32 >= PART.thighL && k % 32 <= PART.shinR);
  draw3.hard((a, b) => limb(a) && under(b));
  if (!o.hold) draw3.paint(scr);
  return out;
}
