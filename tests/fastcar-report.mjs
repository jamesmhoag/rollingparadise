// npm run report:fastcar [races]: how Fastcar 500's races come out, to tune the rules against (docs/FASTCAR.md, FR-10,
// FC-4): packs lap by lap, crashes, cautions, passes and lead changes, pit stops and tyre wear, how long a race runs.
// Nothing here passes or fails; it prints what the mechanics produce.
import * as F from '../js/sport/fastcar.js';
import { LAP } from '../js/sport/track.js';
import { TUNING } from '../js/content/tuning.js';
import { DRIVERS } from '../js/content/drivers.js';
import { RNG } from '../js/util.js';

const races = +(process.argv[2] || 20), T = TUNING.fastcar;
// the packs at a beat: cars still running, front to back, a new pack wherever the gap to the car ahead is over reach
export function packsAt(r, b) {
  const d = [...Array(r.n).keys()].filter((i) => r.S[b * r.n + i] !== F.OUT).map((i) => r.D[b * r.n + i]).sort((a, c) => c - a);
  const packs = []; let size = 0;
  d.forEach((x, k) => { if (k && d[k - 1] - x > T.reach + 1) { packs.push(size); size = 0; } size++; });
  if (size) packs.push(size); return packs;
}
const sum = { tights: 0, byAggr: [0, 1, 2].map(() => ({ cars: 0, place: 0, stops: 0, passes: 0, stints: [] })), stints: [], ms: 0, beats: 0, crashes: 0, out: 0, cautions: 0, passes: 0, leads: 0, stops: [], under3: 0, packs: { 10: [], 25: [], 50: [], 75: [], 95: [] }, biggest: { 50: [] } };
for (let k = 0; k < races; k++) {
  // the field from the roster in a shuffled grid, each car its driver's aggression
  const grid = new RNG(77 + k).shuffle(DRIVERS.map((d) => d.aggr)), t0 = Date.now(), r = F.simulate(1000 + k * 7919, { aggr: grid }); sum.ms += Date.now() - t0;
  sum.tights += r.tights;
  const third = (a) => (a < 0.4 ? 0 : a < 0.7 ? 1 : 2), crashedSet = new Set(r.events.filter((e) => e.kind === 'crash').flatMap((e) => e.cars));
  grid.forEach((a, i) => { if (crashedSet.has(i)) return; const g = sum.byAggr[third(a)]; g.cars++; g.place += r.finish.order.indexOf(i) + 1; g.stops += r.stops[i]; g.passes += r.events.filter((e) => e.kind === 'pass' && e.car === i).length; });
  { const last = new Map(); for (const e of r.events.filter((x) => x.kind === 'pit')) { const lapNow = r.D[e.b * r.n + e.car] / LAP; sum.byAggr[third(grid[e.car])].stints.push(lapNow - (last.get(e.car) ?? 0)); last.set(e.car, lapNow); } }
  sum.beats += r.finish.b; sum.crashes += r.crashes;
  const out = new Set(r.events.filter((e) => e.kind === 'crash').flatMap((e) => e.cars)); sum.out += out.size;
  for (const e of r.events) { if (e.kind === 'caution') sum.cautions++; if (e.kind === 'pass') sum.passes++; if (e.kind === 'lead') sum.leads++; }
  r.stops.forEach((s, i) => { if (!out.has(i)) { sum.stops.push(s); if (s < 3) sum.under3++; } });
  // the laps between stops (each car's stints)
  const last = new Map(); for (const e of r.events.filter((x) => x.kind === 'pit')) { const lapNow = r.D[e.b * r.n + e.car] / LAP, from = last.get(e.car) ?? 0; sum.stints.push(Math.round(lapNow - from)); last.set(e.car, lapNow); }
  for (const lap of Object.keys(sum.packs)) {
    let b = 0; const lead = (bb) => Math.max(...[...Array(r.n).keys()].map((i) => r.D[bb * r.n + i]));
    while (b < r.B && lead(b) < lap * LAP) b++;
    const p = packsAt(r, b); sum.packs[lap].push(p.length); if (+lap === 50) sum.biggest[50].push(Math.max(...p));
  }
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2);
const hist = (a) => { const h = {}; for (const x of a) h[x] = (h[x] || 0) + 1; return Object.entries(h).sort((x, y) => x[0] - y[0]).map(([k, v]) => `${k}:${v}`).join(' '); };
console.log(`Fastcar 500 report: ${races} races of ${T.laps} laps`);
console.log(`  time to run a race     ${(sum.ms / races).toFixed(0)} ms`);
console.log(`  beats to the flag      ${(sum.beats / races).toFixed(0)} (${(sum.beats / races / T.laps).toFixed(1)} a lap; ${((sum.beats / races) * F.beatSecs() / 60).toFixed(1)} screen minutes)`);
console.log(`  crashes a race         ${(sum.crashes / races).toFixed(2)} (cars out ${(sum.out / races).toFixed(2)}, cautions ${(sum.cautions / races).toFixed(2)}; fights in a tight spot ${(sum.tights / races).toFixed(1)})`);
console.log(`  passes a race          ${(sum.passes / races).toFixed(0)}, lead changes ${(sum.leads / races).toFixed(1)}`);
console.log(`  pit stops a car        ${avg(sum.stops)} (spread ${hist(sum.stops)}; finishers under 3: ${sum.under3})`);
console.log(`  laps between stops     ${avg(sum.stints)} (spread ${hist(sum.stints)})`);
for (const lap of Object.keys(sum.packs)) console.log(`  packs at lap ${String(lap).padStart(2)}         ${avg(sum.packs[lap])} (spread ${hist(sum.packs[lap])})`);
console.log(`  biggest pack at lap 50 ${avg(sum.biggest[50])}`);
console.log('  by aggression          cautious (<0.4) / middling / aggressive (0.7+)');
const col = (f) => sum.byAggr.map((g) => f(g).padStart(8)).join(' ');
console.log(`    average finish     ${col((g) => (g.place / Math.max(1, g.cars)).toFixed(1))}`);
console.log(`    passes a race      ${col((g) => (g.passes / Math.max(1, g.cars)).toFixed(1))}`);
console.log(`    stops a race       ${col((g) => (g.stops / Math.max(1, g.cars)).toFixed(2))}`);
console.log(`    laps between stops ${col((g) => avg(g.stints))}`);
