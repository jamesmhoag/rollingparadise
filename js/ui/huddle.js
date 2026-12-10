// GB-2a the huddle, bodies that fit together: each man's pose written on the rig (hands on his knees, bent in at the
// hips, his head up to the passer), the ten in a horseshoe shoulder to shoulder and the passer stood at its open end
// facing them, the ring as small as their own bodies let it be and no smaller. Nobody's limbs go through anybody's
// (another man's or his own): every body is a set of capsules (the trunk, the pads, the helmet, each bone of the arms
// and legs, at his own size and his own flesh, weight.js) and the layout is the tightest ring where no two men's
// capsules overlap more than pads squashing together does.
import { pose, fk, armTo, v3 } from './body.js';
import { heftBody } from './weight.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// (the man in the ring: bent in at the hips, knees soft, hands on the knees, the head up and in; the passer stood tall,
// leaning in a little, a hand out as he calls it)
const MAN = { spine: { flex: 34 }, root: { tilt: 22 }, hip: { flex: 38, abd: 9, rot: 6 }, knee: { flex: 34 }, ankle: { flex: 14 }, look: { flex: -34 }, wrist: { flex: -20 }, hand: 'relaxed' };
const QB = { spine: { flex: 14 }, hip: { flex: 12, abd: 7 }, knee: { flex: 10 }, ankle: { flex: 2 }, look: { flex: -8 }, shoulder: { L: { flex: 8, abd: 20 }, R: { flex: 52, abd: 14, rot: 20 } }, elbow: { L: { flex: 20 }, R: { flex: 70 } }, hand: 'relaxed' };
const RIGS = new Map();
// → the pose on the rig, for this body (its own lengths; the flesh does not change the angles)
export function huddleRig(body, qb = false) {
  const key = `${body.kind}:${body.F.thighR.toFixed(2)}:${qb ? 'q' : 'm'}`; /* (his own flesh: a big man's hands sit further out on his knees) */ if (RIGS.has(key)) return RIGS.get(key);
  let P = pose(qb ? QB : MAN);
  if (!qb) { // (each hand on the front of its knee, a little above it and to the outside, the elbow out)
    for (const s of ['L', 'R']) { const J = fk(P, body).joints, k = J[`knee${s}`], sg = s === 'R' ? 1 : -1, tr = body.F.thighR + 0.2, want = [k[0] + tr * 0.75 + body.F.palmR, k[1] + 1.3, k[2] + sg * (tr * 0.55 + 0.3)];
      P = armTo(P, body, s, want, [-0.3, -0.2, sg]); }
  }
  RIGS.set(key, P); return P;
}

// ---- the bodies as capsules (body space: x forward, y up, z to his right; units of the rig) ----
export function capsules(P, body) {
  const J = fk(P, body).joints, F = body.F, out = [], c = (part, a, b, r) => out.push({ part, a, b, r });
  c('trunk', J.pelvis, J.notch, F.chestR * 0.85); c('pads', J.shoulderL, J.shoulderR, F.delt + 0.25); c('hips', J.hipL, J.hipR, F.glute * 0.85);
  c('head', J.head, J.head, F.headR * 1.12); // (the helmet over it)
  for (const s of ['L', 'R']) {
    c(`upper${s}`, J[`shoulder${s}`], J[`elbow${s}`], (F.upperR + F.bicep) * 0.85); c(`fore${s}`, J[`elbow${s}`], J[`wrist${s}`], F.foreR + 0.2); c(`hand${s}`, J[`wrist${s}`], J[`knuckles${s}`], F.palmR);
    c(`thigh${s}`, J[`hip${s}`], J[`knee${s}`], F.thighR + 0.2); c(`shin${s}`, J[`knee${s}`], J[`ankle${s}`], F.calf); c(`foot${s}`, J[`heel${s}`], J[`toe${s}`], F.footR);
  }
  return out;
}
// (into the world: yards, at [x, z] on the grass, facing the angle th; s: yards a unit)
const place = (C, at, th, s) => { const f = [Math.cos(th), Math.sin(th)], r = [-Math.sin(th), Math.cos(th)], w = (p) => [at[0] + s * (p[0] * f[0] + p[2] * r[0]), s * p[1], at[1] + s * (p[0] * f[1] + p[2] * r[1])];
  return C.map((x) => ({ part: x.part, a: w(x.a), b: w(x.b), r: x.r * s })); };
// the closest two segments get (Lumelsky's: the parameters clamped)
function segDist(p1, q1, p2, q2) {
  const d1 = v3.sub(q1, p1), d2 = v3.sub(q2, p2), r = v3.sub(p1, p2), a = v3.dot(d1, d1), e = v3.dot(d2, d2), f = v3.dot(d2, r);
  let s, t; if (a < 1e-9 && e < 1e-9) return v3.len(r);
  if (a < 1e-9) { s = 0; t = clamp(f / e, 0, 1); } else { const c = v3.dot(d1, r); if (e < 1e-9) { t = 0; s = clamp(-c / a, 0, 1); } else { const b = v3.dot(d1, d2), dn = a * e - b * b; s = dn > 1e-9 ? clamp((b * f - c * e) / dn, 0, 1) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } } }
  return v3.len(v3.sub(v3.add(p1, v3.mul(d1, s)), v3.add(p2, v3.mul(d2, t))));
}
const overlap = (x, y) => x.r + y.r - segDist(x.a, x.b, y.a, y.b);
// → how far two placed bodies go into each other at the worst (yards; ≤ 0: apart), and where
export function clipBetween(A, B) { let worst = -Infinity, at = null; for (const x of A) for (const y of B) { const o = overlap(x, y); if (o > worst) { worst = o; at = `${x.part}/${y.part}`; } } return { worst, at }; }
// a body against itself: the arms against the trunk and the legs, the head against the knees and the hands; the parts
// that meet at a joint (a bone and the next one, the pads and the upper arm) left out. → the worst (units) and where
const SELF = [['foreL', 'thighL'], ['foreR', 'thighR'], ['handL', 'thighL'], ['handR', 'thighR'], ['foreL', 'trunk'], ['foreR', 'trunk'], ['upperL', 'thighL'], ['upperR', 'thighR'], ['head', 'thighL'], ['head', 'thighR'], ['head', 'handL'], ['head', 'handR'], ['foreL', 'shinL'], ['foreR', 'shinR'], ['shinL', 'shinR'], ['handL', 'hips'], ['handR', 'hips']];
export function selfClip(P, body) { const C = Object.fromEntries(capsules(P, body).map((x) => [x.part, x])); let worst = -Infinity, at = null; for (const [p, q] of SELF) { const o = overlap(C[p], C[q]); if (o > worst) { worst = o; at = `${p}/${q}`; } } return { worst, at }; }

// GB-2a the layout: men [{ i, qb, h (his height, yards), heft (0 … 1, weight.js) }], body (the sport's), → [{ i, at
// [x, z] round [0, 0], face [x, z] (where he looks) }] with the ring at its tightest; the passer at the open end (+x).
// SQUASH: how far pads and flesh may press into each other (yards), as men shoulder to shoulder do.
export const SQUASH = 0.035;
const LAYOUTS = new Map();
export function huddleLayout(men, body) {
  const key = men.map((m) => `${m.i}:${m.h.toFixed(2)}:${m.heft.toFixed(1)}`).join(','); if (LAYOUTS.has(key)) return LAYOUTS.get(key);
  const qb = men.find((m) => m.qb), ring = men.filter((m) => !m.qb), shape = (m) => { const b = heftBody(body, m.heft), s = m.h / body.height; return { b, s, C: capsules(huddleRig(b, m.qb), b) }; };
  const S = new Map(men.map((m) => [m, shape(m)]));
  const placed1 = (m, at, th) => { const { C, s } = S.get(m); return place(C, at, th, s); };
  const face = (at) => Math.atan2(-at[1], -at[0]); // (in to the middle)
  // (round the ring at radius R, each man at the least angle past the one before him where the two press together no
  // more than SQUASH, so the ring is shoulder to shoulder at each man's own size; then the horseshoe turned so its
  // mouth is at +x, and the passer stood in the mouth facing in)
  const build = (R) => {
    const out = []; let ang = 0, prev = null;
    for (const m of ring) {
      if (prev) { let lo = ang, hi = ang + Math.PI / 2; for (let n = 0; n < 18; n++) { const mid = (lo + hi) / 2, at = [Math.cos(mid) * R, Math.sin(mid) * R]; if (clipBetween(prev.B, placed1(m, at, face(at))).worst > SQUASH) lo = mid; else hi = mid; } ang = hi; }
      const at = [Math.cos(ang) * R, Math.sin(ang) * R]; prev = { m, B: placed1(m, at, face(at)) }; out.push({ m, ang });
    }
    const turn = Math.PI - ang / 2; // (the horseshoe's middle behind, at -x)
    const L = out.map((x) => { const a2 = x.ang + turn, at = [Math.cos(a2) * R, Math.sin(a2) * R]; return { m: x.m, at, th: face(at) }; });
    if (qb) { const at = [R * 0.9, 0]; L.push({ m: qb, at, th: face(at) }); }
    return { L, span: ang };
  };
  const worstOf = (L) => { const B = L.map((x) => placed1(x.m, x.at, x.th)); let w = -Infinity; for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) w = Math.max(w, clipBetween(B[a], B[b]).worst); return w; };
  // (the least radius where the horseshoe closes no further than leaves the passer his room in its mouth, and nobody
  // presses into anybody past SQUASH)
  let R = 0.9, X = build(R);
  for (let n = 0; n < 120 && worstOf(X.L) > SQUASH; n++) { R += 0.03; X = build(R); }
  const out = X.L.map((x) => ({ i: x.m.i, at: x.at, face: [0, 0], th: x.th })); out.R = R; out.worst = worstOf(X.L);
  LAYOUTS.set(key, out); if (LAYOUTS.size > 200) LAYOUTS.clear(); return out;
}
