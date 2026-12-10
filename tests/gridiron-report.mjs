// Grid Iron's balance report (docs/GRIDIRON.md, GS-6): how games play with the tuner's settings, to tune against rather
// than pass or fail. npm run report:gridiron [games]
import * as GI from '../js/sport/gridiron.js';
import { sideStats, printSheet } from '../tools/grid-gamesheet.mjs';
import { GRID } from '../js/content/gridteams.js';

const N = Number(process.argv[2] || 300), sum = {}, add = (k, v = 1) => { sum[k] = (sum[k] || 0) + v; };
const by = {}, sides = []; // (GS-7 GS-8 every side's game for the sheet)
for (let n = 1; n <= N; n++) {
  const m = GI.simulate(Math.imul(n, 7919) >>> 0, [0, 0], [n % GRID.length, (n + 5) % GRID.length]), gap = Math.abs(m.score[0] - m.score[1]);
  sides.push(sideStats(m, 0), sideStats(m, 1)); add('pts', m.score[0] + m.score[1]); if (m.periods > 4) add('ot'); if (gap >= 7) add('by7'); if (gap >= 14) add('by14'); if (m.winner === 0) add('home');
  for (const S of m.stats) for (const k of ['plays', 'yds', 'pass', 'rush', 'first', 'third', 'thirdAtt', 'fourth', 'fourthAtt', 'to', 'sacks', 'pen', 'penYds', 'punts', 'fg', 'fga', 'td']) add(`side.${k}`, S[k] / 2);
  for (const e of m.ev) {
    if (e.act === 'kick') add(`kick.${e.kind}.${e.res}`);
    if (e.act === 'punt') add(`punt.${e.res}`);
    if (e.act === 'to') add(`timeout.${e.why}`);
    if (e.act === 'flag') add(`flag.${e.pen.kind}`);
    if (e.act === 'fg' && e.kind === 'pat') add(e.good ? 'pat.good' : 'pat.miss');
    if (e.act === 'snap' && e.try) add(e.good ? 'two.good' : 'two.miss');
    if (e.act === 'snap' && e.pen) add(`flag.${e.pen.kind}`);
    if (e.safety) add('safety');
    if (e.act === 'snap' && !e.try && e.o !== 'kneel' && !e.pen) { const b = (by[e.o] ||= { n: 0, y: 0, neg: 0, big: 0 }); b.n++; b.y += e.yds || 0; if ((e.yds || 0) <= 0) b.neg++; if (e.yds >= 20) b.big++; add(`res.${e.res}`); add(`def.${e.def}`); }
  }
}
const f = (k, d = 2) => ((sum[k] || 0) / N).toFixed(d);
console.log(`Grid Iron, ${N} games (per game; "a side" is each side's average)`);
console.log(`points ${f('pts', 1)}  overtime ${(100 * (sum.ot || 0) / N).toFixed(1)}%  margin 7+ ${(100 * (sum.by7 || 0) / N).toFixed(0)}%  14+ ${(100 * (sum.by14 || 0) / N).toFixed(0)}%  home wins ${(100 * (sum.home || 0) / N).toFixed(0)}%`);
console.log(`a side: plays ${f('side.plays', 1)}  yards ${f('side.yds', 0)} (passing ${f('side.pass', 0)}, rushing ${f('side.rush', 0)})  first downs ${f('side.first', 1)}  third downs ${f('side.third', 1)}/${f('side.thirdAtt', 1)}  fourth ${f('side.fourth', 2)}/${f('side.fourthAtt', 2)}`);
console.log(`a side: touchdowns ${f('side.td')}  field goals ${f('side.fg')}/${f('side.fga')}  punts ${f('side.punts')}  turnovers ${f('side.to')}  sacks ${f('side.sacks')}  penalties ${f('side.pen')} for ${f('side.penYds', 1)} yds`);
console.log('by play (a snap):'); for (const [k, b] of Object.entries(by)) console.log(`  ${k.padEnd(7)} ${(b.n / N).toFixed(1).padStart(5)} a game  ${(b.y / b.n).toFixed(2)} yds  lost or none ${(100 * b.neg / b.n).toFixed(0)}%  20+ ${(100 * b.big / b.n).toFixed(1)}%`);
for (const pre of ['res.', 'def.', 'kick.', 'punt.', 'flag.', 'timeout.', 'pat.', 'two.']) console.log(`${pre.slice(0, -1).padEnd(8)} ${Object.keys(sum).filter((k) => k.startsWith(pre)).sort().map((k) => `${k.slice(pre.length)} ${f(k)}`).join('  ')}`);
console.log(`safeties ${f('safety')}`);
printSheet(sides, 'the balance report: every pairing of the league, no practice between games');
