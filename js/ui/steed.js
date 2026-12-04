// The steeds: the twenty kinds of beast Beast Racing is run by, and the jockey each carries, built in three dimensions
// and drawn through a camera (ui/pix3d.js) in the six tones, so a runner is seen from any side (docs/BEASTRACE.md,
// BB-1 to BB-5). No DOM.
//
// A steed is a list of forms in its own space (x: toward its nose, y: up, z: to its right; a length a unit, so a beast
// is about one unit long): balls ['b', [x, y, z], r, tone], sticks ['s', a, b, width, tone] (legs, necks, tails,
// antlers) and flat triangles ['t', a, b, c, tone] (wings, ears). Four body plans: four legs (bear, elk, horse, wolf,
// elephant), sprawled (crocodile, newt: legs out to the side, the body and tail swinging against them), many legs
// (beetle six, scorpion eight, in waves) and fliers (vulture, raven, wasp: wings, legs tucked, a shadow under them).
// The card's heats brought eight more: the heron, the moth and the goose (fliers); the frog and the turtle (sprawled);
// the otter, the hippo and the camel (four legs).
// steed(kind, o) builds one at a moment of its gait; draw() puts it on the picture, far forms first, each ball shaded
// (a tone darker under it, the light from above and the left), with a black outline round the whole when it is near.
import { W, E, S, K, H, M, shadeOf, sheenOf, lineSteps } from './pix.js';
import { toView, project, fillPoly, NEAR } from './pix3d.js';
import { KINDS } from '../content/beasts.js';
import { HEADS3 } from './heads3d.js';

export const TONES = { white: W, hint: H, ever: E, mid: M, shade: S, black: K };
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const ball = (out, x, y, z, r, tone) => out.push(['b', [x, y, z], r, tone]);
const stick = (out, a, b, w, tone) => out.push(['s', a, b, w, tone]);
const tri = (out, a, b, c, tone) => out.push(['t', a, b, c, tone]);
// a run of balls from a to b, tapering from r0 to r1
const chain = (out, a, b, r0, r1, tone, n = 3) => { for (let k = 0; k <= n; k++) { const u = k / n; ball(out, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, r0 + (r1 - r0) * u, tone); } };

// The gaits (BB-2): 'stand' (in the stall, the winner's circle: never still), 'walk' (the paddock, the parade), 'run'
// (the race: the gallop, the bound, the amble, the swing, the wave of legs, the wingbeat), 'drive' (asked: lower,
// longer, quicker), 'tire' (the head up, the stride short), 'pull' (pulling up after the wire).
// how far a leg swings and how high the body sits, for each gait
const GAIT = { stand: [0.05, 0, 0], walk: [0.32, 0.01, 0], run: [0.85, 0.035, 0.04], drive: [1, 0.04, 0.08], tire: [0.6, 0.02, -0.03], pull: [0.5, 0.02, -0.02] };
// A leg from its root: the foot swung by angle a and lifted through the forward half of its swing; two bones of fixed
// length (the upper a little the longer), the joint between them solved for, so a leg never stretches or shrinks
// through its stride: it folds. A hind leg's joint folds back (the hock), a fore leg's forward (the knee).
function leg(out, root, len, a, lift, w, tone, hoof = K, fore = false) {
  const up = Math.max(0, lift) * len * 0.45, l1 = len * 0.52, l2 = len * 0.5;
  let fx = sin(a) * len * 0.9, fy = Math.max(-root[1], -cos(a) * len + up); const d0 = Math.hypot(fx, fy), d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, d0)); fx *= d / (d0 || 1); fy *= d / (d0 || 1);
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * (fore ? 1 : -1), ux = fx / d, uy = fy / d;
  const knee = [root[0] + ux * k - uy * hgt, root[1] + uy * k + ux * hgt, root[2]], foot = [root[0] + fx, Math.max(0, root[1] + fy), root[2]];
  stick(out, root, knee, w, tone); ball(out, root[0], root[1], root[2], w * 0.85, tone); // (the muscle at the top of the leg: shoulder, haunch)
  stick(out, knee, foot, w * 0.72, tone); if (hoof != null) ball(out, foot[0], foot[1] + 0.02, foot[2], w * 0.45, hoof);
}
// The gallop, as the reference has it (slow-motion racehorses, and the standard footfall studies): four beats a stride,
// the non-lead hind, the lead hind, the non-lead fore, the lead fore, each hoof down for about a third of the stride and
// swept from in front to behind while it is; then a moment with all four off the ground, the legs GATHERED under the
// belly (the hinds swinging forward under it, the fores folded back), not stretched out. Spent, a hoof stays down longer
// and the moment in the air all but goes. Each leg's own time: when it lands, a fraction of the stride.
const LANDS = [0.1, 0, 0.38, 0.28]; // hind left, hind right, fore left, fore right (a left lead: the right of each pair first)
const galloped = (t, amp, duty) => { t = ((t % 1) + 1) % 1; if (t < duty) { const k = t / duty; return [amp * cos(Math.PI * k), -sin(Math.PI * k)]; } const k = (t - duty) / (1 - duty); return [-amp * cos(Math.PI * k), 0.6 * sin(Math.PI * k)]; }; // (folded, not crumpled: the hooves stay under the belly)
// four legs under a body: phases as the gait has them (a walk: one at a time; a run: the gallop above)
function fourLegs(out, o, { fx, hx, top, len, z, w, tone, amble = false }) {
  // (o.brk, 0 … 1: out of the gate, from slow-motion reference: the first strides short and choppy, each hoof down longer,
  // the two hinds driving off together; settled into the gallop by 1)
  const brk = o.brk ?? 1, [amp0] = GAIT[o.gait] || GAIT.run, amp = amp0 * (0.62 + 0.38 * brk), run = (o.gait === 'run' || o.gait === 'drive' || o.gait === 'tire') && !amble, ph = o.phase, duty = (o.gait === 'tire' ? 0.44 : 0.32) + 0.12 * (1 - brk);
  const offs = [0, 0.5, 0.25, 0.75]; // (walking: one at a time)
  [[hx, -z, false], [hx, z, false], [fx, -z, true], [fx, z, true]].forEach(([x, zz, fore], k) => {
    if (run) { const [a, lift] = galloped(ph - (fore ? LANDS[k] : LANDS[k] * brk + 0.05 * (1 - brk)), amp * (fore ? 0.9 : 1), duty); leg(out, [x, top, zz], len, a, lift, w, zz < 0 ? shadeOf(tone) : tone, K, fore); return; }
    const a = sin(TAU * (ph + offs[k])) * amp * (amble ? 0.55 : 1) * (fore ? 0.9 : 1), lift = amble ? Math.max(0, cos(TAU * (ph + offs[k]))) * 0.35 : cos(TAU * (ph + offs[k]));
    leg(out, [x, top, zz], len, a, lift * 0.5, w, zz < 0 ? shadeOf(tone) : tone, K, fore);
  });
}
const bob = (o) => { const g = GAIT[o.gait] || GAIT.run; return sin(TAU * 2 * o.phase) * g[1]; };
// a galloper's body: once a stride, lowest as the fores take the weight, highest in the moment in the air
const RUNS = new Set(['run', 'drive', 'tire']);
const lope = (o) => { const g = GAIT[o.gait] || GAIT.run; return RUNS.has(o.gait) ? cos(TAU * (o.phase - 0.85)) * g[1] * 1.3 : bob(o); };
// … and its head and neck: stretched forward and low at full extension (the lead fore reaching out), back up as the legs gather
const nod = (o) => (RUNS.has(o.gait) ? cos(TAU * (o.phase - 0.4)) * 0.035 : 0);
const GALLOPERS = new Set(['horse', 'elk', 'bear', 'wolf', 'otter', 'hippo']); // (the bodies that run on the gallop)
const reach = (o) => (GAIT[o.gait] || GAIT.run)[2] + (o.low ? 0.13 : 0); // (how far the neck goes out and down, driving)

// A bird stood on the ground: each wing folded in along its flank (the wrist forward at the shoulder, the long
// feathers laid back over the tail), and its legs bent as a bird's are: down and back to the ankle, down and forward
// to the foot, the toes out in front. w: how big the wing is; tone: the wing's; leg: the legs'.
function perched(out, y, w, tone, leg, shift) {
  for (const s of [-1, 1]) {
    if (w != null) { const z = s * (0.1 + w * 0.06), sh = [0.14, y + 0.09, z], el = [-0.1, y - 0.07, z * 1.1], tipB = [-0.2 - w * 0.5, y - 0.02, z * 0.7];
      stick(out, sh, el, 0.05, tone); tri(out, sh, el, tipB, tone); tri(out, sh, tipB, [-0.12, y + 0.1, z * 0.8], tone); } // (spread, in its flourish: no folded wing)
    const hip = [-0.02 + shift * s, y - 0.1, s * 0.06], ank = [hip[0] - 0.09, hip[1] * 0.48, s * 0.07], foot = [hip[0] - 0.01, 0.01, s * 0.07];
    stick(out, hip, ank, 0.05, tone); stick(out, ank, foot, 0.03, leg); stick(out, foot, [foot[0] + 0.1, 0.01, s * 0.09], 0.025, leg); stick(out, foot, [foot[0] - 0.04, 0.01, s * 0.06], 0.02, leg);
  }
}
// each kind's body, and where its jockey sits ([x, y]: the seat)
const BODIES = {
  horse(out, o, c) {
    const y = 0.62 + lope(o), r = reach(o) + nod(o);
    chain(out, [-0.26, y, 0], [0.24, y + 0.02, 0], 0.17, 0.16, c, 3);
    const mf = RUNS.has(o.gait) ? 0.05 + 0.03 * sin(TAU * (o.phase - 0.25)) : 0.01 * sin(TAU * (o.phase - 0.25));
    stick(out, [0.3, y + 0.08, 0], [0.5 + r, y + 0.3 - r, 0], 0.16, c); stick(out, [0.28, y + 0.16, 0], [0.46 + r - mf, y + 0.34 - r + mf * 0.5, 0], 0.07, K); // (the neck, the mane: VA-7 blown back at the gallop, flicking a beat after the stride)
    ball(out, 0.52 + r, y + 0.32 - r, 0, 0.09, c); ball(out, 0.63 + r, y + 0.25 - r, 0, 0.06, c); ball(out, 0.68 + r, y + 0.22 - r, 0, 0.035, K);
    stick(out, [0.5 + r, y + 0.4 - r, 0.05], [0.47 + r, y + 0.47 - r, 0.05], 0.04, c);
    // (VA-7 the tail streamed out behind at the gallop, lifting and falling a beat after the stride; at a walk or stood it
    // hangs, swinging a little after each step; o.trail, 0 … 1, how far it is still streamed out as the steed slows)
    const tr = o.trail ?? (RUNS.has(o.gait) ? 1 : 0), sw = sin(TAU * (o.phase - 0.15));
    stick(out, [-0.42, y + 0.06, 0], [-0.52 - 0.14 * tr + 0.02 * sw * (1 - tr), y - 0.34 + 0.26 * tr + sw * (0.05 * tr), 0.02 * sw * (1 - tr)], 0.08, K);
    fourLegs(out, o, { fx: 0.22, hx: -0.26, top: y - 0.08, len: 0.52, z: 0.09, w: 0.07, tone: c });
    return [0.08, y + 0.2];
  },
  elk(out, o, c) {
    const y = 0.68 + lope(o), r = reach(o) * 0.7 + nod(o);
    chain(out, [-0.26, y, 0], [0.22, y + 0.02, 0], 0.16, 0.15, c, 3); ball(out, -0.4, y + 0.02, 0, 0.1, W); // (the pale rump)
    stick(out, [0.28, y + 0.08, 0], [0.44 + r, y + 0.36 - r, 0], 0.13, S);
    ball(out, 0.47 + r, y + 0.4 - r, 0, 0.08, c); ball(out, 0.58 + r, y + 0.34 - r, 0, 0.05, c); ball(out, 0.62 + r, y + 0.32 - r, 0, 0.03, K);
    for (const s of [-1, 1]) { // (the rack: a beam swept up and back, three tines off it)
      const b0 = [0.44 + r, y + 0.47 - r, s * 0.05], b1 = [0.3 + r, y + 0.72 - r, s * 0.2], b2 = [0.1 + r, y + 0.8 - r, s * 0.26];
      stick(out, b0, b1, 0.035, W); stick(out, b1, b2, 0.03, W);
      stick(out, b0, [0.56 + r, y + 0.6 - r, s * 0.12], 0.025, W); stick(out, b1, [0.36 + r, y + 0.88 - r, s * 0.24], 0.025, W); stick(out, b2, [0.12 + r, y + 0.94 - r, s * 0.3], 0.025, W);
    }
    fourLegs(out, o, { fx: 0.2, hx: -0.26, top: y - 0.08, len: 0.58, z: 0.08, w: 0.055, tone: c });
    return [0.06, y + 0.19];
  },
  bear(out, o, c) {
    const y = 0.56 + lope(o) * 1.4, r = reach(o) + nod(o) * 0.6;
    chain(out, [-0.28, y, 0], [0.2, y, 0], 0.24, 0.22, c, 3); ball(out, 0.16, y + 0.2, 0, 0.17, c); // (the hump)
    ball(out, 0.44 + r, y + 0.06 - r, 0, 0.15, c); ball(out, 0.58 + r, y - r, 0, 0.08, M); ball(out, 0.64 + r, y - r, 0, 0.035, K);
    for (const s of [-1, 1]) ball(out, 0.4 + r, y + 0.2 - r, s * 0.1, 0.045, c);
    fourLegs(out, o, { fx: 0.22, hx: -0.26, top: y - 0.1, len: 0.42, z: 0.13, w: 0.12, tone: c });
    return [0.02, y + 0.3];
  },
  wolf(out, o, c) {
    const y = 0.5 + lope(o), r = reach(o) + nod(o);
    chain(out, [-0.26, y, 0], [0.22, y + 0.02, 0], 0.13, 0.14, c, 3);
    stick(out, [0.28, y + 0.06, 0], [0.44 + r, y + 0.16 - r, 0], 0.13, c);
    ball(out, 0.48 + r, y + 0.18 - r, 0, 0.09, c); stick(out, [0.52 + r, y + 0.16 - r, 0], [0.7 + r, y + 0.1 - r, 0], 0.06, c); ball(out, 0.71 + r, y + 0.11 - r, 0, 0.03, K);
    for (const s of [-1, 1]) tri(out, [0.42 + r, y + 0.24 - r, s * 0.07], [0.5 + r, y + 0.24 - r, s * 0.07], [0.45 + r, y + 0.38 - r, s * 0.08], S);
    chain(out, [-0.38, y + 0.02, 0], [-0.72, y - 0.06 + sin(TAU * o.phase) * 0.06, 0], 0.07, 0.09, c, 3); ball(out, -0.76, y - 0.06, 0, 0.05, W); // (the brush)
    fourLegs(out, o, { fx: 0.22, hx: -0.26, top: y - 0.06, len: 0.42, z: 0.08, w: 0.055, tone: c });
    return [0.06, y + 0.17];
  },
  elephant(out, o, c) {
    const y = 0.7 + bob(o) * 0.5, sw = sin(TAU * o.phase) * 0.06;
    chain(out, [-0.3, y, 0], [0.16, y + 0.04, 0], 0.27, 0.27, c, 3);
    ball(out, 0.42, y + 0.12, 0, 0.21, c);
    for (const s of [-1, 1]) { tri(out, [0.36, y + 0.32, s * 0.16], [0.2, y + 0.18 + sw, s * 0.44], [0.34, y - 0.12, s * 0.2], E); stick(out, [0.56, y - 0.02, s * 0.1], [0.74, y - 0.08, s * 0.12], 0.04, W); }
    chain(out, [0.6, y + 0.06, 0], [0.7 + sw, y - 0.3, 0], 0.09, 0.06, c, 3); chain(out, [0.7 + sw, y - 0.3, 0], [0.78 + sw * 2, y - 0.5 + (o.gait === 'stand' && o.flourish ? 0.75 : 0), 0], 0.06, 0.045, c, 2); // (the trunk; raised in the winner's circle)
    stick(out, [-0.56, y + 0.1, 0], [-0.62, y - 0.22, 0], 0.03, K);
    fourLegs(out, o, { fx: 0.22, hx: -0.3, top: y - 0.14, len: 0.52, z: 0.15, w: 0.15, tone: c, amble: true });
    return [0.24, y + 0.38];
  },
  crocodile(out, o, c) {
    const run = o.gait !== 'stand', y = (run ? 0.26 : 0.2) + bob(o) * 0.6, sw = (k) => sin(TAU * o.phase + k) * (run ? 0.07 : 0.02);
    for (let k = 0; k < 5; k++) { const x = 0.26 - k * 0.14; ball(out, x, y, sw(k * 0.9), 0.15 - Math.abs(k - 1.5) * 0.012, c); if (k < 4) ball(out, x - 0.07, y + 0.13, sw(k * 0.9), 0.035, S); }
    chain(out, [0.36, y, sw(-0.6)], [0.78, y - 0.02, sw(-1.2)], 0.1, 0.05, c, 4); stick(out, [0.46, y - 0.07, sw(-0.8)], [0.78, y - 0.07, sw(-1.2)], 0.04, W); // (the long jaw, its teeth)
    ball(out, 0.4, y + 0.1, 0.06, 0.035, K); ball(out, 0.4, y + 0.1, -0.06, 0.035, K);
    for (let k = 0; k < 6; k++) { const x = -0.42 - k * 0.12; ball(out, x, y - k * 0.02, sw(3.6 + k * 0.8) * (1 + k * 0.5), 0.12 - k * 0.016, c); }
    [[0.2, -1, 0], [0.2, 1, 0.5], [-0.28, -1, 0.5], [-0.28, 1, 0]].forEach(([x, s, off]) => { const a = sin(TAU * (o.phase + off)) * (run ? 0.16 : 0.03), up = Math.max(0, cos(TAU * (o.phase + off))) * (run ? 0.08 : 0);
      stick(out, [x, y - 0.02, s * 0.12], [x + a * 0.5, y * 0.6 + up, s * 0.3], 0.07, s < 0 ? shadeOf(c) : c); stick(out, [x + a * 0.5, y * 0.6 + up, s * 0.3], [x + a, up, s * 0.32], 0.06, s < 0 ? shadeOf(c) : c); });
    return [0.12, y + 0.16];
  },
  newt(out, o, c) {
    const run = o.gait !== 'stand', y = 0.2 + bob(o) * 0.5, sw = (k) => sin(TAU * o.phase + k) * (run ? 0.09 : 0.02);
    for (let k = 0; k < 5; k++) { const x = 0.28 - k * 0.13; ball(out, x, y, sw(k * 1.1), 0.1, c); if (k % 2) ball(out, x, y + 0.08, sw(k * 1.1) + 0.03, 0.03, S); }
    ball(out, 0.42, y + 0.01, sw(-0.8), 0.11, c); ball(out, 0.5, y, sw(-1.2), 0.08, c); ball(out, 0.46, y + 0.08, sw(-0.8) + 0.07, 0.03, K); ball(out, 0.46, y + 0.08, sw(-0.8) - 0.07, 0.03, K);
    for (let k = 0; k < 7; k++) { const x = -0.34 - k * 0.1; ball(out, x, y - 0.01 * k, sw(4.4 + k) * (1 + k * 0.45), Math.max(0.025, 0.09 - k * 0.011), c); }
    [[0.22, -1, 0], [0.22, 1, 0.5], [-0.22, -1, 0.5], [-0.22, 1, 0]].forEach(([x, s, off]) => { const a = sin(TAU * (o.phase + off)) * (run ? 0.14 : 0.03);
      stick(out, [x, y, s * 0.08], [x + a * 0.5, y * 0.7, s * 0.22], 0.045, c); stick(out, [x + a * 0.5, y * 0.7, s * 0.22], [x + a, 0.01, s * 0.26], 0.04, c); });
    return [0.14, y + 0.12];
  },
  beetle(out, o, c) {
    const y = 0.36 + bob(o) * 0.4;
    ball(out, -0.08, y + 0.04, 0, 0.3, c); ball(out, -0.3, y, 0, 0.2, c); ball(out, 0.26, y - 0.02, 0, 0.2, c); ball(out, 0.46, y - 0.06, 0, 0.11, K);
    stick(out, [-0.36, y + 0.3, 0], [0.14, y + 0.33, 0], 0.025, K); // (the line between the wing cases)
    stick(out, [0.5, y - 0.02, 0], [0.74, y + 0.2, 0], 0.05, K); stick(out, [0.74, y + 0.2, 0], [0.7, y + 0.32, 0], 0.04, K); // (the horn)
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const x = 0.26 - k * 0.26, off = (k + (s > 0 ? 1 : 0)) / 2, a = sin(TAU * (o.phase * 1.5 + off)) * (o.gait === 'stand' ? 0.02 : 0.13), up = Math.max(0, cos(TAU * (o.phase * 1.5 + off))) * (o.gait === 'stand' ? 0 : 0.07);
      stick(out, [x, y - 0.1, s * 0.2], [x + a * 0.4, y + 0.02 + up, s * 0.4], 0.04, K); stick(out, [x + a * 0.4, y + 0.02 + up, s * 0.4], [x + a, up, s * 0.46], 0.035, K); }
    return [-0.04, y + 0.38];
  },
  scorpion(out, o, c) {
    const y = 0.26 + bob(o) * 0.4, cl = sin(TAU * o.phase * 0.5) * 0.03, up = o.flourish ? 0.16 : 0;
    for (let k = 0; k < 4; k++) ball(out, 0.26 - k * 0.15, y, 0, 0.14 - k * 0.008, c);
    ball(out, 0.38, y + 0.02, 0, 0.09, c);
    for (const s of [-1, 1]) { stick(out, [0.34, y, s * 0.1], [0.52, y + 0.04, s * (0.3 + cl)], 0.05, c); stick(out, [0.52, y + 0.04, s * (0.3 + cl)], [0.66, y + 0.02, s * (0.22 + cl)], 0.05, c); ball(out, 0.7, y + 0.02, s * (0.22 + cl), 0.085, c); stick(out, [0.74, y + 0.02, s * (0.2 + cl)], [0.84, y + 0.03, s * (0.24 + cl * 2)], 0.035, S); }
    const T = [[-0.3, y + 0.04], [-0.5, y + 0.14], [-0.6, y + 0.4 + up], [-0.5, y + 0.66 + up], [-0.3, y + 0.76 + up], [-0.14, y + 0.7 + up]]; // (the tail, carried up and over)
    for (let k = 0; k < T.length - 1; k++) { stick(out, [T[k][0], T[k][1], 0], [T[k + 1][0], T[k + 1][1], 0], 0.07, c); ball(out, T[k + 1][0], T[k + 1][1], 0, 0.06, c); }
    stick(out, [-0.14, y + 0.7 + up, 0], [-0.04, y + 0.6 + up, 0], 0.035, K);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const x = 0.2 - k * 0.14, off = (k * 0.25 + (s > 0 ? 0.5 : 0)), a = sin(TAU * (o.phase * 1.5 + off)) * (o.gait === 'stand' ? 0.02 : 0.1), lf = Math.max(0, cos(TAU * (o.phase * 1.5 + off))) * (o.gait === 'stand' ? 0 : 0.06);
      stick(out, [x, y, s * 0.12], [x + a * 0.4, y + 0.1 + lf, s * 0.32], 0.035, S); stick(out, [x + a * 0.4, y + 0.1 + lf, s * 0.32], [x + a, lf, s * 0.4], 0.03, S); }
    return [0.04, y + 0.18];
  },
  vulture(out, o, c) {
    const fly = o.gait !== 'stand', slow = o.gait === 'walk', y = (fly ? (slow ? 0.56 : 0.62) : 0.4) + sin(TAU * o.phase) * (fly ? 0.03 : 0.012); // (it flies whenever it moves: low and slow at the walk)
    // (long glides: the wings held out most of the cycle, a slow beat in the rest; folded on the ground, half open in the flourish)
    const beat = fly ? (o.gait === 'drive' ? sin(TAU * o.phase) : Math.max(-0.15, sin(TAU * o.phase) * 1.4 - 0.5)) : 0, lift = fly ? 0.08 + beat * 0.42 : o.flourish ? 0.5 : -0.2, span = fly || o.flourish ? 0.85 : 0.2;
    chain(out, [-0.2, y - 0.03, 0], [0.16, y, 0], 0.13, 0.15, c, 2); ball(out, 0.24, y + 0.05, 0, 0.12, W); // (the ruff)
    stick(out, [0.28, y + 0.06, 0], [0.46, y + (fly ? 0.0 : 0.22), 0], 0.06, H); ball(out, 0.5, y + (fly ? -0.01 : 0.24), 0, 0.07, H); stick(out, [0.54, y + (fly ? -0.02 : 0.23), 0], [0.63, y + (fly ? -0.08 : 0.16), 0], 0.04, K);
    if (fly || o.flourish) for (const s of [-1, 1]) { const sh = [0.12, y + 0.08, s * 0.1], tip = [-0.02, y + 0.08 + lift, s * span], mid = [0.06, y + 0.08 + lift * 0.55, s * span * 0.55];
      stick(out, sh, mid, 0.07, c); stick(out, mid, tip, 0.05, c); tri(out, sh, mid, [-0.3, y + 0.02 + lift * 0.3, s * span * 0.5], c); tri(out, mid, tip, [-0.3, y + 0.02 + lift * 0.3, s * span * 0.5], c); tri(out, tip, [-0.2, y + 0.06 + lift * 0.9, s * span * 0.98], [-0.3, y + 0.02 + lift * 0.3, s * span * 0.5], K); }
    tri(out, [-0.24, y, 0], [-0.52, y - 0.02, 0.14], [-0.52, y - 0.02, -0.14], K);
    if (!fly) perched(out, y, o.flourish ? null : 1, c, H, sin(TAU * o.phase) * 0.008);
    return [0, y + 0.19];
  },
  raven(out, o, c) {
    const fly = o.gait !== 'stand', y = (fly ? (o.gait === 'walk' ? 0.52 : 0.58) : 0.34) + sin(TAU * o.phase * 2) * (fly ? 0.025 : 0.01);
    const lift = fly ? sin(TAU * o.phase * 2) * 0.4 : o.flourish ? 0.45 : -0.16, span = fly || o.flourish ? 0.6 : 0.16;
    chain(out, [-0.16, y - 0.02, 0], [0.14, y + 0.02, 0], 0.11, 0.12, c, 2); ball(out, 0.28, y + 0.08, 0, 0.09, c); ball(out, 0.31, y + 0.1, 0.06, 0.025, W);
    stick(out, [0.34, y + 0.07, 0], [0.5, y + 0.03, 0], 0.05, K);
    if (fly || o.flourish) for (const s of [-1, 1]) { const sh = [0.1, y + 0.06, s * 0.08], tip = [-0.06, y + 0.06 + lift, s * span]; stick(out, sh, tip, 0.05, c); tri(out, sh, tip, [-0.24, y + lift * 0.3, s * span * 0.45], c); tri(out, sh, [-0.24, y + lift * 0.3, s * span * 0.45], [-0.18, y, s * 0.06], c); }
    tri(out, [-0.2, y, 0], [-0.56, y - 0.02, 0.07], [-0.56, y - 0.02, -0.07], c); tri(out, [-0.2, y, 0.05], [-0.48, y - 0.02, 0.13], [-0.56, y - 0.02, 0], c); tri(out, [-0.2, y, -0.05], [-0.48, y - 0.02, -0.13], [-0.56, y - 0.02, 0], c); // (the wedge of a tail)
    if (!fly) perched(out, y, o.flourish ? null : 0.7, c, K, sin(TAU * o.phase) * 0.008);
    return [0, y + 0.15];
  },
  wasp(out, o, c) {
    const fly = o.gait !== 'stand', y = (fly ? (o.gait === 'walk' ? 0.5 : 0.58) : 0.3) + sin(TAU * o.phase * 3) * (fly ? 0.03 : 0.006), dart = fly ? sin(TAU * o.phase * 1.3) * 0.02 : 0;
    ball(out, 0.1, y, dart, 0.13, K); ball(out, 0.3, y + 0.02, dart, 0.09, c); ball(out, 0.34, y + 0.04, dart + 0.06, 0.045, K); ball(out, 0.34, y + 0.04, dart - 0.06, 0.045, K);
    stick(out, [0.34, y + 0.1, dart + 0.03], [0.5, y + 0.2, dart + 0.08], 0.02, K); stick(out, [0.34, y + 0.1, dart - 0.03], [0.5, y + 0.2, dart - 0.08], 0.02, K);
    stick(out, [0, y, dart], [-0.1, y - 0.02, dart], 0.04, K); // (the waist)
    for (let k = 0; k < 5; k++) ball(out, -0.16 - k * 0.09, y - 0.03 - k * 0.025, dart, 0.115 - k * 0.014 - (k === 0 ? 0.02 : 0), k % 2 ? K : c); // (the bands)
    stick(out, [-0.54, y - 0.14, dart], [-0.64, y - 0.2, dart], 0.025, K);
    const up = fly ? (Math.floor(o.phase * 24) % 2 ? 0.34 : -0.06) : 0.02; // (a blur: up one picture, down the next)
    for (const s of [-1, 1]) { tri(out, [0.12, y + 0.1, s * 0.05], [-0.2, y + 0.12 + up, s * (fly ? 0.5 : 0.14)], [-0.42, y + 0.1 + up * 0.5, s * (fly ? 0.3 : 0.1)], fly ? W : H);
      for (const x of [0.16, 0.06, -0.02]) stick(out, [x, y - 0.08, s * 0.06], [x - 0.08, fly ? y - 0.3 : 0, s * 0.12], 0.02, K); }
    return [0.06, y + 0.17];
  },
  // ---- the card's other kinds (the wet and the air, and the camel) ----
  heron(out, o, c) {
    const fly = o.gait !== 'stand', y = (fly ? (o.gait === 'walk' ? 0.56 : 0.64) : 0.62) + sin(TAU * o.phase) * (fly ? 0.03 : 0.01);
    const lift = fly ? sin(TAU * o.phase) * 0.36 : o.flourish ? 0.5 : -0.2, span = fly || o.flourish ? 0.8 : 0.18;
    chain(out, [-0.18, y - 0.02, 0], [0.12, y, 0], 0.1, 0.11, c, 2);
    const nk = fly ? [[0.18, y + 0.02], [0.28, y + 0.08], [0.36, y + 0.06]] : [[0.18, y + 0.04], [0.22, y + 0.24], [0.32, y + 0.36]]; // (the neck folded back in flight, up in an S on the ground)
    stick(out, [nk[0][0], nk[0][1], 0], [nk[1][0], nk[1][1], 0], 0.05, c); stick(out, [nk[1][0], nk[1][1], 0], [nk[2][0], nk[2][1], 0], 0.045, c);
    ball(out, nk[2][0] + 0.03, nk[2][1] + 0.02, 0, 0.055, W); stick(out, [nk[2][0] + 0.06, nk[2][1] + 0.02, 0], [nk[2][0] + 0.26, nk[2][1] - 0.02, 0], 0.025, K); // (the head, the dagger of a bill)
    stick(out, [nk[2][0] + 0.02, nk[2][1] + 0.05, 0], [nk[2][0] - 0.1, nk[2][1] + 0.06, 0], 0.015, K); // (the plume)
    if (fly || o.flourish) for (const s of [-1, 1]) { const sh = [0.08, y + 0.06, s * 0.08], tip = [-0.1, y + 0.06 + lift, s * span], mid = [0.0, y + 0.06 + lift * 0.55, s * span * 0.55];
      stick(out, sh, mid, 0.05, c); stick(out, mid, tip, 0.04, c); tri(out, sh, mid, [-0.3, y + lift * 0.3, s * span * 0.45], c); tri(out, mid, tip, [-0.3, y + lift * 0.3, s * span * 0.45], c); tri(out, tip, [-0.22, y + 0.04 + lift * 0.9, s * span * 0.95], [-0.3, y + lift * 0.3, s * span * 0.45], K); }
    if (fly) for (const s of [-1, 1]) stick(out, [-0.16, y - 0.04, s * 0.04], [-0.62, y - 0.08, s * 0.05], 0.025, K); // (the long legs trailed behind)
    else for (const s of [-1, 1]) { const a = sin(TAU * (o.phase + (s > 0 ? 0.5 : 0))) * 0.08; stick(out, [-0.02, y - 0.06, s * 0.05], [-0.06 + a, y * 0.45, s * 0.06], 0.025, K); stick(out, [-0.06 + a, y * 0.45, s * 0.06], [a * 1.4, 0.01, s * 0.07], 0.022, K); }
    tri(out, [-0.18, y, 0], [-0.36, y - 0.02, 0.08], [-0.36, y - 0.02, -0.08], c);
    return [-0.02, y + 0.14];
  },
  moth(out, o, c) {
    const fly = o.gait !== 'stand', y = (fly ? (o.gait === 'walk' ? 0.5 : 0.56) : 0.32) + sin(TAU * o.phase * 2.5) * (fly ? 0.04 : 0.008), wob = fly ? sin(TAU * o.phase * 1.7) * 0.03 : 0;
    ball(out, 0.18, y + 0.02, wob, 0.11, H); ball(out, 0.3, y + 0.03, wob, 0.08, c); for (const s of [-1, 1]) ball(out, 0.34, y + 0.06, wob + s * 0.05, 0.035, K); // (the furry thorax, the head, the eyes)
    for (const s of [-1, 1]) { stick(out, [0.34, y + 0.1, wob + s * 0.03], [0.46, y + 0.26, wob + s * 0.14], 0.02, K); for (let k = 1; k <= 3; k++) stick(out, [0.34 + k * 0.04, y + 0.1 + k * 0.05, wob + s * (0.03 + k * 0.037)], [0.3 + k * 0.04, y + 0.14 + k * 0.05, wob + s * (0.06 + k * 0.037)], 0.012, K); } // (the feathered antennae)
    for (let k = 0; k < 4; k++) ball(out, 0.04 - k * 0.1, y - k * 0.02, wob, 0.1 - k * 0.016, k % 2 ? c : M); // (the fat abdomen)
    const up = fly ? sin(TAU * o.phase * 3) * 0.42 : o.flourish ? 0.4 : 0.04, span = fly || o.flourish ? 0.62 : 0.3;
    for (const s of [-1, 1]) { const sh = [0.18, y + 0.08, wob + s * 0.06], fore = [0.24, y + 0.08 + up, wob + s * span], back = [-0.2, y + 0.06 + up * 0.7, wob + s * span * 0.85], hind = [-0.26, y + up * 0.4, wob + s * span * 0.5];
      tri(out, sh, fore, back, c); tri(out, sh, back, hind, M); ball(out, (sh[0] + fore[0] + back[0]) / 3, (sh[1] + fore[1] + back[1]) / 3, (sh[2] + fore[2] + back[2]) / 3, 0.05, W); } // (broad soft wings, an eye spot on each)
    if (!fly) for (const s of [-1, 1]) for (const x of [0.24, 0.14, 0.04]) stick(out, [x, y - 0.06, s * 0.05], [x + 0.02, 0, s * 0.14], 0.018, K);
    return [0.12, y + 0.15];
  },
  goose(out, o, c) {
    const fly = o.gait !== 'stand', y = (fly ? (o.gait === 'walk' ? 0.52 : 0.58) : 0.36) + sin(TAU * o.phase * 2) * (fly ? 0.025 : 0.01);
    chain(out, [-0.22, y - 0.02, 0], [0.14, y + 0.02, 0], 0.13, 0.12, c, 2);
    stick(out, [0.18, y + 0.04, 0], fly ? [0.5, y + 0.08, 0] : [0.3, y + 0.34, 0], 0.05, K); ball(out, fly ? 0.53 : 0.32, fly ? y + 0.09 : y + 0.37, 0, 0.06, K); ball(out, fly ? 0.52 : 0.31, fly ? y + 0.07 : y + 0.34, 0.04, 0.025, W); // (the long black neck and head, the white cheek)
    stick(out, fly ? [0.57, y + 0.08, 0] : [0.36, y + 0.36, 0], fly ? [0.65, y + 0.06, 0] : [0.44, y + 0.33, 0], 0.03, H); // (the bill)
    const lift = fly ? sin(TAU * o.phase * 2) * 0.46 : o.flourish ? 0.5 : -0.18, span = fly || o.flourish ? 0.7 : 0.16;
    if (fly || o.flourish) for (const s of [-1, 1]) { const sh = [0.08, y + 0.06, s * 0.08], tip = [-0.08, y + 0.06 + lift, s * span]; stick(out, sh, tip, 0.06, c); tri(out, sh, tip, [-0.28, y + lift * 0.3, s * span * 0.45], c); tri(out, tip, [-0.2, y + 0.04 + lift * 0.9, s * span * 0.95], [-0.28, y + lift * 0.3, s * span * 0.45], M); }
    tri(out, [-0.26, y, 0], [-0.44, y + 0.04, 0.07], [-0.44, y + 0.04, -0.07], M);
    if (!fly) perched(out, y, o.flourish ? null : 0.8, c, H, sin(TAU * o.phase) * 0.01);
    return [0, y + 0.16];
  },
  frog(out, o, c) {
    const run = o.gait !== 'stand' && o.gait !== 'walk', hop = run ? Math.max(0, sin(TAU * o.phase)) : 0, y = 0.24 + hop * 0.2 + bob(o) * 0.4, tuck = run ? cos(TAU * o.phase) : 0;
    ball(out, -0.08, y, 0, 0.2, c); ball(out, 0.12, y + 0.02, 0, 0.17, c); ball(out, -0.1, y + 0.1, 0, 0.12, H); // (the squat body, a paler back)
    ball(out, 0.3, y + 0.04, 0, 0.13, c); for (const s of [-1, 1]) { ball(out, 0.34, y + 0.15, s * 0.08, 0.06, H); ball(out, 0.37, y + 0.16, s * 0.09, 0.03, K); } // (the wide head, the bulging eyes)
    stick(out, [0.42, y - 0.01, -0.08], [0.42, y - 0.01, 0.08], 0.02, K); // (the long mouth)
    for (const s of [-1, 1]) { // (the great hind legs: folded at the hop's start, thrown out behind at its top)
      const hip = [-0.22, y - 0.02, s * 0.12], knee = [-0.04 - tuck * 0.12, y * 0.55 + 0.04, s * 0.3], ank = [-0.34 - Math.max(0, -tuck) * 0.2, Math.max(0.03, y * 0.25 - hop * 0.05), s * 0.26], toe = [ank[0] + 0.12, Math.max(0, ank[1] - 0.04), s * 0.3];
      stick(out, hip, knee, 0.07, s < 0 ? shadeOf(c) : c); stick(out, knee, ank, 0.06, s < 0 ? shadeOf(c) : c); stick(out, ank, toe, 0.04, M);
      const sh = [0.2, y - 0.06, s * 0.1], fh = [0.3 + hop * 0.08, Math.max(0, y - 0.24 - hop * 0.05), s * 0.18]; stick(out, sh, fh, 0.045, c); ball(out, fh[0], fh[1] + 0.01, fh[2], 0.03, M); }
    return [0.0, y + 0.2];
  },
  otter(out, o, c) {
    const y = 0.32 + lope(o) * 1.2, r = reach(o) * 0.6 + nod(o) * 0.5, sw = sin(TAU * o.phase) * 0.04;
    chain(out, [-0.3, y, 0], [0.22, y + 0.02, 0], 0.12, 0.12, c, 4); ball(out, 0.1, y - 0.04, 0, 0.09, H); // (the long low body, a pale belly)
    stick(out, [0.28, y + 0.04, 0], [0.4 + r, y + 0.1 - r, 0], 0.11, c); ball(out, 0.44 + r, y + 0.11 - r, 0, 0.09, c); ball(out, 0.54 + r, y + 0.08 - r, 0, 0.05, H); ball(out, 0.58 + r, y + 0.09 - r, 0, 0.025, K);
    for (const s of [-1, 1]) { ball(out, 0.42 + r, y + 0.19 - r, s * 0.07, 0.03, c); stick(out, [0.56 + r, y + 0.07 - r, s * 0.03], [0.6 + r, y + 0.06 - r, s * 0.12], 0.008, W); } // (the small ears, the whiskers)
    chain(out, [-0.38, y - 0.01, 0], [-0.78, y - 0.12 + sw, sw], 0.09, 0.035, c, 4); // (the thick tapering rudder of a tail)
    fourLegs(out, o, { fx: 0.18, hx: -0.24, top: y - 0.06, len: 0.28, z: 0.09, w: 0.06, tone: c });
    return [0.0, y + 0.15];
  },
  hippo(out, o, c) {
    const y = 0.5 + (o.gait === 'walk' ? bob(o) : lope(o)) * 0.8, r = reach(o) * 0.4 + nod(o) * 0.4;
    chain(out, [-0.3, y, 0], [0.16, y + 0.02, 0], 0.27, 0.26, c, 3); ball(out, -0.04, y - 0.1, 0, 0.2, H); // (the barrel, the paler belly)
    ball(out, 0.4 + r, y + 0.06 - r, 0, 0.18, c); ball(out, 0.6 + r, y - 0.02 - r, 0, 0.16, c); ball(out, 0.62 + r, y - 0.1 - r, 0, 0.12, H); // (the great head and muzzle)
    for (const s of [-1, 1]) { ball(out, 0.46 + r, y + 0.2 - r, s * 0.09, 0.035, K); ball(out, 0.38 + r, y + 0.24 - r, s * 0.12, 0.035, c); ball(out, 0.74 + r, y + 0.04 - r, s * 0.05, 0.025, K); } // (eyes up top, ears, nostrils)
    stick(out, [-0.56, y + 0.04, 0], [-0.64, y - 0.06, 0], 0.03, c);
    fourLegs(out, o, { fx: 0.24, hx: -0.28, top: y - 0.12, len: 0.38, z: 0.15, w: 0.13, tone: c, amble: o.gait === 'walk' });
    return [0.04, y + 0.36];
  },
  turtle(out, o, c) {
    const run = o.gait !== 'stand', y = 0.28 + bob(o) * 0.4, sw = (k) => sin(TAU * o.phase + k) * (run ? 0.05 : 0.01);
    ball(out, -0.04, y + 0.08, 0, 0.3, c); ball(out, -0.04, y + 0.2, 0, 0.22, c); ball(out, -0.04, y - 0.08, 0, 0.27, H); // (the dome of the shell, its pale rim)
    for (const [x, z] of [[-0.04, 0], [0.1, 0.12], [0.1, -0.12], [-0.18, 0.12], [-0.18, -0.12]]) ball(out, x, y + 0.3, z, 0.06, M); // (the scutes)
    stick(out, [0.24, y, 0], [0.46, y + 0.1 + sw(0), sw(0)], 0.07, M); ball(out, 0.5, y + 0.12 + sw(0), sw(0), 0.08, M); ball(out, 0.56, y + 0.14 + sw(0), sw(0) + 0.04, 0.02, K);
    [[0.18, -1, 0], [0.18, 1, 0.5], [-0.24, -1, 0.5], [-0.24, 1, 0]].forEach(([x, s, off]) => { const a = sin(TAU * (o.phase + off)) * (run ? 0.12 : 0.02), up = Math.max(0, cos(TAU * (o.phase + off))) * (run ? 0.05 : 0);
      stick(out, [x, y - 0.06, s * 0.2], [x + a, up, s * 0.32], 0.08, M); ball(out, x + a, up + 0.02, s * 0.32, 0.05, M); });
    stick(out, [-0.32, y - 0.04, 0], [-0.44, y - 0.1, sw(2)], 0.035, M);
    return [-0.04, y + 0.42];
  },
  camel(out, o, c) {
    const y = 0.74 + bob(o), r = reach(o) * 0.6;
    chain(out, [-0.26, y, 0], [0.2, y + 0.02, 0], 0.16, 0.15, c, 3); ball(out, -0.02, y + 0.2, 0, 0.14, c); // (the body, the hump)
    stick(out, [0.28, y, 0], [0.44 + r, y - 0.12 - r, 0], 0.09, c); stick(out, [0.44 + r, y - 0.12 - r, 0], [0.52 + r, y + 0.2 - r, 0], 0.08, c); // (the neck: down and forward, then up)
    ball(out, 0.56 + r, y + 0.24 - r, 0, 0.07, c); ball(out, 0.66 + r, y + 0.2 - r, 0, 0.05, c); ball(out, 0.7 + r, y + 0.19 - r, 0, 0.025, K); for (const s of [-1, 1]) ball(out, 0.52 + r, y + 0.31 - r, s * 0.04, 0.02, c);
    stick(out, [-0.4, y + 0.04, 0], [-0.46, y - 0.2, 0], 0.03, c); ball(out, -0.46, y - 0.22, 0, 0.03, K);
    fourLegs(out, o, { fx: 0.2, hx: -0.24, top: y - 0.08, len: 0.66, z: 0.08, w: 0.05, tone: c, amble: o.gait === 'run' || o.gait === 'walk' });
    return [0.16, y + 0.24];
  },
};
// a jockey's own head, in the round (ui/heads3d.js: the building's twelve animals, built of the same forms), at the
// jockey's size: its parts put on the neck at (x, y), facing the way the steed does
const HEAD_K = 0.03;
function head(out, animal, x, y) {
  for (const pt of HEADS3[animal]) for (const m of pt[0].length > 1 ? [1, -1] : [1]) {
    const at = (p) => [x + p[0] * HEAD_K, y + p[1] * HEAD_K, p[2] * HEAD_K * m], tn = (c) => (typeof c === 'number' ? c : E);
    if (pt[0][0] === 's') { const q = at(pt[1]); ball(out, q[0], q[1], q[2], pt[2] * HEAD_K, tn(pt[3])); } else chain(out, at(pt[1]), at(pt[2]), pt[3] * HEAD_K, pt[4] * HEAD_K, tn(pt[5]), 2);
  }
}
// the silks' pattern on a jockey's back, as tones for the three balls of the torso (hip, back, shoulders) and the sleeve
const silkTones = (silks) => {
  const b = TONES[silks?.body] ?? W, a = TONES[silks?.accent] ?? K;
  switch (silks?.pattern) { case 'hoops': return [b, a, b, a]; case 'sash': return [b, a, b, b]; case 'stars': return [b, b, a, b]; case 'quarters': return [a, b, a, b]; case 'checks': return [a, b, b, a];
    case 'diamond': return [b, a, b, b]; case 'chevrons': return [b, b, a, a]; case 'halves': return [b, b, a, a]; default: return [b, b, b, b]; }
};
// A steed at a moment: kind; o: { phase (0 … 1 round its stride), gait, flourish (the beast's own, in the winner's
// circle), low (the head carried low: beaten), mud (0 … 1: how much of the track it is wearing), garland,
// jockey: { silks, animal (its own head, in the round) or head: a tone, pose: 'sit' | 'crouch' | 'drive' | 'win' } or null (led in hand), cloth
// (the saddle cloth: true) }. → { items, seat: [x, y], flier }
export function steed(kind, o = {}) {
  const K_ = KINDS[kind] || KINDS.horse, out = [], c = TONES[K_.coat] ?? M, q = { phase: 0, gait: 'run', ...o };
  const seat = (BODIES[kind] || BODIES.horse)(out, q, c), [sx, sy] = seat;
  if (o.cloth !== false) for (const s of [-1, 1]) ball(out, sx - 0.04, sy - 0.1, s * (['elephant', 'beetle', 'bear', 'hippo', 'turtle'].includes(kind) ? 0.22 : 0.13), 0.085, W); // (the saddle cloth, a flank each side)
  if (o.garland) for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.6; ball(out, sx + 0.2, sy - 0.02 - cos(a) * 0.16, sin(a) * 0.22, 0.05, k % 2 ? W : H); }
  // the bear's own flourish: up on its hind legs (the whole of it turned about its haunches)
  if (kind === 'bear' && o.flourish) { const a = 0.95, px = -0.26, py = 0.3, ca = cos(a), sa = sin(a), turn = (p) => { const x = p[0] - px, y = p[1] - py; return [px + x * ca - y * sa, Math.max(0, py + x * sa + y * ca), p[2]]; };
    const planted = (it) => (it[0] === 's' ? Math.min(it[1][1], it[2][1]) < 0.3 && it[1][0] < 0 : it[0] === 'b' && it[1][1] < 0.5 && it[1][0] < -0.1 && it[2] < 0.13); // (the hind legs stay where they stand)
    for (const it of out) { if (!planted(it)) for (const k of it[0] === 'b' ? [1] : it[0] === 's' ? [1, 2] : [1, 2, 3]) it[k] = turn(it[k]); } }
  // mud, on an off track: thrown up from below, so the legs and belly darken first, then the rest, the cloth and the silks
  if (o.mud > 0.2) for (const it of out) { const y = it[0] === 'b' ? it[1][1] : Math.min(it[1][1], it[2][1]), k = it.length - 1; if (typeof it[k] === 'number' && it[k] !== K && y < 0.25 + o.mud * 0.9) it[k] = it[k] === W || it[k] === H ? E : shadeOf(it[k]); }
  const j = o.jockey, n0 = out.length;
  if (j) {
    // (the reference: up in the irons the rider's body stays nearly level while the steed rocks under them, the knees
    // taking most of each stride's rise and fall; driving, the hands pump forward and back once a stride, with the head)
    const pose = j.pose || 'crouch', [t0, t1, t2, sl] = silkTones(j.silks), up = pose === 'crouch' || pose === 'drive', galloper = GALLOPERS.has(kind) && RUNS.has(q.gait);
    // VR-2 each jockey's way of riding (j.way 0 … 3, their own all race): driving, a hand ride, the whip (the near hand up
    // and brought down, every other stride), scrubbing (elbows out, a bigger pump), or hands and heels (low, a short pump);
    // cruising, sat still, a look back under the arm now and then, tucked low, or sat a little higher
    const way = (j.way ?? 0) & 3, drive = pose === 'drive', cruise = pose === 'crouch';
    const pump = drive ? (galloper ? cos(TAU * (q.phase - 0.4)) : sin(TAU * 2 * q.phase)) * (way === 2 ? 0.06 : way === 3 ? 0.025 : 0.04) : 0, absorb = up && galloper ? lope(q) * 0.7 : 0;
    const low = (drive && way === 3) || (cruise && way === 2) ? -0.03 : cruise && way === 3 ? 0.03 : 0, back = cruise && way === 1 && sin(TAU * (j.t ?? 0) * 0.13 + (j.seed ?? 0)) > 0.85;
    const lean = pose === 'sit' ? [0.03, 0.2] : pose === 'win' ? [0.02, 0.26] : drive ? [0.2 + pump, 0.08 + low] : [0.17, 0.11 + low], hip = [sx - 0.02, sy - absorb + (pose === 'win' ? 0.1 : pose === 'sit' ? 0.02 : 0.05)], sh = [hip[0] + lean[0], hip[1] + lean[1]];
    ball(out, hip[0], hip[1], 0, 0.075, t0); ball(out, (hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2, 0, 0.078, t1); ball(out, sh[0], sh[1], 0, 0.075, t2);
    const hd = [sh[0] + (pose === 'sit' || pose === 'win' ? 0.03 : back ? -0.02 : 0.08), sh[1] + (pose === 'sit' || pose === 'win' ? 0.12 : 0.08)]; // (looking back: the head turned over the shoulder)
    if (j.animal && HEADS3[j.animal]) head(out, j.animal, hd[0] - 0.02, hd[1] - 0.05); else ball(out, hd[0], hd[1], 0, 0.065, j.head ?? H);
    ball(out, hd[0] - 0.01, hd[1] + 0.045, 0, 0.05, TONES[j.silks?.accent] ?? K); stick(out, [hd[0], hd[1] + 0.04, 0], [hd[0] + 0.09, hd[1] + 0.03, 0], 0.03, TONES[j.silks?.accent] ?? K); // (the cap and its peak)
    for (const s of [-1, 1]) {
      const whip = drive && way === 1 && s > 0 && sin(TAU * q.phase * 0.5) > 0.3, wide = drive && way === 2 ? 0.05 : 0;
      const hand = pose === 'win' && s > 0 ? [sh[0] + 0.02, sh[1] + 0.3, s * 0.1] : pose === 'sit' || pose === 'win' ? [sh[0] + 0.12, hip[1] + 0.04, s * 0.07] : whip ? [sh[0] - 0.04, sh[1] + 0.16, s * 0.12] : [sh[0] + 0.14 + pump, sh[1] - 0.1, s * (0.06 + wide)];
      stick(out, [sh[0], sh[1], s * 0.07], hand, 0.04, sl); ball(out, hand[0], hand[1], hand[2], 0.025, j.head ?? H);
      const ft = [hip[0] + 0.02, hip[1] + absorb - 0.2, s * 0.15], kn = [hip[0] + 0.07 + absorb, (hip[1] + ft[1]) / 2, s * 0.14]; // (the feet stay in the irons: the knees fold and open)
      stick(out, [hip[0], hip[1] - 0.02, s * 0.08], kn, 0.045, W); stick(out, kn, ft, 0.045, K); // (white breeches, black boots)
    }
    // and the jockey: on a sloppy track the mud reaches the silks too, from the boots and the lower half up (the
    // speckle thicker the deeper the going)
    if (j && o.mud > 0.35 && out.length > n0) { const ys = out.slice(n0).map((it) => (it[0] === 'b' ? it[1][1] : Math.min(it[1][1], it[2][1]))), lo = Math.min(...ys), hi = Math.max(...ys);
      out.slice(n0).forEach((it, k) => { const q = it.length - 1, y = ys[k]; if (typeof it[q] === 'number' && it[q] !== K && y < lo + (hi - lo) * (0.35 + o.mud * 0.4) && (k % 2 === 0 || o.mud > 0.75)) it[q] = it[q] === W || it[q] === H ? E : shadeOf(it[q]); }); }
    return { items: out, seat, head: hd, flier: !!K_.flier };
  }
  return { items: out, seat, head: null, flier: !!K_.flier };
}

// ---------- drawing ----------
// A steed on the picture: at world place `pos` ([x, y, z], the ground under its middle), facing along `fwd` (a unit
// vector on the ground), `size` times life. mark: the picture's mark buffer when it is to be outlined (pix3d.outline).
// → { box: [x0, y0, x1, y1] or null, px (pixels a length here), at: (local point) → screen [x, y] or null }
export function draw(scr, c, model, pos, fwd, mark = null, size = 1) {
  const rt = [-fwd[2], 0, fwd[0]], w = scr.w, h = scr.h; // (its right, on the ground)
  const world = (p) => [pos[0] + (fwd[0] * p[0] + rt[0] * p[2]) * size, pos[1] + p[1] * size, pos[2] + (fwd[2] * p[0] + rt[2] * p[2]) * size];
  const view = (p) => toView(c, world(p)), mid = toView(c, [pos[0], pos[1] + 0.5 * size, pos[2]]);
  if (mid[2] < NEAR * 4) return { box: null, px: 0, at: () => null };
  const px = (c.F * size) / mid[2]; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  if (px < 1.2) { const [sx, sy] = project(c, mid); scr.set(sx, sy, K); return { box: null, px, at: () => null }; } // (a speck, far off)
  const put = (x, y, tone) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; scr.px[i] = tone; if (mark) mark[i] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
  const disc = (cx, cy, r, tone) => { const R = Math.max(0, Math.round(r - 0.2)); cx = Math.round(cx); cy = Math.round(cy); if (R === 0) return put(cx, cy, tone); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R + R * 0.8) put(cx + i, cy + j, tone); };
  // (only the stretch of a line on the picture is stepped along: pix.js lineSteps)
  const line = (a, b, th, tone) => { const st = lineSteps(a[0], a[1], b[0], b[1], th, w, h); if (!st) return; const { n } = st, o = Math.floor((th - 1) / 2);
    for (let i = st.i0; i <= st.i1; i++) { const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n) - o, y = Math.round(a[1] + ((b[1] - a[1]) * i) / n) - o; for (let j = 0; j < th; j++) for (let k = 0; k < th; k++) put(x + k, y + j, tone); } };
  const list = [];
  for (const it of model.items) {
    if (it[0] === 'b') { const v = view(it[1]); if (v[2] > NEAR) list.push([v[2], it, v]); }
    else if (it[0] === 's') { const a = view(it[1]), b = view(it[2]); if (a[2] > NEAR && b[2] > NEAR) list.push([(a[2] + b[2]) / 2 + 0.02, it, a, b]); }
    else { const a = view(it[1]), b = view(it[2]), d = view(it[3]); if (a[2] > NEAR && b[2] > NEAR && d[2] > NEAR) list.push([(a[2] + b[2] + d[2]) / 3 + 0.03, it, a, b, d]); }
  }
  list.sort((a, b) => b[0] - a[0]);
  for (const [, it, a, b, d] of list) {
    if (it[0] === 'b') { const [sx, sy] = project(c, a), r = (c.F * it[2] * size) / a[2], tone = it[3];
      if (r >= 2.2) { disc(sx, sy, r, tone === K ? K : shadeOf(tone)); disc(sx - r * 0.18, sy - r * 0.22, r * 0.78, tone === K && r >= 3.5 ? sheenOf(K) : tone); } else disc(sx, sy, r, tone); } // (lit from above and the left: a tone of shade under it)
    else if (it[0] === 's') line(project(c, a), project(c, b), Math.max(1, Math.round((c.F * it[3] * size) / ((a[2] + b[2]) / 2))), it[4]);
    else { const bx = fillPoly(scr, [project(c, a), project(c, b), project(c, d)], it[4], mark); if (bx) { x0 = Math.min(x0, bx[0]); y0 = Math.min(y0, bx[1]); x1 = Math.max(x1, bx[2]); y1 = Math.max(y1, bx[3]); } }
  }
  const at = (p) => { const v = view(p); return v[2] > NEAR ? project(c, v) : null; };
  return { box: x1 >= x0 ? [x0, y0, x1, y1] : null, px, at };
}
