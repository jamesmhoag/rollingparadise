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

import { TUNING } from '../js/content/tuning.js';
import { pathToFileURL } from 'node:url';
const argv = process.argv.slice(2), oi = argv.indexOf('--overrides'), ovr = oi >= 0 ? argv.splice(oi, 2)[1] : null;
const [WEEKS = 6, CAMP = 20, SEED = 1] = argv.map(Number);
if (ovr) { const { OVERRIDES } = await import(pathToFileURL(ovr).href); let n = 0; for (const [path, v] of Object.entries(OVERRIDES)) { if (!path.startsWith('TUNING.')) continue; const ks = path.split('.').slice(1); let o = TUNING; for (const k of ks.slice(0, -1)) o = o[k] ??= {}; o[ks.at(-1)] = v; n++; } console.log(`overrides: ${n} tuning values from ${ovr}`); }
sitIndex();
const t0 = Date.now(), N = GRID.length, rng = new RNG(SEED >>> 0);
for (let ti = 0; ti < N; ti++) { unfix(ti); runWhole(camp(ti, CAMP, SEED)); runWhole(preseason(ti, 3, SEED)); }
console.log(`camp and preseason: ${N} teams, ${((Date.now() - t0) / 1000).toFixed(0)} s`);

const sides = []; // (one row per side per game, with its team)
// (a side's drives: from its first snap after the other side had the ball, or after a kickoff, to the punt, the kick,
// the score or the ball lost; a three-and-out is a drive with no first down that ends in a punt)
const drivesOf = (m, k) => { const D = []; let cur = null, last = -1;
  for (const e of m.ev) { if (e.act === 'kick') { last = -1; cur = null; continue; } if (!['snap', 'punt', 'fg'].includes(e.act) || e.try) continue;
    if (e.off !== last || !cur) { cur = { off: e.off, first: false, end: null, n: 0 }; D.push(cur); last = e.off; }
    if (e.act === 'snap') { cur.n++; if (e.first || e.td) cur.first = true; } else cur.end = e.act; }
  const mine = D.filter((d) => d.off === k && (d.n > 0 || d.end)); return { drives: mine.length, noFirst: mine.filter((d) => !d.first).length, threeOut: mine.filter((d) => !d.first && d.end === 'punt').length }; };
const stat = (m, k) => {
  const snaps = m.ev.filter((e) => e.act === 'snap' && e.off === k && !e.pen && e.o !== 'kneel' && e.o !== 'spike'), run = snaps.filter((e) => GI.RUNS.has(e.o)), pass = snaps.filter((e) => !GI.RUNS.has(e.o));
  const yd = (e) => e.yds || 0, third = snaps.filter((e) => e.down === 3), count = (L) => { const c = {}; for (const x of L) if (x) c[x] = (c[x] || 0) + 1; return c; };
  const conc = count(snaps.map((e) => e.concept || e.o)), top = Math.max(0, ...Object.values(conc));
  return { runOk: run.filter((e) => yd(e) > 1).length, runFail: run.filter((e) => yd(e) <= 1).length, passOk: pass.filter((e) => yd(e) >= 3).length, passFail: pass.filter((e) => yd(e) < 3).length,
    run10: run.filter((e) => yd(e) >= 10).length, pass20: pass.filter((e) => yd(e) >= 20).length, first: m.stats[k].first, third: third.length, thirdConv: third.filter((e) => e.first || e.td).length,
    ...drivesOf(m, k), to: m.stats[k].to, punts: m.stats[k].punts,
    // (GS-8 its defence's tackles for loss and passes defensed; its runs to the line; its catches by which read)
    tfl: (m.players[k] || []).reduce((a, p) => a + (p.tfl || 0), 0), pd: (m.players[k] || []).reduce((a, p) => a + (p.pd || 0), 0),
    hole: run.filter((e) => e.holeT != null).map((e) => e.holeT), noHole: run.filter((e) => e.holeT == null && !e.td).length,
    c0: pass.filter((e) => e.thr?.res === 'catch' && e.thr.read === 0).map((e) => e.thr.t + e.thr.air), c1: pass.filter((e) => e.thr?.res === 'catch' && e.thr.read === 1).map((e) => e.thr.t + e.thr.air), cx: pass.filter((e) => e.thr?.res === 'catch' && !(e.thr.read >= 0)).map((e) => e.thr.t + e.thr.air),
    pts: m.score[k], yds: m.stats[k].yds, plays: snaps.length, concepts: Object.keys(conc).length, forms: Object.keys(count(snaps.map((e) => e.formation))).length, pers: Object.keys(count(snaps.map((e) => e.pers))).length, topShare: snaps.length ? top / snaps.length : 0 };
};
for (let wk = 0; wk < WEEKS; wk++) {
  const order = rng.shuffle([...Array(N).keys()]), t1 = Date.now();
  for (let g = 0; g < N / 2; g++) {
    const [a, b] = [order[2 * g], order[2 * g + 1]];
    runWhole(weekPractice(a, b, 3, undefined, SEED + wk)); runWhole(weekPractice(b, a, 3, undefined, SEED + wk));
    const m = GI.simulate((SEED * 7919 + wk * 104729 + g * 131) >>> 0, [0, 0], [a, b]);
    logGame(m, [a, b], wk * 7 + 4);
    sides.push({ ...stat(m, 0), team: a }, { ...stat(m, 1), team: b });
  }
  console.log(`week ${wk + 1}: ${N / 2} games, ${((Date.now() - t1) / 1000).toFixed(0)} s`);
}

const G = sides.length / 2, per = (f) => sides.reduce((a, s) => a + f(s), 0) / sides.length, pct = (a, b) => `${((100 * per(a)) / Math.max(1e-9, per(b))).toFixed(0)}%`;
console.log(`\n${G} games, ${WEEKS} weeks of random matchups after camp (${CAMP} games' worth) and the preseason${ovr ? ', with the overrides' : ''}; a side, per game:\n`);
const ROWS = [['runs', (s) => s.runOk + s.runFail], ['  worked (2+ yards)', (s) => s.runOk], ['  failed (1 yard or less)', (s) => s.runFail], ['  10+ yards', (s) => s.run10],
  ['passes', (s) => s.passOk + s.passFail], ['  worked (3+ yards)', (s) => s.passOk], ['  failed (under 3)', (s) => s.passFail], ['  20+ yards', (s) => s.pass20],
  ['first downs', (s) => s.first], ['third downs', (s) => s.third], ['  converted', (s) => s.thirdConv], ['turnovers', (s) => s.to], ['punts', (s) => s.punts], ['tackles for loss (its defence)', (s) => s.tfl], ['passes defensed (its defence)', (s) => s.pd], ['runs to the line', (s) => s.hole.length], ['runs stopped short of it', (s) => s.noHole], ['catches: first read', (s) => s.c0.length], ['catches: second read', (s) => s.c1.length], ['catches: check-down / other', (s) => s.cx.length],
  ['drives', (s) => s.drives], ['  no first down', (s) => s.noFirst], ['  three and out', (s) => s.threeOut], ['points', (s) => s.pts], ['yards', (s) => s.yds], ['plays', (s) => s.plays]];
const TEAMS = [...new Set(sides.map((s) => s.team))], teamAvg = (f) => TEAMS.map((t) => { const L = sides.filter((s) => s.team === t); return [GRID[t].code, L.reduce((a, s) => a + f(s), 0) / L.length]; }).sort((x, y) => x[1] - y[1]);
const pad = (x, n) => String(x).padStart(n), f1 = (x) => x.toFixed(1);
console.log(`${'stat'.padEnd(26)}${pad('mean', 7)}${pad('low', 6)}${pad('high', 6)}${pad('10th/med/90th', 16)}   team avg: lowest … highest`);
for (const [name, f] of ROWS) { const v = sides.map(f).sort((a, b) => a - b), q = [0.1, 0.5, 0.9].map((p) => v[Math.floor(p * (v.length - 1))]).join('/'), T = teamAvg(f);
  console.log(`${name.padEnd(26)}${pad(f1(per(f)), 7)}${pad(v[0], 6)}${pad(v.at(-1), 6)}${pad(q, 16)}   ${T[0][0]} ${f1(T[0][1])} … ${T.at(-1)[0]} ${f1(T.at(-1)[1])}`); }
console.log(`\nrates: runs failed ${pct((s) => s.runFail, (s) => s.runOk + s.runFail)}, passes failed ${pct((s) => s.passFail, (s) => s.passOk + s.passFail)}, third downs ${pct((s) => s.thirdConv, (s) => s.third)}, drives with no first down ${pct((s) => s.noFirst, (s) => s.drives)}, three and outs ${pct((s) => s.threeOut, (s) => s.drives)}`);
const all = (f) => sides.flatMap(f), tq = (L) => { const v = L.slice().sort((a, b) => a - b); return v.length ? `${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)} s (${[0.1, 0.5, 0.9].map((p) => v[Math.floor(p * (v.length - 1))].toFixed(1)).join(' / ')})` : '-'; };
console.log(`timing, from the snap (mean, 10th / median / 90th): the runner to the line ${tq(all((s) => s.hole))}; the first read's catch ${tq(all((s) => s.c0))}, the second's ${tq(all((s) => s.c1))}, the check-down's ${tq(all((s) => s.cx))}`);
console.log(`the calls: ${f1(per((s) => s.concepts))} concepts, ${f1(per((s) => s.forms))} formations, ${f1(per((s) => s.pers))} personnel groups a side a game; the most-called concept ${(100 * per((s) => s.topShare)).toFixed(0)}% of snaps`);
const L = [...Array(N).keys()].map((ti) => learnOf(ti)), kept = L.map((l) => Object.keys(l?.bad || {}).length), rew = L.map((l) => Object.keys(l?.tweak || {}).length);
console.log(`learnt: plays kept out of a situation class ${(kept.reduce((a, b) => a + b, 0) / N).toFixed(0)} a team; reworks taken on ${(rew.reduce((a, b) => a + b, 0) / N).toFixed(1)} a team`);
