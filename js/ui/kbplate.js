// The plate's people on one clock (docs/ANIMATION.md, "Kickball: the plate on one clock"). The roller, the kicker and
// the catcher each go through an at-bat as ONE move on the sport rig, from the kicker stepping in to the last roll: the
// roll camera, the call after it and the close-ups between are only cameras on it, so nobody is ever put back into a
// stance at a cut, and nobody stands as a drawing. Between rolls each has a routine of their own (AN-0: never one pose,
// never two): the roller takes the ball back, walks back to the top of the strip, rubs it up, looks in for the call,
// nods or shakes it off, checks a runner who might go, sets, and rolls; the kicker watches it in, steps out, gathers
// and steps back in, rocking into the stance; the catcher sets a target, takes the roll in both hands, comes up and
// throws it back, and goes back down.
//
// plateOf(beats, i, sd) → the at-bat that beat i is in: { roller(T), rollerHand(T), kicker(T), catcher(T),
// catcherHand(T), release: [T…], ... } with T broadcast seconds; null where the beat is not part of one.
import { pose, bodyOf } from './body.js';
import { move } from './moves.js';
import { sited } from './bodyanim.js';
import { toOld } from './sportbody.js';
import { BUILDS } from './athlete.js';
import { rollPoses, kickPoses, mirrored, KICK_AT } from './kbmoves.js';
import * as KB from '../sport/kickball.js';
import { past } from '../sport/kbplay.js';

const M = 23 / 1.8; // (body units a metre)
const lerp = (a, b, t) => a + (b - a) * t;
const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const APPROACH = [1.1, 0.9, 0.72];
// how quick an approach is: the roll's speed; quicker again (a slide step) to hold a runner who might go
export const approachOf = (e, quick) => (APPROACH[e.speed] ?? 1) * (quick ? 0.72 : 1);

// ---- the roller's own poses for the routine (written for the right hand; mirrored for the left) ----
// (the ball in the rolling hand by the hip, walking or stood; the other arm loose)
const CARRY = { spine: { flex: 6 }, look: { flex: -4 }, shoulder: { L: { flex: 6, abd: 10 }, R: { flex: 2, abd: 16, rot: 8 } }, elbow: { L: { flex: 22 }, R: { flex: 30 } }, fore: { R: { pron: -50 } }, hand: { L: 'relaxed', R: 'grip' }, hip: { flex: 8 }, knee: { flex: 10 } };
// (rubbing it up: both hands on it at the belt, turning it; A and B and C the hands at three points round it)
const RUB = [
  { spine: { flex: 14, twist: 4 }, look: { flex: -22 }, shoulder: { L: { flex: 26, abd: 8, rot: 46 }, R: { flex: 22, abd: 10, rot: 38 } }, elbow: { L: { flex: 96 }, R: { flex: 84 } }, fore: { L: { pron: 30 }, R: { pron: -30 } }, hand: { L: 'open', R: 'grip' }, hip: { flex: 14 }, knee: { flex: 14 } },
  { spine: { flex: 16, twist: -3 }, look: { flex: -26, twist: 3 }, shoulder: { L: { flex: 30, abd: 6, rot: 40 }, R: { flex: 26, abd: 6, rot: 44 } }, elbow: { L: { flex: 84 }, R: { flex: 96 } }, fore: { L: { pron: -10 }, R: { pron: 20 } }, hand: { L: 'open', R: 'open' }, hip: { flex: 16 }, knee: { flex: 16 } },
  { spine: { flex: 15, twist: 1 }, look: { flex: -24, twist: -2 }, shoulder: { L: { flex: 24, abd: 10, rot: 42 }, R: { flex: 28, abd: 8, rot: 40 } }, elbow: { L: { flex: 90 }, R: { flex: 88 } }, fore: { L: { pron: 10 }, R: { pron: -10 } }, hand: { L: 'open', R: 'grip' }, hip: { flex: 15 }, knee: { flex: 15 } },
];
// (in for the call: leant forward over the front of the strip, the free hand on the knee, the ball held behind the hip
// out of the kicker's sight, the head up at the catcher)
const LOOKIN = { spine: { flex: 30 }, look: { flex: -30 }, shoulder: { L: { flex: 48, abd: 8 }, R: { flex: -24, abd: 12, rot: 20 } }, elbow: { L: { flex: 14 }, R: { flex: 40 } }, fore: { R: { pron: -70 } }, hand: { L: 'open', R: 'grip' }, hip: { flex: 34 }, knee: { flex: 26 }, ankle: { flex: 10 } };
const nodded = (P, f) => ({ ...P, look: { ...P.look, flex: P.look.flex + f } }), shaken = (P, f) => ({ ...P, look: { ...P.look, twist: f } });
// (a look over at a runner: the head and the shoulders round to the base, the ball still hidden; side: −1 first, +1 third)
const checked = (P, side, f = 1) => ({ ...P, spine: { ...P.spine, twist: (P.spine.twist ?? 0) + 14 * side * f }, look: { ...P.look, flex: -14, twist: 52 * side * f } });
// (the return taken: both hands up at the chest to meet it, the fingers spread; then pulled in)
const TAKE = { spine: { flex: 8 }, look: { flex: -10 }, shoulder: { L: { flex: 62, abd: -6, rot: 10 }, R: { flex: 64, abd: -6, rot: 10 } }, elbow: { L: { flex: 56 }, R: { flex: 58 } }, fore: { pron: 20 }, wrist: { flex: -20 }, hand: { L: 'spread', R: 'spread' }, hip: { flex: 14 }, knee: { flex: 16 } };
const GOT = { spine: { flex: 12 }, look: { flex: -12 }, shoulder: { L: { flex: 32, abd: 4, rot: 40 }, R: { flex: 30, abd: 6, rot: 38 } }, elbow: { L: { flex: 96 }, R: { flex: 92 } }, fore: { pron: 10 }, hand: { L: 'open', R: 'grip' }, hip: { flex: 18 }, knee: { flex: 20 } };
// (fielding ready after the follow-through: square, low, both hands out in front)
const READY = [
  { spine: { flex: 26 }, look: { flex: -24 }, shoulder: { L: { flex: 34, abd: 16 }, R: { flex: 32, abd: 16 } }, elbow: { L: { flex: 38 }, R: { flex: 40 } }, hand: { L: 'open', R: 'open' }, hip: { flex: 42 }, knee: { flex: 40 }, ankle: { flex: 14 } },
  { spine: { flex: 22, side: 2 }, look: { flex: -20, twist: 4 }, shoulder: { L: { flex: 30, abd: 18 }, R: { flex: 34, abd: 14 } }, elbow: { L: { flex: 44 }, R: { flex: 36 } }, hand: { L: 'open', R: 'open' }, hip: { L: { flex: 40 }, R: { flex: 36 } }, knee: { L: { flex: 42 }, R: { flex: 34 } }, ankle: { flex: 12 } },
  { spine: { flex: 24, side: -2 }, look: { flex: -22, twist: -3 }, shoulder: { L: { flex: 36, abd: 14 }, R: { flex: 30, abd: 18 } }, elbow: { L: { flex: 34 }, R: { flex: 42 } }, hand: { L: 'open', R: 'open' }, hip: { L: { flex: 36 }, R: { flex: 42 } }, knee: { L: { flex: 34 }, R: { flex: 42 } }, ankle: { flex: 13 } },
];
// (fidgets, by the roller's manner: a roll of the shoulders, the hand wiped down the hip, the ball flipped up in the hand)
const SHRUG = { spine: { flex: 4 }, look: { flex: 4 }, clav: { L: { elev: 14 }, R: { elev: 14 } }, shoulder: { L: { flex: 8, abd: 14 }, R: { flex: 6, abd: 18, rot: 8 } }, elbow: { L: { flex: 20 }, R: { flex: 30 } }, hand: { L: 'relaxed', R: 'grip' }, hip: { flex: 6 }, knee: { flex: 8 } };
const WIPE = { spine: { flex: 10, side: 4 }, look: { flex: -6, twist: -10 }, shoulder: { L: { flex: -6, abd: 6 }, R: { flex: 10, abd: 16 } }, elbow: { L: { flex: 10 }, R: { flex: 34 } }, hand: { L: 'open', R: 'grip' }, hip: { flex: 10 }, knee: { flex: 12 } };
const FLIP = { spine: { flex: 6 }, look: { flex: -18 }, shoulder: { L: { flex: 8, abd: 10 }, R: { flex: 46, abd: 10, rot: 10 } }, elbow: { L: { flex: 22 }, R: { flex: 80 } }, fore: { R: { pron: -80 } }, hand: { L: 'relaxed', R: 'open' }, hip: { flex: 10 }, knee: { flex: 12 } };

// a roller's routine, theirs every time but never the same twice: how much they walk about, how long they rub it, how
// often they shake one off, whether they fidget, how long they hold the set (from their name and number)
// a routine's keys and root in time order, none at the same moment; each foot's prints not overlapping
function tidy(keys, root, prints) {
  for (const L of [keys, root]) { L.sort((x, y) => x[0] - y[0]); for (let i = 1; i < L.length; i++) if (L[i][0] <= L[i - 1][0]) L[i][0] = L[i - 1][0] + 0.01; }
  for (const f of Object.keys(prints)) prints[f] = prints[f].filter((q, i, a) => i === 0 || q[0] > a[i - 1][1] - 1e-6);
}
export function rollerStyle(p) {
  const h = (n) => hsh((p.num ?? 0) * 13 + (p.name?.length ?? 0) * 7 + n);
  const kind = h(1) < 0.35 ? 'methodical' : h(1) < 0.7 ? 'quick' : 'restless'; // (restless: something different each time)
  return { kind, rub: lerp(0.35, 0.8, h(2)), shake: lerp(0.08, 0.35, h(3)), turn: kind !== 'quick', fidget: kind === 'restless' ? 0.75 : kind === 'methodical' ? 0.25 : 0.1, hold: lerp(0.18, 0.5, h(4)) };
}

// Builds the roller's at-bat. plan: { t0: when it starts, x0: how far up the strip they are then, z0, hand: 'R' | 'L',
// style, pitches: [{ tK: the return taken (or null: they have it), tR: the release, A: the approach, k, del, check: −1 | 1 |
// 0 (a runner to look at, first or third), quick, after: 'play' | 'call' }], t1: when it ends }
export function rollerMove(plan, build = BUILDS.kickball) {
  const body = bodyOf('kickball'), hand = plan.hand, sp = (s) => pose(hand === 'R' ? s : mirrored(s)), sg = hand === 'R' ? 1 : -1, st = plan.style;
  const keys = [], root = [], prints = { L: [], R: [] }, holds = [];
  const key = (t, spec, yaw = 0) => { const q = sp(spec); if (yaw) q.root = { ...(q.root || {}), yaw: yaw * sg }; keys.push([t, q]); };
  const rootAt = (t, x, z = 0) => root.push([t, x, z * sg + zc]);
  let zc = plan.z0 ?? 0; // (across the strip, body units: where they set up for this roll's line)
  const foot = (s, land, x, z, yaw) => { const S = hand === 'R' ? s : s === 'L' ? 'R' : 'L', ps = prints[S]; if (ps.length) ps[ps.length - 1][1] = Math.min(ps[ps.length - 1][1], land - 0.22); ps.push([land, 99, x, z * sg + zc, false, yaw == null ? undefined : yaw * sg]); };
  const hold = (t, h) => holds.push([t, h]); // ('R', 'L' in their own terms, 'both', null: where the ball is)
  // (stood at x: the feet either side, the left (front, for the right hand) a touch ahead)
  let x = plan.x0 ?? 0, t = plan.t0;
  foot('L', t - 9, x + 0.3, -1.5); foot('R', t - 9, x, 1.5); rootAt(t, x + 0.15); key(t, CARRY); hold(t, plan.has === false ? null : 'R');
  // (waiting on the kicker: the ball tossed hand to hand, a look round the bases, the shoulders loosened)
  if (plan.pitches[0] && plan.pitches[0].tR - plan.pitches[0].A - t > 2.4) { const lead = plan.pitches[0].tR - plan.pitches[0].A - 1.8; for (let q = 0, tt = t + 0.35; tt < lead; q++, tt += 0.4) { key(tt, [FLIP, SHRUG, { ...CARRY, look: { flex: -4, twist: q % 2 ? 30 : -30 } }, WIPE][q % 4]); if (q % 4 === 0) { hold(tt + 0.08, null); hold(tt + 0.3, 'R'); } } t = lead; }
  // (walking from x to x2 between t and t2: steps of a walk, turned to face back down it (yaw 180) if far and the time
  // allows, else backing up; landing at x2 stood square)
  const walk = (t0, t2, x2, turn) => {
    const d = x2 - x, n = Math.max(2, Math.round(Math.abs(d) / (0.62 * M))), dt = (t2 - t0) / (n + (turn ? 1.2 : 0.4)), y = turn ? 180 : 0;
    let tt = t0; if (turn) { key(t0 + 0.32, { ...CARRY, look: { flex: 0 } }, 180); tt += 0.32; }
    for (let i = 1; i <= n; i++) { const s = (i % 2) ? 'R' : 'L', xi = x + (d * i) / n; tt += dt; foot(s, tt, xi + (s === 'L' ? 0.3 : 0), s === 'L' ? -1.2 : 1.2, y); rootAt(tt - dt * 0.5, x + (d * (i - 0.5)) / n); }
    // (the last two placed square at x2, turned back up the strip)
    if (turn) key(tt + 0.05, { ...CARRY, look: { flex: -6 } }, 180);
    const tq = tt + (turn ? 0.34 : 0.18); foot('L', tq, x2 + 0.3, -1.5, 0); foot('R', tq + 0.12, x2, 1.5, 0); if (turn) key(tq, { ...CARRY, spine: { flex: 8 }, look: { flex: -8 } }, 90); key(tq + 0.12, CARRY); rootAt(tq + 0.12, x2 + 0.15);
    x = x2; return tq + 0.12;
  };
  plan.pitches.forEach((p, j) => {
    const r = (n) => hsh(j * 31 + (plan.seed ?? 0) * 7 + n), P = rollPoses(p.k, p.del);
    // ---- the return taken, if it is coming to them ----
    if (p.tK != null && p.tK > t + 0.2) {
      key(Math.max(t + 0.1, p.tK - 0.6), READY[j % 3]); key(p.tK - 0.24, TAKE); key(p.tK, { ...TAKE, shoulder: { L: { flex: 54, abd: -4, rot: 14 }, R: { flex: 56, abd: -4, rot: 14 } }, elbow: { L: { flex: 70 }, R: { flex: 72 } } }); hold(p.tK, 'both'); key(p.tK + 0.22, GOT);
      t = p.tK + 0.22;
    } else if (j === 0) { hold(t, 'R'); }
    // ---- the routine, from t to the set, as much of it as there is time for ----
    const tSet = p.tR - p.A - (p.quick ? 0.12 : st.hold), room = tSet - t;
    // (back to the top of the strip: turned and walked, or backed up a couple of steps)
    if (Math.abs(x) > 0.6 * M) { const wt = Math.min(room * 0.45, 0.55 * Math.ceil(Math.abs(x) / (0.62 * M)) + 0.7), turn = st.turn && wt > 1.5 && room > 2.4; if (wt > 0.5) { hold(t, 'R'); t = walk(t + 0.05, t + wt, 0, turn); } else { key(t + 0.2, CARRY); rootAt(t + 0.2, x + 0.15); } }
    const left = () => tSet - t;
    // (over to where this one is let go from, across the strip: a shuffle of the feet)
    if (p.z != null && Math.abs(p.z - zc) > 0.3 && left() > 0.7) { const z2 = p.z, lead = z2 > zc ? 'R' : 'L'; rootAt(t, x + 0.15); zc = z2; foot(lead, t + 0.25, x + (lead === 'L' ? 0.3 : 0), lead === 'L' ? -1.5 : 1.5); foot(lead === 'L' ? 'R' : 'L', t + 0.45, x + (lead === 'L' ? 0 : 0.3), lead === 'L' ? 1.5 : -1.5); rootAt(t + 0.45, x + 0.15); t += 0.45; } else if (p.z != null) zc = p.z;
    // (a fidget: a restless one nearly every time, something different)
    if (left() > 1.6 && r(1) < st.fidget) { const f = [SHRUG, WIPE, FLIP][Math.floor(r(2) * 3)]; key(t + 0.25, f); if (f === FLIP) { key(t + 0.45, { ...FLIP, shoulder: { ...FLIP.shoulder, R: { flex: 60, abd: 10, rot: 10 } }, elbow: { ...FLIP.elbow, R: { flex: 96 } } }); hold(t + 0.35, null); hold(t + 0.5, 'R'); } key(t + 0.6, CARRY); t += 0.6; }
    // (rubbing it up)
    const rub = Math.min(st.rub * (0.75 + 0.5 * r(3)), Math.max(0, left() - 1.0));
    if (rub > 0.25) { hold(t + 0.15, 'both'); const n = Math.max(2, Math.round(rub / 0.18)); for (let i = 0; i <= n; i++) key(t + 0.15 + (rub * i) / n, RUB[(i + j) % 3]); t += 0.15 + rub; hold(t + 0.1, 'R'); }
    // (in for the call: lean in, a nod; now and then one shaken off first, a second look)
    if (left() > 0.55) {
      const tl = t + Math.min(0.3, left() * 0.25); key(tl, LOOKIN); hold(tl, 'R'); let tn = tl + Math.min(0.35, left() * 0.25);
      if (r(4) < st.shake && left() > 1.3) { key(tn, shaken(LOOKIN, 9)); key(tn + 0.12, shaken(LOOKIN, -9)); key(tn + 0.24, shaken(LOOKIN, 6)); key(tn + 0.36, LOOKIN); tn += 0.5; }
      key(tn, nodded(LOOKIN, 8)); key(tn + 0.14, nodded(LOOKIN, -4)); key(tn + 0.26, LOOKIN); t = tn + 0.26;
    }
    // (a runner who might go: looked at over the shoulder, held a moment, once or twice; then quick to the plate)
    if (p.check && left() > 0.5) { const n = left() > 1.3 && r(5) < 0.5 ? 2 : 1; for (let i = 0; i < n; i++) { key(t + 0.18, checked(P.set, p.check)); key(t + 0.42, checked(P.set, p.check, 1.05)); key(t + 0.6, P.set); t += 0.6; } }
    // ---- the set: both hands on it at the belt, still a moment, the weight into the front foot ----
    hold(Math.min(t + 0.1, tSet), 'both'); key(Math.max(t + 0.12, tSet), P.set); key(Math.max(t + 0.2, tSet + (p.quick ? 0.06 : st.hold * 0.6)), { ...P.set, spine: { flex: P.set.spine.flex + 3 }, knee: { flex: 36 }, hip: { flex: 37 } });
    // ---- the approach and the roll (the steps by the approach's length, as rollFrom has it), in time to tR ----
    const A = p.A, w = p.tR, STRIDE_T = lerp(0.24, 0.14, p.k), THRU = lerp(0.34, 0.22, p.k);
    const n = Math.max(2, Math.round((A - STRIDE_T) / 0.3)), dt = (A - STRIDE_T) / n, land = Array.from({ length: n }, (_, i) => w - STRIDE_T - (n - 1 - i) * dt);
    const stepLen = lerp(0.55, 0.72, p.k) * M, stride = lerp(0.72, 0.92, p.k) * M, xs = []; for (let i = 0; i < n; i++) xs.push(x + (i === n - 1 ? (xs[i - 1] ?? x) - x + stride : (i + 1) * stepLen));
    for (let i = 0; i < n; i++) { const s = (n - 1 - i) % 2 === 0 ? 'L' : 'R'; foot(s, land[i], xs[i], s === 'L' ? -0.8 - 0.4 * (i < n - 1) : 1.1, 0); }
    const rel = sited(sp(P.rel), body); rel.root = { ...rel.root, y: rel.root.y - lerp(p.del === 0 ? 0.1 : 0.05, p.del === 0 ? 0.06 : 0.03, p.k) * M };
    const xLast = xs[n - 1], xBack = n > 1 ? xs[n - 2] : x;
    key(w - A - 0.05, P.set); key(w - A * 0.75, P.push); key(w - A * 0.5, P.drop); key(w - STRIDE_T - dt * 0.15, P.top); key(w - STRIDE_T * 0.5, P.down); keys.push([w, rel]); key(w + THRU, P.thru); key(w + THRU + 0.48, P.after);
    rootAt(w - A, x + 0.15); land.slice(0, -1).forEach((tl, i) => rootAt(tl, (xs[i] + (i ? xs[i - 1] : x)) / 2)); rootAt(w - STRIDE_T, xBack + stride * 0.35); rootAt(w, xBack + stride * 0.55); rootAt(w + THRU, xBack + stride * 0.7);
    hold(w - A * 0.55, 'R'); hold(w, null);
    // (the back foot up behind and through to beside the front one; down into fielding ready)
    foot('R', w + 0.62, xLast + 1.6, 1.4, 0); rootAt(w + THRU + 0.48, xLast + 0.6); x = xLast + 0.6;
    const tEnd = (plan.pitches[j + 1]?.tK ?? plan.t1) - 0.6, tr = w + THRU + 0.48;
    // (ready, the weight moving, never a still: three shapes in turn, each held a different time)
    for (let q = 0, tt = tr + 0.3; tt < tEnd; q++, tt += 0.34 + 0.2 * r(10 + q)) key(tt, READY[(q + j) % 3]);
    t = Math.max(tr, tEnd);
  });
  tidy(keys, root, prints);
  const mv = move({ body, keys, root, prints, lift: 1.4 });
  holds.sort((a, b) => a[0] - b[0]);
  const handAt = (T) => { let h = holds[0]?.[1] ?? null; for (const [tt, v] of holds) { if (tt > T) break; h = v; } return h === 'R' || h === 'L' ? (hand === 'R' ? h : h === 'R' ? 'L' : 'R') : h; };
  return { at: (T) => toOld(mv(T), body, build), hand: handAt };
}

// ---- the at-bat from the broadcast's beats ----
const DEL_MOVE = [0, 1, 2, 0, 0, 0, 0];
const ATBATS = new WeakMap();
const sameAB = (a, b) => a?.e && b?.e && a.e.kt === b.e.kt && a.e.who === b.e.who && a.e.slot === b.e.slot && a.e.inn === b.e.inn;
const PLATE_KINDS = new Set(['up', 'roll', 'call', 'foulball']);
// the beats of the at-bat beat i is in: [first, last] indices
function spanOf(B, i) { if (!PLATE_KINDS.has(B[i]?.kind) || !B[i].e) return null; let a = i, z = i; while (a > 0 && PLATE_KINDS.has(B[a - 1].kind) && sameAB(B[a - 1], B[i])) a--; while (z < B.length - 1 && PLATE_KINDS.has(B[z + 1].kind) && sameAB(B[z + 1], B[i])) z++; return [a, z]; }
// the runner a roller keeps an eye on: on first or third (second is behind them), whose speed and power make a steal a
// threat (their running PAST); and so whether to quicken to the plate (the sim's 'hold' approach does the same)
function threatOf(e, sd, kt) { let best = null; for (const [b, side] of [[0, -1], [2, 1], [1, -1]]) { const id = e.on?.[b]; if (id == null || id < 0) continue; const p = KB.playerOf(sd.ix[kt], id), rp = past(p, 'running'), th = rp.spd + 0.35 * rp.pow; if (!best || th > best.th) best = { th, side, base: b + 1 }; } return best; }
export function plateOf(B, i, sd, o = {}) {
  const sp = spanOf(B, i); if (!sp) return null; let cache = ATBATS.get(B); if (!cache) ATBATS.set(B, (cache = new Map()));
  const key = sp[0]; if (cache.has(key)) return cache.get(key);
  const first = B[sp[0]], e0 = first.e, kt = e0.kt, rp = KB.playerOf(sd.ix[1 - kt], e0.rl ?? first.rl ?? 0), hand = rp.foot === 'L' ? 'L' : 'R';
  const rolls = []; for (let j = sp[0]; j <= sp[1]; j++) if (B[j].kind === 'roll') rolls.push(j);
  const pitches = rolls.map((j, n) => { const b = B[j], e = b.e, th = threatOf(e, sd, kt), quick = !!th && (e.app === 'hold' || th.th > 0.72), A = Math.min(approachOf(e, quick), b.wind - 0.2);
    // (the return taken before it: from the catcher, after the last call; a new ball from the umpire, after a foul)
    const prev = B[j - 1], tK = n === 0 ? null : b.newBall ? b.t + 0.82 : prev?.kind === 'call' ? prev.t + 1.45 : null;
    return { tK, tR: b.t + b.wind, A, k: Math.min(2, e.speed + (KB.DELIVERIES[e.del] === 'change' ? 1 : 0)) / 2, del: DEL_MOVE[e.del], check: th ? th.side : 0, quick, z: o.zOf ? o.zOf(e) : 0, play: e.res === 'play' }; });
  const t0 = B[sp[0] - 1]?.kind === 'kickerup' ? B[sp[0] - 1].t : first.t, t1 = B[sp[1]].t + B[sp[1]].dur + 1; // (from the umpire's call for the kicker, after a change of sides)
  const roller = rollerMove({ t0, t1, hand, x0: 0, z0: pitches[0]?.z ?? 0, style: rollerStyle(rp), seed: (e0.inn ?? 0) * 17 + (e0.slot ?? 0), pitches, has: true });
  const out = { span: sp, t0, t1, pitches, roller, rollerHand: hand };
  cache.set(key, out); return out;
}

// ---- the kicker between kicks (AN-0) ----
// In the kick's own frame (kbmoves.js kickFrom: facing the roller along +x, the stance 35° round toward the ball's spot,
// written for the right foot and mirrored for the left). From where the last kick (or take, or the walk in) left them to
// the stance the next kick starts from: back to the box at a walk if the kick carried them on, a moment out of it
// (hands on the hips, a look down to the coach at third, a practice swing of the leg, a kick at the dirt: by their
// manner, never the same twice running), stepped back in, and the stance's weight never still (three shapes in turn,
// a bounce on the toes as the roller sets, sinking into the load as the approach starts).
const KD = 35, KTH = (KD * Math.PI) / 180, KU = [Math.cos(KTH), Math.sin(KTH)], KN = [-KU[1], KU[0]];
const KS0 = [KICK_AT[0] - 1.25 * M * KU[0], KICK_AT[1] - 1.25 * M * KU[1]], kAlong = (d, side) => [KS0[0] + KU[0] * d + KN[0] * side, KS0[1] + KU[1] * d + KN[1] * side];
// (stood about out of the box: upright, hands on the hips; the head down the line to third; a practice swing, back and through)
const K_OUT = { spine: { flex: 4 }, look: { flex: -4, twist: 8 }, hip: { flex: 6 }, knee: { flex: 8 }, shoulder: { L: { flex: -10, abd: 30, rot: -30 }, R: { flex: -10, abd: 30, rot: -30 } }, elbow: { flex: 100 }, hand: 'relaxed' };
const K_COACH = { spine: { flex: 2, twist: 14 }, look: { flex: -2, twist: 50 }, hip: { flex: 6 }, knee: { flex: 10 }, shoulder: { L: { flex: -10, abd: 30, rot: -30 }, R: { flex: 4, abd: 12 } }, elbow: { L: { flex: 100 }, R: { flex: 30 } }, hand: 'relaxed' };
const K_BACK = { spine: { flex: 10, side: -8 }, look: { flex: -6 }, hip: { L: { flex: 20 }, R: { flex: -30 } }, knee: { L: { flex: 22 }, R: { flex: 60 } }, shoulder: { L: { flex: 26, abd: 40 }, R: { flex: -20, abd: 20 } }, elbow: { flex: 30 }, hand: 'relaxed' };
const K_THRU = { spine: { flex: 4, side: -4, twist: -10 }, look: { flex: -10 }, hip: { L: { flex: 18 }, R: { flex: 60 } }, knee: { L: { flex: 20 }, R: { flex: 20 } }, shoulder: { L: { flex: 40, abd: 30 }, R: { flex: -30, abd: 26 } }, elbow: { flex: 30 }, hand: 'relaxed' };
const K_DIRT = { spine: { flex: 22 }, look: { flex: -30 }, hip: { L: { flex: 24 }, R: { flex: 10 } }, knee: { L: { flex: 28 }, R: { flex: 30 } }, ankle: { R: { flex: -20 } }, shoulder: { flex: 10, abd: 20 }, elbow: { flex: 40 }, hand: 'relaxed' };
// (watching one go after a kick: up on the toes, the head up and round after it)
const K_WATCH = { spine: { flex: -4, twist: 10 }, look: { flex: 22, twist: 24 }, hip: { flex: 6 }, knee: { flex: 10 }, shoulder: { flex: 20, abd: 24 }, elbow: { flex: 50 }, hand: 'relaxed' };
const K_WALK = { spine: { flex: 6 }, look: { flex: -6 }, hip: { flex: 8 }, knee: { flex: 10 }, shoulder: { flex: 4, abd: 10 }, elbow: { flex: 24 }, hand: 'relaxed' };
// (the stance's third shape, and the load: the hips sunk, the weight back on the support foot, the arms drawn in)
const setC = (P) => ({ ...P.set, spine: { flex: 18, side: -2, twist: 4 }, look: { flex: -16, side: 2 }, hip: { L: { flex: 30 }, R: { flex: 38 } }, knee: { L: { flex: 28 }, R: { flex: 38 } } });
const LOAD = { spine: { flex: 24, side: 4 }, look: { flex: -20 }, hip: { flex: 46 }, knee: { flex: 48 }, ankle: { flex: 16 }, shoulder: { L: { flex: 34, abd: 26 }, R: { flex: 18, abd: 24 } }, elbow: { L: { flex: 66 }, R: { flex: 60 } }, hand: 'relaxed' };
// o: { t0, t1 (the next kick's start, its stance), foot, from: 'walk' | 'take' | 'kick' | 'foul' | 'miss', at: [x, z] where the
// hips were left (kick frame, right-foot terms), feet: { K: [x, z], S: [x, z] } where the kicking and the support foot were,
// yaw: which way they faced (degrees, right-foot terms), seed, out: whether to step out of the box, gather: the approach's start }
export function kickerRoutine(o, build = BUILDS.kickball) {
  const body = bodyOf('kickball'), foot = o.foot, sg = foot === 'R' ? 1 : -1, sup = foot === 'R' ? 'L' : 'R', P = kickPoses('line');
  const sp = (s, yaw) => { const q = pose(foot === 'R' ? s : mirrored(s)); q.root = { ...(q.root || {}), yaw: yaw * sg }; return q; };
  const keys = [], root = [], prints = { [foot]: [], [sup]: [] }, r = (n) => hsh((o.seed ?? 0) * 13 + n);
  const key = (t, spec, yaw) => keys.push([t, sp(spec, yaw)]);
  const rootAt = (t, xz) => root.push([t, xz[0], xz[1] * sg]);
  const put = (f, land, xz, yaw) => { const ps = prints[f]; if (ps.length) ps[ps.length - 1][1] = Math.min(ps[ps.length - 1][1], land - 0.2); ps.push([land, 99, xz[0], xz[1] * sg, false, yaw * sg]); };
  const sK = kAlong(0, 0.15 * M), sS = kAlong(0, -0.15 * M), home = kAlong(0, 0), Y = -KD;
  let t = o.t0, yaw = o.yaw ?? Y;
  put(foot, t - 9, o.feet?.K ?? sK, yaw); put(sup, t - 9, o.feet?.S ?? sS, yaw); rootAt(t, o.at ?? home);
  const T1 = o.t1, set0 = T1 - 0.05;
  // (out of the follow-through, the kick's own end, or the take's: up and steadied)
  if (o.from === 'kick' || o.from === 'foul' || o.from === 'miss') { key(t, K_WALK, yaw); key(t + 0.25, o.from === 'miss' ? { ...K_DIRT, look: { flex: -6, twist: 10 } } : K_WATCH, yaw); key(t + 0.7, o.from === 'foul' ? { ...K_WATCH, look: { flex: 30, twist: 40 } } : K_OUT, yaw); t += 0.8; }
  else if (o.from === 'take') { key(t, P.set, yaw); key(t + 0.3, { ...P.set, look: { flex: -4, twist: -30 } }, yaw); t += 0.4; }
  else key(t, K_WALK, yaw);
  const room = set0 - t;
  // (walked back to the box from where the kick took them, turned to face it, a step or two at a time; or, out of a
  // take, a step back out of it and in again)
  const far = Math.hypot((o.at ?? home)[0] - home[0], (o.at ?? home)[1] - home[1]);
  const away = kAlong(-0.75 * M, -0.35 * M), stepOut = o.out !== false && room > 2.2;
  const go = (to, tA, tB, face) => { // (two or more steps from where they are to `to`, facing `face`)
    const n = Math.max(2, Math.round(Math.hypot(to[0] - (root.at(-1)[1]), to[1] - root.at(-1)[2] * sg) / (0.55 * M))), dt = (tB - tA) / n, from = [root.at(-1)[1], root.at(-1)[2] * sg];
    for (let i = 1; i <= n; i++) { const f = i % 2 ? sup : foot, u = i / n, at = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u], side = (f === foot ? 0.15 : -0.15) * M; put(f, tA + dt * i, [at[0] + KN[0] * side, at[1] + KN[1] * side], face); rootAt(tA + dt * (i - 0.5), [from[0] + (to[0] - from[0]) * (u - 0.5 / n), from[1] + (to[1] - from[1]) * (u - 0.5 / n)]); key(tA + dt * (i - 0.5), K_WALK, face); }
    rootAt(tB, to); return tB;
  };
  if (far > 0.4 * M && room > 1) { const tb = t + Math.min(room * 0.45, 0.45 + far / (1.2 * M)); key(t + 0.2, K_WALK, 160); t = go(stepOut ? away : home, t + 0.25, tb, 160); key(t + 0.05, K_OUT, stepOut ? 120 : Y); t += 0.2; }
  else if (stepOut) { key(t + 0.15, K_WALK, 120); t = go(away, t + 0.2, t + 0.95, 120); key(t + 0.05, K_OUT, 110); t += 0.15; }
  // (a moment out of the box, as long as there is: something of their own, never the same twice running)
  if (stepOut && set0 - t > 1.6) {
    const acts = [[K_COACH, K_OUT], [K_BACK, K_THRU, K_BACK, K_THRU], [K_DIRT, K_OUT], [K_OUT, K_COACH]], a = acts[Math.floor(r(1) * acts.length)], dt = Math.min(0.42, (set0 - t - 1.2) / a.length);
    // (a practice swing lifts the kicking foot off its print and swings it as the keys have it, then sets it down again)
    const swing = a.includes(K_THRU); if (swing) { const ps = prints[foot], lastP = ps[ps.length - 1]; lastP[1] = t + dt * 0.6; lastP[4] = true; ps.push([t + dt * a.length + 0.05, 99, lastP[2], lastP[3], false, lastP[5]]); }
    a.forEach((A, i) => key(t + dt * (i + 1), A, A === K_COACH ? 100 : 110)); t += dt * a.length + 0.1;
  }
  // (back into the box: the support foot first, then the kicking foot, turned into the stance)
  if (stepOut || far > 0.4 * M) { const tin = Math.max(t + 0.5, Math.min(set0 - 0.6, t + 0.9)), was = [root.at(-1)[1], root.at(-1)[2] * sg]; rootAt(t, was); key(t + 0.15, K_WALK, 40); put(sup, t + 0.45, sS, Y); rootAt(t + 0.45, [(was[0] + home[0]) / 2, (was[1] + home[1]) / 2]); put(foot, tin, sK, Y); rootAt(tin, home); key(tin, P.set, Y); t = tin; } // (the hips over the feet: held where they are until the first step goes, half way as it lands)
  // (the stance: never still. Three shapes, each held its own while, to the moment the kick's own move takes over; the
  // load as the roller comes)
  // (big enough to be seen from the roller's end: on the balls of the feet, sunk, the weight over one foot then the
  // other, the arms working)
  const ST = [{ ...P.set, hip: { flex: 26 }, knee: { flex: 22 } }, { ...P.setB, spine: { flex: 30, side: 8 }, hip: { L: { flex: 52 }, R: { flex: 40 } }, knee: { L: { flex: 56 }, R: { flex: 40 } }, shoulder: { L: { flex: 40, abd: 30 }, R: { flex: 10, abd: 30 } } }, { ...setC(P), spine: { flex: 16, side: -8, twist: 10 }, shoulder: { L: { flex: 6, abd: 34 }, R: { flex: 44, abd: 24 } }, elbow: { L: { flex: 30 }, R: { flex: 80 } } }];
  for (let q = 0; t < set0 - 0.35; q++) { t += 0.32 + 0.28 * r(10 + q); if (t >= set0 - 0.35) break; key(t, ST[q % 3], Y); }
  key(Math.max(t + 0.1, set0 - 0.3), LOAD, Y); key(set0 + 0.05, P.set, Y); rootAt(set0, home);
  tidy(keys, root, prints);
  const mv = move({ body, keys, root, prints, lift: 1.1 });
  return (T) => toOld(mv(T), body, build);
}
// where a kick move leaves the hips and feet (its end, in the kick frame, right-foot terms): for the routine after it
export const KICK_END = { at: [KICK_AT[0] + 0.25 * M, KICK_AT[1] - 0.05 * M], K: [KICK_AT[0] + 0.42 * M, KICK_AT[1] - 0.06 * M], S: [KICK_AT[0] - 0.14 * M + 0.22 * M, KICK_AT[1] - 0.22 * M + 0.02 * M] };

// a stood pose of the kicker's on the rig (for the moments at the end of an at-bat: the head hung, hands on it)
const K_HEAD = { spine: { flex: 14 }, look: { flex: -30 }, hip: { flex: 10 }, knee: { flex: 12 }, shoulder: { flex: 120, abd: 40, rot: -10 }, elbow: { flex: 120 }, hand: 'open' };
const K_HANG = { spine: { flex: 20 }, look: { flex: -40 }, hip: { flex: 12 }, knee: { flex: 14 }, shoulder: { flex: 8, abd: 8 }, elbow: { flex: 20 }, hand: 'relaxed' };
const KPOSE = { out: K_OUT, coach: K_COACH, head: K_HEAD, hang: K_HANG, dirt: K_DIRT, walk: K_WALK, watch: K_WATCH };
export function kickerPose(name, foot, yaw = -KD) { const q = pose(foot === 'R' ? KPOSE[name] : mirrored(KPOSE[name])); q.root = { ...(q.root || {}), yaw: yaw * (foot === 'R' ? 1 : -1), x: KS0[0], z: KS0[1] * (foot === 'R' ? 1 : -1) }; const body = bodyOf('kickball'); return toOld(sited(q, body), body, BUILDS.kickball); }

// A take (AN-0, AN-6): the load as the roll comes, the start of the step (the kicking foot up and put down again a touch
// ahead), checked, the head round after it into the catcher's hands, and the weight back into the stance. tc: when the
// roll gets to them.
export function kickerTake(tc, foot, pace = 1, build = BUILDS.kickball) {
  const body = bodyOf('kickball'), P = kickPoses('line'), sg = foot === 'R' ? 1 : -1, sup = foot === 'R' ? 'L' : 'R', q = (t) => tc + t * pace;
  const sp = (s, yaw = -KD) => { const o = pose(foot === 'R' ? s : mirrored(s)); o.root = { ...(o.root || {}), yaw: yaw * sg }; return o; };
  const sK = kAlong(0, 0.15 * M), sS = kAlong(0, -0.15 * M), home = kAlong(0, 0), fwd = kAlong(0.12 * M, 0.15 * M);
  const look = (tw, fl = -6) => ({ ...P.set, spine: { flex: 12, twist: tw * 0.3 }, look: { flex: fl, twist: tw } });
  const keys = [[q(-0.62), sp(P.set)], [q(-0.42), sp(LOAD)], [q(-0.24), sp(P.step)], [q(-0.06), sp({ ...P.set, spine: { flex: 8 }, look: { flex: -4, twist: -16 } })], [q(0.14), sp(look(-48))], [q(0.45), sp(look(-60, -14))], [q(0.85), sp(look(-26))], [q(1.2), sp(P.set)]];
  const root = [[q(-0.62), home[0], home[1] * sg], [q(-0.42), home[0] - 0.08 * M, home[1] * sg], [q(-0.1), home[0] + 0.07 * M, home[1] * sg], [q(0.5), home[0] + 0.04 * M, home[1] * sg], [q(1.2), home[0], home[1] * sg]];
  const prints = { [foot]: [[q(-9), q(-0.32), sK[0], sK[1] * sg, false, -KD * sg], [q(-0.08), q(0.7), fwd[0], fwd[1] * sg, false, -KD * sg], [q(1.0), 99, sK[0], sK[1] * sg, false, -KD * sg]], [sup]: [[q(-9), 99, sS[0], sS[1] * sg, false, -KD * sg]] };
  const mv = move({ body, keys, root, prints, lift: 0.8 });
  return (T) => toOld(mv(T), body, build);
}
