// Kickball's own moves on the sport rig (moves.js): the roll first. Facing the plate along +x, z to the right; written
// for a right-handed roller and mirrored for a left-handed one (their foot, p.foot).
//
// THE ROLL (docs/ANIMATION.md, "Kickball: the roll"). From references: a ten-pin bowler's approach and slide (Sensors
// 2023, PMC10575452: the top of the backswing about shoulder height, 1.69 ± 0.22 m on 1.88 m bowlers; 640 ± 95 ms from
// the slide foot's touch to release; the body carried at 2.6 m/s), a lawn bowler's delivery (Bowls WA coaching study,
// six elite bowlers: the front knee about 90° bent at release (included 60–112°), the back knee about 80° bent, the
// trunk 22° forward (15–29°), the upper arm 53° behind at the front foot's touch), and the underhand roll's coaching cues
// (Human Kinetics: step with the foot opposite the arm, the arm straight through, let go below the waist, follow through
// at the target palm up; kickball: off the fingertips at hip height or lower, a low-to-high arc). Kickball's three:
//   the roll (0): the fast one, two-handed out of the set, down low on the front knee and along the ground;
//   the spin (1): side-arm, the wrist turned over it, the arm across the body after it and the back leg kicked out;
//   the bounce (2): let go higher, at the knee, flicked up, a hop off the front foot after it.
// The approach by the roll's speed (slow, moderate, fast): its time, how far back the arm goes and how low the body.
import { pose, bodyOf, fk, legTo } from './body.js';
import { move, layer } from './moves.js';
import { sited } from './bodyanim.js';
import { toOld } from './sportbody.js';
import { BUILDS } from './athlete.js';

const M = 23 / 1.8; // (body units a metre)
// a pose written for the right hand, turned to the left hand: each side's for the other's, the turns and lean mirrored
const SIDES = ['hip', 'knee', 'ankle', 'toe', 'clav', 'shoulder', 'elbow', 'fore', 'wrist', 'hand'];
function mirrored(spec) {
  const o = JSON.parse(JSON.stringify(spec));
  for (const j of SIDES) if (o[j] && (o[j].L !== undefined || o[j].R !== undefined)) { const L = o[j].L, R = o[j].R; o[j] = { L: R, R: L }; }
  for (const j of ['spine', 'look', 'lumbar', 'chest', 'neck', 'head']) if (o[j]) { if (o[j].twist != null) o[j].twist = -o[j].twist; if (o[j].side != null) o[j].side = -o[j].side; }
  if (o.root) { if (o.root.yaw != null) o.root.yaw = -o.root.yaw; if (o.root.roll != null) o.root.roll = -o.root.roll; }
  return o;
}
const lerp = (a, b, t) => a + (b - a) * t;

// the roller's poses, by how hard it is rolled (k: 0 slow … 1 fast) and the delivery
function rollPoses(k, del) {
  // (every roll goes along the ground, so every one is let go low: the pace is in the swing and the approach, the body
  // only a little lower for a hard one)
  const back = lerp(-42, -64, k), lean = lerp(40, 44, k), lunge = lerp(90, 95, k);
  const set = { spine: { flex: 6 }, look: { flex: -4 }, shoulder: { L: { flex: 28, abd: 6, rot: 40 }, R: { flex: 30, abd: 4, rot: 40 } }, elbow: { L: { flex: 95 }, R: { flex: 90 } }, fore: { pron: 10 }, hand: { L: 'grip', R: 'grip' }, knee: { flex: 10 }, hip: { flex: 14 } };
  // (the ball pushed out in front as the first step goes, both hands on it)
  const push = { spine: { flex: 10 }, look: { flex: -8 }, shoulder: { L: { flex: 42, abd: 4, rot: 35 }, R: { flex: 48, abd: 2, rot: 30 } }, elbow: { L: { flex: 45 }, R: { flex: 25 } }, fore: { pron: 5 }, hand: { L: 'open', R: 'grip' } };
  // (the arm falling straight down past the hip; the other hand let go, out for balance)
  const drop = { spine: { flex: lean * 0.45, twist: -4 }, look: { flex: -lean * 0.4 }, shoulder: { L: { flex: 22, abd: 26 }, R: { flex: 0, abd: 6 } }, elbow: { L: { flex: 30 }, R: { flex: 8 } }, fore: { R: { pron: 0 }, L: { pron: 20 } }, hand: { L: 'open', R: 'grip' } };
  // (the top of the backswing as the third step lands: the arm well back and straight, the shoulders opened to it, the
  // other arm out and forward)
  const top = { spine: { flex: lean * 0.7, twist: -12 }, look: { flex: -lean * 0.6, twist: 8 }, shoulder: { L: { flex: 34, abd: 34 }, R: { flex: back, abd: 10, rot: 20 } }, elbow: { L: { flex: 25 }, R: { flex: 6 } }, fore: { R: { pron: -10 }, L: { pron: 20 } }, hand: { L: 'open', R: 'grip' } };
  // (the stride lands: the arm on its way down, the body going down over the front knee)
  const down = { spine: { flex: lean * 0.9, twist: -6 }, look: { flex: -lean * 0.75, twist: 4 }, shoulder: { L: { flex: 20, abd: 40 }, R: { flex: back * 0.45, abd: 8 } }, elbow: { L: { flex: 20 }, R: { flex: 5 } }, fore: { R: { pron: -5 } }, hand: { L: 'open', R: 'grip' },
    hip: { L: { flex: lunge * 0.6 }, R: { flex: -10 } }, knee: { L: { flex: lunge * 0.6 }, R: { flex: 40 } } };
  // (let go: low on the front knee, the back knee down toward the ground on its toes, the trunk well forward and the head
  // up at the plate; the rolling arm hanging just ahead of straight down (its flex at the shoulder is against the
  // leaning trunk, whose straight down points back: so the lean and a little more), the hand just out ahead of the front
  // foot, a hand off the ground)
  const rel = [
    { spine: { flex: lean, twist: 0 }, look: { flex: -lean * 0.85 }, shoulder: { L: { flex: -8, abd: 48 }, R: { flex: lean + 10, abd: 8, rot: 10 } }, elbow: { L: { flex: 15 }, R: { flex: 4 } }, fore: { R: { pron: -30 } }, wrist: { R: { flex: -15 } }, hand: { L: 'open', R: 'open' },
      hip: { L: { flex: lunge * 0.95, abd: 6 }, R: { flex: -18 } }, knee: { L: { flex: lunge }, R: { flex: 100 } }, toe: { R: { up: 50 } } },
    { spine: { flex: lean * 0.8, side: -6, twist: 8 }, look: { flex: -lean * 0.7 }, shoulder: { L: { flex: -5, abd: 44 }, R: { flex: 8, abd: 30, rot: -20 } }, elbow: { L: { flex: 15 }, R: { flex: 12 } }, fore: { R: { pron: 70 } }, wrist: { R: { flex: 10, dev: -15 } }, hand: { L: 'open', R: 'open' },
      hip: { L: { flex: lunge * 0.85, abd: 6 }, R: { flex: -15 } }, knee: { L: { flex: lunge * 0.85 }, R: { flex: 88 } }, toe: { R: { up: 45 } } },
    { spine: { flex: lean * 0.6 }, look: { flex: -lean * 0.5 }, shoulder: { L: { flex: -5, abd: 40 }, R: { flex: 34, abd: 6 } }, elbow: { L: { flex: 15 }, R: { flex: 10 } }, fore: { R: { pron: -40 } }, wrist: { R: { flex: -30 } }, hand: { L: 'open', R: 'open' },
      hip: { L: { flex: lunge * 0.55, abd: 6 }, R: { flex: -12 } }, knee: { L: { flex: lunge * 0.55 }, R: { flex: 60 } }, toe: { R: { up: 40 } } },
  ][del];
  // (on through: the arm up at the plate palm up; for the spin across the body; the back leg up behind, kicked out on a spin)
  const thru = [
    { spine: { flex: lean * 0.55 }, look: { flex: -lean * 0.45 }, shoulder: { L: { flex: -15, abd: 40 }, R: { flex: 140, abd: 4 } }, elbow: { L: { flex: 20 }, R: { flex: 8 } }, fore: { R: { pron: -50 } }, hand: { L: 'open', R: 'open' },
      hip: { L: { flex: lunge * 0.6 }, R: { flex: -30, abd: 6 } }, knee: { L: { flex: lunge * 0.65 }, R: { flex: 70 } } },
    { spine: { flex: lean * 0.5, twist: 22 }, look: { flex: -lean * 0.4, twist: -12 }, shoulder: { L: { flex: -10, abd: 36 }, R: { flex: 100, abd: -16, rot: 30 } }, elbow: { L: { flex: 20 }, R: { flex: 30 } }, fore: { R: { pron: 80 } }, hand: { L: 'open', R: 'relaxed' },
      hip: { L: { flex: lunge * 0.5 }, R: { flex: -20, abd: 32 } }, knee: { L: { flex: lunge * 0.5 }, R: { flex: 35 } } },
    { spine: { flex: lean * 0.4 }, look: { flex: -lean * 0.3 }, shoulder: { L: { flex: 0, abd: 40 }, R: { flex: 150, abd: 6 } }, elbow: { L: { flex: 20 }, R: { flex: 12 } }, fore: { R: { pron: -50 } }, hand: { L: 'open', R: 'open' },
      hip: { L: { flex: 20 }, R: { flex: -20 } }, knee: { L: { flex: 25 }, R: { flex: 55 } } },
  ][del];
  // (gathered: up off the front knee, the arms coming down, the back foot brought up beside it)
  const after = { spine: { flex: 10 }, look: { flex: -8 }, shoulder: { L: { flex: 10, abd: 20 }, R: { flex: 30, abd: 10 } }, elbow: { L: { flex: 30 }, R: { flex: 35 } }, hand: { L: 'relaxed', R: 'relaxed' }, knee: { flex: 18 }, hip: { flex: 20 } };
  return { set, push, drop, top, down, rel, thru, after };
}

// the roll as a move: w the moment of release, A how long the approach (s), k how hard (0 … 1), del the delivery, hand
// 'R' or 'L' → (t) => the rig pose (its root.x how far up the strip they have come, body units)
const MOVES = new Map();
export function rollMove(w, A, k, del, hand = 'R', build = BUILDS.kickball) {
  // (worked out from the release, and kept: every roll of this delivery, speed and hand is the same move at its moment)
  const key = [Math.round(A * 100), k, del, hand].join(','); let m = MOVES.get(key);
  if (!m) { m = { at: rollFrom(A, k, del, hand, build), by: new Map() }; MOVES.set(key, m); }
  let f = m.by.get(w); if (!f) { f = (t) => m.at(t - w); m.by.set(w, f); if (m.by.size > 300) m.by.delete(m.by.keys().next().value); } // (one for each roll's moment, kept: so what is worked out from it once is kept too)
  return f;
}
// the approach as steps of about 0.3 s (a jog), as many as fit (two for a fast roll, three for a slow one), the last the
// long stride onto the front foot landing 0.14 s before the release (a bowler's slide is 0.64 s, a roll's quicker); each
// foot lifted a moment after the other comes down
const STEP = 0.3;
function rollFrom(A, k, del, hand, build) {
  // (the stride's landing to the release, and the follow-through, slower for a softer roll: its arm swings through no
  // faster than its ball goes)
  const STRIDE_T = lerp(0.24, 0.14, k), THRU = lerp(0.34, 0.22, k);
  const body = bodyOf('kickball'), P = rollPoses(k, del), sp = (s) => pose(hand === 'R' ? s : mirrored(s));
  const n = Math.max(2, Math.round((A - STRIDE_T) / STEP)), dt = (A - STRIDE_T) / n, land = Array.from({ length: n }, (_, i) => -STRIDE_T - (n - 1 - i) * dt); // (the steps' landings, the last the stride's)
  const stepLen = lerp(0.55, 0.72, k) * M, stride = lerp(0.72, 0.92, k) * M;
  // (the feet from the last back: the stride's is the front foot (left, for the right hand), the one before the other)
  const prints = { L: [[-9, 0, 0, -1.6]], R: [[-9, 0, 0, 1.6]] }, xs = [];
  for (let i = 0; i < n; i++) xs.push(i === n - 1 ? (xs[i - 1] ?? 0) + stride : (i + 1) * stepLen);
  let first = true;
  for (let i = 0; i < n; i++) { const s = (n - 1 - i) % 2 === 0 ? 'L' : 'R', lift = first ? -A : land[i - 1] + 0.04; first = false; const ps = prints[s]; ps[ps.length - 1][1] = lift; ps.push([land[i], 99, xs[i], s === 'L' ? -0.8 - 0.4 * (i < n - 1) : 1.1]); }
  // (after the release, the back foot up behind and brought through to beside the front one)
  const back = prints.R; back[back.length - 1][1] = 0.24; back.push([0.62, 99, xs[n - 1] + 1.6, 1.4]);
  for (const s of ['L', 'R']) prints[s] = prints[s].filter((p, i, a) => i === 0 || p[0] > a[i - 1][1]); // (in order)
  const flip = (ps) => ps.map(([a, b, x, z]) => [a, b, x, -z]), pr = hand === 'R' ? prints : { L: flip(prints.R), R: flip(prints.L) };
  const at = (f) => -f * A, xLast = xs[n - 1], xBack = n > 1 ? xs[n - 2] : 0;
  // (the release's hips set down into the lunge, so the planted legs bend into it: stood as its legs are written it rides
  // high, the front knee short of its 90°, and the hand at the knee; the most for a soft roll, the shallowest stride)
  const rel = sited(sp(P.rel), body); rel.root = { ...rel.root, y: rel.root.y - lerp(del === 0 ? 0.1 : 0.05, del === 0 ? 0.06 : 0.03, k) * M };
  const keys = [[at(1), sp(P.set)], [at(0.75), sp(P.push)], [at(0.5), sp(P.drop)], [-STRIDE_T - dt * 0.15, sp(P.top)], [-STRIDE_T * 0.5, sp(P.down)], [0, rel], [THRU, sp(P.thru)], [THRU + 0.48, sp(P.after)]];
  const root = [[at(1), 0], ...land.slice(0, -1).map((t, i) => [t, (xs[i] + (i ? xs[i - 1] : 0)) / 2]), [-STRIDE_T, xBack + stride * 0.35], [0, xBack + stride * 0.55], [THRU, xBack + stride * 0.7], [THRU + 0.48, xLast + 0.6]];
  const m = move({ body, keys, root, prints: pr, lift: 1.4 });
  return (t) => toOld(m(t), body, build);
}

// THE KICK (docs/ANIMATION.md, "Kickball: the kick"). From references: the soccer instep kick (Kellis & Katis 2007,
// PMC3786235: the support foot 5–10 cm behind and 5–28 cm beside the ball (Hay); the hip extended up to 29° in the
// backswing, the knee folding; through to contact with the hip flexed about 20° and the ankle pointed about 12°; the knee
// straightening at 1,100–1,900°/s; an approach under 45° to the target (PMC4234773: the foot at 13.6 ± 1.7 m/s at contact,
// youth players)), and Kickball's own reference pass (the thigh through first with the shin trailing, the knee leading;
// an airborne kick's big follow-through near chest height with a hop off the plant foot; a grounder's short and low, the
// body over the ball, stopping about hip height; a bunt only a push of the foot). Facing the target along +x; written
// for the right foot and mirrored for the left.
//   kind: 'air' (fly, pop, a whiff), 'line' (liner, slice), 'low' (grounder, dribbler), 'push' (a bunt); h: how high the
//   ball is met (body units, its middle); pace: the kick's own (AN-7: 0.88 … 1.12)
const KICKS = new Map();
export function kickMove(tc, kind, h, foot = 'R', pace = 1, build = BUILDS.kickball) {
  const key = [kind, Math.round(h * 4), foot, Math.round(pace * 50)].join(','); let m = KICKS.get(key);
  if (!m) { m = { at: kickFrom(kind, h, foot, pace, build), by: new Map() }; KICKS.set(key, m); }
  let f = m.by.get(tc); if (!f) { f = (t) => m.at(t - tc); m.by.set(tc, f); if (m.by.size > 300) m.by.delete(m.by.keys().next().value); }
  return f;
}
export const KICK_START = 0.62; // (how long before contact the kick's move begins: the step in)
// where the ball is met, against where the kicker started (the move's own space): ahead and to the kicking side
export const KICK_AT = [0.95 * M, 0.3 * M];
function kickPoses(kind) {
  const loft = { air: -10, line: -3, low: 8, push: 4 }[kind], hi = { air: 120, line: 105, low: 85, push: 24 }[kind];
  const arms = (l, r) => ({ shoulder: { L: l, R: r }, elbow: { L: { flex: 35 }, R: { flex: 40 } }, hand: 'relaxed' });
  const set = { spine: { flex: 12 }, look: { flex: -10 }, hip: { flex: 26 }, knee: { flex: 22 }, ...arms({ flex: 20, abd: 18 }, { flex: 20, abd: 18 }) };
  const step = { spine: { flex: 10 }, look: { flex: -8 }, ...arms({ flex: 28, abd: 16 }, { flex: -18, abd: 14 }) };
  // (the plant: the support foot down beside the ball, its knee taking the weight; the kicking leg drawn back, the heel up
  // behind, the hips turned back with it; the arm on the support side out and forward, the other back)
  const plant = { spine: { flex: 4 + loft * 0.4, twist: -10 }, look: { flex: -6 }, hip: { L: { flex: 32 }, R: { flex: -24 } }, knee: { L: { flex: 28 }, R: { flex: 96 } }, ankle: { R: { flex: -30 } }, ...arms({ flex: 40, abd: 48 }, { flex: -30, abd: 26 }) };
  // (cocked: the thigh coming through to under the hips, the shin still trailing: the knee leads)
  const cock = { spine: { flex: 4 + loft * 0.6, twist: -6 }, look: { flex: -4 }, hip: { L: { flex: 34 }, R: { flex: -4 } }, knee: { L: { flex: 30 }, R: { flex: 112 } }, ankle: { R: { flex: -28 } }, ...arms({ flex: 36, abd: 58 }, { flex: -24, abd: 30 }) };
  // (met: the leg all but straight through the ball, the ankle pointed; leant back to loft it, over it to keep it down)
  const meet = { spine: { flex: loft, twist: 4 }, look: { flex: -loft * 0.5 }, hip: { L: { flex: 30 }, R: { flex: 22 } }, knee: { L: { flex: 30 }, R: { flex: 26 } }, ankle: { R: { flex: -14 } }, ...arms({ flex: 24, abd: 62 }, { flex: -12, abd: 34 }) };
  // (on through and up: chest height for one in the air, hip height for one kept down; the body up off the plant foot)
  const thru = { spine: { flex: loft * 1.3, twist: 12 }, look: { flex: -loft * 0.6 }, hip: { L: { flex: 18 }, R: { flex: hi * 0.6, abd: -10 } }, knee: { L: { flex: 22 }, R: { flex: 12 } }, ankle: { R: { flex: -10 } }, ...arms({ flex: 10, abd: 55 }, { flex: 20, abd: 30 }) };
  const high = { spine: { flex: loft * 1.6, twist: 16 }, look: { flex: -loft * 0.7 }, hip: { L: { flex: 14 }, R: { flex: hi, abd: -16 } }, knee: { L: { flex: kind === 'air' ? 34 : 20 }, R: { flex: 8 } }, ankle: { R: { flex: -6 } }, ...arms({ flex: -6, abd: 50 }, { flex: 34, abd: 26 }) };
  // (down onto the kicking foot ahead, and off: the first step for first)
  const land = { spine: { flex: 14, twist: 6 }, look: { flex: -10 }, hip: { L: { flex: -6 }, R: { flex: 34 } }, knee: { L: { flex: 30 }, R: { flex: 32 } }, ...arms({ flex: -20, abd: 20 }, { flex: 30, abd: 16 }) };
  return { set, step, plant, cock, meet, thru, high, land };
}
// (the approach: from behind and to the support side, 35° off the line to the target (an instep kick's, under 45°),
// the body facing along its run; turned through to the target as it plants and kicks, and on past it after, the leg
// carried across the body)
const APPROACH_DEG = 35;
function kickFrom(kind, h, foot, pace, build) {
  const body = bodyOf('kickball'), P = kickPoses(kind), sp = (s) => pose(foot === 'R' ? s : mirrored(s)), q = (t) => t * pace;
  const [bx, bz] = KICK_AT, sg = foot === 'R' ? 1 : -1, sup = foot === 'R' ? 'L' : 'R', th = (APPROACH_DEG * Math.PI) / 180;
  const u = [Math.cos(th), Math.sin(th)], n = [-u[1], u[0]], D = 1.25 * M, S0 = [bx - D * u[0], bz - D * u[1]], along = (d, side) => [S0[0] + u[0] * d + n[0] * side, S0[1] + u[1] * d + n[1] * side];
  // (the feet: a step in with the kicking foot along the run; the support foot planted beside the ball (its heel 0.14 m
  // behind the ball's middle, 0.22 m to the side); the kicking leg free through the kick and down ahead and a little
  // across after it; on a kick in the air the support foot hops forward off the ground with the follow-through)
  const plant = [bx - 0.14 * M, bz - 0.22 * M], hop = kind === 'air', push = kind === 'push';
  const kickP = [[-9, q(-0.58), ...along(0, 0.15 * M)], [q(-0.38), q(-0.1), ...along(0.5 * M, 0.12 * M), true], [q(push ? 0.34 : 0.44), 99, bx + (push ? 0.22 : 0.42) * M, bz - 0.06 * M]];
  const supP = [[-9, q(-0.33), ...along(0, -0.15 * M)], [q(-0.12), hop ? q(0.1) : 99, ...plant], ...(hop ? [[q(0.3), 99, plant[0] + 0.22 * M, plant[1] + 0.02 * M]] : [])];
  const flipZ = (ps) => ps.map((p) => [p[0], p[1], p[2], p[3] * sg, p[4]]);
  const prints = { [foot]: flipZ(kickP), [sup]: flipZ(supP) };
  const hipAt = [[q(-0.62), ...along(0, 0)], [q(-0.38), ...along(0.3 * M, 0)], [q(-0.12), plant[0] - 0.18 * M, plant[1] + 0.12 * M], [0, plant[0] - 0.06 * M, plant[1] + 0.14 * M], [q(0.22), plant[0] + 0.1 * M, plant[1] + 0.12 * M], [q(0.46), bx + 0.25 * M, bz - 0.05 * M]];
  const root = hipAt.map(([t, x, z]) => [t, x, z * sg]);
  // (which way the hips face, by key: along the run, turning through to the target, and past it)
  const turn = (spec, f) => ({ ...spec, root: { ...(spec.root || {}), yaw: -APPROACH_DEG * f } }), A = (spec, f) => sp(turn(spec, f));
  // (the contact pose: its kicking leg reached so the foot's top is behind the ball's middle at h, the hips where they are then)
  const meet = sited(A(P.meet, 0.1), body), legs = (Q) => fk(Q, body).joints; meet.root = { ...meet.root, x: hipAt[3][1], z: hipAt[3][2] * sg };
  { const r = 0.11 * M, aim = [bx - r - 0.06 * M, Math.max(r, h) + 0.05 * M, bz * sg]; let Q = meet; for (let it = 0; it < 3; it++) { const J = legs(Q), off = [J[`ankle${foot}`][0] - J[`ball${foot}`][0], J[`ankle${foot}`][1] - J[`ball${foot}`][1], J[`ankle${foot}`][2] - J[`ball${foot}`][2]]; Q = legTo(Q, body, foot, [aim[0] + off[0], aim[1] + off[1], aim[2] + off[2]]); } Object.assign(meet, Q); }
  const keys = push
    ? [[q(-0.62), A(P.set, 1)], [q(-0.38), A(P.step, 1)], [q(-0.12), A({ ...P.plant, hip: { L: { flex: 30 }, R: { flex: -6 } }, knee: { L: { flex: 28 }, R: { flex: 40 } } }, 0.5)], [0, meet], [q(0.18), A(P.thru, 0)], [q(0.42), A(P.land, -0.2)]]
    : [[q(-0.62), A(P.set, 1)], [q(-0.38), A(P.step, 1)], [q(-0.12), A(P.plant, 0.7)], [q(-0.065), A(P.cock, 0.55)], [0, meet], [q(0.1), A(P.thru, -0.25)], [q(0.22), A(P.high, -0.45)], [q(0.46), A(P.land, -0.3)]];
  const mv = move({ body, keys, root, prints, lift: 1.1 });
  return (t) => toOld(mv(t), body, build);
}

// THE CATCH ON THE RUN (docs/ANIMATION.md, "Kickball: the catches"). The fielder runs it down (the gaits, pulling up
// under it) and the arms do the catching: up into the ball's way a moment before it comes, both hands, thumbs together
// over the forehead for one dropping from high, out at the chest for one coming in flatter, a basket at the belly
// (pinkies together, palms up) for one sinking low; the hands give with it as it arrives, and it is pulled in to the
// chest, the body curled over it; then held there, the head up to the infield. h: how high it is taken (0 low … 1
// overhead; the arms drawn in to the middle, so the hands are together); at: when it arrives (s); hand-off: the run's own arms until the reach (0.45 s before), all the catch's by
// 0.15 s before.
export function catchUpper(run, at, h) {
  const mixS = (a, b, u) => { const o = JSON.parse(JSON.stringify(a)); const walk = (x, y, z) => { for (const k of Object.keys(y)) { if (typeof y[k] === 'number') x[k] = (z?.[k] ?? y[k]) * u + y[k] * (1 - u); else if (y[k] && typeof y[k] === 'object') { x[k] = x[k] || {}; walk(x[k], y[k], z?.[k]); } } }; walk(o, a, b); return o; };
  const over = { spine: { flex: -6 }, look: { flex: -38 }, shoulder: { flex: 158, abd: -12, rot: -10 }, elbow: { flex: 28 }, fore: { pron: 10 }, wrist: { flex: -25 }, hand: 'spread' };
  const chest = { spine: { flex: 4 }, look: { flex: -12 }, shoulder: { flex: 72, abd: -22, rot: 10 }, elbow: { flex: 62 }, fore: { pron: 20 }, wrist: { flex: -20 }, hand: 'spread' };
  const basket = { spine: { flex: 14 }, look: { flex: 6 }, shoulder: { flex: 30, abd: 12, rot: 30 }, elbow: { flex: 92 }, fore: { pron: -70 }, wrist: { flex: -10 }, hand: 'open' };
  const reach = h >= 0.6 ? mixS(chest, over, Math.min(1, (h - 0.6) / 0.3)) : mixS(basket, chest, Math.max(0, (h - 0.3) / 0.3));
  const give = mixS(reach, { spine: { flex: 8 }, look: { flex: -16 }, shoulder: { flex: 60, abd: 14, rot: 20 }, elbow: { flex: 100 }, fore: { pron: 0 }, wrist: { flex: -10 } }, 0.45);
  const tuck = { spine: { flex: 16 }, look: { flex: 10 }, shoulder: { flex: 26, abd: 22, rot: 45 }, elbow: { flex: 125 }, fore: { pron: 10 }, wrist: { flex: 0 }, hand: 'grip' };
  const held = { spine: { flex: 8 }, look: { flex: -6, twist: 14 }, shoulder: { flex: 30, abd: 20, rot: 40 }, elbow: { flex: 118 }, fore: { pron: 10 }, hand: 'grip' };
  const keys = [[at - 0.45, pose(reach)], [at - 0.12, pose(reach)], [at + 0.06, pose(give)], [at + 0.3, pose(tuck)], [at + 0.75, pose(held)]];
  return layer(run, keys, [[at - 0.45, 0], [at - 0.15, 1]]);
}
