// Weight (docs/ANIMATION.md, "Weight in every pose", 9 December). The owner's direction: weight is in every pose, so
// more frames will not put it there; it must be exaggerated, the whole body in it. An athletic position is the whole
// body loaded (knees and hips deep, the chest out over the knees, the arms up and ready, the heels light), never a
// straight-legged stand. Weight shifts and is uneven in a block or a tackle: never one rigid height or direction. A
// man's weight shows in how he moves: a big man sits lower, wider and heavier, lands harder and settles longer; a
// light one is springier. And a body that hits the grass does not freeze in its pose: it squashes, rebounds and
// settles, the loose parts (the arms, the legs, the head) following through past it.
//
// weighted(P, w, body) takes a pose on the sport rig (body.js: joints in degrees) as it is about to be drawn and puts
// the weight into it, from what the play is doing to the man at that moment:
//   w.m     his heft, 0 (a kicker, a corner) … 1 (a nose tackle): heftOf
//   w.ath   how athletic his stance should be, 0 … 1 (in a live play, not running flat out: ready)
//   w.acc   [forward, to his right] his acceleration, yards a second a second (leaning into a start, sitting back on a
//           stop, into a turn)
//   w.push  in contact: { f (−1 losing ground … 1 driving), ph (his own rhythm, seconds), n (who: no two alike) }
//   w.land  on the grass: { t (seconds since he hit it), v (how fast he came down, yards a second) }
//   w.run   true when the pose is a run's (its feet are held on the ground by the run: only the body above the hips moves)
// The legs of a pose that stands where its own lowest point puts it are reworked and it is set down again; a run's legs
// are its own (each foot on its print), so only its trunk, head and arms carry the weight.
import { held, fk, armTo } from './body.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const add = (P, j, k, v) => { if (!P[j] || typeof P[j] !== 'object') return; P[j] = { ...P[j], [k]: (P[j][k] ?? 0) + v }; };
const both = (P, j, k, v) => { add(P, `${j}L`, k, v); add(P, `${j}R`, k, v); };
const stretch = (P, k, v) => { P.stretch = { ...(P.stretch || {}), [k]: (P.stretch?.[k] ?? 1) * v }; };
// a damped spring's offset t seconds after a jolt: the follow-through past a pose and back, settling (tau: how long it
// takes to settle, f: its swings a second)
const spring = (t, tau, f) => Math.exp(-t / tau) * Math.cos(2 * Math.PI * f * t);

// how heavy a man is, 0 … 1: his position's build (a lineman 300 lb and more, a corner 190, a kicker less) and his
// strength within it
const BASE = { C: 0.95, LG: 0.95, RG: 0.95, LT: 0.92, RT: 0.92, OL: 0.92, NT: 1, DT: 0.95, DE: 0.75, TE: 0.62, FB: 0.62, LS: 0.55, MLB: 0.55, OLB: 0.48, LB: 0.5, RB: 0.4, QB: 0.36, SS: 0.32, FS: 0.25, S: 0.28, WR: 0.2, CB: 0.15, K: 0.08, P: 0.1 };
export const heftOf = (p) => clamp((BASE[p?.pos] ?? 0.45) + 0.3 * ((p?.str ?? 0.5) - 0.5), 0, 1);

// the body's flesh by his heft (the bones are the same: a big man is thick, not tall): his trunk, his hips and thighs
// broader, his belly fuller, a light man leaner. Bodies kept by heft in tenths.
const BODIES = new Map();
const WIDE = ['hipW', 'waistW', 'waistR', 'ribW', 'ribR', 'chestW', 'chestR', 'glute', 'thighR', 'quad', 'vast', 'add', 'ham', 'calf', 'sol', 'kneeR', 'neckR', 'trap', 'lat', 'pec', 'delt', 'bicep', 'tricep', 'foreR', 'upperR'];
export function heftBody(body, m) {
  const k = Math.round(clamp(m, 0, 1) * 10), key = body; let byM = BODIES.get(key); if (!byM) BODIES.set(key, (byM = new Map()));
  let b = byM.get(k); if (b) return b;
  const u = k / 10, F = { ...body.F }, s = 0.84 + 0.46 * u, belly = 0.86 + 0.7 * u;
  for (const f of WIDE) if (typeof F[f] === 'number') F[f] *= s;
  for (const f of ['waistW', 'waistR']) if (typeof F[f] === 'number') F[f] *= belly / s * (0.7 + 0.3 * s);
  b = { ...body, F }; byM.set(k, b); return b;
}

// the weight put into a pose (see the head of this file). → a new pose
export function weighted(P, w = {}, body = null) {
  if (!P || !w) return P;
  const Q = { ...P, root: { ...P.root }, stretch: { ...(P.stretch || {}) } }, m = clamp(w.m ?? 0.5, 0, 1), legs = !w.run && !P.downs;
  // 1. ATHLETIC: the whole body loaded, exaggerated (deeper for a big man: he plays lower and wider)
  const ath = clamp(w.ath ?? 0, 0, 1);
  if (ath > 0) {
    const d = ath * (1 + 0.35 * m);
    if (legs) { both(Q, 'knee', 'flex', 40 * d); both(Q, 'hip', 'flex', 48 * d); both(Q, 'ankle', 'flex', 15 * d); both(Q, 'hip', 'abd', 5 * d * (0.6 + m)); add(Q, 'root', 'tilt', 20 * d); both(Q, 'toe', 'up', 10 * d); } // (the thigh's angle from upright is the hip's flex less the pelvis's tilt: hips back, the thighs down toward level)
    add(Q, 'chest', 'flex', 4 * d); add(Q, 'neck', 'flex', -14 * d); add(Q, 'head', 'flex', -8 * d); // (the chest over the knees, the head up)
    both(Q, 'shoulder', 'flex', 16 * d); both(Q, 'elbow', 'flex', 26 * d); both(Q, 'clav', 'prot', 6 * d); // (the hands up and ready)
  }
  // 2. LEANING ON WHAT MOVES HIM: into a start, back on a stop, into a turn; a big man leans further (more mass to move)
  const [af, as] = w.acc || [0, 0];
  if (af || as) {
    const k = 1 + 0.5 * m, fwd = clamp(af * 2 * k, -18, 24), side = clamp(as * 2.8 * k, -26, 26);
    add(Q, 'lumbar', 'flex', fwd * 0.45); add(Q, 'chest', 'flex', fwd * 0.55); add(Q, 'neck', 'flex', -fwd * 0.4); // (the head held level, eyes on where he goes)
    add(Q, 'lumbar', 'side', side * 0.5); add(Q, 'chest', 'side', side * 0.5); add(Q, 'neck', 'side', -side * 0.35);
    if (legs && af < 0) { both(Q, 'knee', 'flex', clamp(-af * 2.2 * k, 0, 22)); both(Q, 'hip', 'flex', clamp(-af * 1.6 * k, 0, 16)); } // (stopping: sat down into it)
    if (legs && Math.abs(as) > 0.5) { const o = as > 0 ? 'R' : 'L', i = as > 0 ? 'L' : 'R', a = clamp(Math.abs(as) * 2.4 * k, 0, 20); add(Q, `knee${o}`, 'flex', a); add(Q, `hip${o}`, 'flex', a * 0.6); add(Q, `hip${i}`, 'abd', a * 0.5); add(Q, 'root', 'roll', (as > 0 ? 1 : -1) * a * 0.3); } // (the outside leg loaded, the inside reaching)
  }
  // 3. IN CONTACT: never one height or one direction. Each man's own rhythm (two swells at his own rates), the weight
  // going foot to foot (one knee loaded, the other light, the hips rolling over), the hips rising and sinking; driving,
  // the chest down and through and the back leg long; losing ground, sat back, the knees deep, the chest up
  if (w.push) {
    const { f = 0, ph = 0, n = 0 } = w.push, r1 = 1.7 + 0.6 * ((n * 0.37) % 1), r2 = 0.9 + 0.5 * ((n * 0.61) % 1), sway = Math.sin(ph * r1 * 2 * Math.PI + n), bob = Math.sin(ph * r2 * 2 * Math.PI + n * 1.9), k = 1 + 0.4 * m;
    add(Q, 'chest', 'flex', (6 * f + 3 * bob) * k); add(Q, 'lumbar', 'flex', 4 * f * k); add(Q, 'lumbar', 'side', 7 * sway * k); add(Q, 'chest', 'twist', 8 * sway);
    if (legs) {
      add(Q, 'root', 'roll', 6 * sway * k); add(Q, 'kneeL', 'flex', (10 * sway + 8 * bob - 8 * f + 10) * k); add(Q, 'kneeR', 'flex', (-10 * sway + 8 * bob - 8 * f + 10) * k);
      add(Q, 'hipL', 'flex', (6 * sway + 5 * bob) * k); add(Q, 'hipR', 'flex', (-6 * sway + 5 * bob) * k); both(Q, 'hip', 'abd', 4 * k);
      if (f > 0) { const back = sway > 0 ? 'R' : 'L'; add(Q, `hip${back}`, 'flex', -12 * f); add(Q, `knee${back}`, 'flex', -10 * f); add(Q, 'root', 'tilt', 8 * f); } // (driving: the back leg long behind him)
      else if (f < 0) { add(Q, 'root', 'tilt', 6 * f); both(Q, 'ankle', 'flex', -6 * f); } // (giving ground: sat back on his heels)
    }
    // the hands ON him (AN-30): both palms into the other man's chest a little apart, the elbows bent and in (his
    // reach the gap between them, d yards), each hand working on its own beat; never two arms held out at nothing
    if (w.push.d != null && body) { const U = body.L ? 23.5 / 1.85 : 12.7, J = fk(Q, body).joints, n2 = J.notch, gap = clamp(w.push.d * 0.9144 - 0.3, 0.12, 0.62) * U;
      for (const sd2 of ['L', 'R']) { const sg = sd2 === 'R' ? 1 : -1, beat = Math.sin(ph * 3.1 + n * 0.7 + (sg > 0 ? 0 : 1.9));
        Object.assign(Q, armTo(Q, body, sd2, [n2[0] + gap + 0.05 * U * beat, n2[1] - (0.14 + 0.04 * beat) * U, n2[2] + sg * 0.17 * U], [-0.4, -1, sg * 0.7])); } }
  }
  // 4. DOWN ON THE GRASS: the hit squashes him (the trunk and the hips compressed, the chest folded), he rebounds a
  // touch, and settles; the arms, the legs and the head carry on past where they land and swing back (follow-through
  // and overlap, each a beat later than the trunk). A big man comes down harder and settles slower; a light man rebounds
  // more. Over about half a second, then the pose as it lies.
  if (w.land && w.land.t >= 0 && w.land.t < 0.9) {
    const t = w.land.t, v = clamp(w.land.v ?? 4, 1, 10), A = (0.4 + 0.06 * v) * (0.8 + 0.4 * m), tau = 0.1 + 0.08 * m, f = 3.2 - 1.0 * m;
    const sq = A * Math.exp(-t / (tau * 0.6)) * (t < 0.05 ? t / 0.05 : 1); // (the squash, the moment he hits)
    stretch(Q, 'lumbar', 1 - 0.3 * sq); stretch(Q, 'chest', 1 - 0.18 * sq); add(Q, 'lumbar', 'flex', 16 * sq); add(Q, 'chest', 'flex', 10 * sq);
    const lag = (d) => A * spring(Math.max(0, t - d), tau * 1.6, f) * (t >= d ? 1 : 0); // (each part a beat later than the trunk)
    add(Q, 'neck', 'flex', 30 * lag(0.03)); add(Q, 'head', 'flex', 20 * lag(0.06)); // (the head snapped on past the hit, and back)
    both(Q, 'shoulder', 'flex', 48 * lag(0.05)); both(Q, 'elbow', 'flex', -36 * lag(0.08)); both(Q, 'shoulder', 'abd', 28 * lag(0.06)); // (the arms flung on and falling back)
    add(Q, 'hipL', 'flex', 26 * lag(0.07)); add(Q, 'hipR', 'flex', 20 * lag(0.1)); add(Q, 'kneeL', 'flex', 52 * lag(0.09)); add(Q, 'kneeR', 'flex', 44 * lag(0.13)); // (the legs whipped on over, the heels up, one after the other, and down)
    Q.lift = 2.2 * A * Math.max(0, Math.sin(Math.PI * clamp((t - 0.04) / (0.22 - 0.06 * m), 0, 1))) * (1 - m * 0.5); // (the rebound off the grass: set down on its lowest point first, then lifted by this)
  }
  // 5. HIS WEIGHT, ALWAYS: a big man's carriage heavier (the head forward of the chest, the arms held out off the belly)
  if (m > 0.6) { const h = (m - 0.6) / 0.4; both(Q, 'shoulder', 'abd', 8 * h); add(Q, 'neck', 'flex', 5 * h); }
  const lift = Q.lift ?? 0; delete Q.lift; const out = held(Q);
  if (!w.run && !P.downs) { out.root = { ...out.root }; delete out.root.y; out.lift = lift; } // (set down again on its lowest point (sited), then lifted off it by the rebound)
  return out;
}
