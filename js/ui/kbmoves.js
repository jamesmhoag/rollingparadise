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
import { pose, bodyOf } from './body.js';
import { move } from './moves.js';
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
