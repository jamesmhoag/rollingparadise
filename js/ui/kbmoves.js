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
import { pose, bodyOf, fk, legTo, armTo, held } from './body.js';
import { move, layer } from './moves.js';
import { sited } from './bodyanim.js';
import { toOld } from './sportbody.js';
import { hsh, smooth, mixOld, planOf, playPlan } from './idleplan.js';
import { BUILDS } from './athlete.js';

const M = 23 / 1.8; // (body units a metre)
// a pose written for the right hand, turned to the left hand: each side's for the other's, the turns and lean mirrored
const SIDES = ['hip', 'knee', 'ankle', 'toe', 'clav', 'shoulder', 'elbow', 'fore', 'wrist', 'hand'];
export function mirrored(spec) {
  const o = JSON.parse(JSON.stringify(spec));
  for (const j of SIDES) if (o[j] && (o[j].L !== undefined || o[j].R !== undefined)) { const L = o[j].L, R = o[j].R; o[j] = { L: R, R: L }; }
  for (const j of ['spine', 'look', 'lumbar', 'chest', 'neck', 'head']) if (o[j]) { if (o[j].twist != null) o[j].twist = -o[j].twist; if (o[j].side != null) o[j].side = -o[j].side; }
  if (o.root) { if (o.root.yaw != null) o.root.yaw = -o.root.yaw; if (o.root.roll != null) o.root.roll = -o.root.roll; }
  return o;
}
const lerp = (a, b, t) => a + (b - a) * t;

// the roller's poses, by how hard it is rolled (k: 0 slow … 1 fast) and the delivery
export function rollPoses(k, del) {
  // (every roll goes along the ground, so every one is let go low: the pace is in the swing and the approach, the body
  // only a little lower for a hard one)
  const back = lerp(-42, -64, k), lean = lerp(40, 44, k), lunge = lerp(90, 95, k);
  // (set: ready on the strip, the knees soft and the weight forward, the ball in both hands at the belt, the eyes in at
  // the kicker)
  const set = { spine: { flex: 14 }, look: { flex: -12 }, shoulder: { L: { flex: 22, abd: 8, rot: 42 }, R: { flex: 24, abd: 6, rot: 42 } }, elbow: { L: { flex: 88 }, R: { flex: 84 } }, fore: { pron: 10 }, hand: { L: 'grip', R: 'grip' }, knee: { flex: 32 }, hip: { flex: 34 }, ankle: { flex: 12 } };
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
  // (waiting, before the set: the ball in the rolling hand at the side, out by the hip where it shows from behind, the
  // other hand loose; idleB the weight rocked over, the ball swung a little forward and back in the hand)
  const idle = { spine: { flex: 12 }, look: { flex: -10 }, shoulder: { L: { flex: 8, abd: 10 }, R: { flex: 4, abd: 22, rot: 10 } }, elbow: { L: { flex: 30 }, R: { flex: 26 } }, fore: { R: { pron: -60 } }, hand: { L: 'relaxed', R: 'grip' }, knee: { flex: 30 }, hip: { flex: 32 }, ankle: { flex: 12 } };
  const idleB = { spine: { flex: 16, side: 3, twist: 4 }, look: { flex: -6, twist: -4 }, shoulder: { L: { flex: 14, abd: 12 }, R: { flex: 22, abd: 20, rot: 6 } }, elbow: { L: { flex: 40 }, R: { flex: 34 } }, fore: { R: { pron: -50 } }, hand: { L: 'relaxed', R: 'grip' }, knee: { L: { flex: 40 }, R: { flex: 28 } }, hip: { L: { flex: 40 }, R: { flex: 30 } }, ankle: { flex: 14 } };
  return { set, idle, idleB, push, drop, top, down, rel, thru, after };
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
  // (before the approach, waiting ready on the strip, the weight rocked foot to foot, as long as the beat wants)
  const rock = []; for (let t = at(1) - 4; t < at(1) - 0.35; t += 0.7) rock.push(t);
  const keys = [...rock.map((t, i) => [t, sp(i % 2 ? P.idleB : P.idle)]), [at(1) - 0.05, sp(P.set)], [at(0.75), sp(P.push)], [at(0.5), sp(P.drop)], [-STRIDE_T - dt * 0.15, sp(P.top)], [-STRIDE_T * 0.5, sp(P.down)], [0, rel], [THRU, sp(P.thru)], [THRU + 0.48, sp(P.after)]];
  const root = [...rock.map((t, i) => [t, (i % 2 ? 0.3 : -0.2), (i % 2 ? 0.7 : -0.7)]), [at(1), 0, 0], ...land.slice(0, -1).map((t, i) => [t, (xs[i] + (i ? xs[i - 1] : 0)) / 2]), [-STRIDE_T, xBack + stride * 0.35], [0, xBack + stride * 0.55], [THRU, xBack + stride * 0.7], [THRU + 0.48, xLast + 0.6]];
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
export function kickPoses(kind) {
  const loft = { air: -8, line: 4, low: 16, push: 8, take: 0 }[kind], hi = { air: 125, line: 105, low: 85, push: 24, take: 0 }[kind];
  const arms = (l, r, el = 40, er = 45) => ({ shoulder: { L: l, R: r }, elbow: { L: { flex: el }, R: { flex: er } }, hand: 'relaxed' });
  // (ready, on the balls of the feet: knees and hips bent, the trunk forward over them, the arms loose and a little out,
  // the head up at the roller. Two of them, the weight over one foot and then the other, to breathe and rock between)
  const set = { spine: { flex: 20 }, look: { flex: -18 }, hip: { flex: 34 }, knee: { flex: 32 }, ankle: { flex: 10 }, ...arms({ flex: 26, abd: 20 }, { flex: 24, abd: 20 }, 55, 55) };
  const setB = { spine: { flex: 24, side: 3 }, look: { flex: -21, side: -3 }, hip: { L: { flex: 40 }, R: { flex: 36 } }, knee: { L: { flex: 40 }, R: { flex: 34 } }, ankle: { flex: 12 }, ...arms({ flex: 30, abd: 22 }, { flex: 22, abd: 18 }, 62, 50) };
  // (the step in: leaning into it, the arm opposite the stepping foot forward)
  const step = { spine: { flex: 18, twist: -6 }, look: { flex: -14 }, hip: { L: { flex: 30 } }, knee: { L: { flex: 34 } }, ...arms({ flex: -22, abd: 18 }, { flex: 40, abd: 14 }, 50, 60) };
  // (the plant, loaded: the support knee deep under the weight, the hips dropped; the kicking leg drawn right back, the
  // heel up behind; the tension arc: the kicking hip pulled back, the shoulders turned the other way against it, the
  // trunk arched and leant away over the support foot, the arm on that side flung out wide and high, the other forward)
  const plant = { spine: { flex: -6 + loft * 0.2, side: -18, twist: 30 }, look: { flex: 24, side: 12, twist: -18 }, hip: { L: { flex: 46 }, R: { flex: -24 } }, knee: { L: { flex: 50 }, R: { flex: 96 } }, ankle: { R: { flex: -30 }, L: { flex: 18 } }, ...arms({ flex: 20, abd: 88 }, { flex: 45, abd: 22 }, 22, 70) };
  // (cocked: the thigh driving through, the shin still trailing (the knee leads); the arc at its tightest)
  const cock = { spine: { flex: -2 + loft * 0.4, side: -22, twist: 34 }, look: { flex: 22, side: 14, twist: -20 }, hip: { L: { flex: 48 }, R: { flex: -6 } }, knee: { L: { flex: 52 }, R: { flex: 128 } }, ankle: { R: { flex: -30 }, L: { flex: 20 } }, ...arms({ flex: 26, abd: 92 }, { flex: 35, abd: 26 }, 18, 65) };
  // (met: the leg all but straight through the ball, the ankle pointed; the hips whipped round, the shoulders and the
  // trunk snapping after them over the ball (leant back only to loft it); the wide arm sweeping across, the other back)
  const meet = { spine: { flex: loft + 8, side: -14, twist: -10 }, look: { flex: 14, side: 6 }, hip: { L: { flex: 44 }, R: { flex: 22 } }, knee: { L: { flex: 44 }, R: { flex: 22 } }, ankle: { R: { flex: -16 } }, ...arms({ flex: 55, abd: 62 }, { flex: -30, abd: 34 }, 25, 30) };
  // (on through and up: chest height for one in the air, hip height for one kept down; the body rising off the plant
  // foot, the trunk curled over the leg (back, for one in the air), the arms swapped round)
  const thru = { spine: { flex: loft * 1.3 + 8, side: -6, twist: -14 }, look: { flex: 4 }, hip: { L: { flex: 26 }, R: { flex: hi * 0.6, abd: -10 } }, knee: { L: { flex: 26 }, R: { flex: 14 } }, ankle: { R: { flex: -10 } }, ...arms({ flex: 60, abd: 30 }, { flex: -42, abd: 32 }, 40, 25) };
  const high = { spine: { flex: loft * 1.6 + 6, side: -4, twist: -16 }, look: { flex: kind === 'air' ? -14 : 0 }, hip: { L: { flex: 16 }, R: { flex: hi, abd: -16 } }, knee: { L: { flex: kind === 'air' ? 34 : 18 }, R: { flex: 10 } }, ankle: { R: { flex: -6 } }, ...arms({ flex: 40, abd: 26 }, { flex: -40, abd: 36 }, 60, 30) };
  // (down onto the kicking foot ahead, leaning into the first step for first)
  const land = { spine: { flex: 22, twist: -4 }, look: { flex: -14 }, hip: { L: { flex: -8 }, R: { flex: 40 } }, knee: { L: { flex: 34 }, R: { flex: 40 } }, ...arms({ flex: 40, abd: 16 }, { flex: -30, abd: 16 }, 80, 80) };
  // (a take: still in the stance as it goes by, the weight back off it, the head turned to watch it into the catcher)
  const watch = { spine: { flex: 12, twist: -8 }, look: { flex: 10, twist: -16 }, hip: { flex: 26 }, knee: { flex: 24 }, ...arms({ flex: 18, abd: 18 }, { flex: 16, abd: 18 }, 50, 50) };
  return { set, setB, step, plant, cock, meet, thru, high, land, watch };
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
  // (before the step, waiting in the stance: the weight rocked from one foot to the other, as long as the beat wants)
  const PRE = 4, rock = []; for (let t = -PRE; t < q(-0.62) - 0.3; t += 0.6) rock.push(t);
  const hipAt = [...rock.map((t, i) => [t, ...along(0, (i % 2 ? 0.035 : -0.035) * M)]), [q(-0.62), ...along(0, 0)], [q(-0.38), ...along(0.3 * M, 0)], [q(-0.12), plant[0] - 0.2 * M, plant[1] + 0.08 * M], [0, plant[0] - 0.08 * M, plant[1] + 0.12 * M], [q(0.22), plant[0] + 0.1 * M, plant[1] + 0.12 * M], [q(0.46), bx + 0.25 * M, bz - 0.05 * M]];
  const root = hipAt.map(([t, x, z]) => [t, x, z * sg]);
  // (which way the hips face, by key: along the run, turning through to the target, and past it)
  const turn = (spec, f) => ({ ...spec, root: { ...(spec.root || {}), yaw: -APPROACH_DEG * f } }), A = (spec, f) => sp(turn(spec, f));
  // (the contact pose: its kicking leg reached so the foot's top is behind the ball's middle at h, the hips where they are then)
  const meet = sited(A(P.meet, 0.1), body), legs = (Q) => fk(Q, body).joints; const hm = hipAt.find(([t]) => t === 0); meet.root = { ...meet.root, x: hm[1], z: hm[2] * sg };
  { const r = 0.11 * M, aim = [bx - r - 0.06 * M, Math.max(r, h) + 0.05 * M, bz * sg]; let Q = meet; for (let it = 0; it < 3; it++) { const J = legs(Q), off = [J[`ankle${foot}`][0] - J[`ball${foot}`][0], J[`ankle${foot}`][1] - J[`ball${foot}`][1], J[`ankle${foot}`][2] - J[`ball${foot}`][2]]; Q = legTo(Q, body, foot, [aim[0] + off[0], aim[1] + off[1], aim[2] + off[2]]); } Object.assign(meet, Q); }
  // (the hips' own turn on top of the approach's: pulled back on the kicking side at the plant, whipped through after)
  const pre = rock.map((t, i) => [t, A(i % 2 ? P.setB : P.set, 1)]);
  const keys = kind === 'take'
    ? [...pre, [q(-0.62), A(P.set, 1)], [-0.25, A(P.setB, 1)], [0.05, A(P.watch, 1)], [0.6, A(P.watch, 1)], [1.2, A(P.set, 1)]]
    : push
    ? [...pre, [q(-0.62), A(P.set, 1)], [q(-0.38), A(P.step, 1)], [q(-0.12), A({ ...P.plant, spine: { flex: 14, twist: 8 }, hip: { L: { flex: 40 }, R: { flex: -6 } }, knee: { L: { flex: 44 }, R: { flex: 40 } } }, 0.5)], [0, meet], [q(0.18), A(P.thru, 0)], [q(0.42), A(P.land, -0.2)]]
    : [...pre, [q(-0.62), A(P.set, 1)], [q(-0.38), A(P.step, 1)], [q(-0.12), A(P.plant, 1.15)], [q(-0.065), A(P.cock, 0.95)], [0, meet], [q(0.1), A(P.thru, -0.55)], [q(0.22), A(P.high, -0.75)], [q(0.46), A(P.land, -0.4)]];
  if (kind === 'take') { const stay = { [foot]: [[-9, 99, ...along(0, 0.15 * M)].map((v, i) => (i === 3 ? v * sg : v))], [sup]: [[-9, 99, ...along(0, -0.15 * M)].map((v, i) => (i === 3 ? v * sg : v))] }; const mv = move({ body, keys, root: rock.map((t, i) => [t, ...along(0, (i % 2 ? 0.035 : -0.035) * M)]).map(([t, x, z]) => [t, x, z * sg]).concat([[0.05, along(0, 0)[0] - 0.05 * M, along(0, 0)[1] * sg]]), prints: stay }); return (t) => toOld(mv(t), body, build); }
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

// THE POSES ON THE GROUND AND THE STRETCH (docs/ANIMATION.md, "Kickball: the plays at a base"), written on the rig: the
// eleven points can't say which way up a body lying on the ground is (the old figure was told so by the scene; the
// converter isn't), and the stretch at first needs a lunge the points don't carry. Each is put on its eleven-point
// pose (pose.rig), so a blend into or out of it is mixed on the rig. Facing +x (toward the base).
//   headfirst: down on the chest and belly, both arms out for the bag, the head up, the legs out straight behind
//   hook:      the feet-first slide: on the backside and hip, the lead leg straight along the dirt to the bag with its
//              foot up, the other folded under its knee, the trunk upright leaning back, both hands up off the dirt
//   flat:      on the back in the dirt, the knees up
//   stretch:   the first baseman's: the back foot on the bag, a long lunge out toward the throw, the trunk over the
//              front knee, both hands out together for it (AK-4: early, a long stretch on a close play)
export const GROUND = {
  headfirst: { root: { tilt: 88 }, spine: { flex: -24 }, look: { flex: -46 }, hip: { flex: -6, abd: 8 }, knee: { flex: 12 }, ankle: { flex: -40 }, shoulder: { flex: 165, abd: 18 }, elbow: { flex: 12 }, fore: { pron: 80 }, wrist: { flex: -20 }, hand: 'open' },
  // (the hips' flex is against the pelvis, which is tipped well back: a leg along the ground is about 90° less that)
  hook: { root: { tilt: -48 }, spine: { flex: 22 }, look: { flex: 12 }, hip: { L: { flex: 40, abd: 6 }, R: { flex: 46, abd: 30, rot: -78 } }, /* (the folded leg turned out at the hip, so it folds flat on the dirt under the lead knee) */ knee: { L: { flex: 4 }, R: { flex: 128 } }, ankle: { L: { flex: 12 }, R: { flex: 15 } }, shoulder: { flex: 40, abd: 26 }, elbow: { flex: 70 }, hand: 'open' },
  flat: { root: { tilt: -84 }, spine: { flex: 10 }, look: { flex: 30 }, hip: { flex: 60 }, knee: { flex: 95 }, shoulder: { flex: 20, abd: 40 }, elbow: { flex: 40 }, hand: 'relaxed' },
  stretch: { root: { tilt: 18 }, spine: { flex: 22 }, look: { flex: -22 }, hip: { L: { flex: 82, abd: 4 }, R: { flex: -24, abd: 10 } }, knee: { L: { flex: 78 }, R: { flex: 6 } }, ankle: { L: { flex: 14 }, R: { flex: -14 } }, shoulder: { flex: 82, abd: -16 }, elbow: { flex: 18 }, wrist: { flex: -20 }, hand: 'spread' },
};
// (the hook's legs placed, not written: the hips set down on the backside 0.16 m up, the lead leg reached out along the
// dirt to the bag, the folded one's foot put under the lead knee with its knee out to the side and its toes pointed back
// along the dirt; written as angles they stood the slide up on the folded foot. The stretch's front foot set flat: the
// lunge written as angles left its heel off the ground)
export function groundPose(name) {
  const P = pose(GROUND[name]), body = bodyOf('kickball');
  if (name === 'stretch') { // (the hips lowered until the front foot is flat on the dirt, the back leg reaching to the ground behind)
    const S = sited(P, body), J0 = fk(S, body).joints, drop = Math.min(J0.heelL[1], J0.toeL[1]) - J0.toeR[1];
    let Q = { ...S, root: { ...S.root, y: S.root.y - drop } };
    for (let it = 0; it < 3; it++) { const J = fk(Q, body).joints, low = Math.min(J.toeR[1], J.ballR[1]); Q = legTo(Q, body, 'R', [J.ankleR[0] - 0.4 * low, J.ankleR[1] - low, J.ankleR[2]]); }
    return Q;
  }
  if (name !== 'hook') return P;
  P.root = { ...P.root, y: 0.16 * M };
  let Q = legTo(P, body, 'L', [0.95 * M, 0.08 * M, -0.12 * M], [0, 1, 0]);
  Q = legTo(Q, body, 'R', [0.2 * M, 0.07 * M, 0], [0.2, 1, 1]);
  return Q;
}

// THE THROW (docs/ANIMATION.md, "Kickball: the throws"). From references: the overhand throw's phases (Fleisig et al.,
// J Biomech 1999 / Escamilla 1998 on position players and pitchers: wind-up, stride, arm cocking, acceleration,
// deceleration, follow-through; the shoulder abducted about 90° through the cocking with the forearm laid back behind
// the head; the stride about 70–85% of height for a pitcher, shorter for an infielder's throw; the glove arm out at the
// target and pulled in to the chest as the trunk turns; release about 0.03–0.05 s after the trunk faces the target, the
// trunk then flexed 30–40° over the front leg; the arm through across the body to the opposite hip, the back leg coming
// up and through). Kickball's ball is a 10" rubber ball, thrown more like a long two-handed-gathered overhand than a
// baseball whip, so the movement is the same but slower. Facing the target along +x; written for the right hand and
// mirrored for the left.
//   len: how long the throw is (0 a flip to a base a few strides away … 1 a heave in from the outfield), which sets the
//   stride, how far back the arm goes, the time it takes and how far over the body goes after it
const THROWS = new Map();
export const THROW_START = 0.5; // (how long before the release the throw's move begins, at most: the gather)
export function throwMove(tr, len, hand = 'R', build = BUILDS.kickball) {
  const key = [Math.round(len * 10), hand].join(','); let m = THROWS.get(key);
  if (!m) { m = { at: throwFrom(Math.round(len * 10) / 10, hand, build), by: new Map() }; THROWS.set(key, m); }
  let f = m.by.get(tr); if (!f) { f = (t) => m.at(t - tr); m.by.set(tr, f); if (m.by.size > 300) m.by.delete(m.by.keys().next().value); }
  return f;
}
function throwFrom(len, hand, build) {
  const body = bodyOf('kickball'), p = lerp(0.75, 1.1, len), stride = lerp(0.4, 0.8, len) * M, sp = (s) => pose(hand === 'R' ? s : mirrored(s));
  // (the trunk and legs by phase: set square with the ball in both hands at the chest; turned side-on as the front foot
  // lifts, the weight back; the front foot down with the hips opening and the shoulders still closed (the trunk's
  // twist against the hips: the separation), leant back; the release, square to the target, flexed over the braced
  // front knee, the back heel up; on over, the trunk down across the front leg; gathered up after)
  const set = { spine: { flex: 10 }, look: { flex: -6 }, hip: { flex: 22 }, knee: { flex: 24 }, hand: { L: 'open', R: 'grip' } };
  const load = { root: { yaw: -70 }, spine: { flex: 6, twist: -10 }, look: { flex: -4, twist: 70 }, hip: { L: { flex: 40 }, R: { flex: 18 } }, knee: { L: { flex: 60 }, R: { flex: 26 } }, hand: { L: 'open', R: 'grip' } };
  const cock = { root: { yaw: -40 }, spine: { flex: -2, twist: -30, side: lerp(2, 6, len) }, look: { flex: -2, twist: 64 }, hip: { L: { flex: 44 }, R: { flex: -4 } }, knee: { L: { flex: 38 }, R: { flex: 30 } }, hand: { L: 'open', R: 'grip' } };
  const rel = { root: { yaw: 0 }, spine: { flex: lerp(18, 30, len), twist: 8 }, look: { flex: -lerp(16, 26, len) }, hip: { L: { flex: 48 }, R: { flex: -18 } }, knee: { L: { flex: 26 }, R: { flex: 40 } }, toe: { R: { up: 40 } }, hand: { L: 'grip', R: 'open' } };
  const over = { root: { yaw: 14 }, spine: { flex: lerp(28, 44, len), twist: 26 }, look: { flex: -lerp(26, 38, len), twist: -20 }, hip: { L: { flex: 58 }, R: { flex: -22 } }, knee: { L: { flex: 32 }, R: { flex: 70 } }, hand: { L: 'grip', R: 'relaxed' } };
  const after = { root: { yaw: 6 }, spine: { flex: 12 }, look: { flex: -8 }, hip: { flex: 20 }, knee: { flex: 22 }, hand: 'relaxed' };
  // (the hands placed, against each pose's own shoulders and chest (in body units, x to the target, z right): the throwing
  // hand at the chest with the glove, down and back past the hip as the arm swings back, up behind the head (the elbow
  // at shoulder height, the forearm laid back), out ahead and above the shoulder at the release, down across to the
  // outside of the front knee; the glove hand on the ball, then out at the target, then pulled in to the chest)
  const back = lerp(0.18, 0.36, len) * M, up = lerp(0.02, 0.22, len) * M;
  const place = (spec, R, L, poleR, poleL) => {
    let Q = sited(sp(spec), body); const J = fk(Q, body).joints, sg = hand === 'R' ? 1 : -1, sR = `shoulder${hand}`, sL = `shoulder${hand === 'R' ? 'L' : 'R'}`;
    const at = (f, j) => { const [x, y, z] = f(J); return [x, y, z * sg]; };
    Q = armTo(Q, body, hand, at(R, sR), poleR && [poleR[0], poleR[1], poleR[2] * sg]);
    return held(armTo(Q, body, hand === 'R' ? 'L' : 'R', at(L, sL), poleL && [poleL[0], poleL[1], poleL[2] * sg])); // (held to the joints' ranges: where IK turned an all-but-straight arm past its turn, the turn is all it changes)
  };
  const S = (j, J, dx, dy, dz) => [J[j][0] + dx * M, J[j][1] + dy * M, J[j][2] * (hand === 'R' ? 1 : -1) + dz * M];
  const sR = `shoulder${hand}`, sL = `shoulder${hand === 'R' ? 'L' : 'R'}`, kL = `knee${hand === 'R' ? 'L' : 'R'}`;
  const keys = [
    [-0.48 * p, place(set, (J) => S('notch', J, 0.22, -0.12, 0.06), (J) => S('notch', J, 0.24, -0.08, -0.04))],
    [-0.3 * p, place(load, (J) => S(sR, J, -0.34, -0.44, 0.1), (J) => S(sL, J, 0.3, -0.06, 0.25), [-1, 0, 0.3], [0, -1, 0])],
    [-0.12 * p, place(cock, (J) => [J[sR][0] - back, J[sR][1] + up, J[sR][2] * (hand === 'R' ? 1 : -1) + 0.06 * M], (J) => S(sL, J, 0.46, 0.02, -0.04), [-0.3, -0.6, 1])],
    [0, place(rel, (J) => S(sR, J, 0.34, 0.14, -0.06), (J) => S('notch', J, 0.12, -0.14, -0.1), [0.2, -0.6, 1])],
    [0.16 * p, place(over, (J) => S(kL, J, 0.12, 0.1, -0.12), (J) => S('notch', J, 0.1, -0.24, -0.16), [0, 0.3, 1])],
    [0.48 * p, sp(after)],
  ];
  // (the feet: the back foot holds through the release and then comes up and through; the front foot lifts as the body
  // turns side-on and lands a stride on toward the target)
  const fz = hand === 'R' ? 1 : -1, F = hand === 'R' ? 'L' : 'R', B = hand;
  // (which way each foot points: the back foot turned side-on under the hips as they turn away (pivoting on its ball),
  // then round on its ball toward the target as the hips open into the release; the front foot lands a little closed)
  const yB = [[-0.48 * p, 0], [-0.3 * p, -65 * fz], [-0.12 * p, -65 * fz], [0.06 * p, -25 * fz]];
  const yF = [[-0.48 * p, 0], [-0.3 * p, -45 * fz]]; // (the front foot turned with the hips too, on its ball, before it lifts for the stride)
  const prints = { [F]: [[-9, -0.3 * p, 0.2 * M, -0.12 * M * fz, false, yF], [-0.12 * p, 99, 0.2 * M + stride, -0.06 * M * fz, false, -20 * fz]], [B]: [[-9, 0.08 * p, 0, 0.14 * M * fz, false, yB], [0.36 * p, 99, 0.3 * M + stride, 0.12 * M * fz, false, -10 * fz]] };
  const root = [[-0.48 * p, 0.22 * M, 0], [-0.3 * p, 0.17 * M, 0], [-0.12 * p, 0.2 * M + stride * 0.35, 0], [0, 0.2 * M + stride * 0.62, 0], [0.16 * p, 0.2 * M + stride * 0.82, 0], [0.48 * p, 0.25 * M + stride, 0]];
  const mv = move({ body, keys, root, prints, lift: 1.2 });
  return (t) => toOld(mv(t), body, build);
}

// THE CATCHER (docs/ANIMATION.md, "Kickball: the catcher"), behind the plate facing the roller (+x). From references
// (baseball's receiving stance, which kickball's catcher copies, lower and with both hands for the big ball): the feet a
// little wider than the shoulders, the toes turned out, the weight on the balls of the feet, the hips down to about knee
// height with the thighs near level, the trunk up and a little forward, both hands out in front at the knees with the
// palms toward the roll; down on a ball rolling in: the knees out and down, the trunk over, both hands on the dirt in
// front (the scoop); and the throw back to the roller (throwMove, a short one)
//   crouch, scoop: the poses, their legs placed (the feet flat where they are, the hips set at their height)
// a pose stood with its hips at hy (metres) and its feet set flat at fx ahead and fz out either side (metres), the knees
// out over the toes by out (the catcher's wide, a fielder's a little)
// each foot turned flat on the ground (the ankle that puts heel and toe level, in steps of `step` degrees)
function flatFeet(Q, body, step) {
  for (const s of ['L', 'R']) { let best = null; for (let a = -25; a <= 40; a += step) { const T = { ...Q, [`ankle${s}`]: { ...Q[`ankle${s}`], flex: a } }, J = fk(T, body).joints, d = Math.abs(J[`heel${s}`][1] - J[`toe${s}`][1]); if (!best || d < best[0]) best = [d, a]; } Q = { ...Q, [`ankle${s}`]: { ...Q[`ankle${s}`], flex: best[1] } }; }
  return Q;
}
function planted(Q, body, hy, fx, fz, out) {
  Q = { ...Q, root: { ...Q.root, y: hy * M } };
  for (const s of ['L', 'R']) Q = legTo(Q, body, s, [fx * M, 0.075 * M, (s === 'R' ? 1 : -1) * fz * M], [1, 0.3, (s === 'R' ? 1 : -1) * out]);
  return flatFeet(Q, body, 1);
}
const CATCH = {
  crouch: { root: { tilt: 16 }, spine: { flex: 8 }, look: { flex: -14 }, hip: { flex: 100, abd: 30, rot: -20 }, knee: { flex: 120 }, ankle: { flex: 30 }, shoulder: { flex: 40, abd: 6, rot: 20 }, elbow: { flex: 60 }, fore: { pron: -20 }, wrist: { flex: -20 }, hand: 'open' },
  scoop: { root: { tilt: 44 }, spine: { flex: 22 }, look: { flex: -40 }, hip: { flex: 100, abd: 26, rot: -16 }, knee: { flex: 100 }, ankle: { flex: 26 }, shoulder: { flex: 70, abd: 4 }, elbow: { flex: 14 }, fore: { pron: -60 }, wrist: { flex: -10 }, hand: 'spread' },
  // (the crouch's weight moving: over to one side, the hands working; the other side, the head turned to the kicker)
  crouchB: { root: { tilt: 8, roll: 6 }, spine: { flex: 0, side: 10, twist: 14 }, look: { flex: -6, twist: 24 }, hip: { flex: 96, abd: 34, rot: -20 }, knee: { flex: 116 }, ankle: { flex: 28 }, shoulder: { L: { flex: 10, abd: 20, rot: 30 }, R: { flex: 70, abd: 4, rot: 10 } }, elbow: { L: { flex: 20 }, R: { flex: 30 } }, fore: { pron: -20 }, wrist: { flex: -14 }, hand: 'open' },
  crouchC: { root: { tilt: 26, roll: -6 }, spine: { flex: 22, side: -10, twist: -12 }, look: { flex: -24, twist: -18 }, hip: { flex: 104, abd: 28, rot: -20 }, knee: { flex: 126 }, ankle: { flex: 32 }, shoulder: { L: { flex: 72, abd: 2, rot: 8 }, R: { flex: 14, abd: 22, rot: 30 } }, elbow: { L: { flex: 28 }, R: { flex: 24 } }, fore: { pron: -24 }, wrist: { flex: -18 }, hand: 'open' },
  // (the call given: the throwing hand down between the thighs, the fingers showing it; the other hand on the knee)
  sign: { root: { tilt: 22 }, spine: { flex: 16 }, look: { flex: -10 }, hip: { flex: 100, abd: 26, rot: -20 }, knee: { flex: 120 }, ankle: { flex: 30 }, shoulder: { L: { flex: 30, abd: 26, rot: 0 }, R: { flex: 6, abd: -18, rot: 40 } }, elbow: { L: { flex: 24 }, R: { flex: 70 } }, fore: { R: { pron: 60 } }, hand: { L: 'open', R: 'open' } },
  // (the target: both hands out low in front, the palms to the roll, sunk a little lower)
  target: { root: { tilt: 18 }, spine: { flex: 12 }, look: { flex: -16 }, hip: { flex: 100, abd: 32, rot: -22 }, knee: { flex: 124 }, ankle: { flex: 32 }, shoulder: { flex: 62, abd: 2, rot: 10 }, elbow: { flex: 24 }, fore: { pron: -50 }, wrist: { flex: -20 }, hand: 'spread' },
  targetC: { root: { tilt: 14, roll: -4 }, spine: { flex: 8, side: -6 }, look: { flex: -12, twist: -8 }, hip: { flex: 98, abd: 30, rot: -20 }, knee: { flex: 118 }, ankle: { flex: 30 }, shoulder: { L: { flex: 78, abd: 0, rot: 6 }, R: { flex: 50, abd: 10, rot: 14 } }, elbow: { L: { flex: 12 }, R: { flex: 44 } }, fore: { pron: -45 }, wrist: { flex: -14 }, hand: 'spread' },
  targetB: { root: { tilt: 22, roll: 2 }, spine: { flex: 16, side: 2 }, look: { flex: -20, twist: 4 }, hip: { flex: 100, abd: 33, rot: -22 }, knee: { flex: 126 }, ankle: { flex: 33 }, shoulder: { L: { flex: 56, abd: 6, rot: 12 }, R: { flex: 66, abd: 0, rot: 8 } }, elbow: { L: { flex: 30 }, R: { flex: 18 } }, fore: { pron: -55 }, wrist: { flex: -26 }, hand: 'spread' },
  signB: { root: { tilt: 24 }, spine: { flex: 18, twist: -4 }, look: { flex: -14, twist: 4 }, hip: { flex: 100, abd: 26, rot: -20 }, knee: { flex: 120 }, ankle: { flex: 30 }, shoulder: { L: { flex: 34, abd: 24, rot: 0 }, R: { flex: 10, abd: -16, rot: 46 } }, elbow: { L: { flex: 30 }, R: { flex: 80 } }, fore: { R: { pron: 40 } }, hand: { L: 'open', R: 'point' } },
  // (KB-56 the catch, from its reference (a catcher receiving a low ball: read it, the hands down to its path early, out to
  // meet it, give with it back between the feet as the weight drops, cradle it to the chest, then up): the read, the
  // weight over to the ball's side and forward; the receive, the hands down and out to its path, palms to it, sunk a
  // little; the meet, out at it ahead of the feet on the dirt; the give, the hands drawn back under, the hips down
  // further, the back curled over it (the squash); the cradle, the ball at the chest, still down)
  // (KB-59 room for the swing: as the kicker loads, the catcher sinks and leans away from their side, the hands drawn in
  // to the chest out of the leg's way, the eyes still on the roll; L and R by which way they lean)
  roomL: { root: { tilt: 14, roll: 16 }, spine: { flex: 10, side: 34, twist: 8 }, look: { flex: -16, twist: -12 }, hip: { flex: 100, abd: 34, rot: -20 }, knee: { flex: 128 }, ankle: { flex: 32 }, shoulder: { flex: 34, abd: 10, rot: 30 }, elbow: { flex: 92 }, fore: { pron: -10 }, wrist: { flex: -10 }, hand: 'open' },
  get roomR() { const L = this.roomL; return { ...L, root: { ...L.root, roll: -L.root.roll }, spine: { ...L.spine, side: -L.spine.side, twist: -L.spine.twist }, look: { ...L.look, twist: -L.look.twist } }; }, // (the other way)
  receive: { root: { tilt: 30 }, spine: { flex: 16 }, look: { flex: -30 }, hip: { flex: 102, abd: 30, rot: -18 }, knee: { flex: 118 }, ankle: { flex: 30 }, shoulder: { flex: 58, abd: 4, rot: 10 }, elbow: { flex: 18 }, fore: { pron: -55 }, wrist: { flex: -14 }, hand: 'spread' },
  meet: { root: { tilt: 42 }, spine: { flex: 22 }, look: { flex: -42 }, hip: { flex: 100, abd: 26, rot: -16 }, knee: { flex: 104 }, ankle: { flex: 26 }, shoulder: { flex: 76, abd: 4 }, elbow: { flex: 8 }, fore: { pron: -60 }, wrist: { flex: -16 }, hand: 'spread' },
  give: { root: { tilt: 34 }, spine: { flex: 28 }, look: { flex: -36 }, hip: { flex: 108, abd: 30, rot: -18 }, knee: { flex: 128 }, ankle: { flex: 32 }, shoulder: { flex: 40, abd: 4 }, elbow: { flex: 50 }, fore: { pron: -40 }, wrist: { flex: -10 }, hand: 'grip' },
  cradle: { root: { tilt: 22 }, spine: { flex: 18 }, look: { flex: -20 }, hip: { flex: 104, abd: 28, rot: -18 }, knee: { flex: 122 }, ankle: { flex: 30 }, shoulder: { flex: 30, abd: 4, rot: 40 }, elbow: { flex: 108 }, fore: { pron: 10 }, hand: 'grip' },
  // (taken: pulled in to the chest in both hands, the trunk coming up with it)
  pull: { root: { tilt: 10 }, spine: { flex: 4 }, look: { flex: -10 }, hip: { flex: 90, abd: 26, rot: -18 }, knee: { flex: 105 }, ankle: { flex: 26 }, shoulder: { flex: 28, abd: 4, rot: 40 }, elbow: { flex: 110 }, fore: { pron: 10 }, hand: 'grip' },
};
export function catcherPose(name) {
  const body = bodyOf('kickball'), [hy, fx, fz] = { crouch: [0.42, 0.06, 0.24], scoop: [0.44, 0.08, 0.27], crouchB: [0.42, 0.06, 0.24], crouchC: [0.43, 0.06, 0.24], sign: [0.41, 0.06, 0.24], target: [0.4, 0.06, 0.26], pull: [0.5, 0.06, 0.25], receive: [0.4, 0.07, 0.26], roomL: [0.38, 0.06, 0.25], roomR: [0.38, 0.06, 0.25], meet: [0.43, 0.08, 0.27], give: [0.36, 0.07, 0.27], cradle: [0.4, 0.06, 0.25], targetB: [0.39, 0.06, 0.26], targetC: [0.41, 0.06, 0.26], signB: [0.41, 0.06, 0.24] }[name];
  // (the feet: ankles over flat feet a little ahead of the hips and out to either side, the knees out over the toes)
  let Q = planted(pose(CATCH[name]), body, hy, fx, fz, 0.8);
  if (name === 'scoop') { const J = fk(Q, body).joints; for (const s of ['L', 'R']) Q = armTo(Q, body, s, [J.kneeL[0] + 0.22 * M, 0.08 * M, (s === 'R' ? 1 : -1) * 0.08 * M]); }
  if (name === 'meet') { const J = fk(Q, body).joints; for (const s of ['L', 'R']) Q = armTo(Q, body, s, [J.kneeL[0] + 0.3 * M, 0.07 * M, (s === 'R' ? 1 : -1) * 0.07 * M]); } // (out at it on the dirt, ahead of the knees)
  if (name === 'give') { const J = fk(Q, body).joints; for (const s of ['L', 'R']) Q = armTo(Q, body, s, [J.kneeL[0] + 0.02 * M, 0.1 * M, (s === 'R' ? 1 : -1) * 0.06 * M]); } // (drawn back under, between the feet)
  return held(Q);
}

// THE UMPIRE behind the catcher (AN-0: never one pose, never two): set over the catcher's shoulder for the roll, hands on
// the thighs, the weight moving; up out of it for the call: the strike punched out to the side, the out a fist up, a foul
// both arms up and out, a kicker called up with an arm out at them; stood between rolls, shifting about.
const UMP = {
  set: { spine: { flex: 32 }, look: { flex: -26 }, hip: { flex: 58, abd: 14 }, knee: { flex: 62 }, ankle: { flex: 22 }, shoulder: { flex: 26, abd: 12, rot: 20 }, elbow: { flex: 22 }, hand: 'open' },
  setB: { spine: { flex: 46, side: 8, twist: 10 }, look: { flex: -34, twist: 14 }, hip: { L: { flex: 76, abd: 16 }, R: { flex: 62, abd: 14 } }, knee: { L: { flex: 86 }, R: { flex: 64 } }, ankle: { flex: 24 }, shoulder: { L: { flex: 40, abd: 10, rot: 20 }, R: { flex: 18, abd: 20, rot: 20 } }, elbow: { flex: 30 }, hand: 'open' },
  stand: { spine: { flex: 4 }, look: { flex: -4 }, hip: { flex: 6 }, knee: { flex: 8 }, shoulder: { flex: 6, abd: 8 }, elbow: { flex: 20 }, hand: 'relaxed' },
  standB: { spine: { flex: 6, side: -6, twist: 16 }, look: { flex: -10, twist: -24 }, hip: { L: { flex: 4 }, R: { flex: 18 } }, knee: { L: { flex: 4 }, R: { flex: 24 } }, shoulder: { L: { flex: -14, abd: 16, rot: -20 }, R: { flex: -14, abd: 16, rot: -20 } }, elbow: { flex: 80 }, hand: 'relaxed' },
  setC: { spine: { flex: 26, side: -6, twist: -8 }, look: { flex: -18, twist: -12 }, hip: { L: { flex: 48, abd: 14 }, R: { flex: 60, abd: 14 } }, knee: { L: { flex: 50 }, R: { flex: 70 } }, ankle: { flex: 20 }, shoulder: { L: { flex: 16, abd: 22, rot: 20 }, R: { flex: 34, abd: 10, rot: 20 } }, elbow: { flex: 18 }, hand: 'open' },
  standC: { spine: { flex: 0, side: 5, twist: -10 }, look: { flex: 4, twist: 20 }, hip: { L: { flex: 14 }, R: { flex: 4 } }, knee: { L: { flex: 18 }, R: { flex: 4 } }, shoulder: { L: { flex: 20, abd: 6 }, R: { flex: 4, abd: 30 } }, elbow: { L: { flex: 60 }, R: { flex: 12 } }, hand: 'relaxed' },
  punch: { spine: { flex: 6, twist: -24, side: 4 }, look: { flex: -2, twist: 30 }, hip: { flex: 10 }, knee: { L: { flex: 12 }, R: { flex: 24 } }, shoulder: { L: { flex: 10, abd: 10 }, R: { flex: 10, abd: 88, rot: 10 } }, elbow: { L: { flex: 30 }, R: { flex: 96 } }, hand: { L: 'relaxed', R: 'fist' } },
  punchB: { spine: { flex: 4, twist: -30, side: 6 }, look: { flex: 0, twist: 36 }, hip: { flex: 12 }, knee: { L: { flex: 10 }, R: { flex: 30 } }, shoulder: { L: { flex: 6, abd: 14 }, R: { flex: 4, abd: 92, rot: 0 } }, elbow: { L: { flex: 36 }, R: { flex: 20 } }, hand: { L: 'relaxed', R: 'fist' } },
  out: { spine: { flex: 2 }, look: { flex: -6 }, hip: { flex: 8 }, knee: { flex: 10 }, shoulder: { L: { flex: 8, abd: 10 }, R: { flex: 150, abd: 8 } }, elbow: { L: { flex: 24 }, R: { flex: 70 } }, hand: { L: 'relaxed', R: 'fist' } },
  foul: { spine: { flex: 2 }, look: { flex: -10 }, hip: { flex: 6 }, knee: { flex: 8 }, shoulder: { flex: 120, abd: 40 }, elbow: { flex: 14 }, hand: 'open' },
  point: { spine: { flex: 6, twist: 10 }, look: { flex: -6, twist: -14 }, hip: { flex: 6 }, knee: { flex: 8 }, shoulder: { L: { flex: 6, abd: 8 }, R: { flex: 84, abd: 30 } }, elbow: { L: { flex: 22 }, R: { flex: 6 } }, hand: { L: 'relaxed', R: 'point' } },
};
const UPOSES = new Map();
export function umpPose(name) { let o = UPOSES.get(name); if (!o) { o = held(sited(pose(UMP[name]), bodyOf('kickball'))); UPOSES.set(name, o); } return o; }

// THE DIVING CATCH (docs/ANIMATION.md, "Kickball: the diving catch"), out of a sprint, facing +x. From references (an
// outfielder's layout dive, side on in slow motion): launched off the last stride's foot, the body going out low and
// near flat, both arms reaching out past the head with the hands together for the ball; laid out level in the air, the
// legs trailing together; down on the chest and the forearms with the ball held up off the ground in both hands, the
// legs coming down after, sliding on; then up off it (the old get-up poses)
//   launch: off the push foot (R), the other knee driven up and forward, the trunk tipped well forward, the arms reaching
//   flight: laid out flat, the arms out past the head with the hands together, the legs straight back, the toes pointed
//   chest:  down on the chest and forearms, the head and the ball up, the knees bent a little with the feet up off it
const DIVE_RIG = {
  launch: { root: { tilt: 52 }, spine: { flex: 6 }, look: { flex: -36 }, hip: { L: { flex: 34 }, R: { flex: -14 } }, knee: { L: { flex: 95 }, R: { flex: 10 } }, ankle: { L: { flex: -30 }, R: { flex: -40 } }, shoulder: { flex: 150, abd: -6 }, elbow: { flex: 14 }, fore: { pron: 60 }, wrist: { flex: -20 }, hand: 'spread' },
  flight: { root: { tilt: 84 }, spine: { flex: -8 }, look: { flex: -50 }, hip: { flex: -4, abd: 4 }, knee: { L: { flex: 18 }, R: { flex: 8 } }, ankle: { flex: -45 }, shoulder: { flex: 172, abd: -10 }, elbow: { flex: 10 }, fore: { pron: 70 }, wrist: { flex: -15 }, hand: 'spread' },
  chest: { root: { tilt: 88 }, spine: { flex: -20 }, look: { flex: -40 }, hip: { flex: -8, abd: 6 }, knee: { flex: 40 }, ankle: { flex: -40 }, shoulder: { flex: 150, abd: -14 }, elbow: { flex: 50 }, fore: { pron: 50 }, wrist: { flex: -10 }, hand: 'grip' },
};
// (the launch stood on its push foot: the hips 0.8 m up, that foot's toes on the ground behind them, the other leg up in
// the air; the flight and the landing set down on their lowest point)
export function divePose(name) {
  const P = pose(DIVE_RIG[name]); if (name !== 'launch') return held(P);
  const body = bodyOf('kickball'); P.root = { ...P.root, y: 0.8 * M };
  let Q = legTo(P, body, 'R', [-0.5 * M, 0.14 * M, 0.08 * M]);
  for (let it = 0; it < 3; it++) { const J = fk(Q, body).joints; Q = legTo(Q, body, 'R', [J.ankleR[0], J.ankleR[1] - Math.min(J.toeR[1], J.ballR[1]), J.ankleR[2]]); }
  return held(Q);
}

// REACTIONS (docs/ANIMATION.md, "Kickball: the dinger"): the poses the dinger's shots are made of, written on the rig.
//   hips:     hands on the hips, the head down (the roller, a fielder who watched it go)
//   headHands: both hands on top of the head (it is gone)
//   knees:    bent over, hands on the knees (out of room at the wall)
//   leap:     up at the wall, the glove arm (L) straight up over the top of it, the other down for the jump, knees
//             tucked a little, the head back to the ball
//   reachTop: landed against the wall, the glove arm still up on it, the other hand flat on it, the head back
//   sky:      one arm up at the sky with a finger out (the kicker rounding a base), the other in a fist by the hip
//   watch:    stood, the head back, watching it go
const REACT = {
  hips: { spine: { flex: 10 }, look: { flex: 34 }, hip: { flex: 4, abd: 6 }, knee: { flex: 6 }, hand: 'relaxed' },
  headHands: { spine: { flex: -6 }, look: { flex: -10 }, hip: { flex: 2, abd: 5 }, knee: { flex: 4 }, hand: 'open' },
  knees: { root: { tilt: 34 }, spine: { flex: 22 }, look: { flex: 10 }, hip: { flex: 48, abd: 10 }, knee: { flex: 34 }, ankle: { flex: 14 }, hand: 'open' },
  leap: { spine: { flex: -10 }, look: { flex: -44 }, hip: { L: { flex: 40 }, R: { flex: 14 } }, knee: { L: { flex: 70 }, R: { flex: 30 } }, ankle: { flex: -40 }, shoulder: { L: { flex: 178, abd: 6 }, R: { flex: 30, abd: 30 } }, elbow: { L: { flex: 4 }, R: { flex: 60 } }, wrist: { flex: -20 }, hand: { L: 'spread', R: 'fist' } },
  reachTop: { spine: { flex: -16 }, look: { flex: -40 }, hip: { flex: 4 }, knee: { flex: 10 }, ankle: { flex: 10 }, shoulder: { L: { flex: 172, abd: 8 }, R: { flex: 120, abd: 24 } }, elbow: { L: { flex: 6 }, R: { flex: 30 } }, hand: 'spread' },
  sky: { spine: { flex: -4 }, look: { flex: -30 }, shoulder: { R: { flex: 172, abd: 10 }, L: { flex: 20, abd: 10 } }, elbow: { R: { flex: 6 }, L: { flex: 110 } }, hand: { R: 'point', L: 'fist' } },
  watch: { spine: { flex: -6 }, look: { flex: -42 }, hip: { flex: 3, abd: 5 }, knee: { flex: 6 }, shoulder: { flex: 10, abd: 8 }, elbow: { flex: 20 }, hand: 'relaxed' },
};
export function reactPose(name) {
  const body = bodyOf('kickball'), P = sited(pose(REACT[name]), body), J = fk(P, body).joints, M3 = (j, dx, dy, dz) => [J[j][0] + dx * M, J[j][1] + dy * M, J[j][2] + dz * M];
  let Q = P;
  // (the hands put where they go, against this pose's own body: on the hips, on top of the head, on the knees)
  if (name === 'hips') for (const s of ['L', 'R']) Q = armTo(Q, body, s, M3('pelvis', -0.02, 0.07, (s === 'R' ? 1 : -1) * 0.19), [-0.3, 0, (s === 'R' ? 1 : -1)]);
  if (name === 'headHands') for (const s of ['L', 'R']) Q = armTo(Q, body, s, M3('crown', -0.03, 0.0, (s === 'R' ? 1 : -1) * 0.07), [0.5, 0.5, (s === 'R' ? 1 : -1)]); // (the elbows up and out to the sides, a little forward)
  if (name === 'knees') for (const s of ['L', 'R']) Q = armTo(Q, body, s, M3(`knee${s}`, 0.02, 0.06, (s === 'R' ? 1 : -1) * 0.02), [0, 0, (s === 'R' ? 1 : -1)]);
  return held(Q);
}

// THE TROT'S CELEBRATION: an upper body over the kicker's trot round a base (layer: the legs keep trotting their own),
// at the moment they touch it (at), in by 0.25 s before and out over 0.3 s from 0.7 s after.
//   sky:  one arm up, a finger at the sky, the head back
//   pump: a fist pumped down twice from by the ear, the head down
//   clap: the hands clapped in front, three times
//   five: the right hand up and out for the base coach's (third base)
//   none: business-like, head down, the arms in the trot's own swing (no layer)
export function trotUpper(run, at, kind) {
  if (kind === 'none') return run;
  const U = (s) => pose(s), K = [];
  if (kind === 'sky') K.push([at - 0.25, U(REACT.sky)], [at + 0.7, U(REACT.sky)]);
  if (kind === 'pump') { const up = { spine: { flex: -4 }, look: { flex: -10 }, shoulder: { R: { flex: 95, abd: 35 }, L: { flex: 20, abd: 10 } }, elbow: { R: { flex: 125 }, L: { flex: 90 } }, hand: 'fist' }, down = { spine: { flex: 14 }, look: { flex: 16 }, shoulder: { R: { flex: 40, abd: 10 }, L: { flex: 20, abd: 10 } }, elbow: { R: { flex: 120 }, L: { flex: 90 } }, hand: 'fist' };
    K.push([at - 0.25, U(up)], [at - 0.05, U(down)], [at + 0.15, U(up)], [at + 0.35, U(down)], [at + 0.7, U(down)]); }
  if (kind === 'clap') { const open = { look: { flex: -8 }, shoulder: { flex: 62, abd: 8 }, elbow: { flex: 70 }, fore: { pron: -80 }, hand: 'open' }, shut = { look: { flex: -8 }, shoulder: { flex: 58, abd: -14 }, elbow: { flex: 64 }, fore: { pron: -80 }, hand: 'open' };
    for (let n = 0; n < 4; n++) K.push([at - 0.25 + n * 0.24, U(open)], [at - 0.13 + n * 0.24, U(shut)]); }
  if (kind === 'five') { const out = { look: { flex: -10, twist: -20 }, shoulder: { R: { flex: 130, abd: 40 }, L: { flex: 20, abd: 10 } }, elbow: { R: { flex: 14 }, L: { flex: 90 } }, hand: { R: 'spread', L: 'fist' } };
    K.push([at - 0.25, U(out)], [at + 0.25, U(out)]); }
  return layer(run, K, [[at - 0.5, 0], [at - 0.25, 1], [at + 0.7, 1], [at + 1, 0]]);
}

// THE FIELDERS (docs/ANIMATION.md, "Kickball: the fielders"). From references (infield and outfield coaching):
//   ready:   an infielder's ready position as the ball is kicked: the feet a little wider than the shoulders, the weight
//            on the balls of the feet, the knees bent and the hips back and down, the back flat and tipped forward, the
//            head up, both hands out in front at the knees, open to the ball
//   readyOF: an outfielder's, higher: the knees soft, the trunk a little forward, the hands in front of the thighs
//   split:   the split step as the foot meets the ball: down a little lower and wider, off which the first step goes
//   target:  covering a bag for a throw: square to the thrower, a foot on the bag, both hands up at the chest as a target
//   swipe:   the tag: down low in front of the bag, both hands with the ball down at the dirt where the slide comes in
//   show:    up from the tag with the ball held up to the umpire
//   leapUp:  a leap from the stance for a ball over the head: both arms straight up, the knees tucked a little
// Facing +x; the hands placed against each pose's own body.
const FIELD = {
  ready: { root: { tilt: 32 }, spine: { flex: 20 }, look: { flex: -44 }, shoulder: { flex: 30, abd: 10, rot: 20 }, elbow: { flex: 30 }, fore: { pron: -55 }, wrist: { flex: -15 }, hand: 'open' },
  readyOF: { root: { tilt: 12 }, spine: { flex: 10 }, look: { flex: -18 }, shoulder: { flex: 18, abd: 12, rot: 10 }, elbow: { flex: 50 }, fore: { pron: -30 }, hand: 'relaxed' },
  split: { root: { tilt: 34 }, spine: { flex: 22 }, look: { flex: -46 }, shoulder: { flex: 34, abd: 14, rot: 20 }, elbow: { flex: 28 }, fore: { pron: -55 }, wrist: { flex: -15 }, hand: 'spread' },
  target: { root: { tilt: 6 }, spine: { flex: 4 }, look: { flex: -6 }, shoulder: { flex: 80, abd: -8 }, elbow: { flex: 40 }, fore: { pron: -20 }, wrist: { flex: -25 }, hand: 'spread' },
  swipe: { root: { tilt: 36 }, spine: { flex: 26 }, look: { flex: -10 }, shoulder: { flex: 60, abd: 4 }, elbow: { flex: 12 }, fore: { pron: -40 }, wrist: { flex: -10 }, hand: { L: 'spread', R: 'grip' } },
  show: { spine: { flex: -2 }, look: { flex: -14 }, shoulder: { L: { flex: 165, abd: 10 }, R: { flex: 20, abd: 12 } }, elbow: { L: { flex: 10 }, R: { flex: 30 } }, hand: { L: 'grip', R: 'relaxed' } },
  leapUp: { spine: { flex: -8 }, look: { flex: -46 }, hip: { L: { flex: 44 }, R: { flex: 22 } }, knee: { L: { flex: 74 }, R: { flex: 44 } }, ankle: { flex: -40 }, shoulder: { flex: 172, abd: -6 }, elbow: { flex: 8 }, wrist: { flex: -20 }, hand: 'spread' },
};
// (the stance's legs placed: the hips set at their height, the feet flat a little ahead of them and out either side,
// the knees forward over the toes)
const STANCE = { ready: [0.66, 0.31, 0.04], readyOF: [0.84, 0.25, 0.02], split: [0.6, 0.35, 0.04], target: [0.88, 0.2, 0.02], swipe: [0.5, 0.38, 0.06] };
const stance = (Q, body, [hy, fz, fx]) => planted(Q, body, hy, fx, fz, 0.45);
const FPOSES = new Map();
export function fieldPose(name) {
  if (FPOSES.has(name)) return FPOSES.get(name);
  const body = bodyOf('kickball'); let Q = pose(FIELD[name]);
  if (STANCE[name]) Q = stance(Q, body, STANCE[name]); else Q = sited(Q, body);
  const J = fk(Q, body).joints, sg = (s) => (s === 'R' ? 1 : -1);
  // (the hands: out in front at the knees, open (the ready, the split); up at the chest (the target); down at the dirt
  // ahead of the feet (the swipe))
  if (name === 'ready' || name === 'split') for (const s of ['L', 'R']) Q = armTo(Q, body, s, [J[`knee${s}`][0] + 0.2 * M, J[`knee${s}`][1] - 0.02 * M, sg(s) * 0.16 * M], [-0.4, 0, sg(s)]);
  if (name === 'target') for (const s of ['L', 'R']) Q = armTo(Q, body, s, [J.notch[0] + 0.38 * M, J.notch[1] - 0.08 * M, sg(s) * 0.1 * M], [-0.2, -0.6, sg(s)]);
  if (name === 'swipe') for (const s of ['L', 'R']) Q = armTo(Q, body, s, [J.kneeL[0] + 0.42 * M, 0.12 * M, sg(s) * 0.09 * M], [0, 0.5, sg(s)]);
  const out = held(Q); FPOSES.set(name, out); return out;
}

// IDLE (docs/ANIMATION.md, "Kickball: between the plays"): a fielder or a runner not in the play, as a ball player
// stands about: the weight shifting from foot to foot, a fist punched into the glove, the dirt scraped with a cleat, bent
// over with the hands on the knees, a word with the one beside them (the head turned to them, a hand going), talking
// behind the glove (it up over the mouth), hands on the hips. Each player their own order and pace of them, from a
// seed; one eased into the next over half a second. Standing poses, set down on their lowest point.
const IDLE = {
  loose: { spine: { flex: 4 }, look: { flex: -4 }, hip: { flex: 4, abd: 5 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { flex: 6, abd: 8 }, elbow: { flex: 25 }, hand: 'relaxed' },
  onL: { root: { roll: 3 }, spine: { flex: 4, side: -3 }, look: { flex: -4, side: 2 }, hip: { L: { flex: 2, abd: 3 }, R: { flex: 14, abd: 8 } }, knee: { L: { flex: 4 }, R: { flex: 24 } }, ankle: { L: { flex: 2 }, R: { flex: 10 } }, shoulder: { flex: 4, abd: 8 }, elbow: { flex: 22 }, hand: 'relaxed' },
  onR: { root: { roll: -3 }, spine: { flex: 4, side: 3 }, look: { flex: -4, side: -2 }, hip: { R: { flex: 2, abd: 3 }, L: { flex: 14, abd: 8 } }, knee: { R: { flex: 4 }, L: { flex: 24 } }, ankle: { R: { flex: 2 }, L: { flex: 10 } }, shoulder: { flex: 4, abd: 8 }, elbow: { flex: 22 }, hand: 'relaxed' },
  glove: { spine: { flex: 6 }, look: { flex: 4 }, hip: { flex: 5, abd: 6 }, knee: { flex: 10 }, shoulder: { L: { flex: 45, abd: -12, rot: 35 }, R: { flex: 42, abd: -16, rot: 30 } }, elbow: { L: { flex: 100 }, R: { flex: 82 } }, fore: { L: { pron: -70 }, R: { pron: 20 } }, hand: { L: 'open', R: 'fist' } },
  punch: { spine: { flex: 8 }, look: { flex: 6 }, hip: { flex: 5, abd: 6 }, knee: { flex: 10 }, shoulder: { L: { flex: 45, abd: -12, rot: 35 }, R: { flex: 46, abd: -22, rot: 36 } }, elbow: { L: { flex: 100 }, R: { flex: 105 } }, fore: { L: { pron: -70 }, R: { pron: 20 } }, hand: { L: 'open', R: 'fist' } },
  dirtA: { spine: { flex: 10 }, look: { flex: 30 }, hip: { L: { flex: 3, abd: 5 }, R: { flex: 22, abd: 6 } }, knee: { L: { flex: 6 }, R: { flex: 18 } }, ankle: { R: { flex: -24 } }, shoulder: { flex: 4, abd: 10 }, elbow: { flex: 30 }, hand: 'relaxed' },
  dirtB: { spine: { flex: 10 }, look: { flex: 30 }, hip: { L: { flex: 3, abd: 5 }, R: { flex: -6, abd: 6 } }, knee: { L: { flex: 6 }, R: { flex: 30 } }, ankle: { R: { flex: -30 } }, shoulder: { flex: 4, abd: 10 }, elbow: { flex: 30 }, hand: 'relaxed' },
  talkA: { spine: { flex: 2, twist: 8 }, look: { flex: -2, twist: 20 }, hip: { flex: 4, abd: 6 }, knee: { flex: 8 }, shoulder: { L: { flex: 8, abd: 8 }, R: { flex: 38, abd: 22, rot: 10 } }, elbow: { L: { flex: 30 }, R: { flex: 85 } }, fore: { R: { pron: -60 } }, hand: { L: 'relaxed', R: 'open' } },
  talkB: { spine: { flex: 2, twist: 10 }, look: { flex: 2, twist: 24 }, hip: { flex: 4, abd: 6 }, knee: { flex: 8 }, shoulder: { L: { flex: 8, abd: 8 }, R: { flex: 28, abd: 34, rot: 20 } }, elbow: { L: { flex: 30 }, R: { flex: 70 } }, fore: { R: { pron: -80 } }, hand: { L: 'relaxed', R: 'spread' } },
  mouth: { spine: { flex: 6, twist: 10 }, look: { flex: 4, twist: 26 }, hip: { flex: 4, abd: 6 }, knee: { flex: 10 }, shoulder: { R: { flex: 8, abd: 10 } }, elbow: { R: { flex: 35 } }, hand: { L: 'open', R: 'relaxed' } },
};
export const IDLE_SPECS = IDLE; // (Grid Iron's standing about borrows the word with a neighbour)
const IPOSES = new Map();
export function idlePose(name) {
  if (IPOSES.has(name)) return IPOSES.get(name);
  const body = bodyOf('kickball'); let Q;
  if (name === 'knees' || name === 'hips') Q = reactPose(name);
  else { Q = sited(pose(IDLE[name]), body);
    // (the glove up over the mouth: its palm to the lips, the elbow out and down)
    if (name === 'mouth') { const J = fk(Q, body).joints; Q = held(armTo(Q, body, 'L', [J.head[0] + 0.13 * M, J.head[1] - 0.12 * M, J.head[2] - 0.02 * M], [0.3, -1, -0.6])); } }
  IPOSES.set(name, Q); return Q;
}
// the idle acts, and how often each comes up
const ACTS = [['sway', 4], ['punch', 2], ['dirt', 1.5], ['knees', 1.5], ['talk', 2], ['mouth', 1], ['hips', 1.5]];
const ACT_LIST = ACTS; // (shared plans: idleplan.js)
// a mix of two rig poses (w of b), as a pose for the picture (the eleven points carry the rig's own)
const asOld = (P) => toOld(P, bodyOf('kickball'), BUILDS.kickball), OLD = new Map(), old = (name, P) => { let o = OLD.get(name); if (!o) { o = asOld(P); OLD.set(name, o); } return o; };
const F_ = (n) => old(`f:${n}`, fieldPose(n)), I_ = (n) => old(`i:${n}`, idlePose(n));
// one act at τ seconds into it (k: this player's own pace, 0.85 … 1.15)
function actAt(act, tau, k, seed) {
  const sway = 0.5 + 0.5 * Math.sin(tau * 0.9 * k + seed * 2.1), base = mixOld(I_('onL'), I_('onR'), smooth(sway));
  if (act === 'sway') return base;
  if (act === 'punch') { const hit = tau < 1.6 ? 0.5 - 0.5 * Math.cos(tau * Math.PI * 2 * 1.6 * k) : 0; return mixOld(I_('glove'), I_('punch'), hit); }
  if (act === 'dirt') { const sc = tau < 2 ? 0.5 + 0.5 * Math.sin(tau * Math.PI * 2 * 0.9 * k) : 0.5; return mixOld(I_('dirtA'), I_('dirtB'), smooth(sc)); }
  if (act === 'talk') return mixOld(I_('talkA'), I_('talkB'), smooth(0.5 + 0.5 * Math.sin(tau * 3.1 * k + seed)));
  if (act === 'knees') return mixOld(I_('knees'), base, 0.12 + 0.12 * Math.sin(tau * 1.2 * k));
  return I_(act); // (mouth, hips)
}
// a player standing about at sec (their own seed) → { pose, act }: the act they are in, eased into from the last
export function idleAt(sec, seed) { return playPlan(planOf(`kb:${seed}`, seed, ACT_LIST), sec, seed, (act, tau, k) => actAt(act, tau, k, seed)); }
// a fielder's stance on the play at τ seconds from the kick: the ready (or the outfielder's), down into the split step
// as it is kicked and back up out of it; → the pose
export function readyAt(tau, infield) {
  const R = F_(infield ? 'ready' : 'readyOF'), S = F_('split');
  const d = tau < 0 ? 0 : tau < 0.12 ? smooth(tau / 0.12) : smooth(1 - (tau - 0.12) / 0.25);
  return mixOld(R, S, infield ? d : d * 0.6);
}
export const fieldOld = (name) => F_(name);

// THE CATCH AT ANY ANGLE (docs/ANIMATION.md "Kickball: the fielding", FS-3). From infield and outfield coaching: the
// ball taken where it comes, out in front with the eyes on it. Close to the body only the arms and shoulders go to it;
// further to a side a step out to that side, the body down and over the stepping knee, the trunk leaning to it (the
// further, the longer the step and the lower the hips); low, down in the legs with the glove at the dirt, the back flat;
// at the chest, the hands out in front; above the head, both arms up (higher still is a leap: fieldPose('leapUp')). The
// glove hand leads; the throwing hand joins it on a ball close enough to the middle to take with both.
//   rel: where the ball is against the fielder, metres: [ahead, up, to the right]; glove: the glove's side ('L' for a
//   right-handed thrower). → a rig pose
const REACH = new Map();
export function reachPose(rel, glove = 'L') {
  const q = (v) => Math.round(v * 10) / 10, [fx, fy, fz] = [q(clamp(rel[0], 0.1, 1.3)), q(clamp(rel[1], 0.05, 2.3)), q(clamp(rel[2], -1.6, 1.6))], key = `${fx},${fy},${fz},${glove}`;
  let P = REACH.get(key); if (P) return P;
  const body = bodyOf('kickball'), sg = Math.sign(fz) || 1, wide = Math.max(0, Math.abs(fz) - 0.35), low = clamp((0.7 - fy) / 0.6, 0, 1), high = clamp((fy - 1.5) / 0.6, 0, 1);
  // (the hips: down for a low one and for a long step, up for a high one; over toward the side it is on)
  const hy = clamp(0.84 - 0.26 * low - 0.18 * Math.min(1, wide) + 0.1 * high, 0.48, 0.95), sh = Math.min(0.42, wide * 0.55) * sg;
  // (a ball wide on the throwing hand's side is a backhand: the hips and the chest turned to it so the glove reaches across)
  const across = (glove === 'L' ? sg > 0 : sg < 0) ? Math.min(1, wide * 1.4) : 0;
  const spec = { root: { tilt: 10 + 26 * low + 10 * Math.min(1, wide), z: sh * M, roll: -6 * Math.min(1, wide) * sg, yaw: -sg * 28 * across }, spine: { flex: 8 + 22 * low - 12 * high, side: -14 * Math.min(1, wide) * sg, twist: -sg * 36 * across }, look: { flex: -10 - 30 * high + 18 * low }, hand: { [glove]: 'spread', [glove === 'L' ? 'R' : 'L']: 'open' } };
  let Q = pose(spec); Q = { ...Q, root: { ...Q.root, y: hy * M } };
  // (the feet: square for one in front; for one to a side, the foot on that side stepped out to it, the other pushing)
  const near = sg > 0 ? 'R' : 'L', far = near === 'R' ? 'L' : 'R', zs = (s) => (s === 'R' ? 1 : -1);
  const feet = { [near]: [0.04 + 0.1 * Math.min(1, wide), zs(near) * (0.28 + Math.min(0.85, wide * 1.15))], [far]: [-0.04, zs(far) * (0.2 - Math.min(0.12, wide * 0.2))] };
  const replant = (R) => { for (const s of ['L', 'R']) R = legTo(R, body, s, [feet[s][0] * M, 0.075 * M, feet[s][1] * M], [1, 0.3, zs(s) * 0.5]); return flatFeet(R, body, 2); };
  Q = replant(Q);
  // (the hands to the ball: the glove's wrist a hand's length short of it, toward the body; the other alongside when
  // the ball is close enough to the middle for both)
  const ball = [fx * M, fy * M, fz * M], J = fk(Q, body).joints, both = Math.abs(fz) < 0.5 && fy > 0.25, other = glove === 'L' ? 'R' : 'L';
  const toward = (s) => { const sh2 = J[`shoulder${s}`], d = [ball[0] - sh2[0], ball[1] - sh2[1], ball[2] - sh2[2]], l = Math.hypot(...d) || 1, k = Math.min(l - 0.1 * M, 0.58 * M) / l; return [sh2[0] + d[0] * k, sh2[1] + d[1] * k, sh2[2] + d[2] * k]; }; // (a hand's length short of it, and no further than the arm reaches: straight out at it)
  Q = armBest(Q, body, glove, toward(glove));
  // (short of it: the hips carried on toward it, down for a low one, over the planted feet (a lean, a deeper knee), and the
  // arm reached again; up to a third of a metre either way)
  const base = { ...Q.root };
  for (let it = 0; it < 4; it++) { const J2 = fk(held(Q), body).joints, g = J2[`knuckles${glove}`], e = [ball[0] - g[0], ball[1] - g[1], ball[2] - g[2]]; if (Math.hypot(...e) < 0.08 * M) break;
    const r = { ...Q.root, x: (Q.root.x ?? 0) + e[0] * 0.6, y: Q.root.y + Math.min(0, e[1]) * 0.6, z: (Q.root.z ?? 0) + e[2] * 0.6 };
    r.x = clamp(r.x, (base.x ?? 0) - 0.33 * M, (base.x ?? 0) + 0.33 * M); r.z = clamp(r.z, (base.z ?? 0) - 0.33 * M, (base.z ?? 0) + 0.33 * M); r.y = clamp(r.y, 0.45 * M, base.y);
    Q = replant({ ...Q, root: r });
    const J3 = fk(Q, body).joints; Object.assign(J, J3); Q = armBest(Q, body, glove, toward(glove)); }
  // (a foot that can't lie flat under a deep knee: up on its toes, the ankle lifted until the toes are on the dirt)
  for (const s2 of ['L', 'R']) { const J4 = fk(Q, body).joints, lo = Math.min(J4[`heel${s2}`][1], J4[`toe${s2}`][1]); if (lo < -0.01 * M) { Q = legTo(Q, body, s2, [J4[`ankle${s2}`][0], J4[`ankle${s2}`][1] - lo, J4[`ankle${s2}`][2]], [1, 0.3, zs(s2) * 0.5]); } }
  if (both) { const t = toward(other); Q = armBest(Q, body, other, [t[0], t[1], t[2] + zs(other) * 0.12 * M]); }
  P = held(Q); REACH.set(key, P); if (REACH.size > 600) REACH.delete(REACH.keys().next().value); return P;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// (the arm to a point, its elbow whichever way gets the wrist there inside the body's ranges: down and back for one in
// front or low, out to the side for one up, across for one over the other shoulder)
const POLES = [[-0.3, -0.6, 1], [0.15, -0.35, 1], [0, -0.5, -0.4], [-0.6, 0.2, 0.8], [0.4, -0.6, 0.2]];
function armBest(Q, body, s, want) { const zs = s === 'R' ? 1 : -1; let best = null;
  for (const [a, b, c] of POLES) { const T = armTo(Q, body, s, want, [a, b, c * zs]), J = fk(held(T), body).joints, w = J[`wrist${s}`], e = Math.hypot(w[0] - want[0], w[1] - want[1], w[2] - want[2]); if (!best || e < best[0] - 1e-6) best = [e, T]; if (e < 0.02 * M) break; }
  return best[1]; }
// … as a pose for the picture (the eleven points carrying it)
const REACH_OLD = new Map();
export function reachOld(rel, glove = 'L') { const P = reachPose(rel, glove); let o = REACH_OLD.get(P); if (!o) { o = asOld(P); REACH_OLD.set(P, o); if (REACH_OLD.size > 600) REACH_OLD.delete(REACH_OLD.keys().next().value); } return o; }

// GETTING UP (docs/ANIMATION.md "Kickball: down and up", AN-12). From references (baseball coaching on the pop-up slide:
// the bent leg tucked under drives the body straight up over it, the lead foot on the bag; a head-first slider or a
// diving fielder pushes up off both hands, gets the knees under the hips, brings one foot through and stands off it; a
// player on their back sits up, hands back on the dirt, rolls over a knee to the kneel; off the belly with the thighs
// splayed wide, up onto the knees and pivoting round on one as the other foot comes through). Each starts from the pose
// it was down in and ends standing, the hips over the same spot all the way (the player stays where they are: no
// positional pop), set down on their lowest point (feet, knees or hands) at each moment. Facing +x.
//   push:    hands and knees: the trunk flat, arms straight down, thighs down, the shins back along the dirt
//   kneel:   on one knee, the other foot planted ahead, the trunk up
//   splay:   up on the knees off the belly, the thighs splayed wide, the hands down in front
//   pivot:   the kneel turned a quarter as they come round on the knee
//   pop:     rising over the tucked leg, the lead foot down toward the bag, the trunk forward over it
//   sit:     sat up off the back, the hands behind on the dirt, the knees up
//   stand:   up, the knees soft
const UP_RIG = {
  push: { root: { tilt: 74 }, spine: { flex: 4 }, look: { flex: -34 }, hip: { flex: 78, abd: 8 }, knee: { flex: 92 }, ankle: { flex: -40 }, shoulder: { flex: 88, abd: 8 }, elbow: { flex: 6 }, wrist: { flex: -60 }, hand: 'open' },
  kneel: { root: { tilt: 6 }, spine: { flex: 8 }, look: { flex: -6 }, hip: { L: { flex: 92, abd: 6 }, R: { flex: -8, abd: 4 } }, knee: { L: { flex: 92 }, R: { flex: 94 } }, ankle: { L: { flex: 4 }, R: { flex: -32 } }, shoulder: { L: { flex: 34, abd: 12 }, R: { flex: 20, abd: 14 } }, elbow: { flex: 50 }, hand: 'relaxed' },
  splay: { root: { tilt: 40 }, spine: { flex: 12 }, look: { flex: -24 }, hip: { flex: 66, abd: 42, rot: 28 }, knee: { flex: 118 }, ankle: { flex: -36 }, shoulder: { flex: 64, abd: 10 }, elbow: { flex: 12 }, wrist: { flex: -55 }, hand: 'open' },
  pivot: { root: { tilt: 10, yaw: -50 }, spine: { flex: 10, twist: 14 }, look: { flex: -8, twist: 20 }, hip: { L: { flex: 88, abd: 14 }, R: { flex: -4, abd: 10 } }, knee: { L: { flex: 96 }, R: { flex: 96 } }, ankle: { L: { flex: 6 }, R: { flex: -30 } }, shoulder: { L: { flex: 40, abd: 20 }, R: { flex: 14, abd: 24 } }, elbow: { flex: 46 }, hand: 'relaxed' },
  pop: { root: { tilt: 30 }, spine: { flex: 18 }, look: { flex: -10 }, hip: { L: { flex: 62, abd: 6 }, R: { flex: 96, abd: 14, rot: -10 } }, knee: { L: { flex: 54 }, R: { flex: 118 } }, ankle: { L: { flex: 10 }, R: { flex: 26 } }, shoulder: { flex: 46, abd: 14 }, elbow: { flex: 44 }, hand: 'relaxed' },
  sit: { root: { tilt: -40 }, spine: { flex: 40 }, look: { flex: 10 }, hip: { flex: 92, abd: 12 }, knee: { flex: 112 }, ankle: { flex: 14 }, shoulder: { flex: -22, abd: 26 }, elbow: { flex: 26 }, wrist: { flex: 60 }, hand: 'open' },
  stand: { spine: { flex: 6 }, look: { flex: -4 }, hip: { flex: 8, abd: 5 }, knee: { flex: 10 }, ankle: { flex: 4 }, shoulder: { flex: 10, abd: 8 }, elbow: { flex: 24 }, hand: 'relaxed' },
};
// (the kneels and the hands and knees placed, not written: the hips set at their height, the knee down on the dirt under
// them with the shin back along it, the front foot flat ahead; the hands under the shoulders)
function kneeling(name, yaw = 0) {
  const body = bodyOf('kickball'), P = pose(UP_RIG[name]); P.root = { ...P.root, y: 0.5 * M };
  let Q = legTo(P, body, 'L', [0.4 * M, 0.09 * M, -0.12 * M], [1, 0.3, -0.2]); Q = legTo(Q, body, 'R', [-0.38 * M, 0.11 * M, 0.12 * M], [1, 0, 0]);
  Q = flatFeetL(Q, body); return yaw ? { ...Q, root: { ...Q.root, yaw } } : Q;
}
function allFours() {
  const body = bodyOf('kickball'), P = pose(UP_RIG.push); P.root = { ...P.root, y: 0.5 * M };
  let Q = P; for (const s of ['L', 'R']) Q = legTo(Q, body, s, [-0.42 * M, 0.1 * M, (s === 'R' ? 1 : -1) * 0.13 * M], [1, 0, 0]);
  const J = fk(Q, body).joints; for (const s of ['L', 'R']) Q = armTo(Q, body, s, [J[`shoulder${s}`][0] + 0.05 * M, 0.08 * M, J[`shoulder${s}`][2]]);
  return Q;
}
const flatFeetL = (Q, body) => { const R0 = Q.ankleR; const F = flatFeet(Q, body, 2); return { ...F, ankleR: R0 }; }; // (only the front foot flat: the back one is on its toes)
const UP_FROM = { hook: () => groundPose('hook'), headfirst: () => groundPose('headfirst'), flat: () => groundPose('flat'), chest: () => divePose('chest'), push: allFours, kneel: () => kneeling('kneel'), pivot: () => kneeling('kneel', -50) };
// each way up: its keys and when each is reached (seconds from the start of the get-up)
export const UPS = {
  hook: [['hook', 0], ['pop', 0.22], ['stand', 0.5]], // (the pop-up: straight up over the tucked leg)
  belly: [['headfirst', 0], ['push', 0.28], ['kneel', 0.62], ['stand', 0.95]], // (the belly scramble)
  splay: [['headfirst', 0], ['splay', 0.32], ['pivot', 0.66], ['stand', 1.0]], // (thighs out, up on the knees, round and up)
  back: [['flat', 0], ['sit', 0.3], ['kneel', 0.68], ['stand', 1.02]], // (off the back: sat up, over a knee)
  chest: [['chest', 0], ['push', 0.22], ['kneel', 0.5], ['stand', 0.8]], // (a fielder up off a dive)
};
export const upSecs = (kind) => UPS[kind].at(-1)[1];
const UP_OLD = new Map();
function upKey(name) { let o = UP_OLD.get(name); if (!o) { o = asOld(sited(upPose(name), bodyOf('kickball'))); UP_OLD.set(name, o); } return o; } // (each set down where it lies first, so one blended into the next keeps its height)
// the get-up of this kind τ seconds in → the pose (eleven points carrying the rig, each step eased into the next)
export function upOld(kind, tau) {
  const K = UPS[kind]; let i = 0; while (i < K.length - 2 && tau > K[i + 1][1]) i++;
  const [a, ta] = K[i], [b, tb] = K[i + 1];
  return mixOld(upKey(a), upKey(b), smooth((tau - ta) / (tb - ta)));
}
// … and the rig poses themselves, for the sheets and the checks
export const upPose = (name) => (UP_FROM[name] ? UP_FROM[name]() : held(pose(UP_RIG[name])));
// (for the build menu's animation viewer: the poses written on the rig here, by table)
export const KB_POSE_NAMES = { catcher: Object.keys(CATCH), umpire: Object.keys(UMP), dive: Object.keys(DIVE_RIG), react: Object.keys(REACT), field: Object.keys(FIELD), idle: Object.keys(IDLE), ground: Object.keys(GROUND), up: Object.keys(UP_RIG) };
