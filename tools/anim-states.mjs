// How many poses each figure really goes through (docs/ANIMATION.md, "Two states is not an animation"). Plays a
// sport's broadcast at 24 frames a second over a stretch and, for every figure drawn, takes the shape of its body each
// frame (its joints against its hips, to a quarter of a unit) and counts the different shapes in each window of
// `win` seconds it is on the screen. A figure on the screen for a whole window with one shape is a still; with two, a
// flip between two drawings. Either is a gap: an animation with no in-betweens cannot ease, anticipate or follow through.
//   node tools/anim-states.mjs kickball 3 60 120 [win=1.5]  → the gaps, worst first; exit 1 if any
//   (or import { animStates }: { gaps, figures })
import { screen, TV_W, TV_H } from '../js/ui/pix.js';

import { flatten } from '../js/ui/bodyanim.js';
// (on the sport rig the shape is the rig's: its angles to 3°, its hips' place to a tenth of a unit; else the old
// figure's eleven points)
const rigSig = (r) => { try { const f = flatten(r); return Object.keys(f).sort().map((k) => Math.round(f[k] / (k.startsWith('root.') ? 0.1 : 3))).join(','); } catch { return null; } };
// (a blend of two (pix.js mix: pose.pair): both ends and how far between, to a twelfth: what the picture draws)
const rigKey = (p) => (p?.rig && typeof p.rig === 'object' ? rigSig(p.rig) : p?.pair ? `${rigKey(p.pair[0])}|${rigKey(p.pair[1])}|${Math.round(p.pair[2] * 12)}` : null);
const sigOf = (p) => { const g = rigKey(p); if (g && !g.startsWith('null|')) return g; if (!Array.isArray(p) || !p[0]) return null; const h = p[0]; return p.slice(0, 11).map((q) => (q ? `${Math.round((q[0] - h[0]) * 4)},${Math.round((q[1] - h[1]) * 4)}` : '-')).join(' '); };
export async function animStates(sport, seed, t0, t1, win = 1.5, fps = 24) {
  const { leagueRec, showOf, channelOf } = await import('../js/ui/channels/highlights.js');
  const rec = leagueRec(sport, seed), show = showOf(rec), ch = channelOf(rec, show, null, {}), seen = new Map();
  for (let t = t0; t < t1; t += 1 / fps) {
    const s = screen(TV_W, TV_H); s.poseLog = []; ch.draw(s, t);
    const beat = show.beats.find((b) => t >= b.t && t < b.t + b.dur); if (!beat || beat.scene === 'ad' || beat.scene === 'card') continue;
    const n = new Map();
    for (const e of s.poseLog) { const key = `${beat.scene}:${e.side ?? '-'}:${e.id ?? e.build}:${e.as ?? ''}:${e.view}`, c = (n.get(key) ?? 0) + 1; n.set(key, c); const k2 = `${key}#${c}`, sig = sigOf(e.pose); if (!sig) continue;
      let f = seen.get(k2); if (!f) seen.set(k2, (f = { key: k2, frames: [] })); f.frames.push([t, sig]); }
  }
  const gaps = [];
  for (const f of seen.values()) {
    // (runs of frames the figure is on screen without a break)
    let run = []; const flush = () => { if (run.length && run.at(-1)[0] - run[0][0] >= win - 1e-6) for (let i = 0; i < run.length; i++) { const end = run[i][0] + win; let j = i; const set = new Set(); while (j < run.length && run[j][0] < end) set.add(run[j++][1]); if (run[j - 1][0] - run[i][0] >= win - 2 / fps && set.size <= 2) { gaps.push({ fig: f.key, t: +run[i][0].toFixed(2), states: set.size }); i = j; } } run = []; };
    for (const fr of f.frames) { if (run.length && fr[0] - run.at(-1)[0] > 1.5 / fps) flush(); run.push(fr); } flush();
  }
  return { gaps: gaps.sort((a, b) => a.states - b.states || a.t - b.t), figures: seen.size };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [sport = 'kickball', seed = '3', a = '60', b = '120', w = '1.5'] = process.argv.slice(2);
  const r = await animStates(sport, +seed, +a, +b, +w), by = {};
  for (const g of r.gaps) { const k = g.fig.replace(/#\d+$/, ''); (by[k] ||= []).push(`${g.t}${g.states === 1 ? ' still' : ' 2-state'}`); }
  console.log(`${r.figures} figures, ${r.gaps.length} windows with 2 poses or fewer`);
  for (const [k, v] of Object.entries(by)) console.log(k.padEnd(34), v.length, v.slice(0, 6).join(', '));
  process.exit(r.gaps.length ? 1 : 0);
}
