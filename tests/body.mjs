// The sport rig (js/ui/body.js; docs/ANIMATION.md, "The sport rig"): its bones keep their lengths in any pose, every
// pose is held to the body's ranges, reaching puts a hand or a foot where it is asked, the two sides are mirror images,
// the proportions are an athlete's, and every build draws from every side without throwing.
import * as B from '../js/ui/body.js';
import { screen } from '../js/ui/pix.js';

let failed = 0; const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL ${m}`); } };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const body = B.bodyOf('globall'), base = new Map(B.fk(B.pose(), body).bones.map(([n, , , l]) => [n, l]));
// BR-1 a hundred random poses, every joint anywhere in its range (and past it: held), the bones one length
let worst = 0, outside = 0;
for (let i = 0; i < 100; i++) {
  const spec = { root: { yaw: rnd() * 360 - 180, tilt: rnd() * 80 - 30, roll: rnd() * 30 - 15 } };
  for (const [j, lim] of Object.entries(B.LIMITS)) { const o = {}; for (const [k, [lo, hi]] of Object.entries(lim)) o[k] = lo - 20 + rnd() * (hi - lo + 40); spec[j] = o; }
  const P = B.pose(spec); outside += B.check(P).length;
  for (const [n, , , l] of B.fk(P, body).bones) worst = Math.max(worst, Math.abs(l - base.get(n)));
}
ok(worst < 1e-9, `BR-1 the bones keep their lengths (worst change ${worst.toExponential(1)})`);
ok(outside === 0, `BR-2 every pose held to the body's ranges (${outside} joints outside)`);
// BR-3 reaching: an ankle and a wrist put where they are asked, anywhere the limb reaches
let miss = 0;
for (let i = 0; i < 60; i++) {
  const P = B.pose({ root: { y: 12 } }), s = i % 2 ? 'R' : 'L', sk = B.fk(P, body), hip = sk.joints[`hip${s}`], sh = sk.joints[`shoulder${s}`];
  const dir = [rnd() * 2 - 1, -rnd() * 1.2 - 0.2, (s === 'R' ? 1 : -1) * rnd() * 0.6], l = Math.hypot(...dir), r = 4 + rnd() * 6;
  const want = dir.map((v, k) => hip[k] + (v / l) * r), Q = B.legTo(P, body, s, want); miss = Math.max(miss, Math.hypot(...B.fk(Q, body).joints[`ankle${s}`].map((v, k) => v - want[k])));
  const wa = [sh[0] + 3 * rnd() + 1, sh[1] + (rnd() * 8 - 5), sh[2] + (s === 'R' ? 1 : -1) * rnd() * 3], A = B.armTo(P, body, s, wa); miss = Math.max(miss, Math.hypot(...B.fk(A, body).joints[`wrist${s}`].map((v, k) => v - wa[k])));
}
ok(miss < 0.01, `BR-3 an ankle and a wrist reach where they are asked (worst ${miss.toFixed(3)} units)`);
// BR-4 the two sides mirror each other at rest
{ const J = B.fk(B.pose(), body).joints; let d = 0; for (const k of Object.keys(J)) if (k.endsWith('R')) { const a = J[k], b = J[k.slice(0, -1) + 'L']; d = Math.max(d, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] + b[2])); } ok(d < 1e-9, `BR-4 the sides mirror (${d})`); }
// BR-5 an athlete's proportions, as shares of the height at rest (stood: the hip joint about 0.53, the shoulders 0.82,
// fingertips at mid-thigh, the crown at the height), and the feet on the ground
{ for (const kind of Object.keys(B.BODIES)) { const b = B.bodyOf(kind), J = B.fk(B.pose(), b).joints, h = b.height, sh = (k) => J[k][1] / h;
    ok(Math.abs(sh('hipR') - 0.53) < 0.03 && Math.abs(sh('shoulderR') - 0.8) < 0.04 && Math.abs(J.crown[1] - h) / h < 0.03 && Math.min(J.heelR[1], J.ballR[1]) < 0.8, `BR-5 ${kind}'s proportions (hip ${sh('hipR').toFixed(2)}, shoulder ${sh('shoulderR').toFixed(2)}, crown ${(J.crown[1] / h).toFixed(2)})`);
    const tips = B.fk(B.pose(), b).joints.knucklesR[1], thighMid = (J.hipR[1] + J.kneeR[1]) / 2; ok(Math.abs(tips - L(b) - thighMid) < 2.2, `BR-5 ${kind}: the hands hang to mid-thigh`); } }
function L(b) { return b.L.fingers; }
// BR-6 drawn from every side, every build, at the TV's sizes, without throwing and with something on the picture
for (const kind of Object.keys(B.BODIES)) for (const yaw of [0, 0.8, 1.57, 3.14, -1.57]) for (const z of [1.6, 2.6, 5]) {
  const s = screen(160, 140); s.fill(4); let threw = null; try { B.draw(s, B.pose({ spine: { flex: 20 }, hip: { R: { flex: 60 } }, knee: { R: { flex: 70 } } }), { skin: 2, suit: 0 }, { x: 80, y: 130, z, yaw, body: B.bodyOf(kind) }); } catch (e) { threw = e.message; }
  ok(!threw && s.px.some((p) => p !== 4), `BR-6 ${kind} drawn at ${z} px a unit, turned ${yaw}${threw ? `: ${threw}` : ''}`);
}
// BR-6 the twelve animals' heads set on the rig's neck, from every side, each drawn where the head is
{ const { HEADS3, head3 } = await import('../js/ui/heads3d.js');
  for (const a of Object.keys(HEADS3)) for (const yaw of [0, 1.57, 3.14]) { const s = screen(120, 140); s.fill(4); let threw = null, sk = B.fk(B.pose(), body);
    try { B.draw(s, B.pose(), { skin: 2, suit: 0 }, { x: 60, y: 130, z: 4, yaw, body, head3: head3(a), head3size: 1 }); } catch (e) { threw = e.message; }
    const top = 130 - Math.round(sk.joints.skull[1] * 4) - 2, above = s.px.slice(0, Math.max(0, top) * 120).some((q) => q !== 4);
    ok(!threw && above, `BR-6 the ${a}'s head on the rig, turned ${yaw}${threw ? `: ${threw}` : above ? '' : ': nothing drawn above the neck'}`); } }
// BR-6 every head holds the same amount at its size (the same volume, not the same box: docs/RIG.md, "Heads")
{ const { HEADS3, roundVolume } = await import('../js/ui/heads3d.js'), { roundSize, HEAD_SIZE } = await import('../js/ui/channels/packing.js');
  for (const a of Object.keys(HEADS3)) { const v = roundVolume(a) * roundSize(a) ** 3; ok(Math.abs(v / HEAD_SIZE.volume - 1) < 0.03, `BR-6 the ${a}'s head holds ${v.toFixed(1)} cubic units (all hold ${HEAD_SIZE.volume})`); } }
// BR-7 the starting poses (step 2, tools/rig-poses.mjs): each measured back off the skeleton within its reference's
// ranges, reached without passing a joint's range, the feet on and off the ground as the moment has them, a still
// pose's weight over its feet and its knees out over them
{ const { POSES, judge } = await import('../tools/rig-poses.mjs');
  for (const p of POSES) { const r = judge(p, body); ok(r.pass, `BR-7 ${p.name}: ${[...r.lines.filter((l) => !l.ok).map((l) => `${l.k} ${l.v.toFixed(1)}`), ...r.feet.filter((f) => !f.ok).map((f) => f.k), ...(r.bal && !r.bal.ok ? ['the weight off the feet'] : []), ...r.held.map((h) => `${h.joint}.${h.what} past its range`)].join(', ')}`); } }
// BR-8 step 3 (tools/rig-anim.mjs): the sprint and the jog made into motion from the passed poses, checked on every
// 60th of a second: bones as built times their stretch, every joint in range, the planted foot on its footprint,
// nothing under the ground, the hips' rise and fall within the reference's, the head's and hands' paths with fewer
// corners than the poses mixed straight, and tapered to 24 with every touchdown and toe-off on a frame
{ const A = await import('../tools/rig-anim.mjs'), BOB = { walk: [2, 6], jog: [4, 10], run: [3, 9], sprint: [2, 8] };
  for (const name of Object.keys(A.GAITS)) {
    const before = A.measureTake(A.gait(name, 'before')).res, G = A.gait(name, 'after'), r = A.measureTake(G).res;
    ok(r.bones < 0.01 && r.outside === 0 && r.slide < 0.01 && r.under < 0.05, `BR-8 ${name}: bones ${r.bones}, outside ${r.outside}, slide ${r.slide}, under ${r.under}`);
    ok(r.hipsJolt < 80, `BR-8 ${name}: the hips' path has no jump (sharpest ${r.hipsJolt.toFixed(0)} m/s²)`);
    ok(r.bob >= BOB[name][0] && r.bob <= BOB[name][1], `BR-8 ${name}: the hips rise and fall ${r.bob.toFixed(1)} cm (reference ${BOB[name].join('–')})`);
    for (const p of ['crown', 'wrist L', 'wrist R']) ok(r.arcs[p].spike <= before.arcs[p].spike + 0.05, `BR-8 ${name}: the ${p}'s path has no more corner than before (${r.arcs[p].spike.toFixed(1)} against ${before.arcs[p].spike.toFixed(1)})`);
    const tp = A.taper(G), frames = Array.from({ length: Math.round(G.T * 24 * 2) + 1 }, (_, i) => tp(i));
    for (const k of G.keys.filter((q) => /touchdown|toe-off/.test(q.name))) for (const h of [0, 0.5, 1, 1.5]) { const t = (k.at + h) * G.T; if (t > G.T * 2) continue; ok(frames.some((x) => Math.abs(x - t) < 1e-6), `BR-8 ${name}: tapered to 24, the ${k.name} at ${t.toFixed(3)} s is on a frame`); }
  } }
// BR-9 going between the gaits (bodyanim locomotion): from a stand through the walk, the jog, the run and the sprint
// and back, every 60th of a second: a planted foot within a centimetre of its footprint, nothing under the ground, every
// joint in range, the hips' path without a jump, no snap sharper than the sprint's own
{ const A = await import('../tools/rig-anim.mjs'), r = A.measureFrames(A.transitions());
  ok(r.slide < 0.13 && r.under < 0.02 && r.outside === 0 && r.bones < 0.01, `BR-9 the transitions: slide ${r.slide.toFixed(3)} u, under ${r.under.toFixed(2)}, outside ${r.outside}`);
  ok(r.jolt < 100 && r.snap.v < 160000, `BR-9 the transitions: hips ${r.jolt.toFixed(0)} m/s², snap ${(r.snap.v / 1000).toFixed(0)}k°/s² (${r.snap.k} at ${r.snap.t?.toFixed(2)} s)`); }
if (failed) { console.log(`${failed} rig check(s) failed`); process.exit(1); }
console.log('ok, the sport rig: bones that keep their length, the body\'s ranges, reaching, mirrored sides, an athlete\'s proportions, drawn from every side, the starting poses against their references, the run made into motion, and the gaits one into the next');
