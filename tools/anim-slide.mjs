// The run family's scene check (docs/ANIMATION.md, "Judging the animation"): a planted foot stays on its spot of ground
// in the pictures as they went out, not only in the cycle. Every close-up (the shots drawn with closeBack: the ground
// under the feet panning with the camera) is drawn at 24 frames a second; each figure's feet are put on the ground
// (the picture's x of the foot plus the pan: where on the grass it is) and a foot on it in two frames running must not
// have moved. A figure is followed from frame to frame by its side, its number and its size.
//   node tools/anim-slide.mjs <sport> [seed] [max beats]    → per kind of close-up: frames, worst slide (pixels), where
import { screen, TV_W as SW, TV_H as SH } from '../js/ui/pix.js';
import { showOf, channelOf } from '../js/ui/channels/highlights.js';
import { leagueRec } from '../js/ui/channels/labgame.js';
import { BUILDS } from '../js/ui/athlete.js';
import { holdX } from '../js/ui/animcheck.js';
import { FB, FF } from '../js/ui/pix.js';
import { PAR } from '../js/ui/channels/globall.js';

export const FPS = 24;
// (moves that slide on purpose: the knee slide, a slide tackle)
const SLIDES = new Set(['slideBack', 'tackle', 'slide', 'flat']); // (and a body going down, falling or thrown off its feet: 'flat')
const legS = (b) => { const B = BUILDS[b] || BUILDS.globall; return B.legS ?? (B.thigh + B.shin + B.ankle) / 9.2; };
// where each foot of a logged figure holds the ground (pixels along the grass), or null when it is off it
export function feetOnGround(f) {
  const k = f.scale * legS(f.build);
  return [0, 1].map((i) => { const ft = f.pose[i === 0 ? FB : FF], pt = f.pose.pitch ? f.pose.pitch[i] : undefined, down = pt !== undefined ? pt !== null : ft[1] > -0.15;
    return down && !(f.lift > 0) ? f.x + f.dir * holdX(f.pose, i) * k + f.pan * PAR(f.row ?? f.y) : null; }); // (the grass at that figure's row pans by PAR of the pan; lifted off it, a foot is not on it)
}
const draw = (ch, t) => { const s = screen(SW, SH); s.notes = []; s.poseLog = []; ch.draw(s, t); return s; };
const keyOf = (f) => `${f.side}:${f.id}:${Math.round(f.scale * 10)}`;
// one stretch of pictures from t0 to t1: the worst slide of a planted foot in it, and where
export function slideOver(ch, t0, t1, o = {}) {
  let worst = { px: 0 }, prev = null, frames = 0;
  for (let t = t0; t <= t1 + 1e-9; t += 1 / FPS) {
    const s = draw(ch, t); frames++;
    if (s.groundPan == null || !s.poseLog.length) { prev = null; continue; }
    const shot = s.notes.find((q) => q.kind === 'shot')?.name ?? '', now = new Map(); for (const f of s.poseLog) if (f.side != null) { let k = keyOf(f), n = 1; while (now.has(k + (n > 1 ? `#${n}` : ''))) n++; now.set(k + (n > 1 ? `#${n}` : ''), f); } // (two drawn alike in a frame: told apart by the order they are drawn in)
    if (prev && prev.shot === shot) for (const [k, f] of now) {
      const g = prev.figs.get(k); if (!g || SLIDES.has(f.as) || SLIDES.has(g.as) || f.view !== 'side' || g.view !== 'side') continue; // (square to the camera, a pose's x is across the body, not along the ground)
      if (o.runOnly && !(isRun(f.pose) && isRun(g.pose))) continue; // (o.runOnly: the run family's own: a run's poses, or a blend holding a run's feet)
      const a = feetOnGround(g), b = feetOnGround(f);
      for (const i of [0, 1]) if (a[i] != null && b[i] != null) { const m = Math.abs(b[i] - a[i]); if (m > worst.px) worst = { px: m, t, who: k, foot: i ? 'near' : 'far', as: f.as, at: f.at }; }
    }
    prev = { shot, figs: now };
  }
  return { worst, frames };
}
// (a run's pose: one that puts its own feet on the ground, or a blend out of one still holding them)
const isRun = (p) => !!(p.free || p.pitch);
export function survey(sport, seed = 101, max = 60, o = {}) {
  const rec = leagueRec(sport, seed), show = showOf(rec), ch = channelOf(rec, show, null, { replay: false }), out = new Map();
  let n = 0;
  for (const b of show.beats || []) {
    if (n >= max) break;
    const mid = draw(ch, b.t + Math.min(0.5, b.dur / 2)); if (mid.groundPan == null) continue; n++;
    const label = [b.kind, b.close || b.scene || ''].filter(Boolean).join('/'), r = slideOver(ch, b.t, b.t + b.dur - 1 / FPS, o);
    const st = out.get(label) || { beats: 0, frames: 0, worst: { px: 0 } }; out.set(label, st); st.beats++; st.frames += r.frames;
    if (r.worst.px > st.worst.px) st.worst = { ...r.worst };
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [sport = 'globall', seedS = '101', maxS = '60'] = process.argv.slice(2);
  const out = survey(sport, +seedS, +maxS);
  for (const [label, v] of [...out].sort((a, b) => b[1].worst.px - a[1].worst.px)) console.log(`${label.padEnd(26)} ${String(v.beats).padStart(3)} beats ${String(v.frames).padStart(5)} frames  worst slide ${v.worst.px.toFixed(2)} px${v.worst.px ? ` (${v.worst.who} ${v.worst.foot} foot, ${v.worst.as ?? ''} at ${v.worst.t.toFixed(2)}s)${v.worst.at ? ' ' + v.worst.at.trim() : ''}` : ''}`);
}
