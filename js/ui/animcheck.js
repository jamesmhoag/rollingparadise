// The animation's automatic checks (docs/ANIMATION.md, "Judging the animation"): what a machine can tell about a move
// from its poses, frame by frame at the picture's 24 a second, before anyone looks at it. Each takes a run of poses
// (pix.js's eleven joints: head, neck, hip, the far arm, the near arm, the far leg, the near leg; facing right, y down,
// the ground at 0) and returns what it found, worst first: [] when the move passes.
//   bones(frames, o)      every bone one length all the way through (o.tol: the share it may give, 0.02)
//   limits(frames)        every joint inside what a body can do: a knee or an elbow never bent backward or past closed,
//                         the hip not flexed past the chest or stretched far behind, the head not snapped back on the neck
//   slide(track)          a foot on the ground stays on its spot of ground: track [{ pose, x (where the pose's 0 is on
//                         the ground, units), planted: [far, near] }]; the point that stays put is the ball of the foot
//                         when the pose says the heel is up (pose.pitch), the foot's point otherwise
//   balance(pose)         standing still, the weight is over the feet: the body's centre of mass between the back of the
//                         rear heel and the front foot's toe (a body's segments by their share of its weight)
//   snaps(frames, o)      no pose jumps: no joint moving several times further in one frame than its neighbours do
//                         (a pop), and no joint's speed changing all at once (a jerk) where the move does not do that;
//                         with o.at(frame) (the move drawn at any moment), a fast move spread over the frame is not a pop
//   easing(frames, keys)  every move eased in and out: at each key (frame numbers where one move hands to the next) the
//                         joints neither start nor stop dead; their speed carries over the key
import { HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from './pix.js';
import { FOOT } from './runcycle.js';

const R = 180 / Math.PI, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const NAMES = ['head', 'neck', 'hips', 'far elbow', 'far hand', 'near elbow', 'near hand', 'far knee', 'far foot', 'near knee', 'near foot'];
export const BONES = [['trunk', HIP, NECK], ['neck', NECK, HEAD], ['far upper arm', NECK, EB], ['far forearm', EB, HB], ['near upper arm', NECK, EF], ['near forearm', EF, HF], ['far thigh', HIP, KB], ['far shin', KB, FB], ['near thigh', HIP, KF], ['near shin', KF, FF]];
export function bones(frames, o = {}) {
  const tol = o.tol ?? 0.02, out = [];
  for (const [name, a, b] of BONES) {
    const L = frames.map((p) => d(p[a], p[b])), lo = Math.min(...L), hi = Math.max(...L), mid = (lo + hi) / 2;
    if (hi - lo > tol * mid * 2) out.push({ check: 'bones', what: name, lo: +lo.toFixed(2), hi: +hi.toFixed(2), frame: L.indexOf(hi - mid > mid - lo ? hi : lo), msg: `${name} ${lo.toFixed(2)}–${hi.toFixed(2)} units` });
  }
  return out;
}
// (an angle in degrees forward of straight down, of the bone from a to b: 0 hanging, 90 pointing ahead, −90 behind)
const down = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * R;
const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
// the joints' angles: knee and elbow bend (degrees: 0 straight, positive the way each folds), the hip's flexion
// (the thigh forward of the trunk's line), the neck's bend from the trunk
export function angles(p) {
  const trunk = down(p[NECK], p[HIP]); // (the trunk's lean: the hips' direction from the neck, 0 upright, positive leant forward... as a downward line from the neck)
  const lean = wrap(-trunk); // (positive: leant forward)
  return {
    kneeB: wrap(down(p[HIP], p[KB]) - down(p[KB], p[FB])), kneeF: wrap(down(p[HIP], p[KF]) - down(p[KF], p[FF])),
    elbowB: wrap(down(p[EB], p[HB]) - down(p[NECK], p[EB])), elbowF: wrap(down(p[EF], p[HF]) - down(p[NECK], p[EF])),
    hipB: wrap(down(p[HIP], p[KB]) + lean), hipF: wrap(down(p[HIP], p[KF]) + lean),
    neck: wrap(down(p[HEAD], p[NECK]) - down(p[NECK], p[HIP])), lean,
  };
}
// the ranges a body has (degrees), with a little play for the drawing: a knee from just past straight to heel on the
// thigh; an elbow the same, folding forward; the hip from 35° behind the trunk to 130° up in front of it (a high knee in
// a sprint is about 90°, a kick's follow-through 120°); the head no more than 50° off the trunk's line
export const LIMITS = { knee: [-6, 155], elbow: [-6, 155], hip: [-40, 135], neck: [-50, 50] };
export function limits(frames) {
  const out = [];
  frames.forEach((p, f) => {
    const a = angles(p), chk = (k, v, [lo, hi], what) => { if (v < lo || v > hi) out.push({ check: 'limits', what, frame: f, value: +v.toFixed(1), msg: `${what} ${v.toFixed(0)}° (a body: ${lo}° to ${hi}°) at frame ${f}` }); };
    chk('k', a.kneeB, LIMITS.knee, 'far knee'); chk('k', a.kneeF, LIMITS.knee, 'near knee');
    chk('e', a.elbowB, LIMITS.elbow, 'far elbow'); chk('e', a.elbowF, LIMITS.elbow, 'near elbow');
    chk('h', a.hipB, LIMITS.hip, 'far hip'); chk('h', a.hipF, LIMITS.hip, 'near hip'); chk('n', a.neck, LIMITS.neck, 'neck');
  });
  return out;
}
// where a planted foot holds the ground: the ball of the foot when the heel is up, the foot's own point when it is flat
// (a foot with its pitch given holds the ground with its ball, FOOT ahead of the ankle, flat or up on it; one landing on
// its heel, toe up, is turning on the heel, which holds where the flat foot's ball will come down)
// (a pose without a pitch stands flat: its ball is on the ground too, FOOT ahead of the ankle; measured there, a foot
// handed from one kind of pose to the other is measured at the same point)
// (a pose may say where each planted foot holds the ground, pose.hold [far, near]: the sport rig's foot rolls on its
// print heel to ball, so the point it holds is its print, not the ball)
export const holdX = (p, i) => { if (p.hold && p.hold[i] != null) return p.hold[i]; const f = i === 0 ? p[FB] : p[FF], pt = p.pitch ? p.pitch[i] : null; return f[0] + FOOT * Math.cos(Math.max(0, pt ?? 0)); };
export function slide(track, o = {}) {
  const tol = o.tol ?? 0.12, out = []; // (units a frame: a pixel at the close-ups' scale is about a third of one)
  for (let f = 1; f < track.length; f++) {
    const a = track[f - 1], b = track[f];
    for (const i of [0, 1]) {
      const down = (t) => (t.planted ? t.planted[i] : t.pose.pitch ? t.pose.pitch[i] != null : t.pose[i === 0 ? FB : FF][1] > -0.15), was = down(a), is = down(b); // (a pose that says which feet are down, by its pitch, is taken at its word)
      if (!was || !is) continue;
      const m = Math.abs(b.x + holdX(b.pose, i) - (a.x + holdX(a.pose, i)));
      if (m > tol) out.push({ check: 'slide', what: i ? 'near foot' : 'far foot', frame: f, value: +m.toFixed(2), msg: `${i ? 'near' : 'far'} foot slid ${m.toFixed(2)} units on the ground at frame ${f}` });
    }
  }
  return out.sort((p, q) => q.value - p.value);
}
// a body's weight by its parts (Dempster's shares): the trunk with the head and neck about 58%, each thigh 10%, each shin
// and foot 6%, each upper arm 3%, each forearm and hand 2%
export function centreOfMass(p) {
  const mid = (a, b, t = 0.5) => [p[a][0] + (p[b][0] - p[a][0]) * t, p[a][1] + (p[b][1] - p[a][1]) * t];
  const parts = [[mid(HIP, NECK, 0.6), 0.5], [mid(NECK, HEAD, 0.6), 0.08], [mid(HIP, KB, 0.43), 0.1], [mid(HIP, KF, 0.43), 0.1], [mid(KB, FB, 0.45), 0.06], [mid(KF, FF, 0.45), 0.06], [mid(NECK, EB, 0.44), 0.03], [mid(NECK, EF, 0.44), 0.03], [mid(EB, HB, 0.5), 0.02], [mid(EF, HF, 0.5), 0.02]];
  const w = parts.reduce((s, q) => s + q[1], 0); return [parts.reduce((s, q) => s + q[0][0] * q[1], 0) / w, parts.reduce((s, q) => s + q[0][1] * q[1], 0) / w];
}
export function balance(p, o = {}) {
  const heel = 0.6, margin = o.margin ?? 0.3, feet = [FB, FF].filter((f) => p[f][1] > -0.3); if (!feet.length) return [{ check: 'balance', msg: 'standing with no foot on the ground' }];
  const lo = Math.min(...feet.map((f) => p[f][0])) - heel - margin, hi = Math.max(...feet.map((f) => p[f][0])) + FOOT + margin, c = centreOfMass(p)[0];
  return c < lo || c > hi ? [{ check: 'balance', value: +c.toFixed(2), msg: `the weight (x ${c.toFixed(2)}) is off the feet (${lo.toFixed(2)} to ${hi.toFixed(2)})` }] : [];
}
// (frame-to-frame moves of each joint, and their changes)
const moves = (frames) => frames.slice(1).map((p, f) => p.map((q, j) => [q[0] - frames[f][j][0], q[1] - frames[f][j][1]]));
// (when the move can be drawn between frames, o.at(frame) → pose: a frame's big move that is spread over the time
// between the frames is a fast move, not a pop; a pop is a jump, most of it in an instant)
function smooth(at, f, j, m) {
  if (!at) return false; let big = 0, prev = at(f);
  for (let k = 1; k <= 8; k++) { const q = at(f + k / 8); big = Math.max(big, Math.hypot(q[j][0] - prev[j][0], q[j][1] - prev[j][1])); prev = q; }
  return big < m * 0.4;
}
// (… and a change of speed spread over the two frames either side of it is a turn, not a jerk: a jerk is the speed
// changing in an instant. Measured by the speed at eighths of a frame: the biggest single change of it against the
// whole change across the frame)
function gradual(at, f, j) {
  if (!at) return false; const sp = []; let prev = at(f - 1);
  for (let k = 1; k <= 16; k++) { const q = at(f - 1 + k / 8); sp.push([(q[j][0] - prev[j][0]) * 8, (q[j][1] - prev[j][1]) * 8]); prev = q; }
  let big = 0; for (let k = 1; k < sp.length; k++) big = Math.max(big, Math.hypot(sp[k][0] - sp[k - 1][0], sp[k][1] - sp[k - 1][1]));
  const all = Math.hypot(sp[15][0] - sp[0][0], sp[15][1] - sp[0][1]); return big < Math.max(all, 1e-6) * 0.45;
}
export function snaps(frames, o = {}) {
  const out = [], mv = moves(frames), pop = o.pop ?? 3, jerk = o.jerk ?? 4, floor = o.floor ?? 0.35;
  for (let j = 0; j < 11; j++) {
    const sp = mv.map((m) => Math.hypot(m[j][0], m[j][1])), acc = mv.slice(1).map((m, f) => Math.hypot(m[j][0] - mv[f][j][0], m[j][1] - mv[f][j][1]));
    // (a pop: a frame's move several times the larger of the moves either side of it)
    for (let f = 1; f < sp.length - 1; f++) { const nb = Math.max(sp[f - 1], sp[f + 1]); if (sp[f] > floor && sp[f] > pop * nb && !smooth(o.at, f, j, sp[f])) out.push({ check: 'snaps', kind: 'pop', what: NAMES[j], frame: f + 1, value: +sp[f].toFixed(2), msg: `${NAMES[j]} jumps ${sp[f].toFixed(2)} units at frame ${f + 1} (${nb.toFixed(2)} either side)` }); }
    // (a jerk: its speed changing at once by several times the move's own run of changes)
    // (measured against the frames round it, half a second either way: a run's legs change speed far more than a stop's)
    const near = (f) => { let n = 0, q = 0; for (let g = Math.max(0, f - 6); g <= Math.min(acc.length - 1, f + 6); g++) if (g !== f) { q += acc[g] * acc[g]; n++; } return Math.sqrt(q / Math.max(1, n)); };
    acc.forEach((a, f) => { const rms = near(f); if (a > floor && a > jerk * rms && !gradual(o.at, f + 1, j)) out.push({ check: 'snaps', kind: 'jerk', what: NAMES[j], frame: f + 1, value: +a.toFixed(2), msg: `${NAMES[j]} jerks at frame ${f + 1} (its speed changes ${a.toFixed(2)} units a frame, ${(a / Math.max(1e-6, rms)).toFixed(1)}× its usual)` }); });
  }
  return out.sort((p, q) => q.value - p.value);
}
export function easing(frames, keys, o = {}) {
  const out = [], mv = moves(frames), tol = o.tol ?? 0.6, floor = o.floor ?? 0.3;
  for (const k of keys) {
    if (k < 2 || k > mv.length - 1) continue;
    for (let j = 0; j < 11; j++) {
      const a = mv[k - 2][j], b = mv[k - 1][j], c = mv[k][j], before = Math.hypot(b[0] - a[0], b[1] - a[1]), at = Math.hypot(c[0] - b[0], c[1] - b[1]);
      // (at the key its speed changes far more than it was changing just before: a start or a stop not eased)
      if (at > floor && at > before * (1 + 1 / tol) + floor && !gradual(o.at, k, j)) out.push({ check: 'easing', what: NAMES[j], frame: k, value: +at.toFixed(2), msg: `${NAMES[j]} changes speed all at once at the key at frame ${k} (${at.toFixed(2)} units a frame, after ${before.toFixed(2)})` });
    }
  }
  return out.sort((p, q) => q.value - p.value);
}

// ---------- a body's speed limits (AN-43: no transition rushes a limb) ----------
// the fastest a body moves each joint, m/s, measured against the hips (the hips themselves against the ground): from the
// references the moves were built on (the trunk and head 6 m/s, a throwing hand about 20, a kicking foot about 22, the
// elbows and knees between); the hips no faster than a sprinter's top speed. And the fastest a knee or elbow folds.
export const SPEED = { head: 6, neck: 6, hips: 11, 'far elbow': 12, 'far hand': 20, 'near elbow': 12, 'near hand': 20, 'far knee': 13, 'far foot': 22, 'near knee': 13, 'near foot': 22 };
export const TURN = 2000; // (°/s: a kick's knee straightens at 1,100–1,900)
export const M_UNIT = 1.8 / 19; // (metres a pose unit: an athlete of 1.8 m stands 19 units)
export const relHip = (p, j) => (j === HIP ? p[j] : [p[j][0] - p[HIP][0], p[j][1] - p[HIP][1]]);
export const bendAt = (p, a, b, c) => { const u = [p[a][0] - p[b][0], p[a][1] - p[b][1]], v = [p[c][0] - p[b][0], p[c][1] - p[b][1]], n = Math.hypot(...u) * Math.hypot(...v); return n < 1e-6 ? 0 : 180 - (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / n))) * 180) / Math.PI; };
export const BENDS = [['far knee', HIP, KB, FB], ['near knee', HIP, KF, FF], ['far elbow', NECK, EB, HB], ['near elbow', NECK, EF, HF]];
// the shortest a blend from pose a to pose b may take, eased (its peak speed 1.5 times its average), so that no joint
// goes faster than a body moves it and no knee or elbow folds faster than it can (seconds)
export function minBlend(a, b, m = M_UNIT, ground = -0.8) {
  if (!a || !b || a.length < 11 || b.length < 11) return 0;
  let need = 0; const keys = Object.keys(SPEED);
  for (let j = 0; j < 11; j++) { const ra = relHip(a, j), rb = relHip(b, j); need = Math.max(need, (1.5 * Math.hypot(rb[0] - ra[0], rb[1] - ra[1]) * m) / SPEED[keys[j]]); }
  for (const [, x, y, z] of BENDS) need = Math.max(need, (1.5 * Math.abs(bendAt(b, x, y, z) - bendAt(a, x, y, z))) / TURN);
  // (a foot down in both that has to go somewhere else is stepped there, lifted and set down over the blend's last 55%
  // (sportbody.js rigOf), and a foot is in the air eight frames at least (AN-0): so such a blend takes 0.61 s at least)
  for (const f of [FB, FF]) if (a[f][1] > ground && b[f][1] > ground && Math.hypot(b[f][0] - a[f][0], b[f][1] - a[f][1]) > 0.4) need = Math.max(need, STEP_MIN);
  return need;
}
export const STEP_MIN = 8 / 24 / 0.55;
// … along a path of poses (each a moment of a blend, evenly spaced through it): the length each joint travels
export function pathBlend(path, m = M_UNIT) {
  let need = 0; const keys = Object.keys(SPEED);
  for (let j = 0; j < 11; j++) { let L = 0; for (let i = 1; i < path.length; i++) { const a = relHip(path[i - 1], j), b = relHip(path[i], j); L += Math.hypot(b[0] - a[0], b[1] - a[1]); } need = Math.max(need, (1.5 * L * m) / SPEED[keys[j]]); }
  for (const [, x, y, z] of BENDS) { let L = 0; for (let i = 1; i < path.length; i++) L += Math.abs(bendAt(path[i], x, y, z) - bendAt(path[i - 1], x, y, z)); need = Math.max(need, (1.5 * L) / TURN); }
  return need;
}
