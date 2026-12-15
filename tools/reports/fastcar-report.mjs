// npm run report:fastcar [races]: how FastCar's races come out, to tune the rules against (docs/FASTCAR.md, FR-10,
// FC-4): packs lap by lap, crashes, cautions, passes and lead changes, pit stops and tyre wear, how long a race runs.
// Nothing here passes or fails; it prints what the mechanics produce.
import * as F from '../../js/sport/fastcar.js';
import { LAP, CIRCUIT } from '../../js/sport/track.js';
import { TUNING } from '../../js/content/tuning.js';
import { DRIVERS } from '../../js/content/drivers.js';
import { RNG } from '../../js/util.js';

const races = +(process.argv[2] || 20), T = TUNING.fastcar, only = process.argv[3]; // (npm run report:fastcar 30 sunset: one track)
// the packs at a beat: cars still running, front to back, a new pack wherever the gap to the car ahead is over reach
export function packsAt(r, b) {
  const d = [...Array(r.n).keys()].filter((i) => r.S[b * r.n + i] !== F.OUT).map((i) => r.D[b * r.n + i]).sort((a, c) => c - a);
  const packs = []; let size = 0;
  d.forEach((x, k) => { if (k && d[k - 1] - x > T.reach + 1) { packs.push(size); size = 0; } size++; });
  if (size) packs.push(size); return packs;
}
function runTrack(track) {
const sum = { crashQ: [0, 0, 0, 0], kinds: {}, contacts: 0, pits: 0, leadLaps: [], why: { pitLeader: 0, pitOut: 0, crash: 0, track: 0, corner: 0 }, tights: 0, byAggr: [0, 1, 2].map(() => ({ cars: 0, place: 0, stops: 0, passes: 0, stints: [] })), stints: [], ms: 0, beats: 0, crashes: 0, out: 0, cautions: 0, passes: 0, leads: 0, stops: [], under3: 0, packs: { 10: [], 25: [], 50: [], 75: [], 95: [] }, biggest: { 50: [] } };
for (let k = 0; k < races; k++) {
  // the field from the roster in a shuffled grid, each car its driver's aggression
  const grid = new RNG(77 + k).shuffle(DRIVERS.map((d) => d.aggr)), t0 = Date.now(), r = F.simulate(1000 + k * 7919, { aggr: grid, track }); sum.ms += Date.now() - t0;
  sum.tights += r.tights;
  const third = (a) => (a < 0.4 ? 0 : a < 0.7 ? 1 : 2), crashedSet = new Set(r.events.filter((e) => e.kind === 'crash').flatMap((e) => e.cars));
  grid.forEach((a, i) => { if (crashedSet.has(i)) return; const g = sum.byAggr[third(a)]; g.cars++; g.place += r.finish.order.indexOf(i) + 1; g.stops += r.stops[i]; g.passes += r.events.filter((e) => e.kind === 'pass' && e.car === i).length; });
  { const last = new Map(); for (const e of r.events.filter((x) => x.kind === 'pit')) { const lapNow = r.D[e.b * r.n + e.car] / LAP; sum.byAggr[third(grid[e.car])].stints.push(lapNow - (last.get(e.car) ?? 0)); last.set(e.car, lapNow); } }
  sum.beats += r.finish.b; sum.crashes += r.crashes; sum.contacts += r.contacts || 0;
  for (const e of r.events.filter((x) => x.kind === 'crash')) { sum.crashQ[Math.min(3, Math.floor(r.D[e.b * r.n + r.finish.winner] / LAP / 25))]++; for (const k of e.kinds || []) sum.kinds[k] = (sum.kinds[k] || 0) + 1; }
  const out = new Set(r.events.filter((e) => e.kind === 'crash').flatMap((e) => e.cars)); sum.out += out.size;
  for (const e of r.events) { if (e.kind === 'caution') sum.cautions++; if (e.kind === 'pass') sum.passes++; if (e.kind === 'lead') sum.leads++; if (e.kind === 'pit') sum.pits++; }
  // why the lead changed hands: the leader was in the pits (or had just come out behind), a car took it coming out of
  // its own stop, a crash, or a pass on the track (an attack, or the order swinging through a corner)
  const pitAt = new Map(); for (const e of r.events) if (e.kind === 'pit' || e.kind === 'pitout') { if (!pitAt.has(e.car)) pitAt.set(e.car, []); pitAt.get(e.car).push([e.kind, e.b]); }
  const nearPit = (car, b, span) => (pitAt.get(car) || []).some(([, pb]) => Math.abs(pb - b) <= span);
  for (const e of r.events.filter((x) => x.kind === 'lead' && x.b > 2)) {
    const n = r.n, was = r.S[(e.b) * n + e.from], lap = Math.floor(r.D[e.b * n + e.car] / LAP);
    sum.leadLaps.push(lap);
    if (was === F.PITTING || nearPit(e.from, e.b, 12)) sum.why.pitLeader++;
    else if (nearPit(e.car, e.b, 30)) sum.why.pitOut++;
    else if (was === F.OUT) sum.why.crash++;
    else if (r.events.some((x) => x.kind === 'pass' && x.car === e.car && Math.abs(x.b - e.b) <= 3)) sum.why.track++;
    else sum.why.corner++;
  }
  r.stops.forEach((s, i) => { if (!out.has(i)) { sum.stops.push(s); if (s < 3) sum.under3++; } });
  // the laps between stops (each car's stints)
  const last = new Map(); for (const e of r.events.filter((x) => x.kind === 'pit')) { const lapNow = r.D[e.b * r.n + e.car] / LAP, from = last.get(e.car) ?? 0; sum.stints.push(Math.round(lapNow - from)); last.set(e.car, lapNow); }
  for (const lap of Object.keys(sum.packs)) {
    let b = 0; const lead = (bb) => Math.max(...[...Array(r.n).keys()].map((i) => r.D[bb * r.n + i]));
    while (b < r.B && lead(b) < lap * LAP) b++;
    const p = packsAt(r, b); sum.packs[lap].push(p.length); if (+lap === 50) sum.biggest[50].push(Math.max(...p));
  }
}
  return sum;
}
const circuit = (only ? [only] : CIRCUIT).map((id) => [id, runTrack(id)]);
const sum = circuit[0][1];
const avg = (a) => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2);
const hist = (a) => { const h = {}; for (const x of a) h[x] = (h[x] || 0) + 1; return Object.entries(h).sort((x, y) => x[0] - y[0]).map(([k, v]) => `${k}:${v}`).join(' '); };
console.log(`FastCar report: ${races} races of ${T.laps} laps, ${circuit[0][0]} in detail`);
console.log(`  time to run a race     ${(sum.ms / races).toFixed(0)} ms`);
console.log(`  beats to the flag      ${(sum.beats / races).toFixed(0)} (${(sum.beats / races / T.laps).toFixed(1)} a lap; ${((sum.beats / races) * F.beatSecs() / 60).toFixed(1)} screen minutes)`);
console.log(`  crashes a race         ${(sum.crashes / races).toFixed(2)} (cars out ${(sum.out / races).toFixed(2)}, cautions ${(sum.cautions / races).toFixed(2)}; fights three or more abreast ${(sum.tights / races).toFixed(1)})`);
console.log(`  crashes by laps        1-25: ${(sum.crashQ[0] / races).toFixed(2)}, 26-50: ${(sum.crashQ[1] / races).toFixed(2)}, 51-75: ${(sum.crashQ[2] / races).toFixed(2)}, 76-100: ${(sum.crashQ[3] / races).toFixed(2)}; kinds ${Object.entries(sum.kinds).map(([k, v]) => `${k} ${v}`).join(', ')}; cars touching ${(sum.contacts / races).toFixed(1)}`);
console.log(`  passes a race          ${(sum.passes / races).toFixed(0)}, lead changes ${(sum.leads / races).toFixed(1)}`);
const w = sum.why, per = (x) => (x / races).toFixed(1);
console.log(`  lead changes, why      leader in or just out of the pits ${per(w.pitLeader)}, taken coming out of a stop ${per(w.pitOut)}, a crash ${per(w.crash)}, a pass ${per(w.track)}, gained in the corners or the leader held up in a fight ${per(w.corner)}`);
{ const q = [0, 25, 50, 75, 100], h = q.slice(1).map((hi, k) => sum.leadLaps.filter((l) => l >= q[k] && l < hi).length / races); console.log(`  lead changes by laps   1-25: ${h[0].toFixed(1)}, 26-50: ${h[1].toFixed(1)}, 51-75: ${h[2].toFixed(1)}, 76-100: ${h[3].toFixed(1)}`); }
console.log(`  pit stops a race       ${per(sum.pits)}`);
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
// the circuit, a line a track
console.log('  the circuit            minutes  passes  lead changes (from the pits)  stops a car  crashes  finish by aggression');
for (const [id, x] of circuit) console.log(`    ${id.padEnd(19)} ${((x.beats / races) * F.beatSecs() / 60).toFixed(1).padStart(7)} ${(x.passes / races).toFixed(0).padStart(7)} ${(x.leads / races).toFixed(1).padStart(13)} (${((x.why.pitLeader + x.why.pitOut) / races).toFixed(1)}) ${avg(x.stops).padStart(16)} ${(x.crashes / races).toFixed(2).padStart(8)}  ${x.byAggr.map((g) => (g.place / Math.max(1, g.cars)).toFixed(1)).join(' / ')}`);
