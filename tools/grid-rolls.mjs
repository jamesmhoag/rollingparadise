// Grid Iron: every matchup roll's results by kind, from the play sim over run and pass concepts against three covers: the engager's win, the two escapes
// (nil: his; hold: the engaged man's), turned round (rev). A check on the one solver every roll in every game uses (MX-6 … MX-10).   node tools/grid-rolls.mjs
import * as L from '../js/sport/playlab.js';
const c = {}; const groups = ['Book: insideZone', 'Book: power', 'Book: dive', 'Book: fourVerts', 'Book: mesh', 'Book: smash', 'Book: sweep'];
for (const g of groups) { const off = L.offenceChoices().find((x) => x.group === g)?.key; if (!off) continue; for (const cv of ['c1', 'c3', 'c2']) for (let s = 1; s <= 15; s++) { const sim = L.runPlay({ off, dfn: `bd:bd/over43/${cv}/none`, seed: s }); for (const x of sim.log) { (c[x.kind] ||= { win: 0, nil: 0, hold: 0, rev: 0, through: 0, n: 0 }); c[x.kind][x.res] = (c[x.kind][x.res] || 0) + 1; c[x.kind].n++; } } }
console.log('kind          n     win   nil  hold   rev  (win = the engager wins, rev = turned round, nil/hold = the escapes)');
for (const [k, v] of Object.entries(c).sort((a, b) => b[1].n - a[1].n)) console.log(`${k.padEnd(12)}${String(v.n).padStart(5)}  ${['win', 'nil', 'hold', 'rev'].map((r) => (Math.round(100 * (v[r] || 0) / v.n) + '%').padStart(5)).join(' ')}${v.through ? ' through ' + v.through : ''}`);
