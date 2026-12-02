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
  for (const a of ANIMALS) { const want = tall(headFor(a, F.stand.map((p) => [p[0], p[1]]), 1, 'stand', 0, 1)) * headScale(1); // (its height at zoom 1)
    for (const z of ZOOMS) { const h = tall(headFor(a, F.stand.map((p) => [p[0] * z, p[1] * z]), 1, 'stand', 0, headScale(z))), off = Math.abs(h - want * z) - 1; const rel = off / (want * z); if (rel > worst) { worst = rel; at = `${a} at ${z}`; } } }
  ok(worst <= 0.08, `AN-10 a drawn head keeps its size against the body at every zoom (worst ${(worst * 100).toFixed(0)}% off, ${at})`); }

// AN-11: the head in the round stands as tall as the drawing of the same animal, at the same zoom
{ let worst = 0, at = '';
  for (const a of ANIMALS) for (const z of [2.2, 3.4, 4.6]) {
    const s = screen(240, 240); s.fill(1); athlete(s, F.stand, LOOK, { x: 120, y: 230, z, plane: 'front', only: [1], head3: head3(a, { size: roundSize(a) }) });
    let y0 = 1e9, y1 = -1; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.px[y * s.w + x] !== 1) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const round = y1 - y0 + 1 - 2, drawn = tall(headFor(a, F.stand.map((p) => [p[0] * z, p[1] * z]), 1, 'stand', 0, headScale(z))), rel = Math.abs(round - drawn) / drawn;
    if (rel > worst) { worst = rel; at = `${a} at ${z}`; } }
  ok(worst <= 0.25, `AN-11 a head is the same size in the round as drawn side on (worst ${(worst * 100).toFixed(0)}% off, ${at})`); }

// AN-5: a turn never mirrors the body in a frame: square on at the handover, and the facing changes only there
{ const j0 = F.stand.map(([x, y]) => [40 + x * 3, 100 + y * 3]), j1 = j0.map(([x, y]) => [80 - x, y]); let flips = 0, prev = null, square = 0;
  for (let n = 0; n <= 40; n++) { const T = turning(j0, j1, 1, -1, n / 40); if (prev && prev.dir !== T.dir && Math.min(T.turn, prev.turn) < Math.PI / 2 - Math.PI / 4) flips++; if (T.turn > 1.4) square++; prev = T; }
  ok(flips === 0 && square > 0, `AN-5 a figure turns through square on, never flipping (${flips} flips)`); }

if (failed) { console.log(`${failed} animation check(s) failed`); process.exit(1); }
console.log('ok, the animation pass: heads to scale, turns');
