// The animation pass (docs/ANIMATION.md): how figures move from pose to pose, and one scale for head and body.
import { screen } from '../js/ui/pix.js';
import { athlete } from '../js/ui/athlete.js';
import { head3 } from '../js/ui/heads3d.js';
import { headFor, headScale, roundSize, HEAD_SIZE, turning } from '../js/ui/channels/packing.js';
import { F } from '../js/ui/channels/globall.js';
import { ANIMALS } from '../js/content/packers.js';

let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL ${m}`); } };
const LOOK = { skin: 3, suit: 0, legs: 0, shoes: 0, sleeve: 0, thigh: 0 };
const tall = (px) => { const ys = px.map((p) => p[1]); return Math.max(...ys) - Math.min(...ys) + 1; };
const ZOOMS = [1.5, 2, 2.6, 3.2, 3.8, 4.5, 5.5];

// AN-10, AN-13: a drawn head stands the same number of the body's units tall at every zoom (within a pixel, or 8%)
{ let worst = 0, at = '';
  for (const a of ANIMALS) { const want = tall(headFor(a, F.stand.map((p) => [p[0], p[1]]), 1, 'stand', 0, 1)) * headScale(1, a); // (its height at zoom 1)
    for (const z of ZOOMS) { const h = tall(headFor(a, F.stand.map((p) => [p[0] * z, p[1] * z]), 1, 'stand', 0, headScale(z, a))), off = Math.abs(h - want * z) - 1; const rel = off / (want * z); if (rel > worst) { worst = rel; at = `${a} at ${z}`; } } }
  ok(worst <= 0.08, `AN-10 a drawn head keeps its size against the body at every zoom (worst ${(worst * 100).toFixed(0)}% off, ${at})`); }

// AN-11: the head in the round stands as tall as the drawing of the same animal, at the same zoom
{ let worst = 0, at = '';
  for (const a of ANIMALS) for (const z of [2.2, 3.4, 4.6]) {
    const s = screen(240, 240); s.fill(1); athlete(s, F.stand, LOOK, { x: 120, y: 230, z, plane: 'front', only: [1], head3: head3(a, { size: roundSize(a) }) });
    let y0 = 1e9, y1 = -1; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.px[y * s.w + x] !== 1) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const round = y1 - y0 + 1 - 2, drawn = tall(headFor(a, F.stand.map((p) => [p[0] * z, p[1] * z]), 1, 'stand', 0, headScale(z, a))), rel = Math.abs(round - drawn) / drawn;
    if (rel > worst) { worst = rel; at = `${a} at ${z}`; } }
  ok(worst <= 0.25, `AN-11 a head is the same size in the round as drawn side on (worst ${(worst * 100).toFixed(0)}% off, ${at})`); }

// AN-5: a turn never mirrors the body in a frame: square on at the handover, and the facing changes only there
{ const j0 = F.stand.map(([x, y]) => [40 + x * 3, 100 + y * 3]), j1 = j0.map(([x, y]) => [80 - x, y]); let flips = 0, prev = null, square = 0;
  for (let n = 0; n <= 40; n++) { const T = turning(j0, j1, 1, -1, n / 40); if (prev && prev.dir !== T.dir && Math.min(T.turn, prev.turn) < Math.PI / 2 - Math.PI / 4) flips++; if (T.turn > 1.4) square++; prev = T; }
  ok(flips === 0 && square > 0, `AN-5 a figure turns through square on, never flipping (${flips} flips)`); }

if (failed) { console.log(`${failed} animation check(s) failed`); process.exit(1); }
console.log('ok, the animation pass: heads to scale, turns');

// AN-1, AN-4, AN-6, AN-7, AN-26: the state animator
{ const A = await import('../js/ui/animstate.js'), { F: GF, gait } = await import('../js/ui/channels/globall.js');
  // a state begins from where the body is when it does: broken off part-way through a blend, the next blend starts from part-way
  const tr = [{ pose: 'stand' }, { pose: 'leap', at: 1, blend: 0.4 }, { pose: 'land', at: 1.2, blend: 0.3 }];
  const mid = A.poseOf(tr, 1.2, GF), stored = GF.leap; ok(mid.some((p, i) => Math.abs(p[1] - stored[i][1]) > 0.5), 'AN-1 a move broken off part-way is left from part-way, not from its stored pose');
  ok(Math.abs(A.poseOf(tr, 1.2001, GF)[0][1] - mid[0][1]) < 0.6, 'AN-1 no jump at the moment a state begins');
  // a trigger by distance lands on the first frame it holds
  const T = A.startsOf([{ pose: 'stand' }, { pose: 'leap', when: (t) => (2 - t) * 50 <= 20 }]); ok(Math.abs(T[1] - 1.6) < 1 / 30, `AN state triggered by distance at the frame it first holds (${T[1].toFixed(3)} s)`);
  // a planted foot stays on the same spot of ground through the blend while the body moves on
  const xAt = (t) => 40 + 60 * t, pl = [{ pose: gait(60) }, { pose: 'brake', at: 0.5, blend: 0.3, plant: true }], at = (t) => xAt(t) + A.poseOf(pl, t, GF, { x: xAt, scale: 3 })[10][0] * 3;
  const down = A.poseOf(pl, 0.5, GF)[10][1] > -0.8; ok(!down || Math.abs(at(0.55) - at(0.7)) < 1, 'AN-4 a foot down when a move begins stays where it is on the ground');
  // a wind-up loads before the move: sunk before the leap
  const wu = [{ pose: 'stand' }, { pose: 'leap', at: 1, windup: { secs: 0.2, kind: 'crouch' } }]; ok(A.poseOf(wu, 0.95, GF)[2][1] > GF.stand[2][1] + 0.5, 'AN-6 a body sinks before it jumps');
  ok(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((n) => JSON.stringify(A.variant(GF.roar2, n)))).size === 3, 'AN-7 three variants of a move');
  ok(A.DIVE.flight.every((p) => p[1] < 0) && A.DIVE.chest[2][1] > -6, 'AN-26 the dive out of a sprint: laid out flat, then down on the chest'); }
// GB-2a the huddle: bodies that fit together, nobody's limbs through anybody's (another man's or his own)
{ const H = await import('../js/ui/huddle.js'), B = await import('../js/ui/body.js'), W = await import('../js/ui/weight.js'), body = B.bodyOf('gridiron');
  for (const qb of [false, true]) for (let h = 0; h <= 1.001; h += 0.1) { const b = W.heftBody(body, h), P = H.huddleRig(b, qb), sc = H.selfClip(P, b);
    ok(!B.check(P).length, `GB-2a the huddle pose inside its joints' ranges (${qb ? 'passer' : 'man'}, heft ${h.toFixed(1)})`); ok(sc.worst <= 0.05, `GB-2a no limb through his own body in the huddle (${qb ? 'passer' : 'man'}, heft ${h.toFixed(1)}: ${sc.at} by ${sc.worst.toFixed(2)})`); }
  for (const [lo, hi] of [[0.2, 0.5], [0.4, 1], [0.8, 1]]) { const men = Array.from({ length: 11 }, (_, i) => ({ i, qb: i === 0, h: (70 + ((i * 7) % 9)) / 36, heft: lo + (((i * 3) % 7) / 6) * (hi - lo) })), L = H.huddleLayout(men, body);
    ok(L.worst <= H.SQUASH + 1e-6 && L.R < 2.2 && L.R > 1.1, `GB-2a the huddle shoulder to shoulder, nobody through anybody (ring ${L.R.toFixed(2)} yd, worst ${L.worst.toFixed(3)})`); } }
if (failed) { console.log(`${failed} animation check(s) failed`); process.exit(1); }
console.log('ok, the state animator');
