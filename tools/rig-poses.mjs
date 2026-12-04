// The sport rig's starting poses (docs/ANIMATION.md, "Step 2: starting poses"): each key pose of a move family posed on
// the rig (js/ui/body.js) and measured back off its skeleton the way the reference studies measure a body (side on: a
// segment's angle from the vertical, forward positive; a joint's bend), each measure against the reference's range,
// the feet against the ground, the weight against the feet where the pose stands still; and drawn beside a figure made
// straight from the reference's own numbers (lines, not the rig), so the two can be judged by eye as well.
//   node tools/rig-poses.mjs [out.png] [build]     → the sheet, and the verdicts printed (and as markdown: --md)
import { screen, K, W, E, S, H as HT, M } from '../js/ui/pix.js';
import { pose, fk, draw, bodyOf, check } from '../js/ui/body.js';
import { LOOK } from './rig-sheet.mjs';

const D = 180 / Math.PI, R = Math.PI / 180;
// ---------- measuring a skeleton as the studies do (side on) ----------
const seg = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]) * D; // (a → b from straight down, forward positive)
const angle3 = (u, v) => { const d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; return Math.acos(Math.max(-1, Math.min(1, d / Math.hypot(...u) / Math.hypot(...v)))) * D; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// the share of the body's weight in each part (Dempster's tables, as Winter gives them), at the middle of its bones
const MASS = [['trunk', 0.497, 'pelvis', 'notch'], ['head', 0.081, 'skull', 'crown'], ...['L', 'R'].flatMap((s) => [[`thigh${s}`, 0.1, `hip${s}`, `knee${s}`], [`shank${s}`, 0.0465, `knee${s}`, `ankle${s}`], [`foot${s}`, 0.0145, `heel${s}`, `toe${s}`], [`upper${s}`, 0.028, `shoulder${s}`, `elbow${s}`], [`fore${s}`, 0.016, `elbow${s}`, `wrist${s}`], [`hand${s}`, 0.006, `wrist${s}`, `knuckles${s}`]])];
export function measure(sk) {
  const J = sk.joints, m = {};
  m.trunk = Math.atan2(J.notch[0] - J.pelvis[0], J.notch[1] - J.pelvis[1]) * D; // (the trunk's lean forward from upright: pelvis → the neck's root)
  for (const s of ['L', 'R']) {
    m[`thigh${s}`] = seg(J[`hip${s}`], J[`knee${s}`]); m[`shank${s}`] = seg(J[`knee${s}`], J[`ankle${s}`]);
    m[`knee${s}`] = m[`thigh${s}`] - m[`shank${s}`]; m[`hip${s}`] = m[`thigh${s}`] + m.trunk;
    m[`foot${s}`] = Math.atan2(J[`ball${s}`][1] - J[`heel${s}`][1], J[`ball${s}`][0] - J[`heel${s}`][0]) * D; // (+ toe up)
    m[`arm${s}`] = seg(J[`shoulder${s}`], J[`elbow${s}`]); m[`elbow${s}`] = angle3(sub(J[`elbow${s}`], J[`shoulder${s}`]), sub(J[`wrist${s}`], J[`elbow${s}`]));
    const fr = sk.body.F.footR; m[`low${s}`] = Math.min(J[`heel${s}`][1] - fr * 0.7, J[`ball${s}`][1] - fr * 0.7, J[`toe${s}`][1] - fr * 0.45); // (the foot's sole: its lowest point above the ground)
  }
  let w = 0, x = 0; for (const [, k, a, b] of MASS) { w += k; x += k * (J[a][0] + J[b][0]) / 2; } m.com = x / w;
  return m;
}
// ---------- posing to the reference: the named measures brought to their targets by the joints that make them ----------
// want: { thigh: {L, R}, knee: {L, R}, foot: {L, R}, trunk, arm: {L, R}, elbow: {L, R} } (degrees, the studies' terms);
// base: the rest of the pose (the twist of the chest against the hips, the head, the hands …), which fit leaves alone
export function fit(base, want, body, lift = 0) {
  const sp = JSON.parse(JSON.stringify(base)), side = (j, s) => { sp[j] = sp[j] || {}; if (typeof sp[j].L !== 'object' && typeof sp[j].R !== 'object') sp[j] = { L: { ...sp[j] }, R: { ...sp[j] } }; sp[j][s] = sp[j][s] || {}; return sp[j][s]; };
  const tilt = sp.root?.tilt ?? 8;
  for (const s of ['L', 'R']) { if (want.thigh?.[s] != null) side('hip', s).flex = want.thigh[s] + tilt; if (want.knee?.[s] != null) side('knee', s).flex = want.knee[s]; if (want.arm?.[s] != null) side('shoulder', s).flex = want.arm[s]; if (want.elbow?.[s] != null) side('elbow', s).flex = want.elbow[s]; }
  if (want.trunk != null) { sp.spine = { ...(sp.spine || {}), flex: want.trunk - tilt }; }
  for (let i = 0; i < 12; i++) {
    const m = measure(fk(pose(sp), body));
    for (const s of ['L', 'R']) {
      if (want.thigh?.[s] != null) side('hip', s).flex += want.thigh[s] - m[`thigh${s}`];
      if (want.knee?.[s] != null) side('knee', s).flex += want.knee[s] - m[`knee${s}`];
      if (want.foot?.[s] != null) side('ankle', s).flex = (side('ankle', s).flex ?? 0) + want.foot[s] - m[`foot${s}`];
      if (want.arm?.[s] != null) side('shoulder', s).flex += want.arm[s] - m[`arm${s}`];
      if (want.elbow?.[s] != null) side('elbow', s).flex += want.elbow[s] - m[`elbow${s}`];
    }
    if (want.trunk != null) sp.spine.flex += want.trunk - m.trunk;
  }
  // both feet down (a walk between steps): the trailing leg's knee found so its foot meets the ground the leading one
  // stands on (the step's length and the hips' height agree); the knee then measured against its range like the rest
  if (want.level) { const s = want.level, o2 = s === 'L' ? 'R' : 'L', gap = (k) => { side('knee', s).flex = k; const m = measure(fk(pose(sp), body)); return m[`low${s}`] - m[`low${o2}`]; };
    let a = 0, b = 90, ga = gap(a), gb = gap(b); for (let i = 0; i < 40 && Math.sign(ga) !== Math.sign(gb); i++) { const c = (a + b) / 2, gc = gap(c); if (Math.sign(gc) === Math.sign(ga)) { a = c; ga = gc; } else { b = c; gb = gc; } } gap((a + b) / 2); }
  // past its range a joint is held (pose() does it) and the measure misses: that is a failed pose, not a quiet fix
  const P = pose(sp), out = { P, spec: sp, raw: sp };
  if (lift) { const g = fk(P, body).ground ?? 0; P.root = { ...P.root, y: g + lift }; }
  return out;
}
// ---------- the references ----------
// Sources (the numbers each pose is held to; ranges are the studies' mean ± 2 SD unless noted):
//  SPRINT  Haugen et al., "Kinematic stride characteristics of maximal sprint running of elite sprinters", Frontiers
//          in Sports and Active Living 2019 (n 79): touchdown thigh 33.0 ± 3.6, shank 5.3 ± 3.2, knee 152.3 ± 5.6
//          (included: bend 27.7); toe-off thigh −28.7 ± 3.6, shank −53.3 ± 2.9, knee 155.4 ± 4.8 (bend 24.6); the
//          swing thigh at the other foot's touchdown 4.1 ± 8.6, the swing knee's least angle 31.6 ± 5.6 (bend 148),
//          the thigh's highest 70.3 ± 4.6. Mid-stance: the knee bends a further 13.6 ± 3.6 after touchdown (same
//          paper's support-phase flexion), so 41 ± 8 at its deepest.
//          Bissas et al. 2019 (the 2017 World Championships 100 m finals): trunk 81–84° from the ground (6–9° lean).
//          JHK (Kinematic stride characteristics … elite sprinters, verification): at the knee's highest the thigh
//          21 ± 4° from horizontal (69 from vertical) and the knee 85 ± 7° included (bend 95 ± 14).
//          The arms (no joint angles in these studies): the coaching norm, the front hand to about shoulder height
//          with the elbow about 90°, the back arm driven behind the hip with the elbow opening to 110–140°; held to
//          wide ranges and marked as coaching, not measurement.
//  JOG     Physiopedia, running biomechanics (and the run family's table in this doc): touchdown knee 10–35, thigh
//          20–40; mid-stance knee 35–60; toe-off knee 10–35, thigh −35 to −10; the swing knee's most 100–135; trunk
//          3–10° lean.
//  RUN     5 m/s, between the jog and the sprint (the run family's table in this doc, from Nagahara's regressions and
//          Physiopedia): touchdown knee 10–35, thigh 20–40, the foot landing on the midfoot to the heel (−8 to 15);
//          mid-stance knee 35–60, the swing knee's most 115–145; toe-off knee 10–30, thigh −40 to −15; trunk 4–12. The
//          flight's thigh (45–65) is between the jog's and the sprint's highest, not measured at this pace.
//  WALK    the standard clinical gait figures (Perry and Burnfield, Gait Analysis; Winter, Biomechanics and Motor
//          Control of Human Movement): heel strike at 0% of the stride, the hip flexed about 30° (the thigh 18–30
//          from vertical), the knee 0–8, the ankle neutral so the foot is up 12–28 at the heel; the other foot then on
//          its toes, the knee 10–40; loading response (10%) the knee 12–22, the foot flat, the other foot's toe-off
//          (knee 30–48, the foot 40–65 down on the toes); mid-stance (30%) the thigh −5 to 8, the knee 3–15, the
//          swing knee at its most (50–70); terminal stance (45%) the thigh −10 to −22, the knee 0–12, the heel up
//          4–20, the swing leg reaching (thigh 20–32, knee 0–15); trunk 0–6.
//  STAND   PMC4951090 (side-stepping in an upright and a squat posture), table 3: upright knee 7.1 ± 6.8 / 10.4 ± 6.5,
//          hip 13.7 ± 7.6 / 15.2 ± 7.4, trunk 9.7 ± 5.5; the squat (athletic) posture knee 41.1 ± 9.2 / 42.7 ± 8.6,
//          hip 43.4 ± 13.3 / 44.4 ± 13.2, trunk 25.0 ± 8.5.
const rng = (m, sd, k = 2) => [m - k * sd, m + k * sd];
export const POSES = [
  { name: 'stand', family: 'stand', src: 'STAND upright', still: true,
    base: {}, want: null,
    ref: { kneeL: rng(7.1, 6.8), kneeR: rng(10.4, 6.5), hipL: rng(13.7, 7.6), hipR: rng(15.2, 7.4), trunk: rng(9.7, 5.5), footL: [-4, 4], footR: [-4, 4] } },
  { name: 'ready', family: 'stand', src: 'STAND squat posture', still: true, onBalls: true,
    base: { root: { tilt: 22 }, hip: { abd: 11, rot: -12 }, ankle: { inv: -4 }, look: { flex: -22 }, shoulder: { flex: 24, abd: 16, rot: 20 }, elbow: { flex: 62 }, fore: { pron: 40 }, wrist: { flex: -10 }, hand: 'open' },
    want: { thigh: { L: 20, R: 20 }, knee: { L: 42, R: 42 }, trunk: 25, foot: { L: 0, R: 0 } },
    ref: { kneeL: rng(41.1, 9.2), kneeR: rng(42.7, 8.6), hipL: rng(43.4, 13.3), hipR: rng(44.4, 13.2), trunk: rng(25, 8.5), footL: [-4, 4], footR: [-4, 4] } },
  // the sprint: the right foot the one on the ground (touchdown, mid-stance, toe-off), then the flight with the
  // left knee at its highest; the arms against the legs (the left arm forward with the right leg)
  { name: 'sprint touchdown', family: 'sprint', src: 'SPRINT', stance: 'R',
    base: { root: { tilt: 14, yaw: -6 }, ankle: { L: { flex: 15 } }, spine: { twist: 6 }, look: { flex: -6 }, fore: { pron: 20 }, wrist: { flex: 0 }, hand: 'open' },
    want: { thigh: { R: 33, L: 4 }, knee: { R: 28, L: 140 }, foot: { R: -12 }, trunk: 8, arm: { L: 45, R: -45 }, elbow: { L: 90, R: 110 } },
    ref: { thighR: rng(33, 3.6), shankR: rng(5.3, 3.2), kneeR: rng(27.7, 5.6), thighL: rng(4.1, 8.6), kneeL: [120, 160], footR: [-25, -3], trunk: [4, 12], armL: [25, 75], elbowL: [70, 110], armR: [-70, -25], elbowR: [90, 145] } },
  { name: 'sprint mid-stance', family: 'sprint', src: 'SPRINT', stance: 'R',
    base: { root: { tilt: 14 }, ankle: { L: { flex: 12 } }, spine: { twist: 4 }, look: { flex: -6 }, fore: { pron: 20 }, hand: 'open' },
    want: { thigh: { R: 8, L: 38 }, knee: { R: 42, L: 145 }, foot: { R: -6 }, trunk: 8, arm: { L: 22, R: -26 }, elbow: { L: 90, R: 95 } },
    ref: { kneeR: rng(41.3, 4, 2), thighR: [-5, 15], kneeL: rng(148.4, 5.6), trunk: [4, 12], footR: [-15, 3] } },
  { name: 'sprint toe-off', family: 'sprint', src: 'SPRINT', stance: 'R',
    base: { root: { tilt: 16, yaw: 6 }, spine: { twist: -14 }, look: { flex: -4 }, toe: { R: { up: 60 } }, ankle: { L: { flex: 15 } }, fore: { pron: 20 }, hand: 'open' },
    want: { thigh: { R: -26, L: 58 }, knee: { R: 22, L: 105 }, foot: { R: -60 }, trunk: 9, arm: { L: -45, R: 50 }, elbow: { L: 120, R: 85 } },
    ref: { thighR: rng(-28.7, 3.6), shankR: rng(-53.3, 2.9), kneeR: rng(24.6, 4.8), footR: [-65, -40], trunk: [4, 13], armR: [25, 75], elbowR: [70, 110], armL: [-70, -25], elbowL: [90, 145] } },
  { name: 'sprint flight', family: 'sprint', src: 'SPRINT', stance: null, lift: 0.7,
    base: { root: { tilt: 14, yaw: 8 }, spine: { twist: -16 }, look: { flex: -6 }, toe: { R: { up: 38 } }, ankle: { L: { flex: 12 }, R: { flex: -30 } }, fore: { pron: 20 }, hand: 'open' },
    want: { thigh: { L: 70, R: -22 }, knee: { L: 95, R: 60 }, trunk: 8, arm: { R: 60, L: -55 }, elbow: { R: 85, L: 125 } },
    ref: { thighL: rng(70.3, 4.6), kneeL: rng(95, 7), trunk: [4, 12], thighR: [-40, -10], armR: [25, 75], elbowR: [70, 110], armL: [-70, -25], elbowL: [90, 145] } },
  { name: 'jog touchdown', family: 'jog', src: 'JOG', stance: 'R',
    base: { root: { tilt: 10, yaw: -4 }, ankle: { L: { flex: -25 } }, spine: { twist: 4 }, look: { flex: -4 }, fore: { pron: 30 }, hand: 'relaxed' },
    want: { thigh: { R: 28, L: -6 }, knee: { R: 18, L: 95 }, foot: { R: 8 }, trunk: 6, arm: { L: 28, R: -30 }, elbow: { L: 95, R: 100 } },
    ref: { thighR: [20, 40], kneeR: [10, 35], footR: [-5, 18], trunk: [3, 10] } },
  { name: 'jog mid-stance', family: 'jog', src: 'JOG', stance: 'R',
    base: { root: { tilt: 10 }, ankle: { L: { flex: 10 } }, look: { flex: -4 }, fore: { pron: 30 }, hand: 'relaxed' },
    want: { thigh: { R: 8, L: 22 }, knee: { R: 40, L: 115 }, foot: { R: 0 }, trunk: 6, arm: { L: 5, R: -6 }, elbow: { L: 95, R: 95 } },
    ref: { kneeR: [35, 60], kneeL: [100, 135], trunk: [3, 10], footR: [-4, 4] } },
  { name: 'jog toe-off', family: 'jog', src: 'JOG', stance: 'R',
    base: { root: { tilt: 11, yaw: 4 }, spine: { twist: -8 }, look: { flex: -4 }, toe: { R: { up: 38 } }, ankle: { L: { flex: 10 } }, fore: { pron: 30 }, hand: 'relaxed' },
    want: { thigh: { R: -22, L: 35 }, knee: { R: 22, L: 80 }, foot: { R: -38 }, trunk: 7, arm: { L: -32, R: 30 }, elbow: { L: 105, R: 90 } },
    ref: { thighR: [-35, -10], kneeR: [10, 35], trunk: [3, 10] } },
  // the run (5 m/s): the right foot down at touchdown, mid-stance and toe-off, then the flight with the left knee highest
  { name: 'run touchdown', family: 'run', src: 'RUN', stance: 'R',
    base: { root: { tilt: 12, yaw: -5 }, ankle: { L: { flex: 0 } }, spine: { twist: 5 }, look: { flex: -5 }, fore: { pron: 25 }, hand: 'relaxed' },
    want: { thigh: { R: 28, L: -2 }, knee: { R: 22, L: 110 }, foot: { R: 2 }, trunk: 7, arm: { L: 35, R: -38 }, elbow: { L: 90, R: 105 } },
    ref: { thighR: [20, 40], kneeR: [10, 35], footR: [-8, 15], trunk: [4, 12] } },
  { name: 'run mid-stance', family: 'run', src: 'RUN', stance: 'R',
    base: { root: { tilt: 12 }, ankle: { L: { flex: 8 } }, spine: { twist: 2 }, look: { flex: -5 }, fore: { pron: 25 }, hand: 'relaxed' },
    want: { thigh: { R: 8, L: 30 }, knee: { R: 40, L: 125 }, foot: { R: 0 }, trunk: 7, arm: { L: 12, R: -14 }, elbow: { L: 90, R: 95 } },
    ref: { kneeR: [35, 60], kneeL: [115, 145], trunk: [4, 12], footR: [-4, 4] } },
  { name: 'run toe-off', family: 'run', src: 'RUN', stance: 'R',
    base: { root: { tilt: 13, yaw: 5 }, spine: { twist: -10 }, look: { flex: -4 }, toe: { R: { up: 52 } }, ankle: { L: { flex: 12 } }, fore: { pron: 25 }, hand: 'relaxed' },
    want: { thigh: { R: -24, L: 50 }, knee: { R: 18, L: 95 }, foot: { R: -52 }, trunk: 8, arm: { L: -38, R: 40 }, elbow: { L: 110, R: 88 } },
    ref: { thighR: [-40, -15], kneeR: [10, 30], trunk: [4, 12] } },
  { name: 'run flight', family: 'run', src: 'RUN', stance: null, lift: 0.6,
    base: { root: { tilt: 12, yaw: 6 }, spine: { twist: -12 }, look: { flex: -5 }, toe: { R: { up: 38 } }, ankle: { L: { flex: 10 }, R: { flex: -30 } }, fore: { pron: 25 }, hand: 'relaxed' },
    want: { thigh: { L: 55, R: -18 }, knee: { L: 85, R: 70 }, trunk: 7, arm: { R: 45, L: -45 }, elbow: { R: 88, L: 115 } },
    ref: { thighL: [45, 65], trunk: [4, 12], thighR: [-40, -10] } },
  // the walk (1.3 m/s): both feet down at the right heel's strike and at the left toe's leaving; then the right foot
  // alone under the body (mid-stance), and its heel rising as the left leg reaches out (terminal stance)
  { name: 'walk heel strike', family: 'walk', src: 'WALK', stance: 'RL',
    base: { shoulder: { abd: 13 }, root: { tilt: 8, yaw: -4, roll: 0 }, spine: { twist: 5 }, look: { flex: -2 }, toe: { L: { up: 30 } }, fore: { pron: 35 }, hand: 'relaxed' },
    want: { thigh: { R: 18, L: -12 }, knee: { R: 7, L: 21 }, foot: { R: 18, L: -26 }, level: 'L', trunk: 3, arm: { L: 18, R: -18 }, elbow: { L: 25, R: 18 } },
    ref: { thighR: [18, 30], kneeR: [0, 8], footR: [12, 28], thighL: [-22, -8], kneeL: [10, 40], footL: [-40, -15], trunk: [0, 6] } },
  { name: 'walk loading', family: 'walk', src: 'WALK', stance: 'RL',
    base: { shoulder: { abd: 13 }, root: { tilt: 8, yaw: -3 }, spine: { twist: 4 }, look: { flex: -2 }, toe: { L: { up: 50 } }, fore: { pron: 35 }, hand: 'relaxed' },
    want: { thigh: { R: 20, L: -10 }, knee: { R: 21, L: 31 }, foot: { R: 0, L: -52 }, level: 'L', trunk: 3, arm: { L: 15, R: -15 }, elbow: { L: 25, R: 18 } },
    ref: { kneeR: [12, 22], footR: [-3, 3], kneeL: [30, 48], footL: [-65, -40], trunk: [0, 6] } },
  { name: 'walk mid-stance', family: 'walk', src: 'WALK', stance: 'R', clear: 0.15, /* (a walking foot clears the ground by 1–2 cm at mid-swing: Winter's minimum toe clearance) */
    base: { shoulder: { abd: 13 }, root: { tilt: 8, roll: 2 }, look: { flex: -2 }, ankle: { L: { flex: 6 } }, fore: { pron: 35 }, hand: 'relaxed' },
    want: { thigh: { R: 2, L: 25 }, knee: { R: 3, L: 63 }, foot: { R: 0 }, trunk: 3, arm: { L: 0, R: 0 }, elbow: { L: 20, R: 20 } },
    ref: { thighR: [-5, 8], kneeR: [3, 15], kneeL: [50, 70], thighL: [15, 30], footR: [-3, 3], trunk: [0, 6] } },
  { name: 'walk terminal stance', family: 'walk', src: 'WALK', stance: 'R', clear: 0.15,
    base: { shoulder: { abd: 13 }, root: { tilt: 8, yaw: 4 }, spine: { twist: -5 }, look: { flex: -2 }, toe: { R: { up: 15 } }, ankle: { L: { flex: 8 } }, fore: { pron: 35 }, hand: 'relaxed' },
    want: { thigh: { R: -16, L: 26 }, knee: { R: 5, L: 8 }, foot: { R: -12 }, trunk: 3, arm: { L: -16, R: 16 }, elbow: { L: 18, R: 25 } },
    ref: { thighR: [-22, -10], kneeR: [0, 12], footR: [-20, -4], thighL: [20, 32], kneeL: [0, 15], trunk: [0, 6] } },
];
// ---------- the verdict ----------
export function judge(p, body) {
  const P = p.want ? fit(p.base, p.want, body, p.lift).P : pose(p.base), sk = fk(P, body), m = measure(sk), lines = [];
  let pass = true;
  // a joint the reference asks past its range (the angles fit asked for, before pose() holds them)
  const sp = p.want ? fit(p.base, p.want, body).spec : p.base, flat = {};
  for (const [j, v] of Object.entries(sp)) if (v && typeof v === 'object' && typeof v.L === 'object') { flat[`${j}L`] = v.L; flat[`${j}R`] = v.R; } else if (v && typeof v === 'object') { flat[`${j}L`] = v; flat[`${j}R`] = v; flat[j] = v; }
  const held = check(flat);
  for (const [k, [lo, hi]] of Object.entries(p.ref)) { const v = m[k], ok = v >= lo - 0.5 && v <= hi + 0.5; pass &&= ok; lines.push({ k, v, lo, hi, ok }); }
  // the feet: the one on the ground on it, the other off it; in flight, both off it
  const feet = [];
  for (const s of ['L', 'R']) {
    const on = p.still || (p.stance || '').includes(s), v = m[`low${s}`], ok = on ? Math.abs(v) < 0.35 : v > (p.clear ?? 0.25); /* (a swinging foot 2 cm and more off the ground; a walk's less) */
    feet.push({ k: `${s} foot ${on ? 'on the ground' : 'off the ground'}`, v, ok }); pass &&= ok;
  }
  // the weight: a still pose's centre of mass over its feet (the ready stance's over the front half of them)
  let bal = null;
  if (p.still) { const J = sk.joints, heel = Math.min(J.heelL[0], J.heelR[0]), toe = Math.max(J.toeL[0], J.toeR[0]), ball = (J.ballL[0] + J.ballR[0]) / 2, mid = (heel + toe) / 2;
    const lo = p.onBalls ? mid - 0.4 : heel, hi = p.onBalls ? ball + 0.3 : toe; bal = { v: m.com, lo, hi, ok: m.com >= lo && m.com <= hi }; pass &&= bal.ok; }
  // the knees over the feet, seen from in front: a knee inside its ankle is the knock-kneed (valgus) collapse every
  // coach corrects in a loaded stance, so a still pose with its knees bent holds them out over the feet
  if (p.still) for (const s of ['L', 'R']) { const J = sk.joints, k = Math.abs(J[`knee${s}`][2]), a = Math.abs(J[`ankle${s}`][2]), ok = m[`knee${s}`] < 15 || k >= a - 0.15; feet.push({ k: `${s} knee over the foot`, v: k - a, ok }); pass &&= ok; }
  return { P, sk, m, lines, feet, bal, held, pass: pass && held.length === 0 };
}
// the reference's figure straight from its numbers (side on, lines; the mid of each range), for the eye
function refFigure(s, p, body, x0, gy, z, o = {}) {
  const mid = (k, d) => (p.ref[k] ? (p.ref[k][0] + p.ref[k][1]) / 2 : d);
  const L = body.L, T = mid('trunk', 8) * R, st = p.stance || (p.still ? 'R' : null);
  const leg = (s, hip) => { const th = mid(`thigh${s}`, p.want?.thigh?.[s] ?? 0) * R, kn = mid(`knee${s}`, p.want?.knee?.[s] ?? 0) * R, knee = [hip[0] + L.thigh * Math.sin(th), hip[1] - L.thigh * Math.cos(th)], sh = th - kn, ank = [knee[0] + L.shin * Math.sin(sh), knee[1] - L.shin * Math.cos(sh)], fa = (mid(`foot${s}`, p.want?.foot?.[s] ?? 0)) * R, toe = [ank[0] - 0.4 * L.heel + (L.ball + L.toes) * Math.cos(fa), ank[1] - L.ankle + (L.ball + L.toes) * Math.sin(fa)]; return { knee, ank, toe, low: Math.min(ank[1] - L.ankle, toe[1]) }; };
  let hip = [0, 0]; const a = leg('L', hip), b = leg('R', hip), lift = st ? -(st === 'L' ? a.low : b.low) : -Math.min(a.low, b.low) + (p.lift ?? 0);
  const P = o.hipAt ? (v) => [o.hipAt[0] + v[0] * z, o.hipAt[1] - v[1] * z] : (v) => [x0 + v[0] * z, gy - (v[1] + lift) * z];
  const ln = (u, v, c, th = 2) => { const A = P(u), B = P(v); s.line(Math.round(A[0]), Math.round(A[1]), Math.round(B[0]), Math.round(B[1]), o.tone ?? c, o.th ?? th); };
  const neck = [hip[0] + (L.lumbar + L.chest) * Math.sin(T), hip[1] + (L.lumbar + L.chest) * Math.cos(T)], head = [neck[0] + 1.9 * Math.sin(T), neck[1] + 1.9 * Math.cos(T)];
  for (const [g, c] of [[a, E], [b, K]]) { ln(hip, g.knee, c); ln(g.knee, g.ank, c); ln(g.ank, g.toe, c); }
  ln(hip, neck, K, 3); if (!o.hipAt) s.disc(...P(head).map(Math.round), Math.round(1.1 * z), K);
  const sh = [neck[0] - 0.3, neck[1] - 0.8];
  for (const [side, c] of [['L', E], ['R', K]]) { const ua = mid(`arm${side}`, p.want?.arm?.[side] ?? 0) * R, el = mid(`elbow${side}`, p.want?.elbow?.[side] ?? 15) * R, e = [sh[0] + L.upper * Math.sin(ua), sh[1] - L.upper * Math.cos(ua)], fa = ua + el, w = [e[0] + L.fore * Math.sin(fa), e[1] - L.fore * Math.cos(fa)]; ln(sh, e, c); ln(e, w, c); }
}
const CW = 210, CH = 136;
// a pose's cell: the reference's figure from its numbers, the rig's pose, and the two laid over each other (the
// reference's lines in the lightest tone over the rig, hung from its pelvis)
export function cellOf(p, body, res) {
  const s = screen(CW, CH); s.fill(HT); const gy = CH - 10, z = 3.6; s.rect(0, gy + 1, CW, 9, M);
  refFigure(s, p, body, 30, gy, z);
  draw(s, res.P, LOOK, { x: 98, y: gy, z, yaw: 0, body });
  draw(s, res.P, LOOK, { x: 170, y: gy, z, yaw: 0, body }); const at = draw(s, res.P, LOOK, { x: 170, y: gy, z, yaw: 0, body, dry: true }).pelvis;
  refFigure(s, p, body, 0, gy, z, { hipAt: at, tone: W, th: 1 });
  const lab = p.name.toUpperCase(); s.rect(0, 0, lab.length * 4 + 3, 7, K); s.text(lab, 2, 1, W);
  s.rect(CW - 23, 0, 23, 7, res.pass ? W : K); s.text(res.pass ? 'PASS' : 'FAIL', CW - 21, 1, res.pass ? K : W);
  s.text('REF', 24, 9, K); s.text('RIG', 92, 9, K); s.text('BOTH', 162, 9, K);
  return s;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), md = process.argv.includes('--md');
  const [out = 'rig-poses.png', build = 'globall'] = args, body = bodyOf(build), cells = [], rows = [];
  for (const p of POSES) {
    const r = judge(p, body); cells.push(cellOf(p, body, r));
    const fmt = (l) => `${l.k} ${l.v.toFixed(1)}${l.lo != null ? ` [${l.lo.toFixed(0)}, ${l.hi.toFixed(0)}]` : ''}${l.ok ? '' : ' ✗'}`;
    rows.push(`${r.pass ? 'PASS' : 'FAIL'}  ${p.name} (${p.src}): ${r.lines.map(fmt).join(', ')}; ${r.feet.map((f) => `${f.k}${f.ok ? '' : ` ✗ (${f.v.toFixed(2)})`}`).join(', ')}${r.bal ? `; weight ${r.bal.v.toFixed(2)} in [${r.bal.lo.toFixed(2)}, ${r.bal.hi.toFixed(2)}]${r.bal.ok ? '' : ' ✗'}` : ''}${r.held.length ? `; past range: ${r.held.map((h) => `${h.joint}.${h.what} ${h.value.toFixed(0)}`).join(', ')}` : ''}`);
  }
  const cols = 3; while (cells.length % cols) { const s = screen(CW, CH); s.fill(M); cells.push(s); }
  const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv;
  sheet(cells, out, cols, 4);
  console.log(md ? rows.map((r) => `- ${r}`).join('\n') : rows.join('\n'));
}
