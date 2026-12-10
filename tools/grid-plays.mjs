// Grid Iron, what the plays do (GS-7): a league season played as the browser plays it — every team's training camp
// and preseason, then week after week of random matchups, each side's week of practice against its opponent's film
// (sport/gridpractice.js: the staff's lessons and reworks, GK-37) before the game, every game logged as the save logs
// it (the tape the next week's scout team runs) — and per game, per side:
//   runs and passes that worked or failed (a run of 1 yard or less fails, a pass under 3 yards fails: incomplete,
//   sacked, picked, short), the big plays (runs of 10+, passes of 20+), first downs, third downs and conversions,
//   and how varied the calls were (concepts, formations, personnel, the share of snaps on the side's most-called play).
//   turnovers, punts, drives without a first down and three-and-outs (no first down, then the punt); every stat with
//   tackles for loss and passes defensed (each side's defence), runs that got to the line and when, catches by read
//   (the first, the second, the check-down) and when; every stat with its mean, its lowest and highest game, the 10th / median / 90th, and the best and worst team's average.
//   node tools/grid-plays.mjs [weeks = 6] [camp games = 20] [seed = 1] [--overrides <a build mode export>]
//   (--overrides: the TUNING lines of an exported overrides file put on first, as the browser that made it plays)
import { GRID } from '../js/content/gridteams.js';
import { sitIndex } from '../js/content/gridplaybook.js';
import { unfix, learnOf } from '../js/sport/gridstaff.js';
import { camp, preseason, weekPractice, runWhole } from '../js/sport/gridpractice.js';
import { logGame } from '../js/sport/gridsave.js';
import * as GI from '../js/sport/gridiron.js';
import { RNG } from '../js/util.js';
import { sideStats, printSheet } from './grid-gamesheet.mjs';

import { TUNING } from '../js/content/tuning.js';
import { pathToFileURL } from 'node:url';
const argv = process.argv.slice(2), oi = argv.indexOf('--overrides'), ovr = oi >= 0 ? argv.splice(oi, 2)[1] : null;
const [WEEKS = 6, CAMP = 20, SEED = 1] = argv.map(Number);
if (ovr) { const { OVERRIDES } = await import(pathToFileURL(ovr).href); let n = 0; for (const [path, v] of Object.entries(OVERRIDES)) { if (!path.startsWith('TUNING.')) continue; const ks = path.split('.').slice(1); let o = TUNING; for (const k of ks.slice(0, -1)) o = o[k] ??= {}; o[ks.at(-1)] = v; n++; } console.log(`overrides: ${n} tuning values from ${ovr}`); }
sitIndex();
const t0 = Date.now(), N = GRID.length, rng = new RNG(SEED >>> 0);
for (let ti = 0; ti < N; ti++) { unfix(ti); runWhole(camp(ti, CAMP, SEED)); runWhole(preseason(ti, 3, SEED)); }
console.log(`camp and preseason: ${N} teams, ${((Date.now() - t0) / 1000).toFixed(0)} s`);

const sides = []; // (one row per side per game: tools/grid-gamesheet.mjs)
for (let wk = 0; wk < WEEKS; wk++) {
  const order = rng.shuffle([...Array(N).keys()]), t1 = Date.now();
  for (let g = 0; g < N / 2; g++) {
    const [a, b] = [order[2 * g], order[2 * g + 1]];
    runWhole(weekPractice(a, b, 3, undefined, SEED + wk)); runWhole(weekPractice(b, a, 3, undefined, SEED + wk));
    const m = GI.simulate((SEED * 7919 + wk * 104729 + g * 131) >>> 0, [0, 0], [a, b]);
    logGame(m, [a, b], wk * 7 + 4);
    sides.push(sideStats(m, 0), sideStats(m, 1));
  }
  console.log(`week ${wk + 1}: ${N / 2} games, ${((Date.now() - t1) / 1000).toFixed(0)} s`);
}

printSheet(sides, `${WEEKS} weeks of random matchups after camp (${CAMP} games' worth) and the preseason${ovr ? ', with the overrides' : ''}`);
const L = [...Array(N).keys()].map((ti) => learnOf(ti)), kept = L.map((l) => Object.keys(l?.bad || {}).length), rew = L.map((l) => Object.keys(l?.tweak || {}).length);
console.log(`learnt: plays kept out of a situation class ${(kept.reduce((a, b) => a + b, 0) / N).toFixed(0)} a team; reworks taken on ${(rew.reduce((a, b) => a + b, 0) / N).toFixed(1)} a team`);
