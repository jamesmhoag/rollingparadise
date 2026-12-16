// The animation's principles, checked frame by frame (docs/ANIMATION.md, "The principles, frame by frame"; the build
// menu's Animations viewer shows them, tests/animqa.mjs holds them). Every animation is sampled at the picture's own 24
// frames a second, its joints taken off each frame, and judged against the twelve principles of animation (Thomas and
// Johnston, The Illusion of Life, 1981) where a machine can judge them, and listed for the eye where it cannot:
//
//   1 squash and stretch      the body's length giving with the load and the drive (the bones are kept, the volume read)
//   2 anticipation            a large move set off by a smaller one the other way first
//   3 staging                 by eye (the cameras and the director stage it)
//   4 straight ahead / pose to pose   by eye (how a move is built: keys, or a run worked out straight ahead)
//   5 follow-through, overlap the hands and the head going on after the hips stop, each part on its own time
//   6 slow in and slow out    every start and stop eased: no joint starting or stopping dead
//   7 arcs                    the hands, feet and head travel on curves: no sharp corners in a path while moving fast
//   8 secondary action        something besides the main action moving (the head, a free hand) where the body is still
//   9 timing                  one frame rate (24), every frame its own (no held duplicates in a loop), no joint faster
//                             than a body can move it, no jitter (a joint shaking back and forth frame to frame)
//  10 exaggeration            by eye (the moves are pushed past life on purpose: docs/ANIMATION.md, EXAGGERATE)
//  11 solid drawing           bones one length, every joint inside a body's range
//  12 appeal                  by eye
//
// No DOM. joints(e, cast, t) → the figures' eleven points in pose units (a body about 19 tall) and metres a unit.
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from './pix.js';
import { bones, limits, SPEED, TURN, M_UNIT, minBlend, pathBlend } from './animcheck.js';
export { SPEED, TURN, minBlend, pathBlend };
import { pairJoints, PACK_Z } from './channels/packing.js';
import { rigOf as hoopRig } from './hooper.js';
import { miniPose } from './kbmini.js';
import { castJoints } from './animlib.js';

export const FPS = 24;
const NAMES = Object.keys(SPEED);
export const DUP = 0.005; // (units: a frame whose every joint moved less than this from the last is the last held: a duplicate)
export const JITTER = 0.04; // (units: a joint going back and forth by more than this, frame to frame to frame, is shaking)

// the figures' joints at a moment of an animation's cast: [{ p: eleven points, m: metres a unit }]
export function joints(e, cast, t) {
  if (e.family === 'fig') return castJoints(e, cast, t).map((p, k) => ({ p, m: M_UNIT, dir: cast[k].dir ?? 1 })); // (as drawn: the rig's mixing and the moving hold in them)
  if (e.family === 'pair') return pairJoints(cast[0].P, t).map((J, k) => ({ p: J.map(([x, y]) => [x / PACK_Z, y / PACK_Z]), m: M_UNIT, dir: cast[0].P.dir?.[k] ?? 1 }));
  if (e.family === 'mini') return cast.map(({ m }) => { const { Pz, lift } = miniPose(m); return { p: Pz.map(([x, y]) => [x, y - lift]), m: M_UNIT }; });
  if (e.family === 'hoop') return cast.map(({ B, m }) => { const sk = hoopRig(B, m.pose), up = m.up / B.unit, q = (v) => [v[0], -(v[1] + up)], L = sk.legs, A = sk.arms;
    const o = []; o[HEAD] = q(sk.head); o[NECK] = q(sk.chest); o[HIP] = q(sk.pelvis); o[EB] = q(A[0].elbow); o[HB] = q(A[0].wrist); o[EF] = q(A[1].elbow); o[HF] = q(A[1].wrist); o[KB] = q(L[0].knee); o[FB] = q(L[0].ankle); o[KF] = q(L[1].knee); o[FF] = q(L[1].ankle);
    return { p: o, m: (B.ft * 0.3048) / 25 }; });
  return null; // (the steeds: drawn from their own model, not eleven joints; judged by eye)
}

// an animation (or a transition: anything with at(t) over a total) sampled at 24, its joints frame by frame
export function sample(e, at = e.at, frames = e.frames) {
  const out = [];
  for (let i = 0; i < frames; i++) { const t = i / FPS, J = joints(e, at(t), t); if (!J) return null; out.push(J); }
  return out;
}

const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rel = (p, j) => (j === HIP ? p[j] : [p[j][0] - p[HIP][0], p[j][1] - p[HIP][1]]);
// the bend at the knees and elbows, degrees (0 straight)
const bend = (p, a, b, c) => { const u = [p[a][0] - p[b][0], p[a][1] - p[b][1]], v = [p[c][0] - p[b][0], p[c][1] - p[b][1]], n = Math.hypot(...u) * Math.hypot(...v); return n < 1e-6 ? 0 : 180 - (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / n))) * 180) / Math.PI; };
const BENDS = [['far knee', HIP, KB, FB], ['near knee', HIP, KF, FF], ['far elbow', NECK, EB, HB], ['near elbow', NECK, EF, HF]];

// The report: { frames, unique, dups: [frame …], fast: [{ frame, what, value, limit, msg }], turns, jitter, corners,
// principles: [{ n, name, status: 'pass' | 'fail' | 'seen' | 'none' | 'eye', msg }], flagged: Set of frames }
// o: { loop (the last frame runs into the first), keys (frames where one move hands to the next) }
export function judge(e, o = {}) {
  const S = sample(e, o.at, o.frames);
  const P = (n, name, status, msg) => ({ n, name, status, msg });
  if (!S) return { frames: o.frames ?? e.frames, unique: null, dups: [], fast: [], turns: [], jitter: [], corners: [], flagged: new Set(), principles: PRINCIPLES.map(([n, name]) => P(n, name, 'eye', 'Judged by eye (a beast is its own model, not eleven joints).')) };
  const N = S.length, nf = S[0].length, loop = o.loop ?? !!e.seamless, still = N === 1; // (a loop's last frame runs into its first only where it is one pass of a cycle; an idle plays on, it does not wrap)
  const fr = (f) => S[((f % N) + N) % N];
  // timing: held frames, speed, turning rate, jitter
  const dups = [], fast = [], turns = [], jitter = [], corners = [], flagged = new Set();
  const last = loop ? N : N - 1;
  for (let f = 1; f <= last && !still; f++) {
    const A = fr(f - 1), B = fr(f); let moved = 0;
    for (let k = 0; k < nf; k++) {
      const m = B[k].m;
      for (let j = 0; j < 11; j++) {
        const a = rel(A[k].p, j), b = rel(B[k].p, j), dist = d2(a, b); moved = Math.max(moved, d2(A[k].p[j], B[k].p[j]));
        const v = dist * m * FPS; if (v > SPEED[NAMES[j]]) fast.push({ frame: f % N, what: `${nf > 1 ? `#${k + 1} ` : ''}${NAMES[j]}`, value: +v.toFixed(1), limit: SPEED[NAMES[j]] });
      }
      for (const [name, a, b, c] of BENDS) { const w = Math.abs(bend(B[k].p, a, b, c) - bend(A[k].p, a, b, c)) * FPS; if (w > TURN) turns.push({ frame: f % N, what: `${nf > 1 ? `#${k + 1} ` : ''}${name}`, value: Math.round(w), limit: TURN }); }
    }
    if (moved < DUP) dups.push(f % N);
  }
  // jitter: a joint's frame-to-frame move reversing twice running (there, back, there), each step more than JITTER
  if (!still) for (let f = 1; f + 2 <= last; f++) for (let k = 0; k < nf; k++) for (let j = 0; j < 11; j++) {
    const s = [0, 1, 2].map((q) => { const a = rel(fr(f - 1 + q)[k].p, j), b = rel(fr(f + q)[k].p, j); return [b[0] - a[0], b[1] - a[1]]; });
    const big = s.every((v) => Math.hypot(...v) > JITTER), back = (u, v) => u[0] * v[0] + u[1] * v[1] < -0.6 * Math.hypot(...u) * Math.hypot(...v);
    if (big && back(s[0], s[1]) && back(s[1], s[2])) jitter.push({ frame: f, what: `${nf > 1 ? `#${k + 1} ` : ''}${NAMES[j]}` });
  }
  // arcs: the hands, feet and head turn no sharp corner while moving fast (a corner: the path turning more than 110°
  // in a frame with the joint moving at more than a third of its limit either side)
  if (!still) for (let f = 1; f + 1 <= last; f++) for (let k = 0; k < nf; k++) for (const j of [HEAD, HB, HF, FB, FF]) {
    const a = fr(f - 1)[k].p[j], b = fr(f)[k].p[j], c = fr(f + 1)[k].p[j], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], m = fr(f)[k].m, lim = SPEED[NAMES[j]] / 3 / (m * FPS);
    if (Math.hypot(...u) > lim && Math.hypot(...v) > lim) { const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)); if (cos < Math.cos((110 * Math.PI) / 180)) corners.push({ frame: f, what: `${nf > 1 ? `#${k + 1} ` : ''}${NAMES[j]}` }); }
  }
  // solid drawing: bones and the joints' ranges (the first figure; the 3D rigs keep their own bones, so their length
  // on the side view changes with the turn: only the ranges for them)
  const frames0 = S.map((J) => J[0].p), solid = [];
  // (each figure turned to face right, as the ranges are written; the knees, hips and neck, which side on read as they bend: an
  // elbow's bend in the picture is its arm turned in three dimensions as much as bent, and is held to its range by the rig itself)
  for (let k = 0; k < nf; k++) solid.push(...limits(S.map((J) => (J[k].dir < 0 ? J[k].p.map(([x, y]) => [-x, y]) : J[k].p))).filter((x) => !/elbow/.test(x.what)).map((x) => (nf > 1 ? { ...x, msg: `#${k + 1} ${x.msg}` } : x)));
  // squash and stretch: the trunk's length giving (more than 2%) and coming back
  const trunk = frames0.map((p) => d2(p[HIP], p[NECK])), tlo = Math.min(...trunk), thi = Math.max(...trunk), give = (thi - tlo) / Math.max(1e-6, (thi + tlo) / 2);
  // anticipation: before the biggest burst of the hips' speed, the hips (or the hands) moved the other way first
  const hipV = []; for (let f = 1; f < N; f++) hipV.push([frames0[f][HIP][0] - frames0[f - 1][HIP][0], frames0[f][HIP][1] - frames0[f - 1][HIP][1]]);
  let burst = -1, bv = 0; hipV.forEach((v, f) => { const s = Math.hypot(...v), was = f > 2 ? Math.hypot(...hipV[f - 3]) : s; if (s - was > bv) { bv = s - was; burst = f; } });
  let wound = false; if (burst > 2 && bv * M_UNIT * FPS > 0.6) { const dir = hipV[burst]; for (let f = Math.max(0, burst - 10); f < burst - 1; f++) if (hipV[f][0] * dir[0] + hipV[f][1] * dir[1] < -0.02) wound = true; }
  // follow-through and overlap: after the hips come to rest, the hands or head still moving for a frame or more
  let rest = -1; for (let f = 2; f < hipV.length; f++) if (Math.hypot(...hipV[f - 2]) * M_UNIT * FPS > 0.8 && Math.hypot(...hipV[f]) * M_UNIT * FPS < 0.15) { rest = f; break; }
  let follows = false; if (rest > 0) for (let f = rest; f < Math.min(N - 1, rest + 6); f++) for (const j of [HEAD, HB, HF]) if (d2(rel(frames0[f + 1], j), rel(frames0[f], j)) > 0.08) follows = true;
  // slow in and out: at the start and the end of a move (and every key handed over), no joint at speed from a stop
  const eased = (f0, f1) => { let worst = 0; for (let j = 0; j < 11; j++) { const a = d2(rel(frames0[f0], j), rel(frames0[f0 + 1], j)), b = f1 + 1 < N ? d2(rel(frames0[f1], j), rel(frames0[f1 + 1], j)) : a; worst = Math.max(worst, Math.abs(b - a)); } return worst; };
  const keyList = o.keys || (e.keys ? e.keys.map(([t]) => Math.round(t * FPS)) : []), keyJumps = keyList.filter((k) => k > 1 && k < N - 1).map((k) => ({ k, v: eased(k - 1, k) })).filter((x) => x.v * M_UNIT * FPS > 2.5);
  // secondary action: in a loop where the hips are all but still, the head or a hand moving on its own
  const hipsStill = hipV.every((v) => Math.hypot(...v) * M_UNIT * FPS < 0.4), sec2 = frames0.some((p, f) => f && [HEAD, HB, HF].some((j) => d2(rel(p, j), rel(frames0[f - 1], j)) > 0.02));
  for (const x of [...fast, ...turns, ...jitter, ...corners]) flagged.add(x.frame); for (const f of dups) flagged.add(f); for (const x of keyJumps) flagged.add(x.k);
  const unique = still ? 1 : N - dups.length;
  const ex = (list, k = 3) => list.slice(0, k).map((x) => `${x.what} at frame ${x.frame + 1}${x.value ? ` (${x.value}${x.limit === TURN ? '°/s' : ' m/s'}, a body: ${x.limit})` : ''}`).join('; ');
  const principles = [
    P(1, 'Squash and stretch', still ? 'none' : give > 0.02 ? 'seen' : 'none', still ? 'A still.' : give > 0.02 ? `The trunk gives ${Math.round(give * 100)}% with the load and drive.` : 'No give in the trunk through it.'),
    P(2, 'Anticipation', still || e.kind === 'loop' ? 'none' : burst < 0 || bv * M_UNIT * FPS <= 0.6 ? 'none' : wound ? 'seen' : 'fail', still || e.kind === 'loop' ? 'Not a move from rest.' : bv * M_UNIT * FPS <= 0.6 ? 'No burst to wind up for.' : wound ? `Wound up before the burst at frame ${burst + 2}.` : `The burst at frame ${burst + 2} has no move the other way before it.`),
    P(3, 'Staging', 'eye', 'By eye: what the camera shows and where (the director, the cameras).'),
    P(4, 'Straight ahead and pose to pose', 'eye', `By eye: ${e.kind === 'still' ? 'a key pose' : 'how it is built'} (${e.src || ''}).`),
    P(5, 'Follow-through and overlapping action', rest < 0 ? 'none' : follows ? 'seen' : 'fail', rest < 0 ? 'The hips never come to rest in it.' : follows ? `The hips stop at frame ${rest + 1}; the hands and head carry on after.` : `Everything stops with the hips at frame ${rest + 1}.`),
    P(6, 'Slow in and slow out', keyJumps.length ? 'fail' : keyList.length ? 'pass' : 'none', keyJumps.length ? `Starts or stops dead at frame ${keyJumps.map((x) => x.k + 1).join(', ')}.` : keyList.length ? `Eased through every key (${keyList.length}).` : 'No keys to ease through.'),
    P(7, 'Arcs', corners.length ? 'fail' : 'pass', corners.length ? `${corners.length} sharp corner${corners.length > 1 ? 's' : ''} at speed: ${ex(corners)}.` : 'The hands, feet and head travel on curves.'),
    P(8, 'Secondary action', !hipsStill || still ? 'none' : sec2 ? 'seen' : 'fail', still ? 'A still.' : !hipsStill ? 'The whole body is moving.' : sec2 ? 'Held still, the head and hands still live.' : 'Held still and nothing else moves.'),
    P(9, 'Timing', dups.length || fast.length || turns.length || jitter.length ? 'fail' : 'pass', [`${FPS} frames a second; ${unique} of ${N} frames their own`, dups.length ? `${dups.length} held (frame ${dups.slice(0, 8).map((f) => f + 1).join(', ')}${dups.length > 8 ? '…' : ''})` : '', fast.length ? `too fast: ${ex(fast)}` : '', turns.length ? `folds too fast: ${ex(turns)}` : '', jitter.length ? `jitter: ${ex(jitter)}` : ''].filter(Boolean).join('. ') + '.'),
    P(10, 'Exaggeration', 'eye', 'By eye: pushed past life to read at 160 × 120.'),
    P(11, 'Solid drawing', solid.length ? 'fail' : 'pass', solid.length ? solid.slice(0, 3).map((x) => x.msg).join('; ') : 'Every joint inside a body\'s range.'),
    P(12, 'Appeal', 'eye', 'By eye.'),
  ];
  return { frames: N, unique, dups, fast, turns, jitter, corners, keyJumps, flagged, principles };
}
export const PRINCIPLES = [[1, 'Squash and stretch'], [2, 'Anticipation'], [3, 'Staging'], [4, 'Straight ahead and pose to pose'], [5, 'Follow-through and overlapping action'], [6, 'Slow in and slow out'], [7, 'Arcs'], [8, 'Secondary action'], [9, 'Timing'], [10, 'Exaggeration'], [11, 'Solid drawing'], [12, 'Appeal']];
// (bones(): kept for the rig checks elsewhere; the eleven points of a 3D rig seen side on change length as it turns)
export { bones };


// how far over a body's limits the fastest joint goes between frames f0 and f1 (1: right at them; under 1 within them)
export function paceRatio(e, f0, f1) {
  let r = 0, prev = null;
  for (let f = Math.max(0, f0 - 1); f <= f1; f++) {
    const t = f / FPS, J = joints(e, e.at(t), t); if (!J) return 0;
    if (prev) for (let k = 0; k < Math.min(J.length, prev.length); k++) {
      for (let j = 0; j < 11; j++) { const a = rel(prev[k].p, j), b = rel(J[k].p, j); r = Math.max(r, (d2(a, b) * J[k].m * FPS) / SPEED[NAMES[j]]); }
      for (const [, x, y, z] of BENDS) r = Math.max(r, (Math.abs(bend(J[k].p, x, y, z) - bend(prev[k].p, x, y, z)) * FPS) / TURN);
    }
    prev = J;
  }
  return r;
}
