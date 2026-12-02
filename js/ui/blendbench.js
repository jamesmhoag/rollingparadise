// The transition bench (docs/ANIMATION.md, AN-9): any two of the big figures' poses, and how one blends into the other.
// The figure goes from the first pose to the second and back again, held a moment at each, eased out of one and into
// the next as the close-ups do; under it the in-between frames side by side. Either pose can be a run at a speed
// ('gait 15' … 'gait 100'), to see the walk, the jog, the run and the sprint, and a start, a stop or a cut out of them.
// A developer view for tv.html: { draw(scr, sec), total }.
import { F, drawAt, gaitPose } from './channels/globall.js';
import { mix, K, M } from './pix.js';

export const BENCH_POSES = [...['15', '45', '72', '100'].map((v) => `gait ${v}`), ...Object.keys(F).filter((k) => Array.isArray(F[k]) && Array.isArray(F[k][0]))];
const KIT = { look: { skin: 3, suit: 0, sleeve: 0, thigh: 2, legs: 0, shoes: 0 }, animal: 'fox' };
const ease = (t) => t * t * (3 - 2 * t);
const poseAt = (name, s) => (name.startsWith('gait ') ? gaitPose(Number(name.slice(5)), Number(name.slice(5)) * s) : F[name] || F.stand);

export function blendBench(o) { // o: { a, b, secs } (live: the lab changes them)
  const total = 3600;
  return {
    total,
    draw(scr, sec) {
      scr.fill(M); const cyc = o.secs * 2 + 1.2, t = sec % cyc, hold = 0.6;
      const u = t < hold ? 0 : t < hold + o.secs ? (t - hold) / o.secs : t < hold * 2 + o.secs ? 1 : 1 - (t - hold * 2 - o.secs) / o.secs;
      const q = Math.floor(ease(Math.max(0, Math.min(1, u))) * 12) / 12; // (stepped at the close-ups' 12 a second)
      drawAt(scr, mix(poseAt(o.a, sec), poseAt(o.b, sec), q), 0, 80, 1, KIT, sec, { scale: 2.4, y: 74 });
      for (let i = 0; i < 7; i++) drawAt(scr, mix(poseAt(o.a, 0), poseAt(o.b, 0), ease(i / 6)), 0, 14 + i * 22, 1, KIT, sec, { scale: 0.95, y: 114 });
      scr.rect(0, 80, 160, 1, K);
      scr.text(`${o.a} to ${o.b}`.toUpperCase().slice(0, 38), 2, 2, K, 1);
    },
  };
}
