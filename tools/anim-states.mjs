// How many poses each figure really goes through (docs/ANIMATION.md AN-0, "Two states is not an animation"). Plays a
// sport's broadcast at 24 frames a second over a stretch and, for every figure drawn, takes the shape it is drawn in
// each frame (its joints on the picture against its hips, in pixels). Frames whose joints
// fall on the same pixels are one shape. In each window of `win` seconds a figure is on the screen, if two shapes or fewer fill 80% of its frames
// it is a still or a flip between two drawings (a swing between two poses is: most of its time held at either end).
// Either is a gap: an animation with no in-betweens cannot ease, anticipate, follow through or settle.
//   node tools/anim-states.mjs kickball 3 60 120 [win=1.5]  → the gaps, worst first; exit 1 if any
//   (or import { animStates }: { gaps, figures })
import { screen, TV_W, TV_H } from '../js/ui/pix.js';

const TOL = 0.5; // (to the pixel on the picture: a joint a pixel elsewhere is another shape, as the screen shows it)
const vecOf = (e) => { const J = e.joints; if (!Array.isArray(J) || !J[2]) return null; const h = J[2]; return J.slice(0, 11).flatMap((q) => (q ? [Math.round(q[0]) - Math.round(h[0]), Math.round(q[1]) - Math.round(h[1])] : [0, 0])); };
function dominance(vs) { const cl = []; for (const v of vs) { let c = cl.find((k) => k.v.every((x, i) => Math.abs(x - v[i]) <= TOL)); if (!c) cl.push((c = { v, n: 0 })); c.n++; } cl.sort((a, b) => b.n - a.n); return { shapes: cl.length, top2: ((cl[0]?.n ?? 0) + (cl[1]?.n ?? 0)) / vs.length }; }
export async function animStates(sport, seed, t0, t1, win = 1.5, fps = 24) {
  const { showOf, channelOf } = await import('../js/ui/channels/highlights.js'), { leagueRec } = await import('../js/ui/channels/labgame.js');
  const rec = leagueRec(sport, seed), show = showOf(rec), ch = channelOf(rec, show, null, {}), seen = new Map();
  for (let t = t0; t < t1; t += 1 / fps) {
    const s = screen(TV_W, TV_H); s.poseLog = []; ch.draw(s, t);
    const beat = show.beats.find((b) => t >= b.t && t < b.t + b.dur); if (!beat || beat.scene === 'ad' || beat.scene === 'card') continue;
    const n = new Map();
    for (const e of s.poseLog) { const key = `${beat.scene}:${e.side ?? '-'}:${e.id ?? e.build}:${e.as ?? ''}:${e.view}`, c = (n.get(key) ?? 0) + 1; n.set(key, c); const v = vecOf(e); if (!v) continue;
      const k2 = `${key}#${c}`; let f = seen.get(k2); if (!f) seen.set(k2, (f = { key: k2, frames: [] })); f.frames.push([t, v]); }
  }
  const gaps = [];
  for (const f of seen.values()) {
    let run = []; const flush = () => { for (let i = 0; i < run.length; ) { const end = run[i][0] + win; let j = i; while (j < run.length && run[j][0] < end) j++; if (run[j - 1][0] - run[i][0] >= win - 2 / fps) { const d = dominance(run.slice(i, j).map((x) => x[1])); if (d.top2 >= 0.8) { gaps.push({ fig: f.key, t: +run[i][0].toFixed(2), states: d.shapes <= 1 ? 1 : 2, top2: +d.top2.toFixed(2) }); i = j; continue; } } i += Math.max(1, Math.round(fps / 4)); } run = []; };
    for (const fr of f.frames) { if (run.length && fr[0] - run.at(-1)[0] > 1.5 / fps) flush(); run.push(fr); } flush();
  }
  return { gaps: gaps.sort((a, b) => a.states - b.states || a.t - b.t), figures: seen.size };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [sport = 'kickball', seed = '3', a = '60', b = '120', w = '1.5'] = process.argv.slice(2);
  const r = await animStates(sport, +seed, +a, +b, +w), by = {};
  for (const g of r.gaps) { const k = g.fig.replace(/#\d+$/, ''); (by[k] ||= []).push(`${g.t}${g.states === 1 ? ' still' : ` 2-state(${Math.round(g.top2 * 100)}%)`}`); }
  console.log(`${r.figures} figures, ${r.gaps.length} windows held in two shapes or fewer`);
  for (const [k, v] of Object.entries(by)) console.log(k.padEnd(34), v.length, v.slice(0, 6).join(', '));
  process.exit(r.gaps.length ? 1 : 0);
}
