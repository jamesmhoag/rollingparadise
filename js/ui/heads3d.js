// The twelve animals' heads in the round, for an athlete (ui/athlete.js) seen from anywhere: from the front, from
// behind, three-quarters on, from above. The profile heads (ui/channels/packing.js) are drawings, and a drawing faces
// one way; these are built of the same spheres as the body, so they turn with it, are lit with it, and a raised arm
// passes in front of them. Each is made to give the same silhouette side on as its drawing: the hog's long snout and
// ear, the fox's ears and white jaw, the yak's horns, the moray's fan.
//
// A head is a list of parts in its own space (x out along the snout, y up from the top of the neck, z to its right), in
// the body's units: ['s', [x, y, z], r, tone] a sphere; ['c', a, b, ra, rb, tone] a run of spheres from a to b; a part
// whose first letter is doubled ('ss', 'cc') is one of a pair, drawn again on the other side (ears, eyes, horns).
import { W, E, S, K, H } from './pix.js';
import { vsub as sub, vnorm as nrm, vcross as crs, vdot } from '../util.js';

const eye = (x, y, z, r = 0.3, tone = K) => ['ss', [x, y, z], r, tone];
const stripes = (nx) => (Math.floor((nx + 1) * 2.4) % 2 ? W : E); // (a fly's eye, faceted)
export const HEADS3 = {
  owl: [['s', [0.1, 2.0, 0], 2.05, S], ['ss', [0.95, 1.95, 0.8], 1.3, E], ['ss', [1.8, 2.1, 0.82], 0.66, W], eye(2.3, 2.1, 0.84, 0.32), ['c', [1.9, 1.6, 0], [2.85, 1.1, 0], 0.44, 0.16, W], ['cc', [-0.2, 3.5, 1.1], [-0.5, 4.6, 1.55], 0.5, 0.15, S]],
  hog: [['s', [0, 1.95, 0], 2.0, W], ['c', [1.2, 1.65, 0], [3.7, 1.35, 0], 1.4, 1.05, W], ['s', [4.25, 1.35, 0], 0.9, H], ['ss', [4.95, 1.45, 0.36], 0.24, K], ['cc', [-0.5, 3.3, 1.2], [-1.2, 4.4, 1.75], 0.72, 0.26, E], eye(1.55, 2.6, 1.3)],
  fox: [['s', [0, 2.0, 0], 1.9, E], ['c', [1.2, 1.85, 0], [4.2, 1.25, 0], 1.1, 0.42, E], ['c', [0.3, 1.0, 0], [3.7, 0.9, 0], 1.25, 0.36, W], ['ss', [0.2, 1.2, 1.0], 1.15, W], ['s', [4.55, 1.3, 0], 0.44, K], ['cc', [-0.4, 3.3, 1.05], [-0.7, 5.3, 1.45], 0.78, 0.14, E], eye(1.5, 2.5, 1.2)],
  ant: [['s', [0.2, 2.0, 0], 1.85, E], ['s', [1.5, 1.6, 0], 1.3, E], ['ss', [1.2, 2.35, 1.3], 0.6, S], ['cc', [2.3, 1.0, 0.55], [3.3, 0.55, 0.15], 0.36, 0.16, S], ['cc', [0.8, 3.5, 0.6], [1.4, 4.9, 1.0], 0.22, 0.2, E], ['cc', [1.4, 4.9, 1.0], [2.7, 5.3, 1.2], 0.2, 0.18, E], ['c', [0, -0.6, 0], [0, 0.8, 0], 0.6, 0.7, S]],
  yak: [['s', [0, 2.05, 0], 2.1, E], ['c', [1.0, 1.35, 0], [3.2, 0.95, 0], 1.5, 1.15, S], ['s', [3.85, 1.0, 0], 0.78, E], ['ss', [4.45, 1.1, 0.3], 0.22, K], ['ss', [0, 0.7, 0.9], 1.3, S], ['cc', [0, 3.4, 1.3], [0.2, 4.2, 2.6], 0.42, 0.32, W], ['cc', [0.2, 4.2, 2.6], [0.9, 5.5, 2.9], 0.32, 0.1, W], eye(1.65, 2.25, 1.5, 0.28)],
  emu: [['c', [0, -1.6, 0], [0.25, 1.3, 0], 0.6, 0.55, E], ['s', [0.6, 1.9, 0], 1.15, E], ['s', [0.3, 2.4, 0], 0.9, S], ['c', [1.4, 1.9, 0], [3.4, 1.7, 0], 0.5, 0.16, W], ['ss', [1.15, 2.1, 0.8], 0.36, W], eye(1.4, 2.1, 0.9, 0.18)], // (a shorter neck than the drawing's, so the head at its full size does not tower over the others)
  olm: [['c', [-0.2, -0.9, 0], [0.1, 1.3, 0], 0.7, 0.85, W], ['cc', [0.2, 1.75, 0.5], [3.5, 1.4, 0.35], 1.3, 0.95, W], ['cc', [0.6, 2.3, 0.95], [-0.3, 3.4, 1.45], 0.3, 0.26, E], ['cc', [0.5, 2.0, 1.2], [-0.5, 2.5, 1.95], 0.3, 0.26, E], ['cc', [0.5, 1.7, 1.2], [-0.3, 1.15, 1.85], 0.3, 0.26, E], eye(2.4, 2.1, 0.95, 0.26, E)], // (the nub at the back of the head down into the shoulders, as the drawing has it; the gills fanned from just behind the eyes)
  eel: [['c', [-0.8, 1.6, 0], [3.2, 1.55, 0], 1.6, 1.1, S], ['c', [0.5, 0.7, 0], [3.5, 0.85, 0], 0.9, 0.6, S], ['c', [-1.6, 3.0, 0], [1.6, 3.2, 0], 0.55, 0.3, E], ['c', [-1.9, 3.9, 0], [0.3, 3.85, 0], 0.36, 0.3, E], ['ss', [3.45, 1.1, 0.5], 0.24, W], ['ss', [2.2, 2.05, 0.92], 0.42, W], eye(2.5, 2.05, 1.02, 0.2)],
  cod: [['c', [-0.8, 1.8, 0], [3.0, 1.6, 0], 1.7, 1.0, E], ['c', [-0.6, 1.0, 0], [2.8, 1.0, 0], 1.4, 0.7, W], ['s', [3.7, 1.4, 0], 0.46, K], ['ss', [1.9, 2.25, 1.02], 0.46, W], eye(2.2, 2.25, 1.12, 0.22), ['c', [-1.7, 3.5, 0], [-0.2, 3.0, 0], 0.36, 0.5, E], ['c', [2.6, 0.4, 0], [2.7, -0.4, 0], 0.16, 0.14, W], ['cc', [0.4, 1.6, 1.5], [-0.6, 1.2, 1.9], 0.4, 0.2, S]],
  bat: [['s', [0, 2.0, 0], 1.9, S], ['c', [1.2, 1.7, 0], [3.4, 1.5, 0], 1.1, 0.7, S], ['c', [3.3, 1.9, 0], [3.5, 3.4, 0], 0.46, 0.2, S], ['cc', [-0.5, 3.2, 1.1], [-1.0, 5.7, 1.9], 0.92, 0.26, S], ['cc', [-0.2, 3.5, 1.2], [-0.6, 5.0, 1.75], 0.52, 0.16, E], eye(1.35, 2.45, 1.22, 0.3, W)],
  asp: [['cc', [0.2, 1.9, 0.5], [3.7, 1.6, 0.25], 1.3, 0.8, S], ['c', [0.4, 1.0, 0], [3.3, 1.0, 0], 1.0, 0.5, E], ['c', [0, -1.2, 0], [0.1, 1.2, 0], 0.85, 0.95, E], eye(2.65, 2.3, 1.05, 0.32, W), ['c', [4.2, 1.35, 0], [5.2, 1.5, 0], 0.16, 0.14, E], ['cc', [5.2, 1.5, 0], [5.7, 1.7, 0.3], 0.14, 0.12, E]], // (the head out in front of its short straight neck, as the drawing has it)
  fly: [['s', [0.2, 2.0, 0], 1.5, S], ['ss', [0.9, 2.2, 1.05], 1.45, stripes], ['c', [1.6, 1.0, 0], [2.2, -0.3, 0], 0.4, 0.5, S], ['cc', [0.6, 3.4, 0.4], [1.0, 4.7, 0.7], 0.17, 0.15, K]],
};
// The soft parts of each head (ears, tufts, antennae, gills, fins, a tongue): groups of parts (by their place in the
// head's list) that swing on their root as the head moves, lagging it (head3's sway); each group's sign says which
// way a lag tips it (+1: the tip back, for parts that stand up; −1: the tip down, for parts that point forward)
export const SOFT = { owl: [[[5], 1]], hog: [[[4], 1]], fox: [[[5], 0.5]], ant: [[[4, 5], 1]], olm: [[[2], 1], [[3], 1], [[4], 1]], eel: [[[2], 1], [[3], 1]], cod: [[[5], 1], [[7], 1]], bat: [[[3, 4], 0.6]], asp: [[[4, 5], -1]], fly: [[[3], 1]] };
// What can be worn over a head (docs/GRIDIRON.md GT-4). The leather helmet in its leather c with its seams in tone
// seam: an old school cap of stitched panels, longer front to back than across and flattened over the crown, a brow
// rim low over the eyes, the ear flaps hanging down over the jaw with their holes, a raised strip of leather down the
// middle from the brow to the nape, the chin strap under the jaw; no face mask (the animal's face shows in front). A
// coach's cap (its peak out over the eyes), and a headset (a band over the top, a cup each side, the microphone along
// the jaw).
export const GEAR = {
  helmet: (c, seam = K) => [
    ['c', [-1.25, 2.55, 0], [0.45, 2.75, 0], 1.95, 1.85, c], ['s', [-0.4, 3.35, 0], 1.75, c], // (the crown: long, flat on top)
    ['cc', [1.25, 2.3, 0.15], [0.75, 2.15, 1.55], 0.55, 0.6, c], ['cc', [-0.95, 1.55, 1.35], [-2.25, 1.85, 0.6], 0.75, 0.7, c], // (the brow rim; the back of the skirt round the nape)
    ['cc', [-0.25, 2.1, 1.5], [0.1, 0.65, 1.35], 0.9, 0.6, c], ['ss', [-0.05, 1.55, 1.95], 0.2, K], // (an ear flap down over the jaw, its hole)
    ['c', [1.75, 4.05, 0], [-0.4, 5.12, 0], 0.36, 0.38, seam], ['c', [-0.4, 5.12, 0], [-1.75, 4.7, 0], 0.38, 0.38, seam], ['c', [-1.75, 4.7, 0], [-2.7, 4.0, 0], 0.38, 0.34, seam], // (the strip down the middle)
    ['cc', [0.1, 0.65, 1.35], [0.75, 0.1, 0.35], 0.16, 0.14, K]], // (the chin strap)
  cap: (c) => [['s', [-0.3, 2.75, 0], 2.05, c], ['c', [1.0, 3.55, 0], [2.7, 3.2, 0], 0.55, 0.25, c]],
  headset: () => [['ss', [-0.1, 2.0, 2.0], 0.6, K], ['cc', [-0.1, 2.3, 1.95], [-0.2, 4.55, 0.3], 0.2, 0.2, K], ['c', [0.1, 1.7, 2.1], [1.7, 1.0, 1.4], 0.14, 0.12, K]],
};
// How tall a head stands in the round at size 1, in the body's units: from the lowest of its parts to the highest
export function roundHeight(animal) {
  const parts = HEADS3[animal] || HEADS3.owl; let lo = Infinity, hi = -Infinity;
  for (const pt of parts) { const pts = pt[0][0] === 's' ? [[pt[1], pt[2]]] : [[pt[1], pt[3]], [pt[2], pt[4]]]; for (const [c, r] of pts) { lo = Math.min(lo, c[1] - r); hi = Math.max(hi, c[1] + r); } }
  return hi - lo;
}
// How much head there is in the round at size 1 (cubic units): the volume its parts fill above the neck's top (y 0.8;
// an emu's or an asp's neck, an olm's nub are neck, not head). Heads are sized to the same volume (packing.js
// roundSize), not the same height: a long flat head and a tall round one hold the same amount.
const VOL = new Map();
export function roundVolume(animal, above = 0.8) {
  const k = `${animal}:${above}`; if (VOL.has(k)) return VOL.get(k);
  const balls = [];
  for (const pt of HEADS3[animal] || HEADS3.owl) for (const m of pt[0].length > 1 ? [1, -1] : [1]) {
    if (pt[0][0] === 's') { balls.push([pt[1][0], pt[1][1], pt[1][2] * m, pt[2]]); continue; }
    const [a, b] = [pt[1], pt[2]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.1));
    for (let i = 0; i <= n; i++) { const t = i / n; balls.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] + (b[2] - a[2]) * t) * m, pt[3] + (pt[4] - pt[3]) * t]); }
  }
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, y, z, r] of balls) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); }
  // (the grid's points as the walk along each axis gives them; each ball marks the points inside it, a point counted
  // once however many balls hold it: the same count as asking every ball of every point, without the wait)
  const d = 0.1, axis = (a, b) => { const v = []; for (let q = a; q <= b; q += d) v.push(q); return v; }, X = axis(x0, x1), Y = axis(above, y1), Z = axis(z0, z1);
  const inside = new Uint8Array(X.length * Y.length * Z.length), span = (v, c, r) => { let i = 0; while (i < v.length && v[i] < c - r - 1e-9) i++; let j = i; while (j < v.length && v[j] <= c + r + 1e-9) j++; return [i, j]; };
  for (const [bx, by, bz, r] of balls) { const [xi, xj] = span(X, bx, r), [yi, yj] = span(Y, by, r), [zi, zj] = span(Z, bz, r);
    for (let i = xi; i < xj; i++) for (let j = yi; j < yj; j++) for (let k = zi; k < zj; k++) { const x = X[i], y = Y[j], z = Z[k]; if ((x - bx) ** 2 + (y - by) ** 2 + (z - bz) ** 2 <= r * r) inside[(i * Y.length + j) * Z.length + k] = 1; } }
  let n = 0; for (let i = 0; i < inside.length; i++) n += inside[i];
  VOL.set(k, n * d * d * d); return n * d * d * d;
}
// GT-4 the gear fitted to the head it goes on: one real size on every head (a helmet is a helmet, GEAR_K of the head
// space a size-1 head has), whatever the head's own size is scaled by (an emu's long neck makes its factor large), and
// set on the head's own crown: its top just over the head's top, its middle over the middle of the head's top part
// (an emu's head is up its neck, an asp's out ahead). The gear is drawn in the head's space, so it is scaled back here.
const GEAR_K = 0.98, GEAR_TOP = 5.1, GEAR_MID = -0.4, CROWN = new Map();
function crownOf(animal) {
  if (CROWN.has(animal)) return CROWN.get(animal);
  const parts = HEADS3[animal] || HEADS3.owl, pts = [];
  for (const pt of parts) { if (pt[0][0] === 's') pts.push([pt[1], pt[2]]); else pts.push([pt[1], pt[3]], [pt[2], pt[4]]); }
  const top = Math.max(...pts.map(([c, r]) => c[1] + r)), near = pts.filter(([c, r]) => c[1] + r > top - 1.6 && r > 0.5), mid = near.length ? near.reduce((a, [c]) => a + c[0], 0) / near.length : 0;
  const out = { top, mid }; CROWN.set(animal, out); return out;
}
function fitted(animal, gear, size) {
  const g = GEAR_K / size, { top, mid } = crownOf(animal), oy = top + 0.1 - GEAR_TOP * g, ox = mid - GEAR_MID * g, P = (q) => [q[0] * g + ox, q[1] * g + oy, q[2] * g];
  return gear.map((pt) => (pt[0][0] === 's' ? [pt[0], P(pt[1]), pt[2] * g, ...pt.slice(3)] : [pt[0], P(pt[1]), P(pt[2]), pt[3] * g, pt[4] * g, ...pt.slice(5)]));
}
// A head for athlete(): head3(animal, { turn: the head turned on the neck (radians, to its right), nod: tipped down,
// size }) → what athlete() calls to put it on the body, with what it draws by.
// gear: more parts in the head's own space, worn over it (Grid Iron's leather helmet, a coach's cap and headset: GEAR)
export function head3(animal, { turn = 0, nod = 0, size = 1, gear = null, sway = 0 } = {}) {
  let parts = gear ? [...(HEADS3[animal] || HEADS3.owl), ...fitted(animal, gear, size)] : HEADS3[animal] || HEADS3.owl;
  // sway (radians): the soft parts swung on their roots in the head's own up-and-forward plane, the first part's root
  // the hinge of its group, so a chain (an antenna's two joints) swings as one
  if (sway && SOFT[animal]) { parts = parts.slice();
    for (const [idx, sg] of SOFT[animal]) { const piv = parts[idx[0]][1], a = sway * sg, c = Math.cos(a), sn = Math.sin(a), rot = (q) => { const dx = q[0] - piv[0], dy = q[1] - piv[1]; return [piv[0] + dx * c - dy * sn, piv[1] + dx * sn + dy * c, q[2]]; };
      for (const i of idx) { const pt = parts[i]; parts[i] = pt[0][0] === 's' ? [pt[0], rot(pt[1]), ...pt.slice(2)] : [pt[0], rot(pt[1]), rot(pt[2]), ...pt.slice(3)]; } } }
  return ({ sk, pr, z, ball, part }) => {
    // the head's own axes: up the neck, out the way the chest faces (turned, nodded), and to its right
    let up = nrm(sub(sk.head, sk.chest)); const d = vdot(sk.front, up);
    let f = nrm(sub(sk.front, up.map((v) => v * d))), r = crs(f, up);
    f = f.map((v, i) => v * Math.cos(turn) + r[i] * Math.sin(turn)); r = crs(f, up);
    if (nod) { const f2 = f.map((v, i) => v * Math.cos(nod) - up[i] * Math.sin(nod)); up = up.map((v, i) => v * Math.cos(nod) + f[i] * Math.sin(nod)); f = f2; }
    const base = sk.head.map((v, i) => v - up[i] * 1.9 * size), at = (p, m) => pr([0, 1, 2].map((i) => base[i] + (f[i] * p[0] + up[i] * p[1] + r[i] * p[2] * m) * size));
    for (const pt of parts) for (const m of pt[0].length > 1 ? [1, -1] : [1]) {
      if (pt[0][0] === 's') { const q = at(pt[1], m); ball(q[0], q[1], q[2], pt[2] * size * z, pt[3], part); continue; }
      const a = at(pt[1], m), b = at(pt[2], m), n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.3));
      for (let i = 0; i <= n; i++) { const t = i / n; ball(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (pt[3] + (pt[4] - pt[3]) * t) * size * z, pt[5], part); }
    }
  };
}
