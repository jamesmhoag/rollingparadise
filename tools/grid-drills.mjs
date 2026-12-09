// GM-40 the combine, run in the engine's own motion: every man's 40-yard dash and three-cone drill, by position, from
// his running skill's past and his frame. node tools/grid-drills.mjs [team]
import { GRID, SQUAD } from '../js/content/gridteams.js';
import { pastOf } from '../js/sport/gridsim.js';
import { TUNING } from '../js/content/tuning.js';
import { motionOf, forty, threeCone, frameShare, heightOf, weightOf } from '../js/sport/gridbody.js';
const T = TUNING.gridiron, only = process.argv[2], by = {};
for (const team of GRID) { if (only && team.code !== only) continue;
  for (const p of team.squad) { const ef = pastOf(p, 'running', T), [h, w] = frameShare(p), mo = motionOf(ef, h, w), f = forty(mo), c = threeCone(mo);
    (by[p.pos] ||= []).push({ f, c, ht: heightOf(p), wt: weightOf(p) }); if (only) console.log(p.pos.padEnd(4), String(p.name).padEnd(10), `${Math.floor(heightOf(p) / 12)}'${heightOf(p) % 12}"`.padEnd(7), `${weightOf(p)} lb`.padEnd(7), f.toFixed(2), c.toFixed(2)); } }
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
for (const pos of [...new Set(SQUAD)]) { const xs = by[pos]; if (!xs) continue; console.log(pos.padEnd(4), '40', avg(xs.map((x) => x.f)).toFixed(2), `(${Math.min(...xs.map((x) => x.f)).toFixed(2)}–${Math.max(...xs.map((x) => x.f)).toFixed(2)})`, ' 3-cone', avg(xs.map((x) => x.c)).toFixed(2), `(${Math.min(...xs.map((x) => x.c)).toFixed(2)}–${Math.max(...xs.map((x) => x.c)).toFixed(2)})`, ' ', avg(xs.map((x) => x.ht)).toFixed(1), 'in', avg(xs.map((x) => x.wt)).toFixed(0), 'lb'); }
