// A beat as broadcast, frame by frame, old figure against the sport rig (docs/ANIMATION.md, "One sport at a time"):
// the review strip for judging a move where it is seen, at the picture's own size, before and after.
//   node tools/beat-review.mjs <sport> <scene/kind> <out.png> [n] [fps] [crop x,y,w,h] [zoom] [from,to] [seed] [only]
// scene/kind: a beat's scene and its kind (roll/roll, roll/call, close/catch …); n: which one of them (0 first); fps:
// frames a second (12); crop: the picture's part to show (all of it); zoom: how big (2); from,to: the share of the beat
// (0,1); only: 'new' or 'old' for one row instead of both. CAMS=1: through the replays' cameras; COLS: frames a row.
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import { showOf, channelOf } from '../js/ui/channels/highlights.js';
import { leagueRec } from '../js/ui/channels/labgame.js';
import { RIG } from '../js/ui/sportbody.js';

const [sport, kind, out, nS = '0', fpsS = '12', cropS = '', zoomS = '2', spanS = '0,1', seedS = '101', only = ''] = process.argv.slice(2);
if (!sport || !kind || !out) { console.log('usage: node tools/beat-review.mjs <sport> <scene/kind> <out.png> [n] [fps] [x,y,w,h] [zoom] [from,to] [seed] [only]'); process.exit(1); }
const rec = leagueRec(sport, +seedS), show = showOf(rec), ch = channelOf(rec, show, null, { replay: process.env.CAMS === '1' }); // (CAMS=1: the replays' own cameras, the field seen in the round)
const [scene, k] = kind.split('/'), all = show.beats.filter((b) => b.scene === scene && (b.cam ?? b.close ?? b.kind) === k);
const b = all[+nS]; if (!b) { console.log(`no ${kind} beat ${nS} (${all.length} of them)`); process.exit(1); }
const [x0, y0, w, h] = cropS ? cropS.split(',').map(Number) : [0, 0, TV_W, TV_H], [f0, f1] = spanS.split(',').map(Number);
const rows = only === 'new' ? [true] : only === 'old' ? [false] : [false, true], fps = +fpsS, cells = [];
const times = []; for (let t = b.dur * f0; t <= b.dur * f1 + 1e-9; t += 1 / fps) times.push(t);
for (const on of rows) for (const t of times) {
  RIG.on = on; const s = screen(TV_W, TV_H); ch.draw(s, b.t + t);
  const c = screen(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c.px[y * w + x] = s.px[(y + y0) * TV_W + x + x0]; cells.push(c);
}
process.argv = process.argv.slice(0, 2).concat(['x.png']);
const { sheet } = await import('./tv-shots.mjs');
sheet(cells, out, +(process.env.COLS || times.length), +zoomS); // (COLS: frames to a row, else a row each)
console.log(`${kind} #${nS} of ${all.length}: at ${b.t.toFixed(1)} s for ${b.dur.toFixed(2)} s, ${times.length} frames a row${b.e ? `, ${JSON.stringify({ res: b.e.res, kind: b.e.play?.kind, del: b.e.del, speed: b.e.speed, end: b.e.end })}` : ''}`);
