// GK-26 the practice grades: every run in the book (content/gridbook.js) run against the defence's base calls in the
// game's own engine, the yards it averages written to content/gridpractice.js. The staff weighs a play by its grade, and
// a play that loses ground in practice is not on any sheet: a concept from a formation the engine cannot block is cut.
//   node tools/book-practice.mjs [snaps per defence]
import { writeFileSync } from 'node:fs';
import * as GI from '../js/sport/gridiron.js';
import { playSnap } from '../js/sport/gridsim.js';
import { offenceBook, sided, defenceBook } from '../js/content/gridbook.js';
import { TUNING } from '../js/content/tuning.js';
import { RNG } from '../js/util.js';
const T = TUNING.gridiron, N = +(process.argv[2] || 24), D = defenceBook();
const defs = [null, ...['bd/over43/c3/none', 'bd/nickel425/c2/none', 'bd/over43/c1/none', 'bd/under43/c3/mikeA', 'bd/bear46/c1/none'].map((id) => D.find((x) => x.id === id))];
const out = {}; let n = 0;
for (const p of offenceBook().filter((x) => x.design.kind === 'run')) {
  let s = 0, c = 0;
  for (const dir of [1, -1]) { const dz = sided(p.design, dir);
    for (const dd of defs) for (let k = 0; k < N / 2; k++) { const r = playSnap({ rng: new RNG(k * 131 + 17 + c), T, play: 'dive', design: dz, ddesign: dd, def: dd?.call ?? 'zone', yl: 35, w0: GI.MID + dir * 6, dir, form: dz.form, pers: dz.pers, down: 1, togo: 10, lite: true,
      off: Array.from({ length: 11 }, (_, i) => GI.playerOf(k % 24, i)), dfn: Array.from({ length: 11 }, (_, i) => GI.playerOf((k + 7) % 24, 11 + i)), num: () => 1 }); s += clampY(r.d); c++; } }
  out[p.id] = Math.round((s / c) * 10) / 10; if (++n % 50 === 0) console.log(n, p.id, out[p.id]);
}
function clampY(d) { return Math.max(-10, Math.min(25, d)); } // (a long run counts as 25: the grade is how often it works, not one break)
const body = Object.entries(out).map(([k, v]) => `  '${k}': ${v},`).join('\n');
writeFileSync(new URL('../js/content/gridpractice.js', import.meta.url), `// GK-26 the practice grades of the book's runs (tools/book-practice.mjs: yards a carry against the base defences, a long\n// run counted as 25). Made by the tool; not edited by hand.\nexport const PRACTICE = {\n${body}\n};\n`);
console.log('graded', n);
