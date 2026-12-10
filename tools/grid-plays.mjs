// Grid Iron, what the plays do (GS-7): a league season played as the browser plays it — every team's training camp
// and preseason, then week after week of random matchups, each side's week of practice against its opponent's film
// (sport/gridpractice.js: the staff's lessons and reworks, GK-37) before the game, every game logged as the save logs
// it (the tape the next week's scout team runs) — and per game, per side:
//   runs and passes that worked or failed (a run of 1 yard or less fails, a pass under 3 yards fails: incomplete,
//   sacked, picked, short), the big plays (runs of 10+, passes of 20+), first downs, third downs and conversions,
//   and how varied the calls were (concepts, formations, personnel, the share of snaps on the side's most-called play).
//   node tools/grid-plays.mjs [weeks = 6] [camp games = 20] [seed = 1]
import { GRID } from '../js/content/gridteams.js';
import { sitIndex } from '../js/content/gridplaybook.js';
import { unfix, learnOf } from '../js/sport/gridstaff.js';
import { camp, preseason, weekPractice, runWhole } from '../js/sport/gridpractice.js';
import { logGame } from '../js/sport/gridsave.js';
import * as GI from '../js/sport/gridiron.js';
import { RNG } from '../js/util.js';

const [WEEKS = 6, CAMP = 20, SEED = 1] = process.argv.slice(2).map(Number);
sitIndex();
const t0 = Date.now(), N = GRID.length, rng = new RNG(SEED >>> 0);
for (let ti = 0; ti < N; ti++) { unfix(ti); runWhole(camp(ti, CAMP, SEED)); runWhole(preseason(ti, 3, SEED)); }
console.log(`camp and preseason: ${N} teams, ${((Date.now() - t0) / 1000).toFixed(0)} s`);

const sides = []; // (one row per side per game)
const stat = (m, k) => {
  const snaps = m.ev.filter((e) => e.act === 'snap' && e.off === k && !e.pen && e.o !== 'kneel' && e.o !== 'spike'), run = snaps.filter((e) => GI.RUNS.has(e.o)), pass = snaps.filter((e) => !GI.RUNS.has(e.o));
  const yd = (e) => e.yds || 0, third = snaps.filter((e) => e.down === 3), count = (L) => { const c = {}; for (const x of L) if (x) c[x] = (c[x] || 0) + 1; return c; };
  const conc = count(snaps.map((e) => e.concept || e.o)), top = Math.max(0, ...Object.values(conc));
  return { runOk: run.filter((e) => yd(e) > 1).length, runFail: run.filter((e) => yd(e) <= 1).length, passOk: pass.filter((e) => yd(e) >= 3).length, passFail: pass.filter((e) => yd(e) < 3).length,
    run10: run.filter((e) => yd(e) >= 10).length, pass20: pass.filter((e) => yd(e) >= 20).length, first: m.stats[k].first, third: third.length, thirdConv: third.filter((e) => e.first || e.td).length,
    pts: m.score[k], yds: m.stats[k].yds, plays: snaps.length, concepts: Object.keys(conc).length, forms: Object.keys(count(snaps.map((e) => e.formation))).length, pers: Object.keys(count(snaps.map((e) => e.pers))).length, topShare: snaps.length ? top / snaps.length : 0 };
};
for (let wk = 0; wk < WEEKS; wk++) {
  const order = rng.shuffle([...Array(N).keys()]), t1 = Date.now();
  for (let g = 0; g < N / 2; g++) {
    const [a, b] = [order[2 * g], order[2 * g + 1]];
    runWhole(weekPractice(a, b, 3, undefined, SEED + wk)); runWhole(weekPractice(b, a, 3, undefined, SEED + wk));
    const m = GI.simulate((SEED * 7919 + wk * 104729 + g * 131) >>> 0, [0, 0], [a, b]);
    logGame(m, [a, b], wk * 7 + 4);
    sides.push(stat(m, 0), stat(m, 1));
  }
  console.log(`week ${wk + 1}: ${N / 2} games, ${((Date.now() - t1) / 1000).toFixed(0)} s`);
}

const G = sides.length / 2, per = (f) => sides.reduce((a, s) => a + f(s), 0) / sides.length, pct = (a, b) => `${((100 * per(a)) / Math.max(1e-9, per(b))).toFixed(0)}%`;
const f1 = (x) => x.toFixed(1);
console.log(`\n${G} games, ${WEEKS} weeks of random matchups after camp (${CAMP} games' worth) and the preseason; a side, per game:`);
console.log(`  runs      ${f1(per((s) => s.runOk + s.runFail))}: worked ${f1(per((s) => s.runOk))}, failed (1 yard or less) ${f1(per((s) => s.runFail))} (${pct((s) => s.runFail, (s) => s.runOk + s.runFail)}); 10+ yards ${f1(per((s) => s.run10))}`);
console.log(`  passes    ${f1(per((s) => s.passOk + s.passFail))}: worked ${f1(per((s) => s.passOk))}, failed (under 3 yards) ${f1(per((s) => s.passFail))} (${pct((s) => s.passFail, (s) => s.passOk + s.passFail)}); 20+ yards ${f1(per((s) => s.pass20))}`);
console.log(`  first downs ${f1(per((s) => s.first))}; third downs ${f1(per((s) => s.thirdConv))} of ${f1(per((s) => s.third))} (${pct((s) => s.thirdConv, (s) => s.third)})`);
console.log(`  points ${f1(per((s) => s.pts))}, yards ${per((s) => s.yds).toFixed(0)}, plays ${f1(per((s) => s.plays))}`);
console.log(`  the calls: ${f1(per((s) => s.concepts))} concepts, ${f1(per((s) => s.forms))} formations, ${f1(per((s) => s.pers))} personnel groups; the most-called concept ${(100 * per((s) => s.topShare)).toFixed(0)}% of snaps`);
const L = [...Array(N).keys()].map((ti) => learnOf(ti)), kept = L.map((l) => Object.keys(l?.bad || {}).length), rew = L.map((l) => Object.keys(l?.tweak || {}).length);
console.log(`  learnt: plays kept out of a situation class ${(kept.reduce((a, b) => a + b, 0) / N).toFixed(0)} a team; reworks taken on ${(rew.reduce((a, b) => a + b, 0) / N).toFixed(1)} a team`);
// (the spread: how the games themselves went, so the middle is seen and not just the mean)
const q = (f) => { const v = sides.map(f).sort((a, b) => a - b); return [0.1, 0.5, 0.9].map((p) => v[Math.floor(p * (v.length - 1))]).join(' / '); };
console.log(`  10th / median / 90th: runs failed ${q((s) => s.runFail)}, passes failed ${q((s) => s.passFail)}, runs 10+ ${q((s) => s.run10)}, passes 20+ ${q((s) => s.pass20)}, first downs ${q((s) => s.first)}, points ${q((s) => s.pts)}`);
