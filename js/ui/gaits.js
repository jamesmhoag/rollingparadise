// The gaits (docs/ANIMATION.md, "Step 3" and "The four gaits"): the walk, the jog, the run and the sprint, each a cycle
// (bodyanim.js) made from its passed starting poses (gaitposes.js), at its pace, with its squash and stretch, its accents
// and the exaggeration that makes each its own body. tools/rig-anim.mjs draws, measures and films them.
import { bodyOf, H, pose, fk } from './body.js';
import { cycleSteps, flatten, unflatten } from './bodyanim.js';
import { POSES, fit } from './gaitposes.js';
import * as RC from './runcycle.js';

export const M_UNIT = 1.8 / H; // (metres a unit, a 1.8 m athlete)
const BODY0 = bodyOf('globall');
// the gaits, each at its own pace and the step rate and contact time measured at that pace (runcycle.js): their keys
// (the passed starting poses, by name), when in the stride each falls, the feet down in it; the squash and stretch at
// each key (lengths of the segments, 1 is as built); and the accents (a channel or two between the keys). The weight:
// the body gathered most at mid-stance, the shoulders and the head sinking just after it as the load comes on, the
// trunk folding a touch over the landing; more of each the faster and harder the gait lands.
const reach = (k, h) => ({ key: 'touchdown', shift: -k, ch: { 'knee*.flex': -h, 'hip*.flex': 3 } });
const load = (sh, nk, fold, w = 0.12) => [{ key: 'mid-stance', shift: 0.02, width: w, ch: { 'clav*.elev': -sh, 'clav+.elev': -sh, 'neck.flex': nk } }, { key: 'touchdown', shift: 0.04, width: w, ch: { 'lumbar.flex': fold } }];
const sq = (k) => ({ lumbar: 1 - 0.07 * k, chest: 1 - 0.04 * k, thighR: 1 - 0.03 * k, shinR: 1 - 0.03 * k });
const st = (k) => ({ lumbar: 1 + 0.025 * k, chest: 1 + 0.012 * k, thighR: 1 + 0.03 * k, shinR: 1 + 0.03 * k });
export const GAITS = {
  walk: { pace: 1.3, keys: [['walk heel strike', 'hs', 'RL'], ['walk loading', 'load', 'RL'], ['walk mid-stance', 'wmid', 'R'], ['walk terminal stance', 'term', 'R']],
    accents: [{ key: 'loading', shift: 0.07, ch: { 'knee+.flex': 20, 'ankle+.flex': 12 } }, /* (the foot just off the ground picked up: the knee folding and the toe coming up, so it clears) */ { key: 'heel strike', shift: 0.04, width: 0.15, ch: { 'lumbar.flex': 1.5 } }, { key: 'loading', shift: 0.03, width: 0.15, ch: { 'clav*.elev': -2, 'clav+.elev': -2, 'neck.flex': 2 } }],
    vault: { key: 'mid-stance', cm: 3 }, /* (the hips' rise and fall walking: about 4 cm, Perry and Burnfield) */
    squash: { load: { lumbar: 0.985, chest: 0.99 }, term: { lumbar: 1.01 } } },
  jog: { pace: 3.5, keys: [['jog touchdown', 'td', 'R'], ['jog mid-stance', 'mid', 'R'], ['jog toe-off', 'off', 'R']],
    accents: [reach(0.04, 10), ...load(5, 4, 2)], squash: { mid: sq(0.6), off: st(0.5) } },
  run: { pace: 5, keys: [['run touchdown', 'td', 'R'], ['run mid-stance', 'mid', 'R'], ['run toe-off', 'off', 'R'], ['run flight', 'fly', '']],
    accents: [reach(0.035, 9), ...load(7, 6, 3)], squash: { mid: sq(0.75), off: st(0.8), fly: { lumbar: 1.025, chest: 1.015, shinR: 1.015 } } },
  sprint: { pace: 9, keys: [['sprint touchdown', 'td', 'R'], ['sprint mid-stance', 'mid', 'R'], ['sprint toe-off', 'off', 'R'], ['sprint flight', 'fly', '']],
    accents: [reach(0.035, 8), ...load(8, 6, 3)], squash: { mid: sq(1), off: st(1), fly: { lumbar: 1.03, chest: 1.02, shinR: 1.02, thighL: 1.01 } } },
};
// Exaggeration (the principle): what changes from one gait to the next pushed past the measured poses, more the
// faster the gait (e: walk 0 … sprint 1), so that going faster reads as a different body, not the same one sped up:
//   lean     the whole trunk tipped further into the run (degrees at e = 1), the pelvis tipped with it, the head held
//            level against it (so the eyes stay on the way ahead);
//   reach    the legs' swing wider: the stance thigh driven further back at the toe-off, the swinging thigh higher in
//            the flight, the heel folded higher under the seat at mid-stance;
//   stretch  the push leg lengthened at the toe-off and the reaching leg in the flight, the stance leg gathered at
//            mid-stance (squash and stretch scaled with speed);
//   arms     the arms' swing wider from the shoulder.
//   spine    (15 December, the owner: "the back is stiff, runs have little to no lean, exaggeration feels ignored") the
//            trunk alive through the stride: curled over the load at mid-stance and opened out on the drive at the
//            toe-off, bent over toward the stance leg, the shoulders turned against the hips; and the lean doubled, the
//            head carried with the body more than held level against it.
export const EXAGGERATE = { lean: 21, tilt: 8, headLevel: 0.35, toeOff: 7, flight: 8, fold: 10, push: 0.05, reach: 0.05, gather: 0, arms: 0.35, armsFwd: 0.1, cross: 10, curl: 7, open: 5, bend: 6, counter: 12 };
const E_OF = { walk: 0, jog: 0.35, run: 0.65, sprint: 1 };
function exaggerate(P, w, e, X = EXAGGERATE) {
  const Q = JSON.parse(JSON.stringify(P)), add = (j, k, v) => { Q[j] = { ...Q[j], [k]: (Q[j]?.[k] ?? 0) + v }; };
  const tilt = X.tilt * e; add('root', 'tilt', tilt); add('hipL', 'flex', tilt); add('hipR', 'flex', tilt); // (the thighs kept where they were)
  add('lumbar', 'flex', X.lean * e * 0.35); add('chest', 'flex', X.lean * e * 0.65 - tilt * 0); add('neck', 'flex', -X.lean * e * X.headLevel * 0.5); add('head', 'flex', -X.lean * e * X.headLevel * 0.5);
  // (the spine through the stride: e at least a little for the walk, which still curls and turns)
  const sp = Math.max(e, 0.3);
  if (w === 'mid') { add('lumbar', 'flex', X.curl * sp * 0.5); add('chest', 'flex', X.curl * sp * 0.5); add('lumbar', 'side', X.bend * sp * 0.6); add('chest', 'side', X.bend * sp * 0.4); add('neck', 'side', -X.bend * sp * 0.5); add('neck', 'flex', -X.curl * sp * 0.4); }
  if (w === 'off') { add('lumbar', 'flex', -X.open * sp * 0.6); add('chest', 'flex', -X.open * sp * 0.4); add('chest', 'twist', -X.counter * sp); add('lumbar', 'twist', -X.counter * sp * 0.4); add('neck', 'twist', X.counter * sp * 0.5); }
  if (w === 'fly') { add('chest', 'twist', -X.counter * sp * 0.6); add('neck', 'twist', X.counter * sp * 0.35); add('lumbar', 'flex', X.curl * sp * 0.2); }
  if (w === 'td') { add('chest', 'twist', X.counter * sp * 0.3); add('neck', 'twist', -X.counter * sp * 0.25); add('lumbar', 'flex', X.lean * e * 0.25); add('chest', 'flex', X.lean * e * 0.3); add('neck', 'flex', -X.lean * e * 0.2); } // (the lean held through the touchdown too: it was the moment it read least)
  if (w === 'off') { add('hipR', 'flex', -X.toeOff * e); add('hipL', 'flex', X.flight * e * 0.5); }
  if (w === 'fly') { add('hipL', 'flex', X.flight * e); add('hipR', 'flex', -X.toeOff * e * 0.7); }
  if (w === 'mid') Q.kneeL = { ...Q.kneeL, flex: Math.min(150, Q.kneeL.flex + X.fold * e) }; /* (the heel under the seat, short of the knee's last 5°) */
  for (const s of ['L', 'R']) { const sh = Q[`shoulder${s}`] || {}, f = sh.flex ?? 0; Q[`shoulder${s}`] = { ...sh, flex: f * (1 + (f < 0 ? X.arms : X.armsFwd) * e) - (f > 0 ? X.lean * e * 0.8 : 0), abd: (sh.abd ?? 8) - (f > 0 ? X.cross * e * Math.min(1, f / 40) : 0) }; } // (the front hand crossing toward the middle as it drives up) // (the back swing wider; the front hand still to the chin, not the face, against the lean)
  const st = { ...(Q.stretch || {}) }, mul = (k, m) => { st[k] = (st[k] ?? 1) * m; };
  if (w === 'off') { mul('thighR', 1 + X.push * e); mul('shinR', 1 + X.push * e); }
  if (w === 'fly') { mul('thighL', 1 + X.reach * e); mul('shinL', 1 + X.reach * e); mul('shinR', 1 + X.reach * e * 0.6); }
  if (w === 'mid' && X.gather) { mul('thighR', 1 - X.gather * e); mul('shinR', 1 - X.gather * e); }
  Q.stretch = st; return Q;
}
function* gaitSteps(name, take, body = BODY0) {
  const g = GAITS[name], d = RC.duty(g.pace), T = 2 / RC.stepRate(g.pace), when = { td: 0, mid: 0.45 * d, off: d, fly: d + 0.4 * (0.5 - d), hs: 0, load: d - 0.5, wmid: 0.3, term: 0.45 };
  const keys = g.keys.map(([pn, w, stc]) => { const p = POSES.find((q) => q.name === pn), want = g.reach ? { ...p.want, thigh: Object.fromEntries(Object.entries(p.want.thigh || {}).map(([s2, v]) => [s2, v * g.reach])), arm: Object.fromEntries(Object.entries(p.want.arm || {}).map(([s2, v]) => [s2, v * g.reach])) } : p.want, P = fit(p.base, want, body).P; let Q = P; if (take !== 'before') { if (g.squash[w]) Q.stretch = { ...g.squash[w] }; Q = exaggerate(Q, w, E_OF[name] ?? 0); } return { name: pn, at: when[w], P: Q, stance: stc, side: 'R', lift: p.lift || 0 }; });
  const o = { body, stride: T, speed: g.pace / M_UNIT, g: 9.81 / M_UNIT, how: take === 'before' ? 'linear' : 'eased', overlap: take !== 'before', squash: take !== 'before', kneeRoll: take !== 'before', accents: take === 'before' ? [] : g.accents, vault: take === 'before' || !g.vault ? null : { key: g.vault.key, amp: g.vault.cm / 100 / 2 / M_UNIT } };
  const at = yield* cycleSteps(keys, o);
  return { at, T, d, keys, o, pace: g.pace, name };
}
export function gait(name, take, body = BODY0) { const g = gaitSteps(name, take, body); let r; while (!(r = g.next()).done); return r.value; }


// the gaits a sport's body runs in, ready for locomotion() (bodyanim.js): each one's cycle, pace, stride and stance, and
// standing still; made once a build (they take a moment)
const SETS = new Map();
// a cycle laid out once in a table, BAKE poses a stride, and read back between them: a cycle's own pose at a moment
// reaches its planted legs to their footprints (a millisecond and more each), and a run asks for two or three of them a
// frame; read from the table it costs next to nothing (the poses a 120th of a stride apart: no difference to the eye)
const BAKE = 120;
function baked(at, T) {
  const base = at(0), rows = new Array(BAKE), row = (i) => (rows[i] ??= flatten(at((i / BAKE) * T))), keys = Object.keys(row(0)); // (each row worked out the first time it is wanted)
  const f = (sec) => { const f = ((((sec / T) % 1) + 1) % 1) * BAKE, i = Math.floor(f) % BAKE, u = f - Math.floor(f), a = row(i), b = row((i + 1) % BAKE), o = {};
    for (const k of keys) o[k] = a[k] + ((b[k] ?? a[k]) - a[k]) * u;
    const P = unflatten(base, o); P.root = { ...P.root, x: 0 }; return P; };
  f.fill = (from, to) => { for (let i = from; i < Math.min(to, BAKE); i++) row(i); }; // (rows laid out ahead of being read: warmGaits)
  return f;
}
// (made a gait at a time, then its table a few rows at a time: gaitSet finishes it at once when it is wanted, warmGaits
// a slice at a time in the TV's spare time before then, spare.js)
const BUILDING = new Map();
function* building(body) {
  const gs = {}; for (const n of Object.keys(GAITS)) { const G = yield* gaitSteps(n, 'after', body); gs[n] = { pace: G.pace, at: baked(G.at, G.T), T: G.T, d: G.d }; yield; }
  const st = POSES.find((q) => q.name === 'stand'), S0 = pose(st.base); S0.root = { ...S0.root, y: fk(S0, body).ground }; gs.stand = { pace: 0, pose: S0 };
  SETS.set(body, gs);
  for (const n of Object.keys(GAITS)) for (let i = 0; i < BAKE; i += 6) { gs[n].at.fill(i, i + 6); yield; }
}
const builder = (body) => { if (!BUILDING.has(body)) BUILDING.set(body, building(body)); return BUILDING.get(body); };
export function gaitSet(body = BODY0) {
  if (SETS.has(body)) return SETS.get(body);
  const g = builder(body); while (!SETS.has(body)) g.next(); return SETS.get(body);
}
// a body's gaits made and laid out for up to ms milliseconds; true once all of it is done
export function warmGaits(body = BODY0, ms = 4) {
  const g = builder(body), now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), t0 = now();
  do { if (g.next().done) return true; } while (now() - t0 < ms);
  return false;
}
