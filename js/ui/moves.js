// A move on the sport rig (docs/ANIMATION.md, "One sport at a time"): what the gaits are to running, this is to a roll,
// a kick, a catch. The body goes through keyed poses (each angle on an eased curve through its keys that never
// overshoots one, slow in and out where it turns); each foot is either held on its footprint or carried between two
// footprints on a low arc; the hips are carried along a path; and the legs are reached to the feet every frame, so a
// planted foot never slides and a stride lands where it is put.
//   move({ body, keys, root, prints, lift }) → (t) => the rig pose at t (its root.x the way travelled, P.downs the feet down)
//     keys:   [[t, P]] rig poses (body.js pose()), in time order; the legs' angles in them are where the legs go
//             between prints (the knees' bend, the feet's pitch), the rest is the pose
//     root:   [[t, x, z]] where the hips are over the ground (body units; z across, if they go across), eased through
//             its keys; or none (they stay at 0); which way the body faces is each key's root.yaw
//     prints: { L: [[land, lift, x, z, free]], R: [...] } each foot's footprints in turn: put down at land, held until
//             lift, its heel at (x, z) on the ground (z: across, + right); free: from this print's lift to the next's
//             landing the leg goes as the keys have it (a kick's swing), not carried along an arc; yaw: which way the
//             foot points on the ground (degrees, + to the left, as the body's yaw), a number or [[t, deg], …] for a foot
//             that turns while it is down, pivoting on its ball (the heel swinging round it); none: straight ahead
//     lift:   how high a foot is carried between prints (body units; 1.2)
import { fk, mixPose } from './body.js';
import { holdFoot, shortOf, pitchOf, offGround, flatten, unflatten, sited } from './bodyanim.js';

// a curve through (ts, vs) that eases in and out of each key where it turns there and passes through where it does not,
// never beyond a key's value between keys (Fritsch–Carlson); held flat before the first and after the last
export function track(ts, vs) {
  const n = ts.length; if (n === 1) return () => vs[0];
  const d = []; for (let i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i] || 1e-9));
  const m = ts.map((_, i) => (i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (3 * (ts[i + 1] - ts[i - 1])) / ((2 * ts[i + 1] - ts[i] - ts[i - 1]) / d[i - 1] + (ts[i + 1] + ts[i] - 2 * ts[i - 1]) / d[i])));
  return (x) => {
    if (x <= ts[0]) return vs[0]; if (x >= ts[n - 1]) return vs[n - 1];
    let i = 0; while (i < n - 2 && x > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], u = (x - ts[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

// keyed rig poses as eased curves, one an angle (those its names keep: keep(name))
function keyCurves(keys, keep = () => true) {
  const rows = keys.map(([, P]) => flatten(P)), ts = keys.map(([t]) => t), names = Object.keys(rows[0]).filter(keep);
  return { names, curves: Object.fromEntries(names.map((k) => [k, track(ts, rows.map((r) => r[k] ?? rows[0][k]))])) };
}
export function move(o) {
  const body = o.body, keys = o.keys.map(([t, P]) => [t, sited(P, body)]), lift = o.lift ?? 1.2, padY = body.F.footR * 0.7;
  const { names, curves } = keyCurves(keys);
  const rootX = o.root ? track(o.root.map(([t]) => t), o.root.map(([, x]) => x)) : () => 0, rootZ = o.root && o.root.some((r) => r[2] != null) ? track(o.root.map(([t]) => t), o.root.map(([, , z]) => z ?? 0)) : () => 0;
  const prints = o.prints || {}, ballOff = body.L.heel + body.L.ball, DEG = Math.PI / 180;
  // (a print's heading at t, and its heel then: a print that turns pivots on its ball, which stays where the first
  // heading put it)
  const yawAt = (p, t) => { const y = p[5]; if (y == null) return 0; if (typeof y === 'number') return y; return (p.yawT ??= track(y.map(([q]) => q), y.map(([, v]) => v)))(t); };
  const dirOf = (deg) => [Math.cos(deg * DEG), -Math.sin(deg * DEG)];
  const heelOf = (p, t) => { const y = p[5]; if (y == null || typeof y === 'number') return [p[2], p[3]]; const d0 = dirOf(yawAt(p, -1e9)), d = dirOf(yawAt(p, t)), bx = p[2] + ballOff * d0[0], bz = p[3] + ballOff * d0[1]; return [bx - ballOff * d[0], bz - ballOff * d[1]]; };
  const footing = (f, t) => { const h = heelOf(f.at, t); return { heelW: [h[0], padY, h[1]], dir: f.at[5] == null ? null : dirOf(yawAt(f.at, t)) }; };
  // (where a foot is at t: on a print, or between two)
  const footAt = (s, t) => {
    const ps = prints[s] || []; if (!ps.length) return null;
    if (t <= ps[0][1]) return { held: true, at: ps[0] };
    for (let i = 0; i < ps.length; i++) {
      const [land, up] = ps[i], nx = ps[i + 1]; if (t >= land && t <= up) return { held: true, at: ps[i] };
      // (a free swing: the keys' own, eased in from where the leg left the ground over its first 0.08 s and out onto its
      // landing over its last 0.1, where it is carried down as any step is)
      if (nx && t > up && t < nx[0]) {
        const u = (t - up) / (nx[0] - up), e = u * u * (3 - 2 * u), h0 = heelOf(ps[i], up), h1 = heelOf(nx, nx[0]), f = { held: false, u, x: h0[0] + (h1[0] - h0[0]) * e, z: h0[1] + (h1[1] - h0[1]) * e, rise: Math.sin(Math.PI * u) * lift };
        if (ps[i][5] != null || nx[5] != null) { const y0 = yawAt(ps[i], up), y1 = yawAt(nx, nx[0]); f.dir = dirOf(y0 + (y1 - y0) * e); } // (turned on the way from one heading to the next)
        if (ps[i][4]) { const a = Math.min(1, (t - up) / (ps[i][6] ?? 0.08)), b = Math.min(1, (nx[0] - t) / (ps[i][7] ?? 0.1)); /* (a print can say how long its swing eases in and out: [6], [7]) */ f.free = true; f.w = Math.min(a * a * (3 - 2 * a), b * b * (3 - 2 * b)); }
        return f;
      }
    }
    return { held: true, at: ps[ps.length - 1] };
  };
  // (the body as keyed and carried, before the feet: its pose at t)
  const posed = (t) => { const row = {}; for (const k of names) row[k] = curves[k](t); const P = unflatten(keys[0][1], row); P.root = { ...P.root, x: rootX(t), z: rootZ(t) }; return P; };
  // (how far the hips must come down at t for the planted legs to reach their prints)
  // (a foot on its way counts too: a stride reaching out for its print brings the hips down as it reaches, not as it lands)
  const need = (t) => { let P = posed(t), d = 0;
    for (let pass = 0; pass < 4; pass++) { let worst = 0; for (const s of ['L', 'R']) { const f = footAt(s, t); if (!f || f.free) continue; const ft = f.held ? footing(f, t) : { heelW: [f.x, padY + f.rise, f.z], dir: f.dir }, heelW = ft.heelW; P = holdFoot(P, body, s, heelW, 0, null, Math.max(-0.9, pitchOf(fk(P, body).joints, s)), !f.held, ft.dir); worst = Math.max(worst, shortOf(P, body, s, heelW)); }
      if (worst < 1e-3) break; P.root = { ...P.root, y: P.root.y - worst }; d += worst; } // (again until it reaches: a leg stretched far forward is short by more than one drop makes up)
    return d; };
  // (worked out ahead, a 120th of a second apart, and eased: the hips go down into a stride before it lands, never with
  // a drop in one frame; widened by a twentieth either side first, so the eased drop is never short of what is needed)
  // (worked out only around the moments asked for, each sample once: a move costs a few samples a frame, never the
  // whole of it at its first frame)
  const DT = 1 / 120, t0 = keys[0][0], t1 = keys[keys.length - 1][0], n = Math.ceil((t1 - t0) / DT) + 1, R = 6, raw = new Float64Array(n).fill(NaN), wd = new Float64Array(n).fill(NaN), ez = new Float64Array(n).fill(NaN);
  const cl = (i) => Math.max(0, Math.min(n - 1, i)), rawAt = (i) => { i = cl(i); if (Number.isNaN(raw[i])) raw[i] = need(t0 + i * DT); return raw[i]; };
  const wideAt = (i) => { i = cl(i); if (Number.isNaN(wd[i])) { let m = 0; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) m = Math.max(m, rawAt(j)); wd[i] = m; } return wd[i]; };
  const easedAt = (i) => { i = cl(i); if (Number.isNaN(ez[i])) { let a = 0, wsum = 0; for (let j = -R; j <= R; j++) { const wt = R + 1 - Math.abs(j); a += wideAt(i + j) * wt; wsum += wt; } ez[i] = a / wsum; } return ez[i]; };
  const dropAt = (t) => { const f = Math.max(0, Math.min(n - 1, (t - t0) / DT)), i = Math.floor(f), u = f - i; return easedAt(i) + (easedAt(i + 1) - easedAt(i)) * u; };
  return (t) => {
    let P = posed(t); P.root = { ...P.root, y: P.root.y - dropAt(t) };
    // (a planted foot's pitch no steeper than its toes can bend flat under it: past that the toes would go into the ground)
    const want = { L: Math.max(-0.9, pitchOf(fk(P, body).joints, 'L')), R: Math.max(-0.9, pitchOf(fk(P, body).joints, 'R')) }, held = {}, downs = {}, dirs = {};
    // (the planted feet first: where a straight leg cannot reach its print, the hips come down to it)
    for (let pass = 0; pass < 3; pass++) for (const s of ['L', 'R']) {
      const f = footAt(s, t); if (!f || !f.held) continue;
      const { heelW, dir } = footing(f, t); P = holdFoot(P, body, s, heelW, 0, null, want[s], false, dir); held[s] = heelW; downs[s] = heelW; if (dir) dirs[s] = dir;
      if (pass === 0) { const sh = shortOf(P, body, s, heelW); if (sh > 1e-4) P.root = { ...P.root, y: P.root.y - sh }; }
    }
    // (a foot on its way: carried along between its prints, up off the ground and down onto the next)
    for (const s of ['L', 'R']) { const f = footAt(s, t); if (!f || f.held) continue;
      if (!f.free) { P = holdFoot(P, body, s, [f.x, padY + f.rise, f.z], 0, null, want[s], true, f.dir); continue; }
      if (f.w >= 1) continue; // (all the keys')
      const C = holdFoot({ ...P }, body, s, [f.x, padY + f.rise, f.z], 0, null, want[s], true, f.dir), fa = flatten(P), fc = flatten(C), o = {};
      for (const k of Object.keys(fa)) o[k] = k.endsWith(`${s}.flex`) || k.endsWith(`${s}.abd`) || k.endsWith(`${s}.rot`) || k.endsWith(`${s}.up`) || k.endsWith(`${s}.inv`) ? fc[k] + (fa[k] - fc[k]) * f.w : fa[k];
      const keepP = P; P = unflatten(P, o); P.root = keepP.root; }
    P = offGround(P, body, held);
    P.downs = downs; P.dirs = dirs; P.world = 0; // (dirs: the way a turned foot points, where its print says)
    return P;
  };
}

// An action's upper body over a run's legs (a catch, a tag or a throw on the run): the run's own pose (a gaits run,
// with its feet held on the ground) with the arms, the shoulders, the chest, the neck and the head going through the
// action's keyed poses instead, by how much the action has taken over at t (fade: [[t, 0 … 1]], eased).
//   layer(base, keys, fade) → (t) => the eleven points with the rig's pose on them (pose.rig)
//     base: (t) => a pose with its rig pose on it (sportbody.js gaitRun); keys: [[t, P]] rig poses
const UPPER = ['chest', 'neck', 'head'], UPPER_SIDED = ['clav', 'shoulder', 'elbow', 'fore', 'wrist'];
const upperKey = (k) => UPPER.some((j) => k.startsWith(`${j}.`)) || UPPER_SIDED.some((j) => k.startsWith(`${j}L.`) || k.startsWith(`${j}R.`));
export function layer(base, keys, fade) {
  const { names, curves } = keyCurves(keys, upperKey), w = track(fade.map(([t]) => t), fade.map(([, v]) => v));
  const handAt = (t) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; return keys[i][1]; };
  return Object.assign((t) => {
    const p = base(t); if (!p || !p.rig) return p; const k = Math.max(0, Math.min(1, w(t))); if (k <= 0) return p;
    const f = flatten(p.rig), o = { ...f }; for (const n of names) o[n] = (f[n] ?? curves[n](t)) * (1 - k) + curves[n](t) * k;
    const R = unflatten(p.rig, o); if (k > 0.5) { const h = handAt(t); R.handL = h.handL; R.handR = h.handR; }
    R.downs = p.rig.downs; R.world = p.rig.world; R.headSway = p.rig.headSway;
    const q = p.slice(); Object.assign(q, p); q.rig = R; return q;
  }, { along: base.along, rig: true });
}
