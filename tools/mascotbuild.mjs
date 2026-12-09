// GT-6f the mascots in action (docs/GRIDIRON.md): a sports mark wants the animal at full stretch (the cat pouncing, the
// bull charging, the stallion at the gallop, the hawk stooping, the shark breaking water), which no free icon set draws.
// So they are built: a skeleton posed for the move (a quadruped's gallop, pounce, charge or leap; a bird's swoop; a fish's
// leap; a snake's strike; an insect's dive; an ape's knuckle charge), every bone a tapered limb (two circles and the hull
// round them), and on it the species' own head, ears, horns, antlers, mane, tusks, beak, fins and tail. Facing right, in
// a unit box, y down. → { parts: [[polys, 'f' | 'd' | 'x']] }, the same parts as the icon art (content/logoart.js)

const TAU = Math.PI * 2;
const circ = ([x, y], r, n = 14) => Array.from({ length: n }, (_, k) => [x + r * Math.cos((k / n) * TAU), y + r * Math.sin((k / n) * TAU)]);
// the convex hull of points (monotone chain)
function hull(P) {
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (up.length > 1 && cross(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// a limb: from a (radius ra) to b (radius rb), round at both ends
export const cap = (a, ra, b, rb) => hull([...circ(a, ra), ...circ(b, rb)]);
// a chain of limbs through points with their radii
const chain = (pts, rs) => pts.slice(1).map((p, k) => cap(pts[k], rs[k], p, rs[k + 1]));
// a smooth tube along points (Catmull-Rom), its radius going from r0 to r1 (or by a function of 0 … 1)
function tube(pts, r0, r1, steps = 6) {
  const S = [], P = [pts[0], ...pts, pts.at(-1)];
  for (let k = 1; k < P.length - 2; k++) for (let s = 0; s < steps; s++) { const t = s / steps, [p0, p1, p2, p3] = [P[k - 1], P[k], P[k + 1], P[k + 2]], f = (i) => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t * t * t); S.push([f(0), f(1)]); }
  S.push(pts.at(-1)); const R = (u) => (typeof r0 === 'function' ? r0(u) : r0 + (r1 - r0) * u);
  return S.slice(1).map((p, k) => cap(S[k], R(k / (S.length - 1)), p, R((k + 1) / (S.length - 1))));
}
const ell = ([x, y], rx, ry, rot = 0, n = 18) => Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, c = Math.cos(rot), s = Math.sin(rot); return [x + rx * Math.cos(a) * c - ry * Math.sin(a) * s, y + rx * Math.cos(a) * s + ry * Math.sin(a) * c]; });
// a head's parts placed: local x forward, y down, at o, turned by ang, scaled by k
const place = (polys, o, ang, k) => polys.map((p) => p.map(([x, y]) => [o[0] + k * (x * Math.cos(ang) - y * Math.sin(ang)), o[1] + k * (x * Math.sin(ang) + y * Math.cos(ang))]));
const tri = (a, b, c) => [a, b, c];
const mirror = (polys) => polys.map((p) => p.map(([x, y]) => [1 - x, y]).reverse());

// ---- heads, side on (local units: the skull about one across; x forward) ----
const fangs = (x0, x1, y, n, len, up = false) => Array.from({ length: n }, (_, k) => { const x = x0 + ((x1 - x0) * (k + 0.5)) / n, w = ((x1 - x0) / n) * 0.42; return tri([x - w, y], [x + w, y], [x, y + (up ? -len : len)]); });
const HEADS = {
  cat: (o = {}) => ({ f: [circ([0.42, 0.02], 0.5), cap([0.7, 0.12], 0.3, [1.08, 0.16], 0.2), cap([0.62, 0.42], 0.18, [1.0, o.roar ? 0.62 : 0.4], 0.11), hull([[0.1, -0.3], [0.38, -0.36], [0.2, -0.72]]),
    ...(o.mane ? [hull([...circ([0.2, 0.05], 0.72), [-0.55, 0.5], [-0.5, -0.5]]), ...Array.from({ length: 9 }, (_, k) => { const a = -2.2 + k * 0.52; return tri([0.1 + 0.55 * Math.cos(a), 0.05 + 0.55 * Math.sin(a)], [0.1 + 0.55 * Math.cos(a + 0.4), 0.05 + 0.55 * Math.sin(a + 0.4)], [0.1 + 1.05 * Math.cos(a + 0.2), 0.05 + 1.05 * Math.sin(a + 0.2)]); })] : [])],
    d: [...fangs(0.72, 1.05, 0.3, 2, 0.16)], x: [ell([0.62, -0.08], 0.09, 0.05, -0.3), ...(o.roar ? [hull([[0.62, 0.26], [1.12, 0.3], [1.0, 0.5], [0.66, 0.36]])] : [])] }),
  dog: (o = {}) => ({ f: [circ([0.35, 0], 0.42), cap([0.55, 0.05], 0.28, [1.3, 0.12], 0.13), cap([0.5, 0.3], 0.14, [1.18, o.roar ? 0.48 : 0.3], 0.08), hull([[0.05, -0.25], [0.35, -0.3], [0.08, -0.9]]), hull([[0.2, -0.28], [0.45, -0.3], [0.32, -0.82]])],
    d: [...fangs(0.8, 1.2, 0.2, 3, 0.12)], x: [ell([0.55, -0.1], 0.08, 0.04, -0.3), ...(o.roar ? [hull([[0.6, 0.2], [1.3, 0.2], [1.2, 0.4], [0.6, 0.3]])] : [])] }),
  bear: () => ({ f: [circ([0.4, 0], 0.5), cap([0.6, 0.08], 0.32, [1.12, 0.2], 0.2), cap([0.55, 0.36], 0.16, [1.0, 0.5], 0.1), circ([0.15, -0.42], 0.18)], d: [...fangs(0.72, 1.05, 0.34, 2, 0.13)], x: [ell([0.62, -0.06], 0.07, 0.05), hull([[0.66, 0.3], [1.1, 0.34], [1.0, 0.44], [0.66, 0.38]])] }),
  horse: () => ({ f: [cap([0.15, -0.05], 0.34, [1.2, 0.42], 0.24), hull([[0.05, -0.3], [0.22, -0.36], [0.05, -0.8]]), ...Array.from({ length: 6 }, (_, k) => tri([-0.1 - k * 0.22, -0.2 + k * 0.08], [-0.25 - k * 0.22, 0.1 + k * 0.1], [-0.55 - k * 0.24, -0.45 + k * 0.05]))], d: [], x: [ell([0.42, 0.0], 0.08, 0.05, 0.4), ell([1.15, 0.36], 0.07, 0.05)] }),
  bull: (o = {}) => ({ f: [cap([0.2, 0], 0.46, [0.95, 0.42], 0.32), ...tube([[0.25, -0.3], [0.6, -0.62], [1.0, -0.72], [1.25, -0.5]], 0.17, 0.035), ...tube([[0.05, -0.3], [-0.15, -0.72], [0.2, -0.95]], 0.14, 0.03), ...(o.beard ? [hull([[0.5, 0.5], [0.9, 0.6], [0.55, 1.1]])] : [])], d: [], x: [ell([0.48, -0.06], 0.08, 0.05, 0.3), ell([1.0, 0.55], 0.07, 0.05)] }),
  ram: () => ({ f: [cap([0.25, 0.05], 0.4, [1.0, 0.45], 0.24), ...tube([[0.25, -0.3], [-0.2, -0.45], [-0.45, -0.1], [-0.35, 0.35], [0.0, 0.45], [0.2, 0.2]], 0.24, 0.07)], d: [], x: [ell([0.6, 0.02], 0.07, 0.05, 0.4)] }),
  stag: () => ({ f: [cap([0.2, 0], 0.34, [1.05, 0.32], 0.16), hull([[0.0, -0.25], [0.2, -0.3], [-0.2, -0.65]]), ...[1, -1].flatMap((sd) => { const b = sd > 0 ? [0.3, -0.3] : [0.15, -0.3], top = [b[0] - 0.1 + sd * 0.1, -1.4], mid = [(b[0] + top[0]) / 2, -0.85]; return [...tube([b, mid, top], 0.07, 0.03), ...tube([mid, [mid[0] + 0.35, -1.15]], 0.05, 0.02), ...tube([[mid[0], -1.1], [mid[0] - 0.3, -1.3]], 0.04, 0.02), ...tube([[b[0], -0.55], [b[0] + 0.35, -0.75]], 0.05, 0.02)]; })], d: [], x: [ell([0.52, -0.04], 0.07, 0.05, 0.3)] }),
  boar: () => ({ f: [hull([[0.0, -0.45], [0.55, -0.35], [1.2, 0.05], [1.22, 0.4], [0.55, 0.5], [-0.1, 0.35]]), hull([[0.1, -0.4], [0.3, -0.45], [0.1, -0.8]]), ...Array.from({ length: 6 }, (_, k) => tri([-0.05 - k * 0.15, -0.4 + k * 0.05], [-0.2 - k * 0.15, -0.35 + k * 0.06], [-0.15 - k * 0.15, -0.7 + k * 0.03]))], d: [...tube([[0.85, 0.35], [0.95, 0.05], [0.8, -0.15]], 0.07, 0.02)], x: [ell([0.55, -0.12], 0.07, 0.05)] }),
  // a rhino: the long heavy head, the great horn up off the nose and the small one behind it, the ear back
  rhino: () => ({ f: [hull([[-0.05, -0.35], [0.5, -0.3], [1.2, 0.1], [1.25, 0.42], [0.6, 0.55], [-0.1, 0.4]]), ...tube([[0.95, 0.05], [1.1, -0.35], [1.0, -0.75]], 0.16, 0.02), ...tube([[0.6, -0.22], [0.66, -0.45], [0.6, -0.6]], 0.1, 0.02), hull([[0.05, -0.3], [0.2, -0.35], [-0.05, -0.75]])], d: [], x: [ell([0.42, -0.06], 0.06, 0.035, 0.2)] }),
  rabbit: () => ({ f: [circ([0.4, 0], 0.4), cap([0.55, 0.1], 0.26, [0.9, 0.2], 0.18), ...tube([[0.2, -0.3], [0.0, -0.9], [-0.25, -1.4]], 0.14, 0.09), ...tube([[0.35, -0.3], [0.3, -0.95], [0.15, -1.45]], 0.13, 0.08)], d: [], x: [ell([0.58, -0.08], 0.08, 0.06)] }),
};
// the species: its plan, how it moves, its head and its build
export const SPECIES = {
  bear: { plan: 'quad', pose: 'charge', head: ['bear'], bulk: 1.3, leg: 0.065, tail: 'stub' },
  stag: { plan: 'quad', pose: 'leap', head: ['stag'], bulk: 0.85, leg: 0.03, tail: 'stub', hk: 0.2 },
  wolf: { plan: 'quad', pose: 'gallop', head: ['dog', { roar: true }], bulk: 0.9, leg: 0.035, tail: 'brush' },
  lion: { plan: 'quad', pose: 'pounce', head: ['cat', { mane: true, roar: true }], bulk: 1.1, leg: 0.05, tail: 'tuft' },
  panther: { plan: 'quad', pose: 'pounce', head: ['cat', { roar: true }], bulk: 0.95, leg: 0.045, tail: 'long' },
  cougar: { plan: 'quad', pose: 'gallop', head: ['cat', { roar: true }], bulk: 0.95, leg: 0.042, tail: 'long' },
  stallion: { plan: 'quad', pose: 'rear', head: ['horse'], bulk: 1.05, leg: 0.035, tail: 'flow', hk: 0.22 },
  bull: { plan: 'quad', pose: 'charge', head: ['bull'], bulk: 1.3, leg: 0.05, tail: 'whip' },
  bison: { plan: 'quad', pose: 'charge', head: ['bull', { beard: true }], bulk: 1.35, leg: 0.05, tail: 'whip', hump: true },
  ram: { plan: 'quad', pose: 'charge', head: ['ram'], bulk: 1.05, leg: 0.035, tail: 'stub' },
  boar: { plan: 'quad', pose: 'charge', head: ['boar'], bulk: 1.15, leg: 0.035, tail: 'whip' },
  rhino: { plan: 'quad', pose: 'charge', head: ['rhino'], bulk: 1.45, leg: 0.06, tail: 'whip', hk: 0.2 },
  jackrabbit: { plan: 'quad', pose: 'leap', head: ['rabbit'], bulk: 0.8, leg: 0.04, tail: 'puff', hk: 0.17 },
  hawk: { plan: 'bird', beak: 'hook', wing: 'broad' }, falcon: { plan: 'bird', beak: 'hook', wing: 'point' }, condor: { plan: 'bird', beak: 'hook', wing: 'broad', bald: true },
  raven: { plan: 'bird', beak: 'thick', wing: 'broad' }, mallard: { plan: 'bird', beak: 'bill', wing: 'point' },
  shark: { plan: 'fish', kind: 'shark' }, marlin: { plan: 'fish', kind: 'marlin' }, cobra: { plan: 'snake' }, hornet: { plan: 'insect' }, gorilla: { plan: 'ape' },
};
// the quadruped's poses: hip, chest, the neck's end, each leg's two joints (front reaching, front tucked, hind pushing,
// hind tucked), the head's angle
const POSES = {
  gallop: { H: [0.3, 0.46], C: [0.62, 0.43], N: [0.76, 0.31], ang: 0.15, legs: [[[0.8, 0.53], [0.95, 0.53]], [[0.66, 0.63], [0.56, 0.67]], [[0.18, 0.6], [0.04, 0.68]], [[0.36, 0.63], [0.48, 0.71]]] },
  pounce: { H: [0.28, 0.58], C: [0.58, 0.42], N: [0.7, 0.3], ang: 0.05, legs: [[[0.76, 0.34], [0.94, 0.36]], [[0.74, 0.47], [0.92, 0.5]], [[0.2, 0.7], [0.1, 0.86]], [[0.3, 0.74], [0.22, 0.88]]] },
  charge: { H: [0.3, 0.42], C: [0.6, 0.48], N: [0.74, 0.54], ang: 0.35, legs: [[[0.71, 0.67], [0.8, 0.84]], [[0.58, 0.68], [0.5, 0.84]], [[0.19, 0.62], [0.07, 0.78]], [[0.33, 0.64], [0.3, 0.84]]] },
  leap: { H: [0.3, 0.5], C: [0.62, 0.38], N: [0.73, 0.26], ang: -0.1, legs: [[[0.75, 0.48], [0.82, 0.6]], [[0.7, 0.5], [0.74, 0.62]], [[0.16, 0.6], [0.02, 0.7]], [[0.2, 0.62], [0.06, 0.74]]] },
  rear: { H: [0.38, 0.64], C: [0.55, 0.36], N: [0.62, 0.2], ang: -0.25, legs: [[[0.72, 0.36], [0.76, 0.5]], [[0.66, 0.42], [0.7, 0.56]], [[0.32, 0.8], [0.3, 0.97]], [[0.46, 0.8], [0.48, 0.97]]] },
};
function quad(S, out) {
  const P = POSES[S.pose], b = S.bulk, lr = S.leg, f = out.f, mid = [(P.H[0] + P.C[0]) / 2, (P.H[1] + P.C[1]) / 2 + 0.03 * b];
  f.push(...tube([P.H, mid, P.C], (u) => (0.085 + 0.04 * u) * b), cap(P.C, 0.085 * b, P.N, 0.06 * b)); // (the body, deeper at the chest; the neck)
  if (S.hump) f.push(ell([P.C[0] - 0.05, P.C[1] - 0.09], 0.15, 0.11, -0.3));
  P.legs.forEach(([k, e], n) => { const root = n < 2 ? P.C : P.H, front = n < 2, top = [root[0] + (k[0] - root[0]) * 0.4, root[1] + (k[1] - root[1]) * 0.4], ang = Math.atan2(k[1] - root[1], k[0] - root[0]);
    f.push(ell(top, (front ? 0.07 : 0.085) * Math.sqrt(b), (front ? 0.045 : 0.06) * Math.sqrt(b), ang)); // (the shoulder and the thigh, the muscle on the bone)
    f.push(...chain([root, k, e], [lr * 2.1, lr * 1.15, lr * 0.95]), ell(e, lr * 1.5, lr * 1.0, ang)); }); // (the leg tapering to the paw or the hoof)
  // the tail, by kind
  const back = [P.H[0] - 0.06, P.H[1] - 0.04];
  if (S.tail === 'brush') f.push(...tube([back, [0.12, 0.38], [0.02, 0.42]], 0.035, 0.05));
  else if (S.tail === 'long') f.push(...tube([back, [0.12, 0.4], [0.04, 0.3], [0.02, 0.2]], 0.025, 0.015));
  else if (S.tail === 'tuft') { f.push(...tube([back, [0.12, 0.5], [0.04, 0.42]], 0.02, 0.012)); f.push(ell([0.03, 0.41], 0.035, 0.025)); }
  else if (S.tail === 'flow') f.push(...tube([back, [0.22, 0.6], [0.12, 0.75], [0.04, 0.82]], 0.05, 0.02));
  else if (S.tail === 'whip') f.push(...tube([back, [0.16, 0.36], [0.08, 0.3]], 0.015, 0.012), ell([0.07, 0.29], 0.025, 0.02));
  else if (S.tail === 'puff') f.push(circ(back, 0.05));
  else f.push(circ(back, 0.03));
  const [name, o] = S.head, H = HEADS[name](o || {}), k = S.hk ?? 0.19 * Math.sqrt(b), at = [P.N[0] - 0.03, P.N[1] - 0.01];
  f.push(...place(H.f, at, P.ang, k)); out.d.push(...place(H.d, at, P.ang, k)); out.x.push(...place(H.x, at, P.ang, k));
}
// a bird stooping: the body down the diagonal, the wings up and back (the far one behind), the tail fanned, the talons out
function bird(S, out) {
  const f = out.f, pt = S.wing === 'point';
  f.push(...tube([[0.16, 0.72], [0.34, 0.6], [0.56, 0.46]], 0.05, 0.12)); // (the body, tail to chest)
  f.push(circ([0.66, 0.36], S.bald ? 0.06 : 0.075)); if (S.bald) f.push(ell([0.58, 0.44], 0.1, 0.06, -0.5)); // (the head; a condor's bare, its ruff)
  // the beak
  if (S.beak === 'hook') f.push(hull([[0.7, 0.32], [0.8, 0.34], [0.83, 0.39], [0.79, 0.43], [0.76, 0.39], [0.7, 0.41]]));
  else if (S.beak === 'thick') f.push(hull([[0.7, 0.32], [0.86, 0.37], [0.7, 0.42]]));
  else f.push(hull([[0.7, 0.34], [0.86, 0.36], [0.86, 0.4], [0.7, 0.41]]));
  out.x.push(circ([0.68, 0.34], 0.014));
  // the wings: the arm (shoulder to wrist) and the hand (wrist to tip) as the leading edge, the covert over them, and the
  // flight feathers fanned back off them, each a tapered quill (a broad wing's fingered tip, a pointed one's swept)
  const wing = (sh, wr, tip, dir) => { const n = pt ? 7 : 9, edge = [], at = (u) => u < 0.5 ? [sh[0] + (wr[0] - sh[0]) * u * 2, sh[1] + (wr[1] - sh[1]) * u * 2] : [wr[0] + (tip[0] - wr[0]) * (u - 0.5) * 2, wr[1] + (tip[1] - wr[1]) * (u - 0.5) * 2];
    const rot = (d, a) => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)];
    for (let k = n; k >= 0; k--) { const u = k / n, b = at(u), len = pt ? 0.07 + 0.16 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) * (1 - 0.35 * u) : 0.1 + 0.12 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2)) + (u > 0.8 ? 0.05 : 0), d2 = rot(dir, pt ? 0.75 * u : 0.35 * u);
      const tipK = [b[0] + d2[0] * len, b[1] + d2[1] * len], back = at(Math.max(0, u - 0.5 / n)), dn = rot(dir, pt ? 0.75 * (u - 0.5 / n) : 0.35 * (u - 0.5 / n)), notch = [back[0] + dn[0] * len * 0.72, back[1] + dn[1] * len * 0.72];
      edge.push(tipK); if (k > 0) edge.push(notch); }
    return [[sh, at(0.25), wr, at(0.75), tip, ...edge]]; };
  f.push(...wing([0.5, 0.44], [0.36, 0.18], pt ? [0.06, 0.1] : [0.12, 0.04], [-0.45, 0.89]), ...wing([0.57, 0.42], [0.6, 0.16], pt ? [0.44, -0.02] : [0.5, -0.04], [-0.75, 0.66]));
  // the tail fan, the talons
  f.push(hull([[0.18, 0.7], [0.02, 0.86], [0.08, 0.92], [0.22, 0.78]]));
  if (S.beak !== 'bill') f.push(...chain([[0.5, 0.56], [0.62, 0.66], [0.72, 0.7]], [0.03, 0.022, 0.016]), ...tube([[0.72, 0.7], [0.78, 0.74], [0.79, 0.79]], 0.012, 0.005), ...tube([[0.72, 0.7], [0.78, 0.68], [0.82, 0.7]], 0.012, 0.005));
  else f.push(hull([[0.42, 0.6], [0.5, 0.72], [0.58, 0.7], [0.5, 0.6]]));
}
// a fish breaking the water: the body arched up, its fins, the tail forked; a shark's jaws open, a marlin's bill and sail
function fish(S, out) {
  const f = out.f, shark = S.kind === 'shark', body = [[0.06, 0.72], [0.28, 0.5], [0.55, 0.36], [shark ? 0.95 : 0.82, shark ? 0.36 : 0.34]];
  f.push(...tube(body, (u) => 0.025 + 0.11 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (shark ? 1.05 : 0.85)));
  f.push(hull([[0.08, 0.72], [-0.02, 0.56], [0.02, 0.7], [-0.04, 0.88], [0.1, 0.76]])); // (the tail)
  if (shark) { f.push(hull([[0.42, 0.34], [0.5, 0.12], [0.58, 0.32]]), hull([[0.52, 0.48], [0.5, 0.62], [0.62, 0.5]])); out.x.push(hull([[0.76, 0.41], [1.0, 0.36], [0.98, 0.5], [0.78, 0.44]])); out.d.push(...fangs(0.8, 0.93, 0.405, 4, 0.028), ...fangs(0.8, 0.93, 0.448, 4, 0.028, true)); out.x.push(circ([0.8, 0.31], 0.015)); }
  else { f.push(hull([[0.3, 0.44], [0.34, 0.12], [0.5, 0.14], [0.6, 0.34]]), cap([0.82, 0.34], 0.015, [1.04, 0.28], 0.004)); out.x.push(circ([0.79, 0.31], 0.015)); }
  out.d.push(...tube([[0.0, 0.9], [0.2, 0.86], [0.4, 0.92], [0.6, 0.86], [0.8, 0.9]], 0.012, 0.012)); // (the water it left)
}
// a cobra up to strike: the coil, the body rising, the hood spread, the mouth open, the fangs
function snake(S, out) {
  const f = out.f; void S;
  f.push(...tube([[0.15, 0.84], [0.45, 0.9], [0.72, 0.84], [0.62, 0.72], [0.4, 0.7], [0.45, 0.5], [0.58, 0.34], [0.7, 0.3]], (u) => 0.03 + 0.05 * (1 - Math.abs(u - 0.5) * 1.5)));
  f.push(ell([0.6, 0.32], 0.08, 0.16, 0.4)); // (the hood)
  f.push(hull([[0.66, 0.24], [0.86, 0.26], [0.92, 0.32], [0.84, 0.34], [0.68, 0.32]]), hull([[0.7, 0.36], [0.88, 0.42], [0.7, 0.42]]));
  out.d.push(tri([0.84, 0.33], [0.86, 0.33], [0.855, 0.39]), ...tube([[0.88, 0.37], [0.97, 0.35], [1.0, 0.31]], 0.006, 0.003)); out.x.push(circ([0.74, 0.27], 0.012));
}
// a hornet diving: thorax, the striped abdomen and its sting, the head and its jaws, wings up, legs reaching
function insect(S, out) {
  const f = out.f; void S;
  f.push(ell([0.56, 0.44], 0.1, 0.08, 0.3), ell([0.33, 0.6], 0.2, 0.11, 0.55), circ([0.72, 0.37], 0.07), tri([0.14, 0.74], [0.2, 0.7], [0.02, 0.86]));
  for (const k of [0, 1, 2]) out.x.push(ell([0.24 + k * 0.08, 0.66 - k * 0.055], 0.025, 0.11, 0.55 + 1.57));
  f.push(hull([[0.76, 0.4], [0.84, 0.42], [0.8, 0.46]]), hull([[0.76, 0.34], [0.84, 0.32], [0.8, 0.38]]));
  out.d.push(ell([0.42, 0.24], 0.2, 0.07, -0.7), ell([0.52, 0.22], 0.18, 0.06, -0.95));
  for (const [a, b, c] of [[[0.6, 0.5], [0.72, 0.6], [0.84, 0.58]], [[0.56, 0.52], [0.62, 0.66], [0.72, 0.7]], [[0.5, 0.52], [0.48, 0.68], [0.56, 0.78]]]) f.push(...chain([a, b, c], [0.018, 0.014, 0.008]));
}
// a gorilla's knuckle charge: shoulders high, the arms down to the knuckles, the head low and forward
function ape(S, out) {
  const f = out.f; void S;
  f.push(cap([0.32, 0.52], 0.14, [0.56, 0.38], 0.19), circ([0.74, 0.4], 0.11), hull([[0.66, 0.32], [0.86, 0.36], [0.86, 0.46], [0.7, 0.5]]));
  f.push(...chain([[0.6, 0.42], [0.74, 0.6], [0.86, 0.82]], [0.09, 0.07, 0.065]), ...chain([[0.5, 0.42], [0.56, 0.62], [0.62, 0.84]], [0.08, 0.06, 0.06]));
  f.push(...chain([[0.3, 0.58], [0.18, 0.7], [0.2, 0.86]], [0.09, 0.07, 0.055]), ...chain([[0.34, 0.6], [0.36, 0.74], [0.42, 0.86]], [0.08, 0.06, 0.05]));
  out.x.push(ell([0.78, 0.38], 0.03, 0.015), hull([[0.8, 0.45], [0.86, 0.44], [0.84, 0.47]]));
}
const PLANS = { quad, bird, fish, snake, insect, ape };
// every outline wound the one way (so overlaps add under the non-zero rule and never cancel into holes)
const area = (p) => p.reduce((a, [x, y], k) => { const [u, v] = p[(k + 1) % p.length]; return a + x * v - u * y; }, 0) / 2;
const wind = (p) => (area(p) < 0 ? p.slice().reverse() : p);
// cut a polygon to a box (Sutherland–Hodgman: the box is convex, so any outline clips cleanly)
function clip(P, [x0, y0, x1, y1]) {
  const edges = [[(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]];
  let out = P;
  for (const [inside, cut] of edges) { const src = out; out = []; for (let k = 0; k < src.length; k++) { const a = src[(k + src.length - 1) % src.length], b = src[k]; if (inside(b)) { if (!inside(a)) out.push(cut(a, b)); out.push(b); } else if (inside(a)) out.push(cut(a, b)); } if (!out.length) break; }
  return out;
}
// fit the parts to the unit square (centred, a margin round), wound one way, cut to a window first where given
function finish(out, win) {
  let parts = [[out.f, 'f'], [out.d, 'd'], [out.x, 'x']].filter(([p]) => p.length);
  if (win) parts = parts.map(([P, t]) => [P.map((p) => clip(p, win)).filter((p) => p.length > 2 && Math.abs(area(p)) > 1e-6), t]).filter(([p]) => p.length);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [P] of parts) for (const p of P) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const k = 0.92 / Math.max(x1 - x0, y1 - y0), ox = 0.5 - ((x0 + x1) / 2) * k, oy = 0.5 - ((y0 + y1) / 2) * k;
  return parts.map(([P, t]) => [P.map((p) => wind(p.map(([x, y]) => [ox + x * k, oy + y * k]))), t]);
}
// a species in action → parts as the art has them
export function actionOf(id) {
  const S = SPECIES[id]; if (!S) return null; const out = { f: [], d: [], x: [] }; PLANS[S.plan](S, out); return finish(out);
}
// where each non-quadruped's head sits in its action, to cut its side-on head from it
const HEAD_WIN = { bird: [0.5, 0.2, 0.9, 0.6], fish: [0.52, 0.1, 1.06, 0.6], snake: [0.42, 0.12, 1.02, 0.72], insect: [0.0, 0.3, 0.92, 0.9], ape: [0.5, 0.18, 0.95, 0.63] };
// a species' head side on (its head and a stub of its neck)
export function headOf(id) {
  const S = SPECIES[id]; if (!S) return null;
  if (S.plan !== 'quad') { const out = { f: [], d: [], x: [] }; PLANS[S.plan](S, out); return finish(out, HEAD_WIN[S.plan]); }
  const [name, o] = S.head, H = HEADS[name](o || {}), at = [0.22, 0.5], k = 0.42;
  return finish({ f: [...place(H.f, at, 0.1, k), cap([0.02, 0.85], 0.16, [0.26, 0.55], 0.12)], d: place(H.d, at, 0.1, k), x: place(H.x, at, 0.1, k) });
}

// face on, built as its left half and mirrored (x = 0.5 the centre line): fierce eyes slit and slanted, the jaw set
const side2 = (polys) => [...polys, ...mirror(polys)];
const eyes = (y, x = 0.36, w = 0.09, slant = 0.35) => side2([hull([[x - w, y - w * slant], [x + w * 0.9, y + w * 0.25], [x + w * 0.6, y + w * 0.55], [x - w * 0.8, y + w * 0.2]])]);
const FRONTS = {
  // a big cat: the broad skull, ears up and out, the cheeks, the muzzle; the nose, the fangs bared
  cat: (o = {}) => ({ f: [ell([0.5, 0.5], o.sleek ? 0.28 : 0.34, 0.31), ...side2([o.sleek ? hull([[0.24, 0.36], [0.34, 0.24], [0.24, 0.16]]) : hull([[0.2, 0.36], [0.3, 0.22], [0.16, 0.06]]), ell([0.26, 0.62], 0.16, 0.12, -0.3)]), ell([0.5, 0.7], 0.15, 0.13)],
    x: [...eyes(0.45), hull([[0.43, 0.6], [0.57, 0.6], [0.5, 0.68]]), ...side2([hull([[0.5, 0.74], [0.38, 0.72], [0.36, 0.76], [0.5, 0.82]])])], d: side2([tri([0.4, 0.74], [0.45, 0.74], [0.43, 0.84])]) }),
  // a crocodile coming head on: the snout long down the frame, the eyes and nostrils up on it, teeth all down its edge
  croc: () => ({ f: [hull([[0.26, 0.2], [0.74, 0.2], [0.68, 0.9], [0.32, 0.9]]), ...side2([circ([0.3, 0.22], 0.1), circ([0.42, 0.86], 0.07)])],
    x: [...side2([ell([0.3, 0.21], 0.055, 0.035, 0.3)]), ...side2([circ([0.44, 0.86], 0.022)])], d: side2(Array.from({ length: 6 }, (_, k) => tri([0.29 + k * 0.012, 0.34 + k * 0.09], [0.29 + k * 0.012, 0.4 + k * 0.09], [0.22 + k * 0.012, 0.37 + k * 0.09]))) }),
  // a bird of prey: the crown, the brow ridge over the eyes, the hooked beak down the middle
  bird: (o = {}) => ({ f: [ell([0.5, 0.42], 0.3, 0.32), ...side2([hull([[0.2, 0.5], [0.34, 0.86], [0.5, 0.86], [0.5, 0.5]])]), ...(o.bald ? [] : side2([hull([[0.22, 0.22], [0.34, 0.08], [0.4, 0.2]])]))],
    d: [o.bill ? hull([[0.36, 0.5], [0.64, 0.5], [0.68, 0.84], [0.5, 0.9], [0.32, 0.84]]) : hull([[0.41, 0.46], [0.59, 0.46], [0.57, 0.7], [0.5, 0.9], [0.43, 0.7]])],
    x: [...eyes(0.36, 0.33, 0.085, 0.5)] }),
  // a bison or a bull: the wide shaggy brow, the horns out and up, the muzzle low, the beard
  bovine: (o = {}) => ({ f: [hull([[0.2, 0.25], [0.8, 0.25], [0.72, 0.62], [0.62, 0.86], [0.38, 0.86], [0.28, 0.62]]), ...side2([...tube([[0.26, 0.3], [0.08, 0.28], [0.04, 0.14], [0.12, 0.04]], 0.07, 0.015), ell([0.16, 0.4], 0.1, 0.05, 0.4)]),
    ...(o.beard ? [hull([[0.36, 0.8], [0.64, 0.8], [0.5, 1.0]]), ell([0.5, 0.25], 0.3, 0.13)] : [])], x: [...eyes(0.45, 0.33, 0.07), ...side2([ell([0.43, 0.78], 0.035, 0.025)])] }),
  // a rhino head on: the broad face, the great horn up the middle, the small one under it, the ears out
  rhino: () => ({ f: [hull([[0.24, 0.3], [0.76, 0.3], [0.7, 0.8], [0.6, 0.94], [0.4, 0.94], [0.3, 0.8]]), hull([[0.38, 0.6], [0.5, 0.02], [0.62, 0.6]]), ...side2([ell([0.18, 0.26], 0.1, 0.05, -0.6)])],
    d: [hull([[0.42, 0.76], [0.5, 0.52], [0.58, 0.76]])], x: [...eyes(0.48, 0.32, 0.05, 0.4)] }),
  // a ram: the long face, the horns curled round each side
  ram: () => ({ f: [hull([[0.36, 0.2], [0.64, 0.2], [0.6, 0.86], [0.4, 0.86]]), ...side2(tube([[0.38, 0.24], [0.2, 0.1], [0.04, 0.24], [0.06, 0.48], [0.22, 0.54], [0.26, 0.4]], 0.1, 0.04, 8))],
    x: [...eyes(0.4, 0.4, 0.06), ...side2([ell([0.45, 0.8], 0.025, 0.02)])] }),
  // a horse head on: the long face narrowing to the muzzle, the ears pricked, the forelock blown, the nostrils flared
  horse: () => ({ f: [hull([[0.3, 0.24], [0.7, 0.24], [0.62, 0.7], [0.66, 0.9], [0.34, 0.9], [0.38, 0.7]]), ...side2([hull([[0.3, 0.3], [0.26, 0.02], [0.4, 0.24]]), hull([[0.42, 0.22], [0.3, 0.42], [0.46, 0.36]])])],
    d: [hull([[0.46, 0.3], [0.54, 0.3], [0.52, 0.7], [0.5, 0.74], [0.48, 0.7]])], x: [...eyes(0.36, 0.33, 0.06, 0.6), ...side2([ell([0.42, 0.84], 0.035, 0.05, 0.3)])] }),
  // a marlin coming at you: the bill out of the frame's centre, the eyes, the sail up behind, the pectorals out
  marlin: () => ({ f: [ell([0.5, 0.55], 0.2, 0.28), hull([[0.36, 0.4], [0.5, 0.02], [0.64, 0.4]]), ...side2([hull([[0.34, 0.66], [0.04, 0.86], [0.36, 0.76]])]), tri([0.46, 0.6], [0.54, 0.6], [0.5, 1.0])],
    x: [...eyes(0.48, 0.38, 0.06)] }),
};
const FRONT_OF = { rhino: ['rhino'], stallion: ['horse'], panther: ['cat', { sleek: true }], cougar: ['cat'], crocodile: ['croc'], raven: ['bird'], falcon: ['bird'], condor: ['bird', { bald: true }], mallard: ['bird', { bill: true }], bison: ['bovine', { beard: true }], bull: ['bovine'], ram: ['ram'], marlin: ['marlin'] };
// a species' head face on, where it is built (the rest have drawn art)
export function frontOf(id) { const F = FRONT_OF[id]; if (!F) return null; const H = FRONTS[F[0]](F[1] || {}); return finish({ f: H.f, d: H.d || [], x: H.x || [] }); }
export const FRONT_IDS = Object.keys(FRONT_OF);
