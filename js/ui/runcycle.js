// The run, from reference (docs/ANIMATION.md, "Judging the animation", the run family). Walk, jog, run and sprint
// are one cycle whose numbers come from measured running, not drawn poses: the step rate and the time a foot is on
// the ground by the speed (Nagahara-style regressions over 3–10 m/s: steps a second 0.31x + 1.58, contact
// 0.78·x^−0.89 s), the thigh at touchdown and toe-off about half a radian either side of vertical, the knee by phase
// (about 20–35° bent at touchdown, 40–45° at mid-stance, 15–20° at toe-off, 100–135° in the swing), the trunk leant
// 2–9° (an elite sprinter's trunk is 81–84° from the ground), the arms swinging against the legs, the elbows bent.
//
// It is built to the body, not traced: the bones are one length at every frame; the foot on the ground stays on its
// spot of ground while the body passes over it (the hips are as high as that leg, at its knee bend, lets them be; the
// heel lifts late in the stance, the toe still down); the swinging leg goes through its keys eased (no key is a stop);
// both feet are off the ground between steps above a walk, the hips rising and falling once a step.
//
//   runPose(v, phase) → the eleven joints (pix.js order: head, neck, hip, the far arm, the near arm, the far leg, the
//   near leg), facing right, the ground at 0, pose units. v: the ground speed in pixels a second at the close-ups'
//   scale (PX_M, about 41 a metre; or pxm); phase: 0 … 1 a stride, 0 the near foot coming down.
//   cycleLen(v): a stride's length in those pixels (two steps); phase = ground covered / cycleLen. runPoseM(x, phase),
//   cycleM(x): the same by metres a second and metres (for a picture at its own scale: Grid Iron's, DribbleHoops').
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from './pix.js';

export const BONE = { thigh: 4.5, shin: 4.5, trunk: 7, neck: 3, upper: 4, fore: 3.3 };
// the foot, ankle to the ball of the foot (about 15 cm; the rig's boots are drawn to it, athlete.js): a foot rolling up
// onto its toes pivots round that point, so the ankle comes forward and up as the heel lifts and the toe stays put
export const FOOT = 1.58;
// The scale is the legs': the rig (athlete.js) draws a pose's leg, 9.2 units from the hips to the sole, as the
// build's own leg, about 0.92 m on a 1.75 m body (the leg is 0.53 of the height), so a pose unit along the legs is
// about 10 cm whatever the build. The close-ups draw the Globall build at 3.1 pixels its unit and 1.315 of those a pose
// unit (its legS): about 41 pixels a metre on the grass.
export const U_M = 10, PX_M = 3.1 * 1.315 * U_M;
const R = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));

// the shape of the run by its speed (m/s): the knee at touchdown, mid-stance, toe-off and the top of the swing; the
// thigh's farthest forward in the swing; the lean; the arms' swing and the elbow's bend; the bounce; where the foot
// lands ahead of the hips (a share of the ground the stance covers)
const SHAPES = [
  { x: 0, td: 4, mid: 12, to: 30, sw: 55, fwd: 22, lean: 2, arm: 14, el: 18, elsw: 6, bob: 0.2, land: 0.36 }, // a walk
  { x: 1.5, td: 6, mid: 16, to: 34, sw: 65, fwd: 25, lean: 3, arm: 18, el: 25, elsw: 8, bob: 0.26, land: 0.37 },
  { x: 2.6, td: 20, mid: 38, to: 15, sw: 100, fwd: 35, lean: 5, arm: 30, el: 80, elsw: 15, bob: 0.3, land: 0.33 }, // a jog
  { x: 4.5, td: 25, mid: 42, to: 18, sw: 120, fwd: 50, lean: 7, arm: 45, el: 88, elsw: 22, bob: 0.26, land: 0.34 }, // a run
  { x: 8, td: 33, mid: 45, to: 20, sw: 135, fwd: 72, lean: 9, arm: 62, el: 85, elsw: 30, bob: 0.2, land: 0.38 }, // a sprint
];
export function shapeAt(x) {
  let k = 0; while (k < SHAPES.length - 2 && x > SHAPES[k + 1].x) k++;
  const a = SHAPES[k], b = SHAPES[k + 1], t = clamp((x - a.x) / (b.x - a.x), 0, 1), o = {};
  for (const key of Object.keys(a)) o[key] = lerp(a[key], b[key], t);
  return o;
}
// steps a second and seconds a foot is down, by the speed (m/s): a walk's below about 2 m/s, the run's regressions
// above, joined smoothly
const walkRate = (x) => 1.72 + 0.26 * x, runRate = (x) => 0.31 * Math.max(x, 2) + 1.58, walkDuty = (x) => 0.63 - 0.025 * Math.min(x, 2), runDuty = (x) => (0.78 * Math.max(x, 2) ** -0.89 * runRate(x)) / 2;
const blendW = (x) => ease((x - 1.75) / 0.7); // (0: walking, 1: running: people change from one to the other at about 2 m/s, over a step or two)
export const stepRate = (x) => lerp(walkRate(x), runRate(x), blendW(x));
export const duty = (x) => lerp(walkDuty(x), runDuty(x), blendW(x)); // (the share of a stride each foot is on the ground)
export const cycleM = (x) => (2 * Math.max(0.05, x)) / stepRate(Math.max(0.05, x)); // (a stride, metres, at x m/s)
export const cycleLen = (v, pxm = PX_M) => cycleM(v / pxm) * pxm; // (… in pixels, at v pixels a second)

const reach = (k) => Math.sqrt(BONE.thigh ** 2 + BONE.shin ** 2 + 2 * BONE.thigh * BONE.shin * Math.cos(k * R)); // (hip to ankle, the knee bent k degrees)
// the foot's pitch through the stance (radians; > 0 the heel up, the toe down; < 0 the toe up, on the heel): a walk
// and a jog land on the heel, toe up, and roll flat; a sprint lands on the ball of the foot; all roll up onto the toe
// to push off (the foot at about 55° to the ground at toe-off, the ankle about 12 cm up)
function pitchOf(s, S) {
  const td = S.x < 2.6 ? lerp(-0.32, -0.18, clamp(S.x / 2.6, 0, 1)) : lerp(-0.18, 0.22, clamp((S.x - 2.6) / 5.4, 0, 1)), h0 = S.x < 2 ? 0.5 : 0.42, top = S.x < 2 ? 0.96 : 1;
  if (s < 0.16) return td * (1 - ease(s / 0.16)) + (td > 0 ? 0 : 0);
  if (s < h0) return 0;
  const q = (s - h0) / (1 - h0); return top * q * q * (3 - 2 * q) * (0.6 + 0.4 * q);
}
// a leg, by its own phase u (0 its foot coming down): where the ankle is from the hips' line (x; y up off the ground:
// heel) as the body passes over the foot's spot (the point on the ground: the heel or the flat foot, then the ball of the
// foot, which stays put), the foot's pitch, the knee's bend (deg) the stance asks for and the hips' height it gives
function stanceOf(u, S, D, d, at = null) {
  const s = u / d, k = s < 0.45 ? lerp(S.td, S.mid, ease(s / 0.45)) : lerp(S.mid, S.to, ease((s - 0.45) / 0.55));
  const pitch = pitchOf(s, S), tip = at ?? S.land * D + FOOT - s * D; // (the ball of the foot, on the ground, the ground going back under the body; or where it was put down, at)
  const heel = pitch > 0 ? FOOT * Math.sin(pitch) : 0, ax = tip - FOOT * (pitch > 0 ? Math.cos(pitch) : 1);
  const r = reach(k), dx = clamp(ax, -0.97 * r, 0.97 * r); // (the foot is where it is; only the height it would give the hips is kept to the leg's reach)
  return { xf: ax, heel, k, pitch, h: heel + Math.sqrt(Math.max(0, r * r - dx * dx)) };
}
// two bones from a to b, the joint bent forward (toward +x)
function knee(a, b, l1, l2, fwd = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), 1e-6, l1 + l2 - 1e-6), c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), ang = Math.acos(clamp(c, -1, 1)), base = Math.atan2(dy, dx);
  const t = base - fwd * ang; return [a[0] + l1 * Math.cos(t), a[1] + l1 * Math.sin(t)];
}
// the hips' height at a phase: a walk vaults over the leg on the ground, highest as the hips pass over the foot and
// lowest as the weight changes feet (about 2 cm either way); a run bounces on it, lowest at mid-stance with the knee
// bent most and highest in the air between steps (about 7 cm in a jog, 5 in a sprint). Either way never higher than
// the legs on the ground reach, the knee nearly straight (the knee's bend is then what those legs need: two-bone reach)
export const softMin = (a, b, k = 0.25) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
function hipAt(ph, S, D, d) {
  const legU = [ph, (ph + 0.5) % 1], w = ease((S.x - 1.7) / 0.9), wave = Math.cos(4 * Math.PI * (ph - d / 2)); // (1 at each mid-stance)
  // (the run's wave set as high as the legs let it be where they reach furthest, at touchdown and at toe-off, so it is
  // the wave all the way round and not cut off there)
  const lim = (q) => q.heel + Math.sqrt(Math.max(0, REACH_WALK * REACH_WALK - q.xf * q.xf)) - 0.02;
  const edge = Math.min(lim(stanceOf(0, S, D, d)), lim(stanceOf(d - 1e-6, S, D, d))) - 0.06, top = Math.min(reach(S.mid), edge - S.bob * (1 - Math.cos(2 * Math.PI * d)));
  const walk = reach(S.mid) - S.bob + S.bob * wave, run = top + S.bob - S.bob * wave;
  const wv = lerp(walk, run, w);
  // (each leg's reach holds the hips down while its foot is on the ground, and is already holding them as the foot comes
  // down and still as it leaves, so the hips never drop at once when a foot lands: no jump)
  let h = wv;
  for (const u of legU) {
    if (u < d) { h = Math.min(h, softMin(wv, lim(stanceOf(u, S, D, d)))); continue; }
    const s = (u - d) / (1 - d), near = s > 0.8 ? ease((s - 0.8) / 0.2) : s < 0.2 ? 1 - ease(s / 0.2) : 0;
    if (near > 0) h = Math.min(h, lerp(wv, softMin(wv, lim(stanceOf(s > 0.5 ? 0 : d - 1e-6, S, D, d))), near));
  }
  return h;
}
const REACH_WALK = Math.sqrt(2 * 4.5 * 4.5 * (1 + Math.cos(6 * Math.PI / 180))); // (hip to ankle, the knee 6° bent)
// a planted leg's thigh (degrees forward of vertical) and knee bend (degrees), by the hips' height and the foot's spot
function anglesOf(h, foot) {
  const kq = knee([0, -h], foot, BONE.thigh, BONE.shin), th = Math.atan2(kq[0], kq[1] + h) / R, sh = Math.atan2(foot[0] - kq[0], foot[1] - kq[1]) / R;
  return [th, th - sh];
}
// a stance leg's angles at its own phase u (the leg's phase; the stride's is u, or u - 0.5 for the far leg)
const plantedAt = (u, off, S, D, d) => { const q = stanceOf(u, S, D, d); return anglesOf(hipAt((u + off) % 1, S, D, d), [q.xf, -q.heel]); };
// cubic Hermite: from p0 (slope m0) to p1 (slope m1) over t 0 … 1 (slopes per unit t)
const herm = (p0, m0, p1, m1, t) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1; };
// how high the swinging foot is kept off the grass at least, through the swing (units): never skimming it
const clearOf = (s, x) => (0.35 + 0.2 * Math.min(x, 4)) * Math.sin(Math.PI * clamp(s, 0, 1));
// the swing leg from its thigh and knee angles (degrees) and the hips' height
const legFK = (h, th, k) => { const kn = [BONE.thigh * Math.sin(th * R), -h + BONE.thigh * Math.cos(th * R)], sh = (th - k) * R; return [kn, [kn[0] + BONE.shin * Math.sin(sh), kn[1] + BONE.shin * Math.cos(sh)]]; };
const SWING = new Map();
// The swing is a path for the foot (from the hips forward, and up off the grass), and the hip and knee are what
// reaching it takes (two bones, the knee forward). Its four keys: toe-off, where the stance leaves the foot, going
// as fast as it was; the tuck, the knee folded most (a walk's foot a hand off the grass behind, a sprint's heel up
// under the seat); the reach, the thigh at its highest with the shin hanging from it; touchdown, where the stance
// takes the foot, already sweeping back at the speed of the ground under it (so a foot does not land still moving:
// no skid; and as it leaves: no jump). The path runs smoothly through them (each key's speed from the keys either side).
function swingKeys(S, D, d, x) {
  const key = x.toFixed(4); if (SWING.has(key)) return SWING.get(key);
  const P = 0.66 - 0.08 * clamp((x - 3) / 5, 0, 1), Q = 0.3 - 0.06 * clamp((x - 2.5) / 5, 0, 1), sw = 1 - d, e = 0.004;
  // (a stance point: the ankle from the hips forward, its height off the grass; the swing's own s runs 0 … 1)
  const at = (u) => { const q = stanceOf(u, S, D, d); return [q.xf, q.heel]; };
  const to = at(d - 1e-6), to1 = at(d - e), td = at(0), td1 = at(e);
  const vTO = [((to[0] - to1[0]) / e) * sw, ((to[1] - to1[1]) / e) * sw], vTD = [((td1[0] - td[0]) / e) * sw, ((td1[1] - td[1]) / e) * sw];
  // (the leg's angles at toe-off, for where the tuck and the reach put the foot)
  const thTO = plantedAt(d - 1e-6, 0, S, D, d)[0], hT = hipAt(d + Q * sw, S, D, d), hR = hipAt(d + P * sw, S, D, d);
  const run = clamp((x - 1.6) / 3, 0, 1), sprint = clamp((x - 4) / 4, 0, 1);
  const fT = legFK(hT, lerp(thTO, S.fwd, lerp(0.42, 0.5, sprint)), S.sw)[1], kR = lerp(16, S.fwd - lerp(0, 12, sprint) + 6, run), fR = legFK(hR, S.fwd, kR)[1];
  const tuck = [fT[0], Math.max(-fT[1], lerp(1.1, 2.8, run))], reach0 = [Math.max(fR[0], td[0] + lerp(0.3, 1.2, run)), Math.max(-fR[1], lerp(0.7, 1.2, run))];
  // (the reach kept inside the leg's length, with room: the knee a little bent at it)
  const rl = Math.hypot(reach0[0], hR - reach0[1]), rmax = 0.93 * (BONE.thigh + BONE.shin), reach = rl > rmax ? [(reach0[0] * rmax) / rl, hR - ((hR - reach0[1]) * rmax) / rl] : reach0;
  const vT = [(reach[0] - to[0]) / P, (reach[1] - to[1]) / P * 0.4], vR = [(td[0] - tuck[0]) / (1 - Q), (td[1] - tuck[1]) / (1 - Q)];
  const o = { P, Q, keys: [[0, to, vTO], [Q, tuck, vT], [P, reach, vR], [1, td, vTD]] };
  if (SWING.size > 400) SWING.clear(); SWING.set(key, o); return o;
}
function swingFoot(K, s) {
  let i = 0; while (i < K.keys.length - 2 && s > K.keys[i + 1][0]) i++;
  const [s0, a, va] = K.keys[i], [s1, b, vb] = K.keys[i + 1], L = s1 - s0, t = clamp((s - s0) / L, 0, 1);
  return [herm(a[0], va[0] * L, b[0], vb[0] * L, t), herm(a[1], va[1] * L, b[1], vb[1] * L, t)];
}
// is the near leg's (0) or far leg's (1) foot on the ground at this phase (for the checks: a planted foot must not move)
// (the point of a planted foot that stays put: the ball of the foot, FOOT ahead of the ankle at its pitch)
export const contactX = (foot, pitch) => foot[0] + FOOT * Math.cos(Math.max(0, pitch || 0));
// is the far (0) or near (1) foot on the ground at this phase
export function planted(v, phase, pxm = PX_M) { const x = Math.max(0, v / pxm), d = duty(x), ph = ((phase % 1) + 1) % 1; return [(ph + 0.5) % 1 < d, ph < d]; } // (far, near: as the pitch is)
export const runPose = (v, phase, pxm = PX_M) => runPoseM(Math.max(0, v / pxm), phase);
// the same by the speed in metres a second
// o: a runner's own feet as runner() keeps them, when the speed is changing: plant [far, near], where the ball of each
// foot on the ground is from the hips (units); off [far, near], how far each foot left the ground from where the cycle
// at this speed would have it leave (the swing makes that up in its first third)
export function runPoseM(x, phase, o = {}) {
  const S = shapeAt(o.shapeX ?? x), d = duty(x), D = d * cycleM(x) * (o.um ?? U_M); // (D: ground the stance covers, units; o.um: pose units a metre along the legs of the build drawn, U_M unless said)
  const ph = ((phase % 1) + 1) % 1, legU = [ph, (ph + 0.5) % 1]; // (the near leg, the far leg)
  let h = hipAt(ph, S, D, d); const K = swingKeys(S, D, d, x);
  // (a runner's own planted feet, when the speed is changing, may be further from the hips than the cycle's: the hips
  // come down to let the leg reach them, never the leg stretched)
  if (o.plant) legU.forEach((u, li) => { const leg = 1 - li, at = o.plant[leg]; if (at == null || !(u < (o.duty?.[leg] ?? d))) return; const q = stanceOf(u, S, D, o.duty[leg], at); h = Math.min(h, softMin(h, q.heel + Math.sqrt(Math.max(0, REACH_WALK ** 2 - q.xf * q.xf)) - 0.02)); });
  const hip = [0, -h];
  const legs = legU.map((u, li) => {
    const leg = 1 - li, dl = o.duty?.[leg] ?? d; // (o's order: far, near; a foot's stance as long as the speed it was put down at gave it)
    if (u < dl) { const q = stanceOf(u, S, D, dl, o.plant ? o.plant[leg] : null), foot = [q.xf, -q.heel]; return { knee: knee(hip, foot, BONE.thigh, BONE.shin), foot, pitch: q.pitch }; }
    // the swing: the foot along its path, never through the grass, never further than the leg reaches; the knee forward
    const dTO = o.from?.[leg] ?? d, s = clamp((u - dTO) / (1 - dTO), 0, 1), xs = o.swingX?.[leg] ?? x, Kl = xs === x ? K : swingKeys(shapeAt(xs), duty(xs) * cycleM(xs) * U_M, duty(xs), xs), f0 = swingFoot(Kl, s), fade = 1 - ease(s / 0.35), off = o.off ? o.off[leg] * fade : 0, f = [f0[0] + off, f0[1] + (o.offY ? o.offY[leg] * fade : 0)], y = Math.max(f[1], clearOf(s, x));
    let foot = [f[0], -y]; const dx = foot[0] - hip[0], dy = foot[1] - hip[1], L = Math.hypot(dx, dy), far = BONE.thigh + BONE.shin - 0.01;
    // (a reach past 95% of the leg is eased in toward the hips rather than cut off at it: a leg coming straight, not one
    // snapped straight)
    const Ls = L > 0.95 * far ? far * (0.95 + 0.05 * Math.tanh((L / far - 0.95) / 0.05)) : L; if (Ls < L) foot = [hip[0] + (dx * Ls) / L, hip[1] + (dy * Ls) / L];
    const kn = knee(hip, foot, BONE.thigh, BONE.shin);
    return { knee: kn, foot, pitch: null };
  });
  // the trunk, the head over it; the arms against the legs (the near arm back as the near leg comes through)
  const lean = S.lean * R, neck = [hip[0] + BONE.trunk * Math.sin(lean), hip[1] - BONE.trunk * Math.cos(lean)], head = [neck[0] + BONE.neck * Math.sin(lean * 0.6), neck[1] - BONE.neck * Math.cos(lean * 0.6)];
  const swingOf = (u) => -Math.cos(2 * Math.PI * (u - d * 0.5)); // (+1: that leg's foot farthest forward)
  const arm = (u) => { const w = -swingOf(u), a = (S.arm * w + S.lean * 0.5) * R, el = (S.el + S.elsw * w) * R, e = [neck[0] + BONE.upper * Math.sin(a), neck[1] + BONE.upper * Math.cos(a)];
    return [e, [e[0] + BONE.fore * Math.sin(a + el), e[1] + BONE.fore * Math.cos(a + el)]]; };
  const [nearE, nearH] = arm(legU[0]), [farE, farH] = arm(legU[1]);
  const P = []; P[HEAD] = head; P[NECK] = neck; P[HIP] = hip; P[EB] = farE; P[HB] = farH; P[EF] = nearE; P[HF] = nearH; P[KB] = legs[1].knee; P[FB] = legs[1].foot; P[KF] = legs[0].knee; P[FF] = legs[0].foot;
  // (for the rig, athlete.js: the feet's pitch where they are on the ground, far then near, so a foot up on its toes is
  // drawn with the toe on the grass; and free: the pose puts itself on the ground, both feet off it in the air, so the
  // rig is not to stand it back on it)
  P.pitch = [legs[1].pitch, legs[0].pitch]; P.free = true;
  return P;
}

// A runner whose speed changes: vAt(t) the speed (pixels a second at the close-ups' scale, pxm a metre, at a body k
// times their size), from t0 at phase p0. Each foot is put down where the cycle puts it at that moment's speed and is
// kept on that spot of ground until it leaves it, however the runner speeds up or slows down meanwhile (at a steady
// speed that is exactly the cycle's own). → (t) → the pose at t
export function runner(vAt, o = {}) {
  const t0 = o.t0 ?? 0, p0 = o.p0 ?? 0, k = o.k ?? 1, pxm = (o.pxm ?? PX_M) * k, pxu = pxm / U_M, DT = 1 / 96;
  // (a foot the body has gone past: further back than this speed's toe-off, or too far back for the leg to reach it
  // with the hips where the stride carries them)
  const behind = (x, ph, u, dl, tip) => { const S = shapeAt(x), d = duty(x), D = d * cycleM(x) * U_M; if (tip < tipNom(x, d - 1e-6) - 0.05) return true; const q = stanceOf(Math.min(u, dl - 1e-6), S, D, dl, tip); return q.heel + Math.sqrt(Math.max(0, REACH_WALK ** 2 - q.xf * q.xf)) < hipAt(((ph % 1) + 1) % 1, S, D, d) - 0.03 && q.xf < 0; };
  const tipNom = (x, u) => { const S = shapeAt(x), d = duty(x), D = d * cycleM(x) * U_M; return S.land * D + FOOT - (u / d) * D; };
  return (t) => {
    let ph = p0, X = 0, xc = null, tGo = null; const spot = [null, null], off = [0, 0], offY = [0, 0], down = [false, false], dl = [null, null], last = [null, null], xTO = [null, null];
    const legsU = (p) => [(((p + 0.5) % 1) + 1) % 1, ((p % 1) + 1) % 1]; // (far, near)
    for (let q = t0; ; q += DT) {
      const h = Math.min(DT, t - q), v = Math.max(0, vAt(Math.min(q, t))), x = v / pxm, us = legsU(ph); // (pixels a second on the picture: the body k times the size, k times the pixels a metre)
      for (const i of [0, 1]) {
        // (a foot comes down as its phase comes round (or, at the start, if the cycle has it down), and stays down, on
        // that spot, as long as the stance of the speed it came down at: dl)
        const wrapped = last[i] != null && us[i] < last[i] - 0.5;
        // (put down where its swing brings it: the swing's path is the pace it left the ground at, xTO; o.from: a pose it
        // starts out of, its feet where they stand)
        if (!down[i] && (wrapped || (last[i] == null && us[i] < duty(x)))) { down[i] = true; dl[i] = duty(x); spot[i] = X + (last[i] == null && o.from ? o.from[i ? 10 : 8][0] + FOOT : tipNom(xTO[i] ?? x, Math.min(us[i], dl[i] - 1e-6))) * pxu; }
        // (and it leaves as its stance runs out, or sooner if the body has gone over it as far as this speed's toe-off:
        // a runner speeding up takes quicker steps than the speed they began at)
        else if (down[i] && (us[i] >= dl[i] || wrapped || behind(x, ph, us[i], dl[i], (spot[i] - X) / pxu))) {
          // (left the ground: how far from where the cycle at this pace leaves it, along and up, for the swing to make up)
          const S = shapeAt(x), dn = duty(x), Dn = dn * cycleM(x) * U_M, tip = (spot[i] - X) / pxu, q = stanceOf(Math.min(us[i], dl[i] - 1e-6), S, Dn, dl[i], tip), nq = stanceOf(dn - 1e-6, S, Dn, dn);
          down[i] = false; dl[i] = Math.min(dl[i], us[i]); xTO[i] = x; off[i] = q.xf - nq.xf; offY[i] = q.heel - nq.heel; }
        last[i] = us[i]; }
      if (h <= 1e-9) {
        // (the carriage, the lean, the arms, the bounce, by the pace the steps are being taken at, xc, which follows the speed
        // down a moment late: a runner pulling up is still carried as a runner for a step or two)
        const P = runPoseM(x, ph, { plant: [0, 1].map((i) => (down[i] ? (spot[i] - X) / pxu : null)), off, offY, duty: [0, 1].map((i) => (down[i] ? dl[i] : 0)), from: dl.map((q) => q ?? duty(x)), swingX: xTO.map((q) => q ?? x), shapeX: Math.max(x, xc ?? x) });
        // (setting off from a pose, o.from: that pose while still, the run taking over as the pace comes up, the feet on
        // the ground where they stood)
        if (!o.from) return P;
        const wf = tGo == null ? 0 : ease(clamp((t - tGo) / 0.4, 0, 1)); if (wf >= 1) return P; // (over the first 0.4 s from setting off)
        const M = P.map((q, j) => [o.from[j][0] + (q[0] - o.from[j][0]) * wf, o.from[j][1] + (q[1] - o.from[j][1]) * wf]); M.free = true; M.pitch = wf > 0 ? P.pitch.slice() : [0, 0]; // (still: both feet flat on the ground as they stand)
        // (a foot down is where the run holds it, on its spot; the knee bent to it)
        for (const [kj, fj, i] of [[KB, FB, 0], [KF, FF, 1]]) if (P.pitch[i] != null) { const l1 = Math.hypot(M[kj][0] - M[HIP][0], M[kj][1] - M[HIP][1]), l2 = Math.hypot(M[fj][0] - M[kj][0], M[fj][1] - M[kj][1]); M[fj] = P[fj].slice(); M[kj] = knee(M[HIP], M[fj], l1, l2); }
        return M;
      }
      // (the steps turned over at the speed's own rate; slowing down, the rate falls behind the speed, a third of a second
      // or so: a runner pulling up takes short quick steps, not long slow ones, and is not left hanging in the air)
      const vm = Math.max(0, vAt(q + h / 2)), xm = vm / pxm; if (tGo == null && xm > 0.05) tGo = q; xc = xc == null || xm >= xc ? xm : xc + (xm - xc) * Math.min(1, h / 0.3);
      ph += ((h * stepRate(Math.max(0.05, xc))) / 2) * Math.sqrt(clamp(xm / 0.35, 0, 1)); X += vm * h; // (and stopped, the steps stop)
    }
  };
}
