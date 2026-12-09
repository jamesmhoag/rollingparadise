// Grid Iron's own moves on the sport rig (docs/ANIMATION.md, "Grid Iron: the catalog"), as Kickball's are in
// kbmoves.js: poses written on the rig's joints (degrees), the hands put where they go by reaching (armTo), every pose
// set down on its lowest point, then handed to the field camera as the eleven points with the rig's own pose on them
// (toOld), so the TV's blends mix them on the rig.
//
// 1. STANDING ABOUT (61% of what is seen): a player between plays or on the sideline, as football players stand about
// (the catalog, item 1): the weight shifting from foot to foot, hands on the hips, bent over with the hands on the knees
// (more of it the more tired he is), a hand up to the chin strap, the gloves pulled tight, a clap, a word with the man
// beside him, a point at what comes next, arms folded (the sideline), the helmet in the hand (the sideline, bare). Each
// his own order and pace of them from a seed, never the same act twice running, one eased into the next over half a
// second (AN-7, AN-8). Officials and coaches have their own few (hands on the knees, arms behind the back, arms folded).
// 2. SITTING on the bench (14.6%): the thighs level, the feet flat, forearms on the knees or leaning back, the head
// down or up watching; shifting now and then.
import { pose, bodyOf, fk, armTo, held } from './body.js';
import { sited } from './bodyanim.js';
import { toOld } from './sportbody.js';
import { BUILDS } from './athlete.js';
import { hsh, smooth, mixOld, planOf, playPlan } from './idleplan.js';
import { mirrored, IDLE_SPECS } from './kbmoves.js';

const BODY = bodyOf('gridiron'), B = BUILDS.gridiron, M = BODY.L ? 23.5 / 1.85 : 12.7; // (body units a metre)
const sg = (s) => (s === 'R' ? 1 : -1);

// ---- the poses (degrees on the rig's joints; facing +x, z to his right) ----
const STAND = {
  onL: { root: { roll: 3 }, spine: { flex: 5, side: -3 }, look: { flex: -4, side: 2 }, hip: { L: { flex: 2, abd: 4 }, R: { flex: 14, abd: 9 } }, knee: { L: { flex: 5 }, R: { flex: 24 } }, ankle: { L: { flex: 2 }, R: { flex: 10 } }, shoulder: { flex: 4, abd: 12 }, elbow: { flex: 22 }, hand: 'relaxed' },
  square: { spine: { flex: 4 }, look: { flex: -3 }, hip: { flex: 6, abd: 8 }, knee: { flex: 10 }, ankle: { flex: 5 }, shoulder: { flex: 6, abd: 14 }, elbow: { flex: 25 }, hand: 'relaxed' },
  hips: { spine: { flex: -2 }, look: { flex: -6 }, hip: { flex: 3, abd: 8 }, knee: { flex: 6 }, ankle: { flex: 3 }, hand: 'fist' },
  knees: { root: { tilt: 36 }, spine: { flex: 24 }, look: { flex: 14 }, hip: { flex: 52, abd: 10 }, knee: { flex: 36 }, ankle: { flex: 15 }, hand: 'open' },
  strap: { spine: { flex: 3 }, look: { flex: 2 }, hip: { flex: 4, abd: 7 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { L: { flex: 6, abd: 12 } }, elbow: { L: { flex: 20 } }, hand: { L: 'relaxed', R: 'grip' } },
  gloveA: { spine: { flex: 10 }, look: { flex: 22 }, hip: { flex: 6, abd: 8 }, knee: { flex: 10 }, ankle: { flex: 5 }, hand: { L: 'open', R: 'grip' } },
  clapA: { spine: { flex: 2 }, look: { flex: -6 }, hip: { flex: 5, abd: 8 }, knee: { flex: 12 }, ankle: { flex: 6 }, hand: 'open' },
  point: { spine: { flex: 2, twist: -8 }, look: { flex: -4, twist: -20 }, hip: { flex: 4, abd: 8 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { L: { flex: 6, abd: 12 }, R: { flex: 92, abd: 30 } }, elbow: { L: { flex: 22 }, R: { flex: 6 } }, hand: { L: 'relaxed', R: 'point' } },
  fold: { spine: { flex: -2 }, look: { flex: -4 }, hip: { flex: 3, abd: 8 }, knee: { flex: 6 }, ankle: { flex: 3 }, hand: 'relaxed' },
  behind: { spine: { flex: -1 }, look: { flex: -4 }, hip: { flex: 3, abd: 9 }, knee: { flex: 6 }, ankle: { flex: 3 }, hand: 'relaxed' },
  helmet: { spine: { flex: 2 }, look: { flex: -4 }, hip: { flex: 4, abd: 8 }, knee: { flex: 8 }, ankle: { flex: 4 }, shoulder: { L: { flex: 6, abd: 12 } }, elbow: { L: { flex: 22 } }, hand: { L: 'relaxed', R: 'grip' } },
  // 3. the sideline's business. The band: the horn up to the mouth, the bell forward, marking time on the beat (a knee
  // up, then the other). The camera crew: the camera on the right shoulder, the eye to it, the left hand on the lens;
  // or down on one knee for the low shot. Cheering: claps (above), a fist pumped up, both arms up.
  hornA: { spine: { flex: -4 }, look: { flex: -6 }, hip: { L: { flex: 4, abd: 6 }, R: { flex: 34, abd: 6 } }, knee: { L: { flex: 6 }, R: { flex: 50 } }, ankle: { R: { flex: -14 } }, hand: 'grip' },
  cam: { spine: { flex: 6, twist: 6 }, look: { flex: 2 }, hip: { L: { flex: 18, abd: 8 }, R: { flex: 4, abd: 10 } }, knee: { L: { flex: 22 }, R: { flex: 12 } }, ankle: { L: { flex: 10 }, R: { flex: 6 } }, hand: { L: 'grip', R: 'grip' } },
  camLow: { root: { tilt: 8 }, spine: { flex: 10 }, look: { flex: 0 }, hip: { L: { flex: 86, abd: 8 }, R: { flex: -6, abd: 6 } }, knee: { L: { flex: 92 }, R: { flex: 96 } }, ankle: { L: { flex: 6 }, R: { flex: -30 } }, hand: { L: 'grip', R: 'grip' } },
  pump: { spine: { flex: -6 }, look: { flex: -16 }, hip: { flex: 5, abd: 8 }, knee: { flex: 14 }, ankle: { flex: 8 }, shoulder: { L: { flex: 10, abd: 14 }, R: { flex: 150, abd: 30 } }, elbow: { L: { flex: 30 }, R: { flex: 40 } }, hand: { L: 'fist', R: 'fist' } },
  pumpDown: { spine: { flex: 4 }, look: { flex: -4 }, hip: { flex: 8, abd: 8 }, knee: { flex: 20 }, ankle: { flex: 10 }, shoulder: { L: { flex: 10, abd: 14 }, R: { flex: 60, abd: 30 } }, elbow: { L: { flex: 30 }, R: { flex: 110 } }, hand: { L: 'fist', R: 'fist' } },
  armsUp: { spine: { flex: -8 }, look: { flex: -24 }, hip: { flex: 4, abd: 8 }, knee: { flex: 10 }, ankle: { flex: 6 }, shoulder: { flex: 168, abd: 22 }, elbow: { flex: 12 }, hand: 'spread' },
  // 4. THE STANCES (the catalog, item 4). Three-point: feet about shoulder width, the foot on the down hand's side back,
  // knees and waist bent until the thighs and the back are nearly level, the down hand an anchor (the offence's light,
  // the defence's leaning on it, the hips higher), the eyes up; four-point: both hands down. Two-point: upright, knees
  // and waist a little bent, weight off the heels (a receiver's outside foot back; a backer square and wide, the hands
  // up). A defensive back's: staggered, the chest and chin over the toes, the hands near the hips. The passer under the
  // centre (knees flexed, the hands under him) and in the gun (upright, the hands up for the ball).
  st3: { root: { tilt: 80 }, spine: { flex: 2 }, look: { flex: -76 }, hip: { L: { flex: 122, abd: 16 }, R: { flex: 104, abd: 12 } }, knee: { L: { flex: 112 }, R: { flex: 106 } }, ankle: { L: { flex: 30 }, R: { flex: 26 } }, toe: { R: { up: 34 } }, hand: { L: 'relaxed', R: 'spread' } },
  st3D: { root: { tilt: 84 }, spine: { flex: 0 }, look: { flex: -80 }, hip: { L: { flex: 112, abd: 16 }, R: { flex: 92, abd: 12 } }, knee: { L: { flex: 98 }, R: { flex: 86 } }, ankle: { L: { flex: 30 }, R: { flex: 22 } }, toe: { L: { up: 30 }, R: { up: 44 } }, hand: { L: 'fist', R: 'spread' } },
  st4: { root: { tilt: 86 }, spine: { flex: 0 }, look: { flex: -82 }, hip: { flex: 108, abd: 16 }, knee: { flex: 96 }, ankle: { flex: 26 }, toe: { up: 40 }, hand: 'spread' },
  st2WR: { root: { tilt: 26 }, spine: { flex: 14 }, look: { flex: -32 }, hip: { L: { flex: 42, abd: 6 }, R: { flex: -6, abd: 6 } }, knee: { L: { flex: 48 }, R: { flex: 26 } }, ankle: { L: { flex: 20 }, R: { flex: 10 } }, toe: { R: { up: 28 } }, shoulder: { L: { flex: 28, abd: 10 }, R: { flex: -10, abd: 10 } }, elbow: { flex: 70 }, hand: 'open' },
  st2LB: { root: { tilt: 30 }, spine: { flex: 16 }, look: { flex: -38 }, hip: { flex: 46, abd: 18 }, knee: { flex: 54 }, ankle: { flex: 24 }, toe: { up: 16 }, shoulder: { flex: 34, abd: 18 }, elbow: { flex: 84 }, hand: 'open' },
  stDB: { root: { tilt: 24 }, spine: { flex: 12 }, look: { flex: -30 }, hip: { L: { flex: 40, abd: 8 }, R: { flex: 10, abd: 8 } }, knee: { L: { flex: 44 }, R: { flex: 32 } }, ankle: { L: { flex: 22 }, R: { flex: 14 } }, toe: { up: 22 }, shoulder: { flex: 10, abd: 14 }, elbow: { flex: 60 }, hand: 'open' },
  under: { root: { tilt: 22 }, spine: { flex: 14 }, look: { flex: -30 }, hip: { flex: 32, abd: 14 }, knee: { flex: 42 }, ankle: { flex: 18 }, hand: 'open' },
  gun: { root: { tilt: 10 }, spine: { flex: 8 }, look: { flex: -12 }, hip: { flex: 16, abd: 12 }, knee: { flex: 24 }, ankle: { flex: 12 }, hand: 'spread' },
  // sitting on the bench: the thighs level, the shins down to the grass, the feet flat; forward on the knees, or back
  sitFwd: { root: { tilt: 18 }, spine: { flex: 22 }, look: { flex: -14 }, hip: { flex: 92, abd: 12 }, knee: { flex: 92 }, ankle: { flex: 2 }, hand: 'relaxed' },
  sitBack: { root: { tilt: -6 }, spine: { flex: -4 }, look: { flex: 2 }, hip: { L: { flex: 84, abd: 14 }, R: { flex: 70, abd: 10 } }, knee: { L: { flex: 92 }, R: { flex: 64 } }, ankle: { L: { flex: 2 }, R: { flex: -10 } }, shoulder: { flex: -12, abd: 18 }, elbow: { flex: 30 }, hand: 'relaxed' },
  sitDown: { root: { tilt: 22 }, spine: { flex: 30 }, look: { flex: 26 }, hip: { flex: 94, abd: 14 }, knee: { flex: 94 }, ankle: { flex: 2 }, hand: 'relaxed' },
};
// (the other side of a pose, and the poses that differ only in where the hands go)
STAND.onR = mirrored(STAND.onL); STAND.talkA = IDLE_SPECS.talkA; STAND.talkB = IDLE_SPECS.talkB; // (a word with the man beside him: as a fielder's)
 STAND.hornB = mirrored(STAND.hornA); STAND.gloveB = STAND.gloveA; STAND.clapB = STAND.clapA;
// the hands where they go, against the pose's own body
const REACH = {
  hips: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', -0.02, 0.08, sg(s) * 0.21), [-0.3, 0, sg(s)]), Q),
  knees: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, `knee${s}`, 0.03, 0.07, sg(s) * 0.02), [0, 0, sg(s)]), Q),
  strap: (Q, J) => armTo(Q, BODY, 'R', at(J, 'head', 0.06, -0.12, 0.05), [0.2, -1, 0.8]),
  gloveA: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'pelvis', 0.28, 0.2, 0.02), [0, -0.6, -1]), BODY, 'R', at(J, 'pelvis', 0.28, 0.22, 0.06), [0, -0.6, 1]),
  gloveB: (Q, J) => armTo(armTo(Q, BODY, 'L', at(J, 'pelvis', 0.28, 0.2, 0.02), [0, -0.6, -1]), BODY, 'R', at(J, 'pelvis', 0.3, 0.24, 0.16), [0, -0.6, 1]),
  clapA: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.3, -0.12, sg(s) * 0.13), [0, -1, sg(s)]), Q),
  clapB: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.32, -0.12, sg(s) * 0.02), [0, -1, sg(s)]), Q),
  fold: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.2, -0.2, -sg(s) * 0.13), [0, -0.4, sg(s)]), Q),
  behind: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', -0.2, 0.06, sg(s) * 0.04), [-0.2, -0.3, sg(s)]), Q),
  helmet: (Q, J) => armTo(Q, BODY, 'R', at(J, 'pelvis', 0.02, 0.0, 0.3), [-0.2, -0.3, 1]),
  hornA: (Q, J) => horn(Q, J), hornB: (Q, J) => horn(Q, J),
  cam: (Q, J) => camera(Q, J), camLow: (Q, J) => camera(Q, J),
  st3: (Q, J) => armTo(armTo(Q, BODY, 'R', ground(J, 'shoulderR', 0.08, 0.02), [0.2, 0.6, 1]), BODY, 'L', at(J, 'kneeL', 0.05, 0.08, 0.02), [0, 0.2, -1]),
  st3D: (Q, J) => armTo(armTo(Q, BODY, 'R', ground(J, 'shoulderR', 0.2, 0.0), [0.2, 0.6, 1]), BODY, 'L', at(J, 'kneeL', 0.18, 0.12, 0.04), [0, 0.4, -1]),
  st4: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, ground(J, `shoulder${s}`, 0.12, 0.02 * sg(s)), [0.2, 0.6, sg(s)]), Q),
  under: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', 0.42, -0.1, sg(s) * 0.03), [0, -0.5, sg(s)]), Q),
  gun: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'notch', 0.3, -0.16, sg(s) * 0.09), [0, -1, sg(s)]), Q),
  stDB: (Q, J) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, 'pelvis', 0.14, 0.12, sg(s) * 0.22), [0, -0.5, sg(s)]), Q),
  sitFwd: (Q, J) => onKnees(Q, J, 0.06, 0.05, 0.04), sitDown: (Q, J) => onKnees(Q, J, 0.12, -0.02, 0.08),
};
// (the forearms on the knees, sat)
const onKnees = (Q, J, dx, dy, dz) => ['L', 'R'].reduce((P, s) => armTo(P, BODY, s, at(J, `knee${s}`, dx, dy, -sg(s) * dz), [0, -0.3, sg(s)]), Q);
// (a camera on the right shoulder, the left hand forward on the lens)
const camera = (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', 0.02, -0.02, 0.17), [0, -1, 1]), BODY, 'L', at(J, 'head', 0.3, -0.06, 0.12), [0, -1, -1]);
// (a horn: both hands up in front of the mouth, the right on the valves a little ahead of the left)
const horn = (Q, J) => armTo(armTo(Q, BODY, 'R', at(J, 'head', 0.3, -0.08, 0.04), [0, -1, 1]), BODY, 'L', at(J, 'head', 0.22, -0.1, -0.04), [0, -1, -1]);
// (a point on the grass under a joint, d metres on ahead of it and to the side)
const ground = (J, j, fwd, side) => [J[j][0] + fwd * M, 0.03 * M, J[j][2] + side * M];
const at = (J, j, ...d) => J[j].map((v, i) => v + d[i] * M); // (a point d metres off a joint)
const RIGS = new Map(), OLDS = new Map();
// a pose by name on the rig, the hands placed; a sitting one set down on its seat (the bench's height) rather than its
// lowest point, the feet flat on the grass
export function gridPose(name) {
  let Q = RIGS.get(name); if (Q) return Q;
  Q = sited(pose(STAND[name]), BODY);
  if (REACH[name]) Q = REACH[name](Q, fk(Q, BODY).joints);
  Q = held(Q); RIGS.set(name, Q); return Q;
}
// as the field camera takes poses: the eleven points with the rig's own on them
export const gridOld = (name) => { let o = OLDS.get(name); if (!o) { o = toOld(gridPose(name), BODY, B); OLDS.set(name, o); } return o; };
const G = gridOld;

// ---- standing about: the acts, by who he is ----
// (each [act, weight]; tired: hands on the knees and on the hips the more, late in a game)
const ACTS = {
  player: [['sway', 4], ['hips', 2], ['knees', 1], ['strap', 1.2], ['glove', 1.2], ['clap', 1], ['talk', 1.5], ['point', 0.8]],
  side: [['sway', 4], ['hips', 1.5], ['fold', 2], ['clap', 1.2], ['talk', 2], ['helmet', 1.5], ['point', 0.6]],
  staff: [['sway', 4], ['fold', 2.5], ['behind', 2], ['hips', 1], ['talk', 1.5], ['point', 0.5]],
  ref: [['sway', 3], ['behind', 2], ['knees', 1.2], ['hips', 1], ['fold', 0.6]],
  bench: [['sitFwd', 3], ['sitBack', 2], ['sitDown', 1.2]],
};
// one act at τ seconds into it (k: his own pace, 0.85 … 1.15); every one breathes (a small sway under it, AN-8)
function actAt(act, tau, k, seed) {
  const sway = 0.5 + 0.5 * Math.sin(tau * 0.8 * k + seed * 2.1), base = mixOld(G('onL'), G('onR'), smooth(sway));
  if (act === 'sway') return base;
  if (act === 'clap') { const c = tau < 1.8 ? 0.5 - 0.5 * Math.cos(tau * Math.PI * 2 * 2.2 * k) : 0; return mixOld(G('clapA'), G('clapB'), c); }
  if (act === 'glove') return mixOld(G('gloveA'), G('gloveB'), smooth(0.5 + 0.5 * Math.sin(tau * 4.2 * k)));
  if (act === 'talk') return mixOld(G('talkA'), G('talkB'), smooth(0.5 + 0.5 * Math.sin(tau * 3.1 * k + seed)));
  if (act === 'knees') return mixOld(G('knees'), G('square'), 0.06 + 0.06 * Math.sin(tau * 1.6 * k)); // (breathing hard, bent over)
  if (act === 'sitFwd' || act === 'sitBack' || act === 'sitDown') return mixOld(G(act), G(act === 'sitBack' ? 'sitFwd' : 'sitBack'), 0.04 + 0.04 * Math.sin(tau * 0.7 * k));
  return mixOld(G(act), base, 0.1 + 0.08 * Math.sin(tau * 0.8 * k)); // (hips, strap, point, fold, behind, helmet: held, the weight still shifting a little under it)
}
// a man standing about at sec → { pose, act }: his act, eased into from the last over half a second.
// who: 'player' (on the field between plays), 'side' (a player on the sideline), 'staff' (a coach, a trainer),
// 'ref' (an official), 'bench' (sat on the bench); tired: 0 … 1 (late in the game, a long drive)
export function standAt(sec, seed, who = 'player', tired = 0) {
  const w = ACTS[who] ? who : 'player', tr = Math.round(Math.max(0, Math.min(1, tired)) * 4) / 4, acts = ACTS[w].map(([a, x]) => [a, a === 'knees' || a === 'hips' ? x * (1 + 3 * tr) : x]);
  const S = planOf(`gi:${w}:${seed}:${tr}`, seed, acts, w === 'bench' ? { n: 16, dur0: 4, durV: 5 } : { n: 16, dur0: 2.2, durV: 2.8 });
  return playPlan(S, sec, seed, (act, tau, k) => actAt(act, tau, k, seed), w === 'bench' ? 0.9 : 0.5);
}
export const STAND_ACTS = ACTS;

// ---- 3. the sideline's business ----
// the band: marking time on the beat (two beats a second, each his own phase near the others'), the horn up
export function bandAt(sec, seed) { const ph = sec * 2 + hsh(seed) * 0.15, u = 0.5 - 0.5 * Math.cos(ph * Math.PI); return mixOld(G('hornA'), G('hornB'), smooth(u)); }
// the camera crew: the camera on the shoulder, tracking (a step's weight shift as the play goes), or down on a knee
export function crewAt(sec, seed) { const low = hsh(seed * 3.7) < 0.4; return low ? G('camLow') : mixOld(G('cam'), G('onL'), 0.08 + 0.06 * Math.sin(sec * 0.7 + seed)); }
// cheering: claps on the beat, a fist pumped, both arms up, one after another by his seed
export function cheerAt(sec, seed) {
  const k = 0.9 + 0.2 * hsh(seed * 1.3), t = sec * k + hsh(seed) * 9, slot = Math.floor(t / 2.4), tau = t - slot * 2.4, act = ['clap', 'pump', 'clap', 'arms'][Math.floor(hsh(seed * 7 + slot) * 4)];
  const now = act === 'clap' ? mixOld(G('clapA'), G('clapB'), 0.5 - 0.5 * Math.cos(tau * Math.PI * 2 * 2.2)) : act === 'pump' ? mixOld(G('pumpDown'), G('pump'), smooth(0.5 - 0.5 * Math.cos(tau * Math.PI * 2 * 1.4))) : mixOld(G('armsUp'), G('square'), 0.1 + 0.1 * Math.sin(tau * 5));
  return tau < 0.35 ? mixOld(G('square'), now, smooth(tau / 0.35)) : now;
}
