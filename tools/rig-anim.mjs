// Step 3 (docs/ANIMATION.md, "Step 3: animation principles"): the passed starting poses made into motion on the sport
// rig, made and captured at 60 frames a second, then tapered to the picture's 24. For the sprint (9 m/s) and the jog
// (3.5 m/s), three takes of one stride, same keys, same timing:
//   before  the keys mixed straight from one to the next (poses to poses), the feet held on the ground;
//   after   the principles: eased through the keys (slow in and out, no corners: arcs), the arms, hands and head
//           following (overlap, follow-through), the body gathered taking the weight and stretched driving off and in
//           the air (squash and stretch), the foot rolled heel to ball to toe on its spot of ground;
//   after at 24, the same motion sampled at the picture's rate.
// Measured on every 60th of a second (the checks below), drawn as strips, as arcs (the paths of the head, hands and
// feet through a stride), and as video side by side (real time and a quarter speed).
//   node tools/rig-anim.mjs <out dir> [gait …]
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { screen, W, E, S, K, H as HT, M, PALETTE } from '../js/ui/pix.js';
import { draw, fk, bodyOf, H, LIMITS, check, pose } from '../js/ui/body.js';
import { cycle, flatten, mirror, locomotion, pivotOf } from '../js/ui/bodyanim.js';
import { POSES, fit } from './rig-poses.mjs';
import { LOOK } from './rig-sheet.mjs';
import * as RC from '../js/ui/runcycle.js';
import { head3 } from '../js/ui/heads3d.js';
import { roundSize } from '../js/ui/channels/packing.js';

export const M_UNIT = 1.8 / H; // (metres a unit, a 1.8 m athlete)
const body = bodyOf('globall');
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
export const EXAGGERATE = { lean: 7, tilt: 4, toeOff: 7, flight: 8, fold: 10, push: 0.05, reach: 0.05, gather: 0, arms: 0.35, armsFwd: 0.1, cross: 10 };
const E_OF = { walk: 0, jog: 0.35, run: 0.65, sprint: 1 };
function exaggerate(P, w, e, X = EXAGGERATE) {
  if (!e) return P;
  const Q = JSON.parse(JSON.stringify(P)), add = (j, k, v) => { Q[j] = { ...Q[j], [k]: (Q[j]?.[k] ?? 0) + v }; };
  const tilt = X.tilt * e; add('root', 'tilt', tilt); add('hipL', 'flex', tilt); add('hipR', 'flex', tilt); // (the thighs kept where they were)
  add('lumbar', 'flex', X.lean * e * 0.35); add('chest', 'flex', X.lean * e * 0.65 - tilt * 0); add('neck', 'flex', -X.lean * e * 0.4); add('head', 'flex', -X.lean * e * 0.4);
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
export function gait(name, take) {
  const g = GAITS[name], d = RC.duty(g.pace), T = 2 / RC.stepRate(g.pace), when = { td: 0, mid: 0.45 * d, off: d, fly: d + 0.4 * (0.5 - d), hs: 0, load: d - 0.5, wmid: 0.3, term: 0.45 };
  const keys = g.keys.map(([pn, w, stc]) => { const p = POSES.find((q) => q.name === pn), want = g.reach ? { ...p.want, thigh: Object.fromEntries(Object.entries(p.want.thigh || {}).map(([s2, v]) => [s2, v * g.reach])), arm: Object.fromEntries(Object.entries(p.want.arm || {}).map(([s2, v]) => [s2, v * g.reach])) } : p.want, P = fit(p.base, want, body).P; let Q = P; if (take !== 'before') { if (g.squash[w]) Q.stretch = { ...g.squash[w] }; Q = exaggerate(Q, w, E_OF[name] ?? 0); } return { name: pn, at: when[w], P: Q, stance: stc, side: 'R', lift: p.lift || 0 }; });
  const o = { body, stride: T, speed: g.pace / M_UNIT, g: 9.81 / M_UNIT, how: take === 'before' ? 'linear' : 'eased', overlap: take !== 'before', squash: take !== 'before', kneeRoll: take !== 'before', accents: take === 'before' ? [] : g.accents, vault: take === 'before' || !g.vault ? null : { key: g.vault.key, amp: g.vault.cm / 100 / 2 / M_UNIT } };
  const at = cycle(keys, o);
  return { at, T, d, keys, o, pace: g.pace, name };
}

// ---------- the taper to the picture's rate ----------
// Sampled straight at 24 a second, a sprint's foot is down for 2.6 frames, so a touchdown or a toe-off can fall between
// two frames and never be seen (and with a stride of 11 frames exactly, the same ones are missed every stride). Tapered:
// the frames are laid so that each key moment lands on one (touchdown first, then toe-off, mid-stance, flight, as many
// as fit a frame apart), each moved no more than half a frame, and the frames between are spread evenly in between.
const PRIORITY = { touchdown: 0, 'toe-off': 1, 'mid-stance': 2, flight: 3 };
export function taper(G, fps = 24, strides = 4) {
  const ms = []; for (let n = 0; n <= strides; n++) for (const [half, flip] of [[0, false], [0.5, true]]) for (const k of G.keys) ms.push({ t: (n + k.at + half) * G.T, pr: PRIORITY[k.name.replace(/^\w+ /, '')] ?? 9 });
  ms.sort((a, b) => a.t - b.t);
  const taken = new Map(); for (const m of [...ms].sort((a, b) => a.pr - b.pr)) { const f = Math.round(m.t * fps); if (!taken.has(f)) taken.set(f, m.t); }
  const fs2 = [...taken.keys()].sort((a, b) => a - b);
  return (i) => { let k = 0; while (k < fs2.length - 2 && fs2[k + 1] <= i) k++; const f0 = fs2[k], f1 = fs2[k + 1]; return taken.get(f0) + ((i - f0) / (f1 - f0)) * (taken.get(f1) - taken.get(f0)); };
}

// ---------- the checks, every 60th of a second over a stride ----------
const D = 180 / Math.PI, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(...a);
export function measureTake(G, fps = 60, strides = 2, map = null) {
  const n = Math.round(G.T * fps * strides), frames = [];
  for (let i = 0; i <= n; i++) { const t = map ? map(i) : i / fps, P = G.at(t), sk = fk(P, body); frames.push({ t, P, sk, X: P.world }); }
  const base = new Map(fk(G.at(0), body).bones.map(([nm]) => [nm, 0]));
  const res = {};
  // bones: each its built length times its stretch
  let bone = 0; const L0 = new Map(fk({ ...frames[0].P, stretch: {} }, body).bones.map(([nm, , , l]) => [nm, l]));
  for (const f of frames) for (const [nm, , , l] of f.sk.bones) { const k = f.P.stretch?.[nm] ?? 1; bone = Math.max(bone, Math.abs(l - L0.get(nm) * k)); }
  res.bones = bone;
  // ranges: every joint of every frame (the legs reach, so nothing holds them)
  res.outside = frames.reduce((a, f) => a + check(f.P).length, 0); res.outsideWhat = [...new Set(frames.flatMap((f) => check(f.P).map((c) => `${c.joint}.${c.what}`)))];
  // the planted foot: its pivot on its footprint (world), frame to frame while down; and nothing under the ground
  let slide = 0, under = 0;
  for (let i = 1; i < frames.length; i++) for (const s of ['L', 'R']) { const a = frames[i - 1], b = frames[i]; if (!a.P.downs[s] || !b.P.downs[s]) continue;
    // (the pivot as the cycle rolls the foot: the heel while the toe is up, the ball once it tips forward), against
    // where that point of the footprint is on the ground
    const fl = body.L.heel + body.L.ball, err = (f) => { const J = f.sk.joints, up = J[`ball${s}`][1] > J[`heel${s}`][1], p = up ? J[`heel${s}`] : J[`ball${s}`], fp = f.P.downs[s]; return Math.hypot(p[0] + f.X - (fp[0] + (up ? 0 : fl)), p[1] - fp[1]); };
    slide = Math.max(slide, err(a), err(b)); }
  for (const f of frames) for (const s of ['L', 'R']) { const J = f.sk.joints, low = Math.min(J[`heel${s}`][1], J[`ball${s}`][1]) - body.F.footR * 0.7, tip = J[`toe${s}`][1] - body.F.footR * 0.45; under = Math.max(under, -Math.min(low, tip)); }
  res.slide = slide; res.under = under;
  // timing: frames a foot is down, a stride's frames
  res.down = frames.filter((f) => f.P.downs.R).length / strides; res.strideFrames = G.T * fps;
  // snaps: the biggest jump in an angle's speed from one frame to the next (degrees a frame, a frame on)
  const ch = frames.map((f) => flatten(f.P)), keys = Object.keys(ch[0]).filter((k) => !k.startsWith('root.') && !k.startsWith('stretch.'));
  let snap = { v: 0 };
  for (const k of keys) for (let i = 2; i < ch.length; i++) { const a = ch[i - 2][k], b = ch[i - 1][k], c = ch[i][k]; if ([a, b, c].some((x) => x == null)) continue; const j = Math.abs(c - 2 * b + a) * fps * fps; if (j > snap.v) snap = { v: j, k, t: frames[i - 1].t }; }
  res.snap = snap;
  // arcs: the paths of the head, the hands and the feet round the runner (the camera on the hips, as an animator looks at
  // them): a path drawn through its keys as one curve has no corners, so the hand or the foot never changes its
  // speed in a frame. Measured: each path's sharpest change of velocity from one frame to the next (its acceleration,
  // metres a second a second), against the path's average: a corner is a spike many times the average.
  const pts = { crown: 'crown', 'wrist L': 'wristL', 'wrist R': 'wristR', 'ankle L': 'ankleL', 'ankle R': 'ankleR', 'knee L': 'kneeL' }, arcs = {};
  for (const [nm, j] of Object.entries(pts)) { const acc = []; for (let i = 2; i < frames.length; i++) { const rel = (f) => sub(f.sk.joints[j], f.sk.joints.pelvis), a = rel(frames[i - 2]), b = rel(frames[i - 1]), c = rel(frames[i]); acc.push(len([0, 1, 2].map((k) => c[k] - 2 * b[k] + a[k])) * fps * fps * M_UNIT); }
    const mean = acc.reduce((x, y) => x + y, 0) / acc.length, mx = Math.max(...acc); arcs[nm] = { max: mx, spike: mx / mean }; }
  res.arcs = arcs;
  // slow in and out: at each turn of an angle (its speed changing sign), how fast it is still going there, against its
  // average speed (nought: it comes to rest at the turn)
  let turns = 0, eased = 0;
  for (const k of keys) { const sp = []; for (let i = 1; i < ch.length; i++) if (ch[i][k] != null && ch[i - 1][k] != null) sp.push(ch[i][k] - ch[i - 1][k]); const mean = sp.reduce((a, b) => a + Math.abs(b), 0) / sp.length; if (mean < 0.2) continue;
    for (let i = 1; i < sp.length; i++) if (sp[i - 1] * sp[i] < 0) { turns++; if (Math.min(Math.abs(sp[i - 1]), Math.abs(sp[i])) < 0.35 * mean) eased++; } }
  res.easedTurns = turns ? eased / turns : 1;
  // the hips' rise and fall (cm), the flight (frames)
  const ys = frames.map((f) => f.P.root.y); res.bob = (Math.max(...ys) - Math.min(...ys)) * M_UNIT * 100;
  // the hips' path up and down: its sharpest change of speed (m/s²; a landing's jolt is a few g, a jump in the path is
  // hundreds)
  res.hipsJolt = 0; for (let i = 2; i < ys.length; i++) res.hipsJolt = Math.max(res.hipsJolt, Math.abs(ys[i] - 2 * ys[i - 1] + ys[i - 2]) * fps * fps * M_UNIT);
  res.flight = frames.filter((f) => !f.P.downs.L && !f.P.downs.R).length / strides;
  return { res, frames };
}

// ---------- drawing ----------
const ANIMAL = 'fox', HEAD = { head3: head3(ANIMAL, { size: roundSize(ANIMAL) }), head3size: roundSize(ANIMAL) };
export function cellOf(P, X, o = {}) {
  const w = o.w ?? 70, h = o.h ?? 100, z = o.z ?? 3.4, s = screen(w, h), gy = h - 8; s.fill(HT);
  s.rect(0, gy + 1, w, h - gy, M);
  for (let m = -3; m < 12; m++) { const x = Math.round(m * 16 - ((((X * z) % 16) + 16) % 16)); s.rect(x, gy + 2, 3, 1, E); }
  draw(s, P, LOOK, { x: w / 2 - 4, y: gy, z, yaw: 0, body, ...HEAD, head3: head3(o.animal ?? ANIMAL, { size: roundSize(o.animal ?? ANIMAL), sway: P.headSway || 0 }), head3size: roundSize(o.animal ?? ANIMAL) });
  if (o.label) { s.rect(0, 0, o.label.length * 4 + 3, 7, K); s.text(o.label, 2, 1, W); }
  if (o.bar != null) s.rect(0, h - 3, w, 3, o.bar ? K : M);
  return s;
}
// the paths of the head, the hands and the feet over a stride, round the runner at the touchdown
export function arcCell(G, label) {
  const w = 150, h = 150, z = 4.4, s = screen(w, h), gy = h - 12, cx = w / 2 - 6; s.fill(HT); s.rect(0, gy + 1, w, h - gy, M);
  const P0 = G.at(0); draw(s, P0, LOOK, { x: cx, y: gy, z, yaw: 0, body, ...HEAD });
  for (let i = 0; i < s.px.length; i++) if (s.px[i] !== HT && i < gy * w) s.px[i] = s.px[i] === K || s.px[i] === S ? E : W; // (the runner ghosted, the paths over it)
  const n = Math.round(G.T * 60), J0 = fk(P0, body).joints;
  for (let i = 0; i < n; i++) { const P = G.at(i / 60), J = fk(P, body).joints;
    for (const [j, c] of [['crown', K], ['wristL', S], ['wristR', K], ['ankleL', S], ['ankleR', K], ['kneeL', S], ['pelvis', K]]) { const p = J[j]; s.rect(Math.round(cx + p[0] * z), Math.round(gy - p[1] * z), 2, 2, c); } }
  s.rect(0, 0, label.length * 4 + 3, 7, K); s.text(label, 2, 1, W);
  return s;
}
const RGB = Object.values(PALETTE).map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
// video: panels side by side, each a take, at 60 frames a second, nearest-neighbour enlarged
function video(file, panels, seconds, slow = 1, scale = 4) {
  const fps = 60, n = Math.round(seconds * fps), w0 = panels.reduce((a, p) => a + p.w + 2, -2), h0 = panels[0].h, W2 = w0 * scale, H2 = h0 * scale;
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W2}x${H2}`, '-r', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', file], { input: frames(), maxBuffer: 1 << 30 });
  if (ff.status) throw new Error(String(ff.stderr));
  function frames() {
    const buf = Buffer.alloc(W2 * H2 * 3 * n);
    for (let f = 0; f < n; f++) { const t = f / fps / slow; let ox = 0;
      for (const p of panels) { const s = p.frame(t); for (let y = 0; y < H2; y++) for (let x = 0; x < p.w * scale; x++) { const c = RGB[s.px[Math.floor(y / scale) * p.w + Math.floor(x / scale)]] || [255, 0, 255], i = (f * W2 * H2 + y * W2 + ox * scale + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; } ox += p.w + 2; } }
    return buf;
  }
}

// ---------- going from one gait to another ----------
// a body speeding up from standing through the walk, the jog, the run and the sprint and slowing back to a stand
export const PROFILE = [[0, 0], [1, 0], [2.4, 1.3], [4, 1.3], [5.2, 3.5], [6.6, 5], [8.6, 9], [10, 9], [12.5, 3.5], [13.8, 1.3], [15.4, 1.3], [16.6, 0], [17.5, 0]];
export const speedAt = (prof) => (t) => { let i = 0; while (i < prof.length - 2 && t > prof[i + 1][0]) i++; const [t0, v0] = prof[i], [t1, v1] = prof[i + 1], u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))), e = u * u * (3 - 2 * u); return v0 + (v1 - v0) * e; };
export function transitions(prof = PROFILE, fps = 60) {
  const gs = {}; for (const n of Object.keys(GAITS)) { const G = gait(n, 'after'); gs[n] = { pace: G.pace, at: G.at, T: G.T, d: G.d }; }
  const st = POSES.find((q) => q.name === 'stand'), S0 = pose(st.base); S0.root = { ...S0.root, y: fk(S0, body).ground };
  gs.stand = { pace: 0, pose: S0 };
  return locomotion(gs, { body, vAt: speedAt(prof), dur: prof[prof.length - 1][0], fps, stepRate: RC.stepRate });
}
export function measureFrames(frames, fps = 60) {
  const r = { slide: 0, under: 0, outside: 0, bones: 0, snap: { v: 0 }, jolt: 0 }, fl = body.L.heel + body.L.ball, L0 = new Map(fk({ ...frames[0].P, stretch: {} }, body).bones.map(([nm, , , l]) => [nm, l]));
  const chs = frames.map((f) => flatten(f.P));
  frames.forEach((f, i) => { const sk = fk(f.P, body), J = sk.joints; r.outside += check(f.P).length;
    for (const [nm, , , l] of sk.bones) r.bones = Math.max(r.bones, Math.abs(l - L0.get(nm) * (f.P.stretch?.[nm] ?? 1)));
    for (const s of ['L', 'R']) { const fp = f.P.downs[s]; if (fp) { const pv = pivotOf(body, J, s); r.slide = Math.max(r.slide, Math.hypot(pv.at[0] + f.P.world - (fp[0] + pv.fromHeel), pv.at[1] - fp[1])); }
      const low = Math.min(J[`heel${s}`][1] - body.F.footR * 0.7, J[`ball${s}`][1] - body.F.footR * 0.7, J[`toe${s}`][1] - body.F.footR * 0.45); r.under = Math.max(r.under, -low); }
    if (i >= 2) { for (const k of Object.keys(chs[i])) { if (k.startsWith('root.') || k.startsWith('stretch.')) continue; const a = chs[i - 2][k], b = chs[i - 1][k], c = chs[i][k]; if ([a, b, c].some((x) => x == null)) continue; const j = Math.abs(c - 2 * b + a) * fps * fps; if (j > r.snap.v) r.snap = { v: j, k, t: frames[i - 1].t }; }
      r.jolt = Math.max(r.jolt, Math.abs(frames[i].P.root.y - 2 * frames[i - 1].P.root.y + frames[i - 2].P.root.y) * fps * fps * M_UNIT); } });
  return r;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dir = 'rig-anim', ...which] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
  const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv;
  // the four gaits side by side, each at its own pace (the ground going by under each at that pace): at 60, tapered to
  // 24, and at a quarter speed
  if (!which.length) {
    const names = Object.keys(GAITS), gs = names.map((n) => gait(n, 'after')), lab = (n) => `${n.toUpperCase()} ${GAITS[n].pace} M/S`;
    const at60 = gs.map((G, i) => ({ w: 100, h: 120, frame: (t) => { const P = G.at(Math.floor(t * 60 + 1e-9) / 60); return cellOf(P, P.world, { w: 100, h: 120, z: 3.6, label: lab(names[i]) }); } }));
    const at24 = gs.map((G, i) => { const tp = taper(G, 24, 40); return { w: 100, h: 120, frame: (t) => { const P = G.at(tp(Math.floor(t * 24 + 1e-9))); return cellOf(P, P.world, { w: 100, h: 120, z: 3.6, label: lab(names[i]) }); } }; });
    // and the four at their keys, a row each, so the bodies can be set side by side
    const kc = []; gs.forEach((G, i) => { for (const k of G.keys) { const P = G.at(k.at * G.T); kc.push(cellOf(P, P.world, { w: 100, h: 120, z: 3.6, label: `${names[i].toUpperCase()} ${k.name.replace(/^\w+ /, '').toUpperCase()}` })); } while (kc.length % 4) { const sc = screen(100, 120); sc.fill(M); kc.push(sc); } });
    sheet(kc, `${dir}/gaits-keys.png`, 4, 3);
    // the heads' soft parts through a sprint stride: each animal with a soft part, a frame every 2/60 s
    { const G = gs[names.indexOf('sprint')], hc = [], { SOFT } = await import('../js/ui/heads3d.js'), soft = Object.keys(SOFT);
      for (const an of soft) for (let i = 0; i < 14; i++) { const P = G.at((i * 2) / 60); hc.push(cellOf(P, P.world, { w: 76, h: 110, z: 3.6, animal: an, label: i ? String(i * 2) : `${an.toUpperCase()} ${(P.headSway * 57.3).toFixed(0)}` })); }
      sheet(hc, `${dir}/heads-sway.png`, 14, 2); }
    video(`${dir}/gaits.mp4`, at60, 4); video(`${dir}/gaits-24.mp4`, at24, 4); video(`${dir}/gaits-quarter.mp4`, at60, 8, 0.25);
  }
  // speeding up from a stand to a sprint and back, the camera running with the body
  if (!which.length || which.includes('transitions')) {
    const fr = transitions(), r = measureFrames(fr);
    console.log(`\ntransitions (${fr.length} frames at 60): slide ${r.slide.toFixed(3)} u; under ${r.under.toFixed(2)} u; outside ${r.outside}; bones ${r.bones.toExponential(1)}; snap ${(r.snap.v / 1000).toFixed(0)}k°/s² (${r.snap.k} at ${r.snap.t?.toFixed(2)}s); hips sharpest ${r.jolt.toFixed(0)} m/s²`);
    const lab = (f) => `${f.v.toFixed(1)} M/S ${f.mix.map(([n, w]) => (w > 0.99 ? n : `${n} ${Math.round(w * 100)}`)).join(' ').toUpperCase()}`;
    video(`${dir}/transitions.mp4`, [{ w: 150, h: 120, frame: (t) => { const f = fr[Math.min(fr.length - 1, Math.floor(t * 60 + 1e-9))]; return cellOf(f.P, f.P.world, { w: 150, h: 120, z: 3.6, label: lab(f) }); } }], fr.length / 60);
    video(`${dir}/transitions-half.mp4`, [{ w: 150, h: 120, frame: (t) => { const f = fr[Math.min(fr.length - 1, Math.floor(t * 60 + 1e-9))]; return cellOf(f.P, f.P.world, { w: 150, h: 120, z: 3.6, label: lab(f) }); } }], fr.length / 60 * 2, 0.5);
    const cells = []; for (let i = 0; i < fr.length; i += 15) cells.push(cellOf(fr[i].P, fr[i].P.world, { w: 100, h: 120, z: 3.6, label: `${fr[i].t.toFixed(2)}S ${fr[i].v.toFixed(1)}` }));
    while (cells.length % 12) { const sc = screen(100, 120); sc.fill(M); cells.push(sc); } sheet(cells, `${dir}/transitions.png`, 12, 2);
    if (which.includes('transitions')) process.exit(0);
  }
  for (const name of which.length ? which : Object.keys(GAITS)) {
    const takes = { before: gait(name, 'before'), after: gait(name, 'after') }, out = {};
    for (const [tk, G] of Object.entries(takes)) out[tk] = measureTake(G).res;
    const a24 = measureTake(takes.after, 24).res, tp = taper(takes.after), t24 = measureTake(takes.after, 24, 2, tp).res;
    const f = (r) => `bones ${r.bones.toExponential(1)}; outside ${r.outside}${r.outsideWhat.length ? ` (${r.outsideWhat.join(', ')})` : ''}; slide ${r.slide.toFixed(3)} u; under ${r.under.toFixed(2)} u; down ${r.down.toFixed(1)} fr of ${r.strideFrames.toFixed(1)}; flight ${r.flight.toFixed(1)} fr; snap ${(r.snap.v / 1000).toFixed(0)}k°/s² (${r.snap.k} at ${r.snap.t?.toFixed(3)}s); arcs (peak acceleration, × its average) ${Object.entries(r.arcs).map(([k, v]) => `${k} ${v.max.toFixed(0)} m/s² ×${v.spike.toFixed(1)}`).join(', ')}; eased turns ${(r.easedTurns * 100).toFixed(0)}%; hips bob ${r.bob.toFixed(1)} cm, sharpest ${r.hipsJolt.toFixed(0)} m/s²`;
    console.log(`\n${name} (${takes.after.pace} m/s, a stride ${takes.after.T.toFixed(3)} s, a foot down ${(takes.after.d * takes.after.T).toFixed(3)} s; ${takes.after.o.flightUnits != null ? `in the stance the body goes ${takes.after.o.contactUnits.map((u) => (u * M_UNIT).toFixed(2)).join(' / ')} m, in the air ${(takes.after.o.flightUnits * M_UNIT).toFixed(2)} m` : `both feet down ${((takes.after.d - 0.5) * takes.after.T).toFixed(3)} s each step, never in the air; a stride ${(takes.after.pace * takes.after.T).toFixed(2)} m`})`);
    // the taper to 24: where each key moment falls among the picture's frames (a 24th of a second each)
    const G = takes.after, moments = [...G.keys.map((k) => [k.name.replace(/^\w+ /, ''), k.at]), ...G.keys.map((k) => [`${k.name.replace(/^\w+ /, '')} (other foot)`, k.at + 0.5])].sort((a, b) => a[1] - b[1]);
    console.log(`  at 24: ${moments.map(([nm, at]) => { const fr = at * G.T * 24, off = Math.abs(fr - Math.round(fr)); return `${nm} frame ${fr.toFixed(2)}${off <= 0.25 ? ' (caught)' : ` (between: ${(off / 24 * 1000).toFixed(0)} ms off)`}`; }).join('; ')}`);
    console.log(`  before @60: ${f(out.before)}`); console.log(`  after  @60: ${f(out.after)}`); console.log(`  after  @24: ${f(a24)}`); console.log(`  tapered @24: ${f(t24)}`);
    // strips: a stride of each take
    const cols = 15, cells = [], pad = () => { while (cells.length % cols) { const s = screen(70, 100); s.fill(M); cells.push(s); } };
    for (const [lab, G, fps, mp] of [['BEFORE 60', takes.before, 60], ['AFTER 60', takes.after, 60], ['AFTER 24', takes.after, 24], ['TAPERED 24', takes.after, 24, tp]]) {
      const n = Math.round(G.T * fps); for (let i = 0; i < n; i++) { const P = G.at(mp ? mp(i) : i / fps); cells.push(cellOf(P, P.world, { label: i === 0 ? lab : String(i), bar: P.downs.L || P.downs.R ? 1 : 0 })); } pad(); }
    sheet(cells, `${dir}/${name}-strips.png`, cols, 2);
    sheet([arcCell(takes.before, 'BEFORE: ARCS'), arcCell(takes.after, 'AFTER: ARCS')], `${dir}/${name}-arcs.png`, 2, 3);
    const panel = (G, fps, label, mp) => ({ w: 110, h: 120, frame: (t) => { const i = Math.floor(t * fps + 1e-9), tt = mp ? mp(i) : i / fps, P = G.at(tt); return cellOf(P, P.world, { w: 110, h: 120, z: 3.8, label }); } });
    const ps = [panel(takes.before, 60, 'BEFORE 60'), panel(takes.after, 60, 'AFTER 60'), panel(takes.after, 24, 'AFTER 24'), panel(takes.after, 24, 'TAPERED 24', taper(takes.after, 24, 40))];
    video(`${dir}/${name}.mp4`, ps, takes.after.T * 6, 1); video(`${dir}/${name}-quarter.mp4`, ps, takes.after.T * 3 * 4, 0.25);
  }
}
