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
  // (X: exaggeration by how big he is on the picture, w.x from the drawer: a man a dozen pixels tall has his wind-ups,
  // leans, settles and sways pushed further, so they read at that size as they do close up; 1 up close)
  const X = clamp(w.x ?? 1, 1, 1.8);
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
    const k = (1 + 0.5 * m) * X, fwd = clamp(af * 2 * k, -18 * X, 24 * X), side = clamp(as * 2.8 * k, -26 * X, 26 * X);
    add(Q, 'lumbar', 'flex', fwd * 0.45); add(Q, 'chest', 'flex', fwd * 0.55); add(Q, 'neck', 'flex', -fwd * 0.4); // (the head held level, eyes on where he goes)
    add(Q, 'lumbar', 'side', side * 0.5); add(Q, 'chest', 'side', side * 0.5); add(Q, 'neck', 'side', -side * 0.35);
    if (legs && af < 0) { both(Q, 'knee', 'flex', clamp(-af * 2.2 * k, 0, 22)); both(Q, 'hip', 'flex', clamp(-af * 1.6 * k, 0, 16)); } // (stopping: sat down into it)
    if (legs && Math.abs(as) > 0.5) { const o = as > 0 ? 'R' : 'L', i = as > 0 ? 'L' : 'R', a = clamp(Math.abs(as) * 2.4 * k, 0, 20); add(Q, `knee${o}`, 'flex', a); add(Q, `hip${o}`, 'flex', a * 0.6); add(Q, `hip${i}`, 'abd', a * 0.5); add(Q, 'root', 'roll', (as > 0 ? 1 : -1) * a * 0.3); } // (the outside leg loaded, the inside reaching)
  }
  // 2b. THE LEAN OF SPEED (exaggeration; 15 December, the owner: "runs have little to no lean"): running, the whole trunk
  // tipped into the run with the pace, a sprinter's well past life (about 26° at 9 m/s, on top of the run's own), the
  // head carried with it more than held level; and the trunk alive in the stride, curling over each landing and opening
  // out of each push (twice a stride, by the ground he has covered). A big man leans a touch less, and further when small.
  if (w.run && (w.v ?? 0) > 1.2) {
    const v = w.v, lean = clamp((v - 1.2) * 3.4, 0, 28) * (1 - 0.15 * m) * X, ph = ((w.dist ?? 0) * 0.9144) / Math.max(1.4, 0.36 * v + 0.9);
    add(Q, 'lumbar', 'flex', lean * 0.45); add(Q, 'chest', 'flex', lean * 0.55); add(Q, 'neck', 'flex', -lean * 0.3); add(Q, 'head', 'flex', -lean * 0.1);
    const curl = Math.cos(ph * 4 * Math.PI) * clamp(v / 9, 0.3, 1) * 3.5 * X; add(Q, 'lumbar', 'flex', curl); add(Q, 'chest', 'flex', curl * 0.6); add(Q, 'neck', 'flex', -curl * 0.5);
  }
  // 3. IN CONTACT: never one height or one direction. Each man's own rhythm (two swells at his own rates), the weight
  // going foot to foot (one knee loaded, the other light, the hips rolling over), the hips rising and sinking; driving,
  // the chest down and through and the back leg long; losing ground, sat back, the knees deep, the chest up
  if (w.push) {
    const { f = 0, ph = 0, n = 0 } = w.push, r1 = 1.7 + 0.6 * ((n * 0.37) % 1), r2 = 0.9 + 0.5 * ((n * 0.61) % 1), sway = Math.sin(ph * r1 * 2 * Math.PI + n), bob = Math.sin(ph * r2 * 2 * Math.PI + n * 1.9), k = (1 + 0.4 * m) * X;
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
        // (a wrap: the arms round him, the hands at his far hip and the small of his back, the elbows out round his
        // sides, the head across his chest; a block: both palms into his chest)
        const want = w.push.wrap ? [n2[0] + gap + 0.3 * U, n2[1] - (0.48 + 0.05 * beat) * U, n2[2] + sg * (0.1 + 0.04 * beat) * U] : [n2[0] + gap + 0.05 * U * beat, n2[1] - (0.14 + 0.04 * beat) * U, n2[2] + sg * 0.17 * U];
        Object.assign(Q, armTo(Q, body, sd2, want, w.push.wrap ? [0, 0.2, sg] : [-0.4, -1, sg * 0.7])); }
      if (w.push.wrap) { add(Q, 'neck', 'side', 14); add(Q, 'neck', 'flex', -8); add(Q, 'chest', 'flex', 8); } }
  }
  // 4. DOWN ON THE GRASS: the hit squashes him (the trunk and the hips compressed, the chest folded), he rebounds a
  // touch, and settles; the arms, the legs and the head carry on past where they land and swing back (follow-through
  // and overlap, each a beat later than the trunk). A big man comes down harder and settles slower; a light man rebounds
  // more. Over about half a second, then the pose as it lies.
  if (w.land && w.land.t >= 0 && w.land.t < 0.9) {
    const t = w.land.t, v = clamp(w.land.v ?? 4, 1, 10), A = (0.4 + 0.06 * v) * (0.8 + 0.4 * m) * X, tau = 0.1 + 0.08 * m, f = 3.2 - 1.0 * m;
    const sq = A * Math.exp(-t / (tau * 0.6)) * (t < 0.05 ? t / 0.05 : 1); // (the squash, the moment he hits)
    stretch(Q, 'lumbar', 1 - 0.3 * sq); stretch(Q, 'chest', 1 - 0.18 * sq); add(Q, 'lumbar', 'flex', 16 * sq); add(Q, 'chest', 'flex', 10 * sq);
    const lag = (d) => A * spring(Math.max(0, t - d), tau * 1.6, f) * (t >= d ? 1 : 0); // (each part a beat later than the trunk)
    add(Q, 'neck', 'flex', 30 * lag(0.03)); add(Q, 'head', 'flex', 20 * lag(0.06)); // (the head snapped on past the hit, and back)
    // (face down (the pelvis tipped past 45°, a dive or a body pitched forward): the arms come down onto the ground and the
    // legs lift behind; on the back or the side: the arms fling up and on, the thighs come up)
    const prone = (P.root?.tilt ?? 0) > 45 ? -1 : 1, kA = prone < 0 ? -0.5 : 1, kH = prone < 0 ? -0.6 : 1;
    both(Q, 'shoulder', 'flex', 48 * kA * lag(0.05)); both(Q, 'elbow', 'flex', (prone < 0 ? 20 : -36) * lag(0.08)); both(Q, 'shoulder', 'abd', 28 * lag(0.06)); // (the arms flung on and falling back)
    add(Q, 'hipL', 'flex', 26 * kH * lag(0.07)); add(Q, 'hipR', 'flex', 20 * kH * lag(0.1)); add(Q, 'kneeL', 'flex', 52 * lag(0.09)); add(Q, 'kneeR', 'flex', 44 * lag(0.13)); // (the legs whipped on over, the heels up, one after the other, and down)
    Q.lift = 2.2 * A * Math.max(0, Math.sin(Math.PI * clamp((t - 0.04) / (0.22 - 0.06 * m), 0, 1))) * (1 - m * 0.5); // (the rebound off the grass: set down on its lowest point first, then lifted by this)
  }
  // 6. ANTICIPATION (the animation before the animation; the play is already known, so each man winds up before his
  // action): w.ant = { k, u } where u runs 0 … 1 up to the moment of the action. Going (out of a set or a stance into a
  // run): the counter-movement, the hips dropping and the weight rocking back over the heels before the drive, the arms
  // back. Leaping or diving: the deep crouch, the arms thrown back. Hitting (about to meet a man): coiled, lower, the
  // arms cocked. Each loads to its deepest just before the action and is released into it (the stretch of the drive
  // comes from the follow-through, below). A big man's wind-up is deeper and longer.
  if (w.ant && w.ant.u > 0) {
    const u = clamp(w.ant.u, 0, 1), load = Math.sin(Math.PI * 0.5 * Math.min(1, u / 0.8)) * (u > 0.85 ? clamp((1 - u) / 0.15, 0, 1) : 1), d = load * (1 + 0.3 * m) * X, k = w.ant.k;
    const L = { go: [34, 40, 14, -10, -40, 30, 16], leap: [48, 58, 20, 8, -62, 12, 24], hit: [26, 34, 12, 12, -34, 56, 14] }[k] || [14, 16, 8, 4, -14, 14, 6]; // [knee, hip, ankle, chest, shoulder, elbow, pelvis tilt]
    if (legs) { both(Q, 'knee', 'flex', L[0] * d); both(Q, 'hip', 'flex', L[1] * d); both(Q, 'ankle', 'flex', L[2] * d); add(Q, 'root', 'tilt', L[6] * d); } // (the hips back as the knees go: loaded, not sat)
    add(Q, 'chest', 'flex', L[3] * d); add(Q, 'neck', 'flex', -L[3] * 0.6 * d); both(Q, 'shoulder', 'flex', L[4] * d); both(Q, 'elbow', 'flex', L[5] * d);
  }
  // 7. FOLLOW-THROUGH AND SETTLE (after the action): w.ft = { k, t } seconds since. Stopping out of a run: the body
  // carries on past the feet (the chest over, the knees squashed under it, the arms swinging on) and springs back.
  // Going: the drive stretches him (the push leg long, the trunk out over it). A hit: both squashed by it, the head
  // snapped after, then they settle. Any other change: a smaller settle past the new pose and back. Nothing arrives and
  // freezes.
  if (w.ft && w.ft.t >= 0 && w.ft.t < 0.7) {
    const t = w.ft.t, k = w.ft.k, tau = 0.11 + 0.08 * m, f = 2.6 - 0.8 * m, sp = (d2 = 0) => (t >= d2 ? spring(t - d2, tau, f) : 0), A = ({ stop: 1, hit: 1.1, go: 0.8, arrive: 0.45 }[k] ?? 0.4) * X;
    if (k === 'go') { const e2 = Math.exp(-t / 0.12); stretch(Q, 'lumbar', 1 + 0.06 * e2); add(Q, 'chest', 'flex', 10 * e2); if (legs) { stretch(Q, 'thighL', 1 + 0.03 * e2); stretch(Q, 'shinL', 1 + 0.03 * e2); } both(Q, 'shoulder', 'flex', -18 * sp(0.04)); }
    else {
      const sq = A * Math.exp(-t / (tau * 0.7));
      stretch(Q, 'lumbar', 1 - 0.16 * sq); add(Q, 'chest', 'flex', 22 * A * sp(0)); add(Q, 'neck', 'flex', 16 * A * sp(0.04)); add(Q, 'head', 'flex', 10 * A * sp(0.07));
      both(Q, 'shoulder', 'flex', 40 * A * sp(0.05)); both(Q, 'elbow', 'flex', 24 * A * sp(0.09));
      if (legs) { both(Q, 'knee', 'flex', 24 * sq); both(Q, 'hip', 'flex', 22 * sq); both(Q, 'ankle', 'flex', 10 * sq); add(Q, 'root', 'tilt', 8 * sq); }
    }
  }
  // 8. LYING IN A PILE: no two the same (rolled onto a side over the man under him, a knee drawn up, an arm across)
  if (w.lie != null) { const v = ((w.lie * 0.6180339) % 1 + 1) % 1, sg = v < 0.5 ? 1 : -1; add(Q, 'root', 'roll', sg * (10 + 22 * v)); add(Q, `hip${sg > 0 ? 'L' : 'R'}`, 'flex', 30 + 30 * v); add(Q, `knee${sg > 0 ? 'L' : 'R'}`, 'flex', 40 + 30 * v); add(Q, `shoulder${sg > 0 ? 'R' : 'L'}`, 'abd', 30 + 40 * v); add(Q, 'neck', 'side', sg * 20); }
  // 9. A MOVING HOLD: nobody is ever still. He breathes (the chest and the shoulders rising and falling), and his weight
  // drifts over his feet; each at his own rate, a big man slower and heavier, more of it after effort (w.breath: his
  // seconds, w.hard: 0 … 1, how hard he has been working)
  if (w.breath != null) {
    const b = w.breath, hard = clamp(w.hard ?? 0, 0, 1), rate = (0.26 + 0.18 * hard) * (1 - 0.2 * m), br = X * Math.sin(2 * Math.PI * rate * b), dr = X * Math.sin(2 * Math.PI * 0.11 * b + 1.3), dr2 = Math.sin(2 * Math.PI * 0.07 * b + 0.4);
    add(Q, 'chest', 'flex', -(1.2 + 2.2 * hard) * br); both(Q, 'clav', 'elev', (1.5 + 3 * hard) * br); both(Q, 'shoulder', 'abd', 1.2 * br); add(Q, 'neck', 'flex', 1.2 * dr2); add(Q, 'neck', 'twist', 2.4 * Math.sin(2 * Math.PI * 0.19 * b + 2.6)); add(Q, 'elbowL', 'flex', 2.4 * Math.sin(2 * Math.PI * 0.43 * b + 0.9)); add(Q, 'elbowR', 'flex', 2.4 * Math.cos(2 * Math.PI * 0.43 * b + 0.9)); add(Q, 'head', 'flex', 1.5 * Math.sin(2 * Math.PI * 0.29 * b + 1.4)); // (AN-42 and looks about, the arms never dead: the two elbows a quarter of a beat apart, so one is always moving: no frame is the last held)
    if (legs && !w.land && w.lie == null) { add(Q, 'root', 'roll', 1.6 * dr); add(Q, 'kneeL', 'flex', 2.5 * dr); add(Q, 'kneeR', 'flex', -2.5 * dr); add(Q, 'lumbar', 'side', -1.2 * dr); }
  }
  // 5. HIS WEIGHT, ALWAYS: a big man's carriage heavier (the head forward of the chest, the arms held out off the belly)
  if (m > 0.6) { const h = (m - 0.6) / 0.4; both(Q, 'shoulder', 'abd', 8 * h); add(Q, 'neck', 'flex', 5 * h); }
  const lift = Q.lift ?? 0; delete Q.lift; const out = held(Q);
  if (!w.run && !P.downs) { out.root = { ...out.root }; delete out.root.y; out.lift = lift; } // (set down again on its lowest point (sited), then lifted off it by the rebound)
  return out;
}
