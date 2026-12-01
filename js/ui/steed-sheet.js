// The steeds' model sheet (docs/BEASTRACE.md, BB-1): every kind of beast with its jockey up, side on in two moments of
// its stride, three-quarters on and head on, for looking at (node tools/tv-shots.mjs beast model sheet.png). No DOM.
import { screen, W, E, H, M, K, TV_W, TV_H } from './pix.js';
import { camera, outline } from './pix3d.js';
import { steed, draw } from './steed.js';
import { KIND_IDS } from '../content/beasts.js';
import { SILKS } from '../content/jockeys.js';

export function steedSheet(gait = 'run', dist = 2.6) {
  const frames = [];
  KIND_IDS.forEach((kind, n) => {
    for (const [ang, ph] of [[0, 0.1], [0, 0.6], [0.9, 0.3], [Math.PI / 2, 0.2]]) {
      const s = screen(TV_W, TV_H), mark = new Uint8Array(TV_W * TV_H); s.fill(H); s.rect(0, 84, TV_W, 36, E);
      const c = camera([Math.sin(ang) * dist, 0.7, dist * Math.cos(ang)], [0, 0.45, 0], 0.9);
      const d = draw(s, c, steed(kind, { phase: ph, gait, jockey: { silks: SILKS[n], head: [W, H, E, M][n % 4], pose: gait === 'walk' || gait === 'stand' ? 'sit' : gait === 'drive' ? 'drive' : 'crouch' } }), [0, 0, 0], [1, 0, 0], mark);
      outline(s, mark, d.box); s.text(kind, 2, 2, K); frames.push(s);
    }
  });
  return frames;
}
