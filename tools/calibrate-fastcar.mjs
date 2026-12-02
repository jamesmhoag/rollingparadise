// FastCar's odds table (BK-1): a 100-lap race takes most of a second to run, too slow to sample a grid's chances when
// the Book opens, so the House runs a few hundred races ahead of time, round the circuit, from real qualifying grids,
// and keeps how often each grid slot finishes in each place. js/sport/fastcar-odds.js is what this writes; prices on
// the Book come from it (run.js, fastcarField). Run it again after changing FastCar's race rules or tuning:
//   node tools/calibrate-fastcar.mjs [races=360] [--start k] [--save runs.json] [--from a.json,b.json (races run before, added in)]
import { writeFileSync, readFileSync } from 'node:fs';
import * as FC from '../js/sport/fastcar.js';
import { DRIVERS } from '../js/content/drivers.js';
import { CIRCUIT } from '../js/sport/track.js';

const args = process.argv.slice(2), opt = (k) => (args.indexOf(k) >= 0 ? args[args.indexOf(k) + 1] : null);
const N = Number(args.find((a, i) => /^\d+$/.test(a) && !['--start'].includes(args[i - 1]))) || (opt('--from') ? 0 : 360), start = Number(opt('--start')) || 0;
const races = (opt('--from') || '').split(',').filter(Boolean).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')).map((r) => ({ order: r.order })));
for (let k = start; k < start + N; k++) {
  const qseed = (k * 2654435761 + 12345) >>> 0, track = CIRCUIT[k % CIRCUIT.length];
  const drivers = DRIVERS.map((d, i) => ({ ...d, form: ((k * 7 + i * 3) % 5) - 2 }));
  const q = FC.qualify(qseed, drivers, track), m = FC.script((qseed ^ 0x85ebca6b) >>> 0, q.grid.map((i) => DRIVERS[i].aggr), track);
  races.push({ order: m.order });
  if (opt('--save') && k % 20 === 19) writeFileSync(opt('--save'), JSON.stringify(races));
  if (k % 20 === 19) console.log(`${k + 1 - start} races`);
}
if (opt('--save')) writeFileSync(opt('--save'), JSON.stringify(races));
const n = races[0].order.length, at = Array.from({ length: n }, () => new Array(n).fill(0));
for (const r of races) r.order.forEach((slot, pos) => { at[slot][pos]++; });
// smoothed across neighbouring slots (a slot's luck is mostly its neighbours'), then a little toward even
const W = [0.4, 0.2, 0.1], dist = at.map((_, k) => {
  const row = new Array(n).fill(0); let wsum = 0;
  for (let d = -2; d <= 2; d++) { const j = k + d; if (j < 0 || j >= n) continue; const w = W[Math.abs(d)]; wsum += w; for (let p = 0; p < n; p++) row[p] += w * at[j][p]; }
  const tot = row.reduce((a, b) => a + b, 0);
  return row.map((v) => Math.round(((v + (wsum * 2) / n) / (tot + wsum * 2)) * 1e5) / 1e5);
});
const src = `// FastCar's odds table, written by tools/calibrate-fastcar.mjs from ${races.length} races round the circuit (BK-1).
// DIST[slot][place]: how often the car starting in that grid slot (0: pole) finished in that place (0: the win),
// smoothed across neighbouring slots. RACES: how many races it was counted from (the Book shades its prices by it).
export const RACES = ${races.length};
// SMOOTH: how many races' worth each slot's numbers stand for, smoothed over its neighbours (1 over the sum of the squared weights)
export const SMOOTH = 3.8;
export const DIST = ${JSON.stringify(dist)};
`;
writeFileSync(new URL('../js/sport/fastcar-odds.js', import.meta.url), src);
console.log(`wrote js/sport/fastcar-odds.js from ${races.length} races; P(win) by slot:`, dist.map((r) => r[0].toFixed(3)).join(' '));
