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
export function curve(ts, vs, how = 'eased') {
  const { t, v } = periodic(ts, vs), n = t.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (t[i + 1] - t[i]));
  for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1) { m.push(i === 0 ? d[0] : d[n - 2]); continue; } m.push(how === 'through' ? (v[i + 1] - v[i - 1]) / (t[i + 1] - t[i - 1]) : d[i - 1] * d[i] <= 0 ? 0 : (3 * (t[i + 1] - t[i - 1])) / ((2 * t[i + 1] - t[i] - t[i - 1]) / d[i - 1] + (t[i + 1] + t[i] - 2 * t[i - 1]) / d[i])); }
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

// ---------- a cycle ----------
// keys: [{ name, at (share of the stride), P (a pose), stance: the feet down ('R', 'L', 'RL' or ''), side: the foot the
// key is about ('R': its own step) }] for the first step; the second is the first mirrored, half a stride on.
// o: { body, speed (units a second), stride (seconds), how: 'linear' | 'eased', overlap, squash, g (gravity, units a
// second a second), accents }. A walk has both feet down between steps and nothing in the air; a run has a flight.
const mod1 = (x) => ((x % 1) + 1) % 1;
export function cycle(keys, o) {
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
  const mk = (key, base, kind) => { const kn = knots(key, base); return curve(kn.map((q) => q[0]), kn.map((q) => q[1]), kind); };
  for (const key of keysOf) curves[key] = mk(key, ts.map((t, i) => [t, flats[i][key] ?? (key.startsWith('stretch.') ? 1 : 0)]), how);
  // the foot's pivot, rolled heel → ball (→ the toes flat): the heel while the toe is up, the ball once it tips forward
  const pitchOf = (J, s) => Math.atan2(J[`ball${s}`][1] - J[`heel${s}`][1], J[`ball${s}`][0] - J[`heel${s}`][0]);
  const flatLen = body.L.heel + body.L.ball, padY = body.F.footR * 0.7;
  const pivotOf = (J, s) => (pitchOf(J, s) > 0 ? { at: J[`heel${s}`], fromHeel: 0 } : { at: J[`ball${s}`], fromHeel: flatLen });
  const raw = (x) => { const o2 = {}; for (const k of keysOf) o2[k] = curves[k](mod1(x)); const P = unflatten(all[0].P, o2); P.root = { ...P.root, x: 0 }; return P; };
  // the root's way along the ground. A run: each foot's footprint fixed from its touchdown to its toe-off, so the body
  // goes over it exactly as far as the leg's geometry says, the rest of the stride in the air; eased through. A walk:
  // steadily (both feet share the ground between steps, and the legs reach to wherever the body is).
  let rootX = (ph) => S * ph;
  { // (each foot's touchdown at its share of the stride along the way; from there to its toe-off exactly as far as the
    // leg's geometry carries the body over the footprint; eased through, so the speed changes smoothly)
    const marks = runs.map((r) => { const A = fk(raw(r.t0), body).joints, B = fk(raw(r.t1), body).joints, pa = pivotOf(A, r.s), pb = pivotOf(B, r.s); return { t0: r.t0, t1: r.t1, D: pb.fromHeel - pa.fromHeel + pa.at[0] - pb.at[0] }; });
    const kn = []; for (const m of marks) { kn.push([m.t0, 0]); kn.push([mod1(m.t1), m.D - S * (m.t1 - m.t0)]); }
    const ord = kn.sort((a, b) => a[0] - b[0]).filter((q, i, a) => i === 0 || q[0] - a[i - 1][0] > 1e-9), xc = curve(ord.map((q) => q[0]), ord.map((q) => q[1]), 'eased'); rootX = (ph) => S * ph + xc(mod1(ph));
    o.contactUnits = marks.map((m) => m.D); o.flightUnits = flights.length ? (S - marks.reduce((a, m) => a + m.D, 0)) / marks.length : null; }
  const lag = (key) => (o.overlap ? lagOf(key) / T : 0);
  // the hips' height, eased. A run: on the thrown path in the air; on the ground a curve through the stance's keys that
  // leaves and meets that path at its own speed. A walk: a curve through the keys (up over the planted leg, down
  // between the steps), its speed through each key the mean of either side's
  const rootY = (f) => {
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
      const JA = fk(raw(r.t0), body).joints, pa = pivotOf(JA, r.s);
      const heelW = [pa.at[0] - pa.fromHeel + rootX(r.t0) + (n - back) * S, padY, pa.at[2]];
      const want = pitchOf(fk(P, body).joints, r.s); // (the foot's pitch the curves give: kept while the leg reaches)
      for (let it = 0; it < 4; it++) {
        const J = fk(P, body).joints, pv = pivotOf(J, r.s);
        const target = [heelW[0] + pv.fromHeel - X, heelW[1], heelW[2]], an = J[`ankle${r.s}`];
        P = legTo(P, body, r.s, [target[0] + an[0] - pv.at[0], target[1] + an[1] - pv.at[1], target[2] + an[2] - pv.at[2]]);
        const J2 = fk(P, body).joints, now = pitchOf(J2, r.s), a = P[`ankle${r.s}`];
        P[`ankle${r.s}`] = { ...a, flex: a.flex + (want - now) * (180 / Math.PI) };
        if (pitchOf(fk(P, body).joints, r.s) <= 0) P[`toe${r.s}`] = { up: Math.min(LIMITS.toe.up[1], Math.max(0, -now * (180 / Math.PI))) };
      }
      feet[r.s] = heelW;
      if (pass === 0) { const J3 = fk(P, body).joints, pv = pivotOf(J3, r.s), short = pv.at[1] - heelW[1]; if (short > 1e-4) P.root = { ...P.root, y: P.root.y - short }; }
    }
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
    const samp = Array.from({ length: N + 1 }, (_, i) => r.t0 + ((r.t1 - r.t0) * i) / N), poses = samp.map((x) => flatten(at(x * T)));
    const swing = all.filter((k) => inRun(r, k.at) == null);
    for (const ch of chans) { if (extra[ch]) extra[ch] = extra[ch].filter(([t]) => inRun(r, t) == null); baked[ch] = mk(ch, [...samp.map((x, i) => [x, poses[i][ch]]), ...swing.map((k) => [k.at, flatten(k.P)[ch] ?? 0])], 'eased'); }
  }
  return Object.assign((sec) => at(sec, baked), { runs, flights });
}
// a pose's joints outside their ranges (a cycle's frames are reached by the legs, so they are checked, not held)
export const outside = (P) => check(P);
export { pose };
