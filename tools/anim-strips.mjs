// The animation review, step 1 (docs/ANIMATION.md, "Judging the animation"): every kind of key moment a broadcast has,
// drawn at the picture's own 24 frames a second and cropped to the athletes in it, so a move can be judged pose by pose
// (the full pass looked at broadcast scale, where a pose is a few pixels: "Hulk with the catch" could not be seen), so
// it is drawn through the replays' own cameras, close on the play.
// Each strip is a moment's second either side of its key instant, every frame; the crop follows the ball (or the
// players round the middle) and is blown up three times. Under each strip, its pops: a frame that changes far more
// than the frames round it (a pose that jumps, a limb that snaps), not counting a cut.
//   node tools/anim-strips.mjs <sport> [seed] [out.png] [kinds,…] [every]
// sport: packing globall kickball dribblehoops gridiron fastcar beast. every: draw one frame in this many (1: all).
import { screen, TV_W as SW, TV_H as SH } from '../js/ui/pix.js';
import { showOf, channelOf } from '../js/ui/channels/highlights.js';
import { leagueRec } from '../js/ui/channels/labgame.js';
import { momentsOf } from '../js/sport/highlights.js';

export const FPS = 24, HALF = 0.5, CW = 64, CH = 48;
const shotOf = (notes) => (notes.some((p) => p.kind === 'cover') ? 'cover' : notes.find((p) => p.kind === 'shot')?.name ?? ''); // (a wipe between shots is a cut)
// one moment: its frames, each with the crop's corner, and the crop's change from the frame before
export function strip(ch, m, o = {}) {
  const frames = [], n = Math.round(HALF * 2 * FPS), every = o.every ?? 1;
  let cx = null, cy = null;
  for (let f = 0; f <= n; f += every) {
    const t = m.tk - HALF + f / FPS, s = screen(SW, SH); s.notes = []; ch.draw(s, t);
    const ball = s.notes.find((p) => p.kind === 'ball'), acts = s.notes.filter((p) => p.kind === 'actor' && p.x >= 0 && p.x < SW && p.y >= 0 && p.y < SH);
    // (on the athletes at the ball: the three nearest it, or nearest the middle; a ball in the air is not where the move is)
    const ref = ball || { x: SW / 2, y: SH / 2 }, near = acts.slice().sort((a, b) => Math.hypot(a.x - ref.x, a.y - ref.y) - Math.hypot(b.x - ref.x, b.y - ref.y)).slice(0, 3);
    const at = near.length ? { x: near.reduce((a, p) => a + p.x, 0) / near.length, y: near.reduce((a, p) => a + p.y, 0) / near.length } : ref;
    // (the crop eases after what it follows, so it does not itself jump)
    cx = cx == null ? at.x : cx + (at.x - cx) * 0.35; cy = cy == null ? at.y : cy + (at.y - cy) * 0.35;
    const x0 = Math.max(0, Math.min(SW - CW, Math.round(cx - CW / 2))), y0 = Math.max(0, Math.min(SH - CH, Math.round(cy - CH * 0.62)));
    frames.push({ t, s, x0, y0, shot: shotOf(s.notes) });
  }
  // (a pop: the crop's pixels changed from the last frame several times the median change, on the same shot)
  const d = frames.map((f, i) => { if (!i || f.shot !== frames[i - 1].shot) return null; const p = frames[i - 1]; let c = 0; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (f.s.px[(f.y0 + y) * SW + f.x0 + x] !== p.s.px[(p.y0 + y) * SW + p.x0 + x]) c++; return c; });
  const vals = d.filter((v) => v != null).sort((a, b) => a - b), med = vals[Math.floor(vals.length / 2)] ?? 0;
  const pops = d.map((v, i) => (v != null && med > 0 && v > med * 3.5 && v > CW * CH * 0.06 ? i : -1)).filter((i) => i >= 0);
  return { frames, pops, med };
}
export function moments(sport, seed = 101, kinds = null) {
  const rec = leagueRec(sport, seed), show = showOf(rec), ch = channelOf(rec, show, null, { replay: true }); // (through the replays' cameras, close on the play: the athletes big enough to judge)
  const ms = momentsOf(sport, show), seen = new Set(), pick = [];
  for (const m of ms) { if (kinds && !kinds.includes(m.kind)) continue; if (seen.has(m.kind)) continue; seen.add(m.kind); pick.push(m); }
  return { ch, picks: pick };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [sport = 'globall', seedS = '101', out = 'strips.png', kindsS = '', everyS = '2'] = process.argv.slice(2), every = +everyS;
  const { ch, picks } = moments(sport, +seedS, kindsS ? kindsS.split(',') : null);
  const rows = [];
  for (const m of picks) { const r = strip(ch, m, { every }); rows.push({ m, ...r }); console.log(`${m.kind.padEnd(14)} @${m.tk.toFixed(1)}s  ${r.frames.length} frames  ${r.pops.length ? `pops at frames ${r.pops.join(', ')}` : 'no pops'}  (median change ${r.med} px)`); }
  // the sheet: a row a moment, each frame its crop; under each, a bar: lit where a pop is
  const crops = [], cols = Math.max(...rows.map((r) => r.frames.length));
  for (const r of rows) for (let fi = 0; fi < cols; fi++) { const c = screen(CW, CH + 4), f = r.frames[fi]; c.fill(3);
    if (f) { for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) c.px[y * CW + x] = f.s.px[(f.y0 + y) * SW + f.x0 + x]; c.rect(0, CH + 1, CW, 2, r.pops.includes(fi) ? 0 : fi === 0 ? 4 : 2); }
    crops.push(c); }
  const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv;
  sheet(crops, out, cols, rows.length);
}
