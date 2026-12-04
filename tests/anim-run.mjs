// The run family, judged as docs/ANIMATION.md ("Judging the animation") has it: the automatic checks on every run the
// broadcasts draw, before anyone looks at the strips. The cycle itself (runcycle.js) at every speed from a stroll to a
// sprint; starting, stopping and changing pace (runner()); the timing and the key angles against the reference sheet;
// the stand it starts from and stops in; the blends into and out of it; and the runs as they go out: Globall's and
// Kickball's close-ups (every planted foot on its spot of ground), Grid Iron's players and DribbleHoops' hoopers at
// their own scale.
import * as RC from '../js/ui/runcycle.js';
import * as A from '../js/ui/animcheck.js';
import { F as GF, runAlong, drawAt } from '../js/ui/channels/globall.js';
import { gridRun, GRID_UM } from '../js/ui/channels/gridiron.js';
import { bodyOf, move } from '../js/ui/hooper.js';
import { screen, FB, FF } from '../js/ui/pix.js';

let failed = 0;
// What the checks still find and is on the run family's fix list (docs/ANIMATION.md, "The run: fix list"), each with the
// list's number: printed, not failed, until it is fixed; anything else the checks find fails. (A finding fixed comes off
// here and off the list.)
const OPEN = [
  ['RF-1', /AR-5 a run pulled up into a move: far hand changes speed all at once at the key/],
  ['RF-2', /AR-5 away from a stand: near knee jerks/],
  ['RF-3', /AR-6 kickball's runs keep a planted foot on its spot \(worst 1\.[0-4]\d px, replay\/close 0:5:31/],
];
const ok = (c, m) => { if (c) return; const o = OPEN.find(([, re]) => re.test(m)); if (o) { console.log(`open (${o[0]}, on the fix list): ${m}`); return; } failed++; console.log(`FAIL ${m}`); };
const FPS = 24, PXU = RC.PX_M / RC.U_M; // (pixels a pose unit along the legs at the close-ups' scale)
const sample = (at, n) => Array.from({ length: n }, (_, f) => at(f));

// AR-1 the cycle at every speed, a stroll (0.4 m/s) to a sprint (8 m/s), three seconds of it at 24 frames a second:
// bones one length, every joint inside a body's range, a planted foot never moving on the ground, no pops and no jerks
for (const v of [15, 30, 45, 60, 75, 85, 100, 120, 150, 200, 260, 330]) {
  const cl = RC.cycleLen(v), at = (f) => RC.runPose(v, (v * f) / FPS / cl), fr = sample(at, 72);
  const tr = fr.map((p, f) => ({ pose: p, x: (v * f) / FPS / PXU, planted: RC.planted(v, (v * f) / FPS / cl) }));
  const bad = [...A.bones(fr), ...A.limits(fr), ...A.slide(tr, { tol: 0.01 }), ...A.snaps(fr, { at })];
  ok(!bad.length, `AR-1 the run at ${(v / RC.PX_M).toFixed(1)} m/s: ${bad.slice(0, 3).map((b) => b.msg).join('; ')}`);
}

// AR-2 the pace changing: away from a standing start, pulled up from a sprint, slowed from a jog to a walk, a long
// easing down (at what people do: up to about 7 m/s² away from a start, 6 pulling up): the same checks, each foot held
// where it came down however the pace changes under it
const xOf = (vAt) => (t) => { let x = 0; for (let q = 0; q < t; q += 0.0005) x += vAt(q) * 0.0005; return x; };
for (const [name, vAt] of [['a standing start to a run', (t) => Math.min(220, (220 * t) / 0.8)], ['a sprint start', (t) => Math.min(280, (280 * t) / 1.0)], ['a run pulled up', (t) => (t < 0.5 ? 220 : Math.max(0, 220 * (1 - (t - 0.5) / 1.0)))],
  ['a hard stop', (t) => (t < 0.4 ? 190 : Math.max(0, 190 * (1 - (t - 0.4) / 0.8)))], ['a jog slowed to a walk', (t) => 85 - 25 * Math.min(1, t / 1.3)], ['a steady walk', () => 30]]) {
  const r = RC.runner(vAt), X = xOf(vAt), at = (f) => r(f / FPS), fr = sample(at, 48);
  const tr = fr.map((p, f) => ({ pose: p, x: X(f / FPS) / PXU, planted: [p.pitch[0] != null, p.pitch[1] != null] }));
  const bad = [...A.bones(fr), ...A.limits(fr), ...A.slide(tr, { tol: 0.05 }), ...A.snaps(fr, { at })];
  ok(!bad.length, `AR-2 ${name}: ${bad.slice(0, 3).map((b) => b.msg).join('; ')}`);
}

// AR-3 the timing and the angles against the reference sheet (docs/ANIMATION.md, the run's reference): the steps a
// second and the time a foot is down (the regressions from measured running, 3–10 m/s, joined to a walk's), and at
// touchdown, mid-stance, toe-off and the top of the swing the knee and thigh inside the measured ranges
{ const REF = [ // [m/s, steps a second, contact ms, TD knee, mid knee, TO knee, swing knee, TD thigh, TO thigh, lean, hips' rise and fall (cm)]
    [1.3, [1.9, 2.15], [520, 650], [0, 25], [5, 25], [30, 60], [55, 75], [15, 35], [-25, 5], [0, 6], [2, 6]],
    [3.5, [2.5, 2.9], [230, 290], [10, 35], [35, 60], [10, 35], [100, 135], [20, 40], [-35, -10], [3, 10], [4, 10]],
    [5, [2.9, 3.4], [165, 210], [10, 35], [35, 60], [10, 30], [115, 145], [20, 40], [-40, -15], [4, 12], [3, 9]],
    [9, [4.1, 4.6], [95, 125], [10, 40], [35, 60], [10, 30], [125, 155], [25, 45], [-40, -15], [5, 15], [2, 8]],
  ];
  const inR = (v, [a, b]) => v >= a && v <= b;
  for (const [x, sr, tc, td, mid, to, sw, tdT, toT, lean, rise] of REF) {
    const d = RC.duty(x), SR = RC.stepRate(x), Tc = (d * 2) / SR * 1000, at = (ph) => { const p = RC.runPoseM(x, ph); return { a: A.angles(p), p }; };
    const T = at(1e-4), M = at(d / 2), O = at(d - 1e-4); let pk = 0, lo = 99, hi = 0; for (let i = 0; i < 200; i++) { const q = at(i / 200); pk = Math.max(pk, q.a.kneeF); lo = Math.min(lo, -q.p[2][1]); hi = Math.max(hi, -q.p[2][1]); }
    const th = (q) => q.a.hipF - q.a.lean, got = { 'steps a second': [SR, sr], 'contact (ms)': [Tc, tc], 'knee at touchdown': [T.a.kneeF, td], 'knee at mid-stance': [M.a.kneeF, mid], 'knee at toe-off': [O.a.kneeF, to], 'knee at the top of the swing': [pk, sw], 'thigh at touchdown': [th(T), tdT], 'thigh at toe-off': [th(O), toT], 'trunk lean': [T.a.lean, lean], "hips' rise and fall (cm)": [((hi - lo) * 100) / RC.U_M, rise] };
    for (const [k, [v, r]] of Object.entries(got)) ok(inR(v, r), `AR-3 at ${x} m/s the ${k} is ${v.toFixed(1)}, the reference ${r[0]}–${r[1]}`);
  }
}

// AR-4 the stand a run starts from and stops in: the weight over the feet
for (const k of ['stand', 'ready', 'ready2']) { const bad = A.balance(GF[k]); ok(!bad.length, `AR-4 '${k}' stands over its feet: ${bad.map((b) => b.msg).join('; ')}`); }

globalThis.__animSmooth = true; // (the blends drawn between the frames as well, so a check can tell an eased change from a jump)
// AR-5 into and out of the run: a run pulled up into a move (a stop, the shush) and a stand set off from, eased: no
// joint starts or stops dead at a key, no snap, the feet held on the ground through the blend
{ const V = 190, runTo = (s, v, t1, stop) => (s < t1 ? v * s : v * t1 + v * Math.min(stop, s - t1) * (1 - Math.min(stop, s - t1) / (2 * stop))), xO = (t) => runTo(t, V, 1, 0.45), run = runAlong(xO);
  const keys = [[0, run], [1.3, run], [1.45, 'brake'], [1.65, 'shush'], [2.2, 'shush']], scr = screen(160, 120);
  const at = (f) => { scr.poseLog = []; drawAt(scr, keys, f / FPS, 80, 1, { look: {} }, 0, { ground: xO, draw: true }); return scr.poseLog[0].pose; };
  const fr = sample(at, 52), keyF = keys.map(([t]) => Math.round(t * FPS));
  const tr = fr.map((p, f) => ({ pose: p, x: xO(f / FPS) / PXU }));
  const bad = [...A.easing(fr, keyF, { at }), ...A.snaps(fr, { at }), ...A.slide(tr, { tol: 0.25 })];
  ok(!bad.length, `AR-5 a run pulled up into a move: ${bad.slice(0, 3).map((b) => b.msg).join('; ')}`);
  const go = (t) => (t < 0.5 ? 0 : t < 1 ? (0.5 * 200 * (t - 0.5) ** 2) / 0.5 : 200 * (t - 0.75)), off = runAlong(go, { from: 'stand' });
  const keys2 = [[0, 'stand'], [0.44, 'stand'], [0.5, off]], at2 = (f) => { scr.poseLog = []; drawAt(scr, keys2, f / FPS, 80, 1, { look: {} }, 0, { ground: go }); return scr.poseLog[0].pose; };
  const fr2 = sample(at2, 36), tr2 = fr2.map((p, f) => ({ pose: p, x: go(f / FPS) / PXU }));
  const bad2 = [...A.snaps(fr2, { at: at2 }), ...A.slide(tr2, { tol: 0.25 })];
  ok(!bad2.length, `AR-5 away from a stand: ${bad2.slice(0, 3).map((b) => b.msg).join('; ')}`); }

globalThis.__animSmooth = false;
// AR-6 the runs as they go out, in Globall's and Kickball's close-ups: a foot on the ground in a run (or held through a
// run's blend into a move) stays on its spot of grass to within a pixel, frame to frame (tools/anim-slide.mjs)
{ const { survey } = await import('../tools/anim-slide.mjs');
  for (const sport of ['globall', 'kickball']) { const out = survey(sport, 101, 400, { runOnly: true }); let worst = { px: 0 }, where = '';
    for (const [label, v] of out) if (v.worst.px > worst.px) { worst = v.worst; where = label; }
    ok(worst.px <= 1, `AR-6 ${sport}'s runs keep a planted foot on its spot (worst ${worst.px.toFixed(2)} px, ${where} ${worst.who ?? ''} at ${worst.t?.toFixed(2) ?? ''}s)`); } }

// AR-7 Grid Iron's players and DribbleHoops' hoopers run on the same cycle at their own scale: a foot down stays down
{ const um = GRID_UM(), v = 7; let worst = 0; const fr = [];
  for (let f = 0; f < 48; f++) { const dist = (v * f) / FPS, p = gridRun(v, dist, 3); fr.push(p); if (f) { const q = fr[f - 1]; for (const i of [0, 1]) if (p.pitch?.[i] != null && q.pitch?.[i] != null) worst = Math.max(worst, Math.abs(dist * 0.9144 + A.holdX(p, i) / um - (((v * (f - 1)) / FPS) * 0.9144 + A.holdX(q, i) / um))); } }
  ok(worst < 0.01 && !A.bones(fr).length, `AR-7 a Grid Iron player's planted foot (worst ${(worst * 100).toFixed(1)} cm a frame)`);
  const B = bodyOf({ name: 'Test', num: 7, ft: 6.6, pos: 'SG' }), vf = 16, L = B.thigh + B.shin; let w2 = 0, prev = null;
  for (let f = 0; f < 48; f++) { const sec = f / FPS, m = move(B, 'run', { sec, v: vf, n: 2 }).pose;
    if (prev) for (const k of ['fL', 'fR']) if (m[k][1] === 0 && prev[k][1] === 0) w2 = Math.max(w2, Math.abs(m[k][0] * L * B.unit + vf * sec - (prev[k][0] * L * B.unit + vf * (sec - 1 / FPS))));
    prev = m; }
  ok(w2 < 0.02, `AR-7 a hooper's planted foot (worst ${(w2 * 12).toFixed(2)} inches a frame)`); }

if (failed) { console.log(`${failed} run check(s) failed`); process.exit(1); }
console.log('ok, the run: the cycle at every pace, starts, stops and changes of pace, the reference timing and angles, the stand, the blends, and the runs as broadcast');
