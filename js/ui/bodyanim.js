// Animating the sport rig (js/ui/body.js; docs/ANIMATION.md, "Step 3"): key poses made into motion, with the
// principles that make motion read: slow in and out (each angle eased through its keys on a curve that never
// overshoots, coming to rest at its turns), arcs (angles turned, not points slid, and no corners at the keys),
// overlap and follow-through (the forearm after the upper arm, the hand after that, the head after the trunk),
// squash and stretch (the body gathered as it takes the weight, stretched as it drives off and flies), and the
// planted foot (rolled heel to ball to toe on its spot of ground while the body passes over it).
//
// A cycle is keys at moments of a stride (0 … 1), each a pose of the rig; the second step is the first mirrored.
import { pose, fk, legTo, SIDED, LIMITS, check } from './body.js';

// ---------- a pose as numbers, and back ----------
const PARTS = ['root', 'lumbar', 'chest', 'neck', 'head'];
const NUM = (v) => typeof v === 'number';
export function flatten(P) {
  const o = {};
  for (const j of PARTS) for (const [k, v] of Object.entries(P[j] || {})) if (NUM(v)) o[`${j}.${k}`] = v;
  for (const j of SIDED) for (const s of ['L', 'R']) { const v = P[`${j}${s}`]; if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) if (NUM(x)) o[`${j}${s}.${k}`] = x; }
  for (const [k, v] of Object.entries(P.stretch || {})) o[`stretch.${k}`] = v;
  return o;
}
export function unflatten(base, o) {
  const P = { ...base, stretch: { ...(base.stretch || {}) } };
  for (const [key, v] of Object.entries(o)) { const [j, k] = key.split('.'); if (j === 'stretch') { P.stretch[k] = v; continue; } P[j] = { ...(P[j] || {}), [k]: v }; }
  return P;
}
// the other side's step: left for right, and every turn to one side turned to the other
export function mirror(P) {
  const Q = { ...P, root: { ...P.root, yaw: -(P.root.yaw || 0), roll: -(P.root.roll || 0), z: -(P.root.z || 0) }, stretch: {} };
  for (const j of ['lumbar', 'chest', 'neck', 'head']) Q[j] = { ...P[j], side: -(P[j].side || 0), twist: -(P[j].twist || 0) };
  for (const j of SIDED) { Q[`${j}L`] = P[`${j}R`]; Q[`${j}R`] = P[`${j}L`]; }
  for (const [k, v] of Object.entries(P.stretch || {})) Q.stretch[k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k] = v;
  return Q;
}

// ---------- curves through keys, round a cycle ----------
// Linear: straight from key to key (the poses-to-poses mix, the "before").
// Through: a cubic through the keys at the speed the values on either side give it (a turn is carried a touch past
// and back, the follow-through), for the legs' angles taken off the ground (they turn at the toe-off at their own speed).
// Eased: a cubic through the keys whose slopes are chosen so it never overshoots a key (Fritsch and Carlson's
// monotone cubic): where a value turns back at a key its slope there is nought, so the motion slows into the turn and
// out of it (slow in, slow out); where it carries on through, it carries on through without a corner.
function periodic(ts, vs) { const n = ts.length; return { t: [ts[n - 1] - 1, ...ts, ts[0] + 1], v: [vs[n - 1], ...vs, vs[0]] }; }
// fix: [[time, slope]] the curve's slope (a value a share of the stride) set at those knots: a joint leaving the
// ground carries on at the speed it was going (follow-through), turning in the air, not in the frame it leaves
export function curve(ts, vs, how = 'eased', fix = null) {
  const { t, v } = periodic(ts, vs), n = t.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (t[i + 1] - t[i]));
  for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1) { m.push(i === 0 ? d[0] : d[n - 2]); continue; } m.push(how === 'through' ? (v[i + 1] - v[i - 1]) / (t[i + 1] - t[i - 1]) : d[i - 1] * d[i] <= 0 ? 0 : (3 * (t[i + 1] - t[i - 1])) / ((2 * t[i + 1] - t[i] - t[i - 1]) / d[i - 1] + (t[i + 1] + t[i] - 2 * t[i - 1]) / d[i])); }
  if (fix) for (let i = 0; i < n; i++) for (const [ft, fm] of fix) if (Math.abs((((t[i] - ft) % 1) + 1) % 1) < 1e-7 || Math.abs((((t[i] - ft) % 1) + 1) % 1 - 1) < 1e-7) m[i] = fm;
  return (x) => {
    x = ((x % 1) + 1) % 1; if (x < t[1]) x += 1; let i = 1; while (i < n - 2 && x > t[i + 1]) i++;
    const h = t[i + 1] - t[i], u = (x - t[i]) / h;
    if (how === 'linear') return v[i] + (v[i + 1] - v[i]) * u;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * v[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

// ---------- overlap: the parts that follow ----------
// seconds each part trails what drives it (the elbow after the shoulder, the wrist and hand after the forearm, the
// chest's turn after the hips', the head after the neck after the trunk): a loose joint is carried, not driven
export const LAG = { 'chest.twist': 0.008, 'neck.flex': 0.012, 'neck.twist': 0.012, 'head.flex': 0.022, 'head.twist': 0.022, 'head.side': 0.022, elbow: 0.014, fore: 0.022, wrist: 0.03 };
const lagOf = (key) => LAG[key] ?? LAG[key.replace(/[LR]\./, '.').split('.')[0]] ?? 0;

// ---------- the feet on the ground ----------
// the foot's pitch (radians, the toe up +), and its pivot rolled heel → ball (→ the toes flat): the heel while the toe
// is up, the ball once it tips forward of flat; `fromHeel`: how far along the footprint that pivot is
// (measured along the foot's own heading, whichever way it is turned on the ground: a foot turned across the body is
// as flat as one pointing ahead)
export const pitchOf = (J, s) => Math.atan2(J[`ball${s}`][1] - J[`heel${s}`][1], Math.hypot(J[`ball${s}`][0] - J[`heel${s}`][0], J[`ball${s}`][2] - J[`heel${s}`][2]));
export const pivotOf = (body, J, s) => (pitchOf(J, s) > 0 ? { at: J[`heel${s}`], fromHeel: 0 } : { at: J[`ball${s}`], fromHeel: body.L.heel + body.L.ball });
// a planted foot held on its footprint (heelW: where its heel's flat print is, in the world; X: the root's way along
// it): the leg reached to put the pivot there, the foot kept at the pitch it has, the toes laid flat once it tips
const TOE_MAX = 55;
export function holdFoot(P, body, s, heelW, X, knee = null, wantPitch = null, byHeel = false, dir = null) {
  // byHeel: a foot in the air, carried by its heel (a planted one turns on its heel or its ball, whichever is down)
  // dir: [x, z] the way the foot points on the ground (moves.js prints that turn); the knee turned that way, so the foot
  // follows it, and the ball found along it from the heel. None: straight ahead along x, the knee where the hips face
  // knee: { want, w } — the knee the curves give, held to (by weight w) by choosing how far the heel is up: the heel's
  // rise is what lets the leg straighten as the body goes over the foot, so the knee bends and straightens as its curve
  // does and the foot's roll takes up the rest
  if (knee && knee.w > 0) {
    const base = wantPitch ?? pitchOf(fk(P, body).joints, s), at = (p) => { const Q = holdFoot({ ...P }, body, s, heelW, X, null, p, false, dir); return [Q, Q[`knee${s}`].flex]; };
    let p0 = base, [Q0, k0] = at(p0), p1 = base - 0.08, [Q1, k1] = at(p1);
    for (let it = 0; it < 6 && Math.abs(k1 - knee.want) > 0.05 && Math.abs(k1 - k0) > 1e-6; it++) { const p2 = Math.max(-1.45, Math.min(0.5, p1 + ((knee.want - k1) * (p1 - p0)) / (k1 - k0))); p0 = p1; k0 = k1; p1 = p2; [Q1, k1] = at(p1); }
    // (never past the ankle's range: the roll given up where the ankle runs out of it)
    let w = knee.w, Q = holdFoot({ ...P }, body, s, heelW, X, null, base + (p1 - base) * w, false, dir), lim = LIMITS.ankle.flex;
    for (let it = 0; it < 8 && (Q[`ankle${s}`].flex < lim[0] || Q[`ankle${s}`].flex > lim[1]); it++) { w *= 0.7; Q = holdFoot({ ...P }, body, s, heelW, X, null, base + (p1 - base) * w, false, dir); }
    return Q;
  }
  const want = wantPitch ?? pitchOf(fk(P, body).joints, s);
  for (let it = 0; it < 4; it++) {
    const J = fk(P, body).joints, pv = byHeel ? { at: J[`heel${s}`], fromHeel: 0 } : pivotOf(body, J, s), dx = dir ? dir[0] : 1, dz = dir ? dir[1] : 0, target = [heelW[0] + pv.fromHeel * dx - X, heelW[1], heelW[2] + pv.fromHeel * dz], an = J[`ankle${s}`];
    if (it && Math.hypot(pv.at[0] - target[0], pv.at[1] - target[1], pv.at[2] - target[2]) < 2e-4 && Math.abs(pitchOf(J, s) - want) < 2e-4) break; // (on its print and pitched: done)
    P = legTo(P, body, s, [target[0] + an[0] - pv.at[0], target[1] + an[1] - pv.at[1], target[2] + an[2] - pv.at[2]], dir ? [dir[0], 0, dir[1]] : undefined);
    const now = pitchTo(P, body, s, want);
    P[`toe${s}`] = { up: Math.min(TOE_MAX, Math.max(0, -now * (180 / Math.PI))) }; // (the toes laid flat, up to the 55° a pushing-off foot's toes bend; past that the tip lifts and the ball pushes)
  }
  return P;
}
// the ankle turned (in place, within its range) to bring the foot's pitch toward want; returns the pitch it had before
// (past the ankle's range the heel comes up instead)
export function pitchTo(P, body, s, want, of = pitchOf) {
  const now = of(fk(P, body, 'legs').joints, s), a = P[`ankle${s}`]; // (the foot's pitch: only the legs wanted)
  P[`ankle${s}`] = { ...a, flex: Math.max(LIMITS.ankle.flex[0], Math.min(LIMITS.ankle.flex[1], a.flex + (want - now) * (180 / Math.PI))) };
  return now;
}
// the lowest point of a foot's sole (heel, ball and toe tip, less their pads), in rig units above the ground
export const lowOf = (Q, body, s, J = fk(Q, body).joints) => { const F = body.F; return Math.min(J[`heel${s}`][1] - F.footR * 0.7, J[`ball${s}`][1] - F.footR * 0.7, J[`toe${s}`][1] - F.footR * 0.45); };
// a pose stood on the ground: its hips' height given (where it would stand), so it can be mixed and carried
export const sited = (P, body) => (P.root.y == null ? { ...P, root: { ...P.root, y: fk(P, body).ground } } : P);
// how far a held foot's pivot is still above its footprint (a straight leg that cannot reach it)
export const shortOf = (P, body, s, heelW) => pivotOf(body, fk(P, body).joints, s).at[1] - heelW[1];
// a foot behind the hips whose leg, out straight, is still short of its footprint: rolled up onto its ball (the heel
// rising, as a trailing foot's does through the terminal stance) just far enough for the leg to reach, rather than the
// hips dropping to it; whatever the roll cannot make up (the ankle's range, the toes' bend) is left for the hips
export function rollUp(P, body, s, heelW, X) {
  const short = shortOf(P, body, s, heelW), J = fk(P, body).joints;
  if (short <= 1e-4 || J[`ankle${s}`][0] > J[`hip${s}`][0] - 0.5) return P;
  // (the least rise that reaches, by halving: once the leg reaches, how short it is stays nought however much further
  // the heel goes up, so a search that only looks for nought overshoots; bracketed close first, wider if it must be)
  const at = (m) => { const Q = holdFoot({ ...P }, body, s, heelW, X, null, m); return [Q, shortOf(Q, body, s, heelW)]; };
  let lo = pitchOf(J, s), hi = Math.max(-1.2, lo - 0.15), [best, qh] = at(hi);
  if (qh > 1e-4) { hi = -1.2; [best, qh] = at(hi); }
  for (let it = 0; it < 5; it++) { const m = (lo + hi) / 2, [Q, q] = at(m); if (q > 1e-4) lo = m; else { hi = m; best = Q; } }
  const lim = LIMITS.ankle.flex; return best[`ankle${s}`].flex < lim[0] - 1e-6 ? P : best;
}
// a swinging foot kept out of the ground: if a heel or a toe would go into it, the leg is drawn up just enough
export function offGround(P, body, feet) {
  const F = body.F;
  for (const s of ['L', 'R']) if (!feet[s]) for (let it = 0; it < 8; it++) {
    const low = lowOf(P, body, s); if (low > -1e-3) break;
    // (the toe caught: the foot drawn up at the ankle first, as a swinging foot clears the ground; then the leg lifted)
    const J = fk(P, body).joints, toeLow = J[`toe${s}`][1] - F.footR * 0.45 <= J[`heel${s}`][1] - F.footR * 0.7, a = P[`ankle${s}`];
    if (toeLow && it < 4 && a.flex < LIMITS.ankle.flex[1] - 1) { P[`ankle${s}`] = { ...a, flex: Math.min(LIMITS.ankle.flex[1] - 1, a.flex + 6) }; continue; }
    const an = J[`ankle${s}`]; P = legTo(P, body, s, [an[0], an[1] - low * 1.3, an[2]]); }
  return P;
}

// ---------- a cycle ----------
// keys: [{ name, at (share of the stride), P (a pose), stance: the feet down ('R', 'L', 'RL' or ''), side: the foot the
// key is about ('R': its own step) }] for the first step; the second is the first mirrored, half a stride on.
// o: { body, speed (units a second), stride (seconds), how: 'linear' | 'eased', overlap, squash, g (gravity, units a
// second a second), accents }. A walk has both feet down between steps and nothing in the air; a run has a flight.
const mod1 = (x) => ((x % 1) + 1) % 1;
// (made a piece at a time: a generator that yields between the poses it solves, so its making can be spread over the
// TV's spare time, gaits.js warmGaits; cycle() makes it at once)
export function cycle(keys, o) { const g = cycleSteps(keys, o); let r; while (!(r = g.next()).done); return r.value; }
export function* cycleSteps(keys, o) {
  const body = o.body, T = o.stride, v = o.speed, S = v * T, how = o.how ?? 'eased', g = o.g ?? 9.81 / (1.8 / 23);
  const swap = (st) => (st || '').replace(/[LR]/g, (c) => (c === 'L' ? 'R' : 'L'));
  const all = [...keys.map((k) => ({ ...k, stance: k.stance || '', side: k.side || 'R' })), ...keys.map((k) => ({ ...k, at: k.at + 0.5, P: mirror(k.P), stance: swap(k.stance), side: swap(k.side || 'R') }))].sort((a, b) => a.at - b.at);
  const downAt = (k, s) => k.stance.includes(s);
  // each key's pelvis height, set down on its feet (a key in the air is put on its thrown path below)
  for (const k of all) { const gr = fk({ ...k.P, root: { ...k.P.root, y: undefined } }, body).ground; k.P = { ...k.P, root: { ...k.P.root, y: gr + (k.stance ? 0 : k.lift || 0) } }; }
  // where each foot is down: the runs of keys it is down in, round the cycle (a walk's run goes over the stride's end)
  const runs = [];
  for (const s of ['L', 'R']) { const n = all.length;
    for (let i = 0; i < n; i++) if (downAt(all[i], s) && !downAt(all[(i - 1 + n) % n], s)) { let j = i; while (downAt(all[(j + 1) % n], s) && (j + 1) % n !== i) j++; const t0 = all[i].at, t1 = all[j % n].at + (j >= n || all[j % n].at < t0 ? 1 : 0); runs.push({ s, t0, t1, keys: Array.from({ length: j - i + 1 }, (_, q) => all[(i + q) % n]) }); } }
  const inRun = (r, f) => { let x = f; if (x < r.t0 - 1e-9) x += 1; return x <= r.t1 + 1e-9 ? x : null; };
  // in the air the body is thrown: from where one foot leaves until the other lands, nobody's foot down. Its hips go on
  // the path a thrown thing goes, from the height they leave at to the height they land at, under gravity.
  const flights = [];
  for (const r of runs) { const e = r.t1, other = runs.filter((q) => q !== r);
    if (other.some((q) => inRun(q, mod1(e)) != null && Math.abs(mod1(e) - q.t0) > 1e-9)) continue; // (another foot still down: a walk)
    const nx = other.map((q) => ({ q, t: q.t0 + (q.t0 < mod1(e) ? 1 : 0) + Math.floor(e) })).sort((a, b) => a.t - b.t)[0]; if (!nx) continue;
    const off = r.keys[r.keys.length - 1], on = nx.q.keys[0], tf = (nx.t - e) * T, y0 = off.P.root.y, y1 = on.P.root.y;
    flights.push({ ta: e, tb: nx.t, y0, vy0: (y1 - y0) / tf + (g * tf) / 2, tf }); }
  const flightY = (f) => { for (const fl of flights) for (const w of [0, 1, -1, 2]) { const x = f + w; if (x > fl.ta && x < fl.tb) { const t = (x - fl.ta) * T; return { y: fl.y0 + fl.vy0 * t - (g * t * t) / 2 }; } } return null; };
  for (const k of all) if (!k.stance) { const fy = flightY(k.at); if (fy) k.P = { ...k.P, root: { ...k.P.root, y: fy.y } }; }
  const flats = all.map((k) => flatten(k.P)), keysOf = [];
  for (const f of flats) for (const k of Object.keys(f)) if (!keysOf.includes(k)) keysOf.push(k);
  const ts = all.map((k) => k.at), curves = {};
  // accents: a knot of a channel or two between the keys, for a moment no whole pose is kept for. o.accents: [{ key (a
  // key's name ends with it), shift (a share of the stride after it; before: negative), ch: { channel: change } }], a
  // channel's '*' the key's own side, '+' the other: the swinging knee straightest a moment before its foot lands (so
  // it is already bending, not turning, as it lands); the shoulders and the head sinking just after the weight comes on
  const extra = {};
  // An accent with a width is a swell instead: added over that width round its moment, rising and falling smoothly
  // (a raised cosine), so the weight's sink and the fold over a landing never put a corner in the head's path
  const swells = [];
  for (const ac of o.accents || []) if (ac.width) for (const k of all) if (k.name.endsWith(ac.key)) { const other = k.side === 'L' ? 'R' : 'L';
    for (const [c, dv] of Object.entries(ac.ch)) swells.push({ key: c.replace('*', k.side).replace('+', other), c: mod1(k.at + ac.shift), w: ac.width, dv }); }
  const swellAt = (key, x) => { let v = 0; for (const sw of swells) if (sw.key === key) { let d = mod1(x - sw.c); if (d > 0.5) d -= 1; if (Math.abs(d) < sw.w) v += sw.dv * 0.5 * (1 + Math.cos((Math.PI * d) / sw.w)); } return v; };
  for (const ac of o.accents || []) if (!ac.width) for (const k of all) if (k.name.endsWith(ac.key)) { const f0 = flatten(k.P), other = k.side === 'L' ? 'R' : 'L';
    for (const [c, dv] of Object.entries(ac.ch)) { const key = c.replace('*', k.side).replace('+', other); (extra[key] = extra[key] || []).push([mod1(k.at + ac.shift), (f0[key] ?? 0) + dv]); } }
  const knots = (key, base) => { const m = new Map(); for (const [t, val] of [...base, ...(extra[key] || [])]) m.set(Math.round(mod1(t) * 1e9), [mod1(t), val]); return [...m.values()].sort((a, b) => a[0] - b[0]); };
  const mk = (key, base, kind, fix) => { const kn = knots(key, base); return curve(kn.map((q) => q[0]), kn.map((q) => q[1]), kind, fix); };
  for (const key of keysOf) curves[key] = mk(key, ts.map((t, i) => [t, flats[i][key] ?? (key.startsWith('stretch.') ? 1 : 0)]), how);
  // the foot's pivot, rolled heel → ball (→ the toes flat): the heel while the toe is up, the ball once it tips forward
  const padY = body.F.footR * 0.7, pivotAt = (J, s) => pivotOf(body, J, s);
  const raw = (x) => { const o2 = {}; for (const k of keysOf) o2[k] = curves[k](mod1(x)); const P = unflatten(all[0].P, o2); P.root = { ...P.root, x: 0 }; return P; };
  // the root's way along the ground. A run: each foot's footprint fixed from its touchdown to its toe-off, so the body
  // goes over it exactly as far as the leg's geometry says, the rest of the stride in the air; eased through. A walk:
  // steadily (both feet share the ground between steps, and the legs reach to wherever the body is).
  let rootX = (ph) => S * ph;
  { // (each foot's touchdown at its share of the stride along the way; from there to its toe-off exactly as far as the
    // leg's geometry carries the body over the footprint; eased through, so the speed changes smoothly)
    const marks = runs.map((r) => { const A = fk(raw(r.t0), body).joints, B = fk(raw(r.t1), body).joints, pa = pivotAt(A, r.s), pb = pivotAt(B, r.s); return { t0: r.t0, t1: r.t1, D: pb.fromHeel - pa.fromHeel + pa.at[0] - pb.at[0] }; });
    const kn = []; for (const m of marks) { kn.push([m.t0, 0]); kn.push([mod1(m.t1), m.D - S * (m.t1 - m.t0)]); }
    const ord = kn.sort((a, b) => a[0] - b[0]).filter((q, i, a) => i === 0 || q[0] - a[i - 1][0] > 1e-9), xc = curve(ord.map((q) => q[0]), ord.map((q) => q[1]), 'eased'); rootX = (ph) => S * ph + xc(mod1(ph));
    o.contactUnits = marks.map((m) => m.D); o.flightUnits = flights.length ? (S - marks.reduce((a, m) => a + m.D, 0)) / marks.length : null; }
  const lag = (key) => (o.overlap ? lagOf(key) / T : 0);
  // the hips' height, eased. A run: on the thrown path in the air; on the ground a curve through the stance's keys that
  // leaves and meets that path at its own speed. A walk: a curve through the keys (up over the planted leg, down
  // between the steps), its speed through each key the mean of either side's
  let vaultY = null;
  const rootY = (f) => {
    if (!flights.length && o.vault) { // (a walk: the hips vaulting over each planted leg, highest at its mid-stance, lowest as the feet share the ground: twice a stride, smoothly; never lower than the keys' own hips, or the legs fold to meet the ground)
      const top = all.find((k) => k.name.endsWith(o.vault.key)), ys = all.map((k) => k.P.root.y), ymax = top.P.root.y, low = Math.min(...ys), amp = (ymax - low) / 2;
      if (amp <= o.vault.amp) return (vaultY ??= curve(all.map((k) => k.at), ys, 'eased'))(f); // (through each key's own hips, where it falls in the stride: the poses landed as they are)
      return ymax - o.vault.amp + o.vault.amp * Math.cos(4 * Math.PI * (f - top.at)); } // (else no more than the vault's own rise and fall, from the mid-stance's hips)
    if (!flights.length) return curves['root.y'](f);
    const fy = flightY(f); if (fy) return fy.y;
    for (const r of runs) { const x = inRun(r, f); if (x == null) continue;
      const fin = flights.find((fl) => Math.abs(mod1(fl.tb) - mod1(r.t0)) < 1e-9), fout = flights.find((fl) => Math.abs(mod1(fl.ta) - mod1(r.t1)) < 1e-9);
      // (only the touchdown's and the toe-off's heights and speeds: the body's path between them is the one curve those
      // give, its low point where the landing's fall turns into the push's rise, so the knee bends once and straightens
      // once; a mid-stance key's own height would make it bend, hold and bend again)
      const ends = [r.keys[0], r.keys[r.keys.length - 1]], tk = ends.map((k) => k.at + (k.at < r.t0 - 1e-9 ? 1 : 0)), ys = ends.map((k) => k.P.root.y);
      const ms = ys.map((y, i) => { if (i === 0) return fin ? (fin.vy0 - g * fin.tf) * T : 0; if (i === ys.length - 1) return fout ? fout.vy0 * T : 0; const a = (ys[i] - ys[i - 1]) / (tk[i] - tk[i - 1]), b = (ys[i + 1] - ys[i]) / (tk[i + 1] - tk[i]); return a * b <= 0 ? 0 : (a + b) / 2; });
      let i = 0; while (i < tk.length - 2 && x > tk[i + 1]) i++;
      const h = tk[i + 1] - tk[i], u = (x - tk[i]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * ms[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * ms[i + 1]; }
    return curves['root.y'](f);
  };
  // the pose at a moment (seconds from the first key): the curves, each part at its own lag; each planted foot held on
  // its footprint by reaching the leg to it
  const at = (sec, use = curves) => {
    const ph = sec / T, n = Math.floor(ph), f = ph - n, o2 = {};
    for (const k of keysOf) { if (!o.squash && k.startsWith('stretch.')) continue; o2[k] = use[k](mod1(f - lag(k))); }
    for (const sw of swells) if (!(sw.key in o2)) o2[sw.key] = 0;
    for (const k of new Set(swells.map((q) => q.key))) o2[k] += swellAt(k, mod1(f - lag(k)));
    let P = unflatten(all[0].P, o2); if (!o.squash) P.stretch = {};
    const X = rootX(f) + n * S; P.root = { ...P.root, x: 0 };
    if (how === 'eased' || flights.length === 0) P.root.y = rootY(f);
    const feet = {};
    // (twice: if a straight leg cannot reach its footprint, the hips come down to where it can, and the feet again)
    for (let pass = 0; pass < 2; pass++) for (const r of runs) {
      const x = inRun(r, f); if (x == null) continue; const back = x > f + 0.5 ? 1 : 0; // (in a run that began last time round)
      const JA = fk(raw(r.t0), body).joints, pa = pivotAt(JA, r.s);
      const heelW = [pa.at[0] - pa.fromHeel + rootX(r.t0) + (n - back) * S, padY, pa.at[2]];
      // (a stance, from its mid-stance on: the knee held to its curve by the heel's rise; walking too, the trailing heel
      // coming up through the terminal stance so the leg behind stays long rather than the hips dropping to it)
      let kw = null; if (o.kneeRoll) { const mid = (r.keys.find((k) => k.name.endsWith('mid-stance')) ?? r.keys[1])?.at ?? r.t0, xm = mid + (mid < r.t0 - 1e-9 ? 1 : 0), u = (x - xm) / Math.max(1e-6, (r.t1 - xm) * 0.4); if (u > 0) kw = { want: P[`knee${r.s}`].flex, w: Math.min(1, u) ** 2 * (3 - 2 * Math.min(1, u)) }; }
      P = holdFoot(P, body, r.s, heelW, X, kw); feet[r.s] = heelW; if (o.vault) P = rollUp(P, body, r.s, heelW, X); // (a walk: the trailing heel up, not the hips down)
      if (pass === 0) { const short = shortOf(P, body, r.s, heelW); if (short > 1e-4) P.root = { ...P.root, y: P.root.y - short }; }
    }
    P = offGround(P, body, feet); // (a moment before the heel lands, with the hips low)
    // the head's soft parts (heads3d SOFT): swung by how fast the head was rising or falling a moment ago (they lag
    // it): radians, about a quarter a metre a second, no more than 0.4
    { const lagS = 0.035 / T, dt = 0.01 / T, hy = (x) => (how === 'eased' || !flights.length ? rootY(mod1(x)) : curves['root.y'](mod1(x))), vy = ((hy(f - lagS) - hy(f - lagS - dt)) / (dt * T)) * (1.8 / 23);
      P.headSway = Math.max(-0.4, Math.min(0.4, vy * 0.28)); }
    P.world = X; P.downs = feet;
    return P;
  };
  if (how !== 'eased') return Object.assign((sec) => at(sec), { runs, flights });
  // Eased: the legs' angles while a foot is down are the leg reaching to its footprint, not the curves through the
  // keys, and they leave the ground at their own speed. So the stance's reached angles are taken back into the curves
  // (sampled through the stance, joined to the swing's keys by the same eased curve), and the foot leaves the ground
  // and lands moving as the leg was: no change of speed at the toe-off or the touchdown.
  const baked = { ...curves }, N = 16;
  for (const r of runs) {
    const chans = Object.keys(curves).filter((k) => [`hip${r.s}.`, `knee${r.s}.`, `ankle${r.s}.`, `toe${r.s}.`].some((q) => k.startsWith(q)));
    const samp = Array.from({ length: N + 1 }, (_, i) => r.t0 + ((r.t1 - r.t0) * i) / N), poses = []; for (const x of samp) { poses.push(flatten(at(x * T))); yield; }
    const swing = all.filter((k) => inRun(r, k.at) == null);
    for (const ch of chans) { if (extra[ch]) extra[ch] = extra[ch].filter(([t]) => inRun(r, t) == null);
      // (the toes leave the ground springing back at the speed they were bending: no flick in a frame)
      const h = (r.t1 - r.t0) / N, fix = ch.startsWith('toe') ? [[mod1(r.t1), (poses[N][ch] - poses[N - 1][ch]) / h]] : null;
      baked[ch] = mk(ch, [...samp.map((x, i) => [x, poses[i][ch]]), ...swing.map((k) => [k.at, flatten(k.P)[ch] ?? 0])], 'eased', fix); }
  }
  return Object.assign((sec) => at(sec, baked), { runs, flights });
}
// a pose's joints outside their ranges (a cycle's frames are reached by the legs, so they are checked, not held)
export const outside = (P) => check(P);
export { pose };

// ---------- going from one gait to another ----------
// A body that changes speed: o.vAt(t) its speed (m/s) at each moment. The gaits are two families: on the feet (stood
// still and the walk; both feet share the ground) and in the air (the jog, the run and the sprint). Within a family the
// gaits on either side of the speed are mixed by where the speed falls between their paces, each sampled at the same
// moment of its stride (they all put the right foot down at 0), the stride turned over at the step rate measured at
// that speed (runcycle.js), and each foot put down where it lands and held there until it lifts. Between the families
// the change is made at a footfall, as people make it (walking breaks into a jog at about 2 m/s, and back below about
// 1.9): from that step the new family's legs, the whole body eased across over o.fade seconds.
//   gaits: { name: { pace, at (a cycle), T (its stride, s), d (the share of the stride a foot is down) } }, with
//   'stand' a still pose ({ pace: 0, pose }); → frames [{ t, v, P (P.world, P.downs), mix: [[name, weight]] }]
export function locomotion(gaits, o) {
  const body = o.body, fps = o.fps ?? 60, sub = 4, M = 1.8 / 23, up = o.up ?? 1.9, down = o.down ?? 1.7, fade = o.fade ?? 0.4;
  const FAM = { feet: ['stand', 'walk'], air: ['jog', 'run', 'sprint'] };
  const weights = (fam, v) => { const ns = FAM[fam].filter((n) => gaits[n]), ps = ns.map((n) => gaits[n].pace);
    if (v <= ps[0]) return [[ns[0], 1]]; if (v >= ps[ps.length - 1]) return [[ns[ns.length - 1], 1]];
    let i = 0; while (v > ps[i + 1]) i++; const w = (v - ps[i]) / (ps[i + 1] - ps[i]); return [[ns[i], 1 - w], [ns[i + 1], w]].filter(([, x]) => x > 1e-6); };
  // each gait's swing channels (the hips' and the shoulders' flex) and their means over a stride: off the gait's own
  // pace the swing is scaled about that mean by how long the stride is against the gait's own, so a walk at 1.8 m/s
  // reaches further and a jog at 2.5 shorter, the feet landing where the legs can carry the body over them
  const SW = ['hipL.flex', 'hipR.flex', 'shoulderL.flex', 'shoulderR.flex'], means = {};
  // (and a walk's hips, which vault over each leg: their drop from the top of the vault, that of an inverted pendulum,
  // goes with the square of the step, so a short slow step rides nearly level rather than creeping on bent knees)
  const tops = {};
  for (const [n, g] of Object.entries(gaits)) if (!g.pose) { means[n] = {}; for (const k of SW) { let a = 0; for (let q = 0; q < 24; q++) a += flatten(g.at((q / 24) * g.T))[k]; means[n][k] = a / 24; }
    if (FAM.feet.includes(n)) { let m = -1e9; for (let q = 0; q < 48; q++) m = Math.max(m, g.at((q / 48) * g.T).root.y); tops[n] = m; } }
  // the strides a second at a speed, and how long the stride is against the gaits' own there (null: stood still)
  const rateOf = (vv) => { const ns = FAM[fam].filter((q) => gaits[q]), top = gaits[ns[ns.length - 1]]; return Math.max(rate(Math.max(vv, 0.3)) / 2, vv / (top.pace * top.T)); };
  const reachOf = (vv, pr) => { const mixNow = weights(fam, vv).filter(([q]) => !gaits[q].pose), wm = mixNow.reduce((a, [, w]) => a + w, 0); if (!(wm > 0)) return null;
    const sg = mixNow.reduce((a, [q, w]) => a + w * gaits[q].pace * gaits[q].T, 0) / wm; return Math.max(0.35, Math.min(1.3, vv / pr / sg)); };
  let reach = 1, reachY = 1; // (reachY: the step's length as the hips feel it, following reach over about an eighth of a second, as a step is changed a step at a time)
  const sample = (mix, phi) => { const acc = {}, wsum = {}; let base = null, heavy = 0;
    for (const [n, w] of mix) { const g = gaits[n], P = g.pose ? g.pose : g.at(phi * g.T), f = flatten(P); if (w > heavy) { heavy = w; base = P; }
      if (!g.pose) for (const k of SW) f[k] = means[n][k] + (f[k] - means[n][k]) * reach;
      if (tops[n] != null && reachY < 1) f['root.y'] = tops[n] - (tops[n] - f['root.y']) * reachY * reachY;
      for (const [k, v] of Object.entries(f)) { acc[k] = (acc[k] ?? 0) + v * w; wsum[k] = (wsum[k] ?? 0) + w; } }
    for (const k of Object.keys(acc)) acc[k] = acc[k] / wsum[k] * Math.min(1, wsum[k]) + (k.startsWith('stretch.') ? 1 : 0) * (1 - Math.min(1, wsum[k]));
    const P = unflatten(base, acc); P.root = { ...P.root, x: 0 }; return P; };
  // (the share of the stride a foot is down: the moving gaits' own, by their weights; stood all but still, both down)
  const dutyOf = (mix) => { const mv = mix.filter(([n]) => !gaits[n].pose), wm = mv.reduce((a, [, w]) => a + w, 0); return wm < 0.15 ? 1 : mv.reduce((a, [n, w]) => a + w * gaits[n].d, 0) / wm; };
  const mixP = (A, B, u) => { const fa = flatten(A), fb = flatten(B), out = {}; for (const k of new Set([...Object.keys(fa), ...Object.keys(fb)])) out[k] = (fa[k] ?? fb[k]) * (1 - u) + (fb[k] ?? fa[k]) * u; const P = unflatten(u < 0.5 ? A : B, out); P.root = { ...P.root, x: 0 }; return P; };
  const ease = (u) => u * u * (3 - 2 * u), rate = o.stepRate;
  let phi = o.phi0 ?? 0, X = 0, fam = o.vAt(0) > up ? 'air' : 'feet', from = null, fromT = -1e9, wasDown = { L: true, R: true }; // (setting off already at a run's speed: in the air from the first step)
  const feet = { L: null, R: null }, gone = { L: false, R: false }, left = { L: null, R: null }, frames = [], ys = [], LEAVE = 0.18, legOf = (Q, s) => Object.fromEntries(['hip', 'knee', 'ankle', 'toe'].map((j) => [`${j}${s}`, { ...Q[`${j}${s}`] }]));
  let prevP = null, sunk = 0; const SINK = 3, walked = { L: true, R: true }; // (walked: a foot put down walking, which rolls up onto its ball behind, through a change into a jog too)
  // (one frame a step; o.lazy: worked out only as far as is asked for, frame by frame, carrying on from where it got to)
  let i = 0;
  const step = () => {
    const t = i / fps; let v = o.vAt(t);
    if (i) for (let k = 0; k < sub; k++) { const tt = t - (sub - k - 1) / (fps * sub), vv = o.vAt(tt), dt = 1 / (fps * sub), prev = phi;
      // (the stride turned over at the step rate for the speed, but never longer than the family's longest gait's
      // stride: past it, the steps quicken rather than the legs reaching further than they can)
      const pr = rateOf(vv); phi += dt * pr * Math.min(1, vv / 0.3); /* (stood still, the stride waits: the first step is taken from where the feet stand) */ X += (o.uAt ? o.uAt(tt) : vv / M) * dt; // (o.uAt: the body's own units a second along the ground, when the picture's scale is not the rig's)
      { const r = reachOf(vv, pr); if (r != null) { reach = r; reachY += (reach - reachY) * Math.min(1, dt / 0.12); } }
      // (a footfall: the right foot at 0, the left at 0.5; the change of family made there)
      const crossed = Math.floor(prev * 2) !== Math.floor(phi * 2);
      if (crossed && ((fam === 'feet' && vv > up) || (fam === 'air' && vv < down))) { from = fam; fam = fam === 'feet' ? 'air' : 'feet'; fromT = tt; } }
    if (!i) { const r = reachOf(v, rateOf(v)); if (r != null) reach = reachY = r; } // (set off at the stride the starting speed has)
    const mix = weights(fam, v); let P = sample(mix, phi), dm = dutyOf(mix);
    if (t - fromT < fade && from) { const u = ease((t - fromT) / fade), oldMix = weights(from, v); P = mixP(sample(oldMix, phi), P, u); dm = dutyOf(oldMix) * (1 - u) + dm * u; }
    // speeding up the body leans into it, slowing down it sits back (o.lean degrees a m/s² of change, the trunk's
    // share split as a back bends), the head held level against it
    { const acc = (o.vAt(t + 0.08) - o.vAt(Math.max(0, t - 0.08))) / 0.16, lean = Math.max(-8, Math.min(10, acc * (o.lean ?? 3)));
      P.lumbar = { ...P.lumbar, flex: P.lumbar.flex + lean * 0.35 }; P.chest = { ...P.chest, flex: P.chest.flex + lean * 0.65 }; P.neck = { ...P.neck, flex: P.neck.flex - lean * 0.4 }; P.head = { ...P.head, flex: P.head.flex - lean * 0.4 }; }
    // (a foot that has just left the ground eased from where its leg was into the swing the gaits give it, over a fifth
    // of a second: when the gait changes under it, its swing is not where its stance ended; eased before a foot is put
    // down too, so it is put down where it is drawn)
    const easeLeft = () => {
      for (const s of ['L', 'R']) if (!feet[s] && left[s] && t - left[s].t < LEAVE) { const u = (t - left[s].t) / LEAVE, w = 1 - u * u * (3 - 2 * u);
        for (const [j, vals] of Object.entries(left[s].leg)) { const q = { ...P[j] }; for (const [k, v] of Object.entries(vals)) if (typeof q[k] === 'number') q[k] = q[k] * (1 - w) + v * w; P[j] = q; } }
    };
    easeLeft();
    // which feet are down at this moment of the stride, at this mix of gaits
    const f = ((phi % 1) + 1) % 1, isDown = { R: f < dm || dm >= 1, L: ((f - 0.5 + 1) % 1) < dm || dm >= 1 };
    for (const s of ['L', 'R']) {
      // (a foot is put down only once it has come down to the ground: a change of gait that would have it down while it
      // is still in the air lets it finish its swing first, so it lands rather than being pulled down)
      if (isDown[s] && !feet[s]) { const J = fk(P, body).joints, pv = pivotOf(body, J, s), low = lowOf(P, body, s, J);
        if ((low < 0.25 || o.landAll) && !gone[s]) { feet[s] = [pv.at[0] - pv.fromHeel + X, body.F.footR * 0.7, pv.at[2]]; walked[s] = fam === 'feet'; } }
      if (!isDown[s]) { if (feet[s]) left[s] = { t, leg: legOf(prevP, s) }; feet[s] = null; gone[s] = false; } }
    // (the hips brought down where a straight leg cannot reach its footprint; and a drop that is no longer needed, as
    // that foot leaves, let go only as fast as hips rise (SINK units a second), not all in one frame)
    { let drop = 0; for (let pass = 0; pass < 2; pass++) for (const s of ['L', 'R']) if (feet[s]) { P = holdFoot(P, body, s, feet[s], X); if (walked[s] && pass === 0) P = rollUp(P, body, s, feet[s], X); if (pass === 0) { const sh = shortOf(P, body, s, feet[s]); if (sh > 1e-4) { P.root = { ...P.root, y: P.root.y - sh }; drop += sh; } } }
      const keepDown = sunk - SINK / fps - drop; if (i && keepDown > 1e-4) { P.root = { ...P.root, y: P.root.y - keepDown }; drop += keepDown; for (const s of ['L', 'R']) if (feet[s]) P = holdFoot(P, body, s, feet[s], X); }
      sunk = drop; }
    // (a foot left behind, its leg out straight and still short of it, as when the stride slows faster than the feet
    // can follow: it goes, as a foot pushing off does, rather than the leg locking and the body dragging it)
    for (const s of ['L', 'R']) if (feet[s]) { const J = fk(P, body).joints; if (P[`knee${s}`].flex < 9 && J[`ankle${s}`][0] < J[`hip${s}`][0] - 1.5 && shortOf(P, body, s, feet[s]) > 0.05) { left[s] = { t, leg: legOf(P, s) }; feet[s] = null; gone[s] = true; } }
    easeLeft(); // (and one that leaves now, from its leg as it was)
    const held = { L: feet.L, R: feet.R }; P = offGround(P, body, held);
    ys.push(P.root.y); const lag = Math.round(0.035 * fps), j = Math.max(1, ys.length - 1 - lag), vy = (ys[j] - ys[j - 1] ?? 0) * fps * M; P.headSway = Math.max(-0.4, Math.min(0.4, (vy || 0) * 0.28));
    P.world = X; P.downs = { ...(feet.L ? { L: feet.L } : {}), ...(feet.R ? { R: feet.R } : {}) };
    frames.push({ t, v, P, mix, fam }); prevP = P; i++;
  };
  const upTo = (n) => { while (i <= n) step(); return frames; };
  if (o.lazy) return { frames, upTo: (t) => upTo(Math.ceil(t * fps) + 1) };
  return upTo(Math.round(o.dur * fps));
}
