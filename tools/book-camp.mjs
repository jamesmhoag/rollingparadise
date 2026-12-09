// GL-4 GL-5 season 0's books, practised: every team's training camp and preseason run whole (sport/gridpractice.js), the
// books written to content/gridcamp.js as indexes into the league's book (so every browser starts the league with the
// same practised books; later seasons practise in the TV's spare time). Run again when the book or the engine changes.
//   node tools/book-camp.mjs [camp games] [preseason games]
import { writeFileSync } from 'node:fs';
import { GRID } from '../js/content/gridteams.js';
import { offenceBook, defenceBook } from '../js/content/gridbook.js';
import { sitIndex } from '../js/content/gridplaybook.js';
import { teamBook, unfix } from '../js/sport/gridstaff.js';
import { camp, preseason, runWhole } from '../js/sport/gridpractice.js';
const [cg = 20, pg = 3] = process.argv.slice(2).map(Number);
sitIndex(); const O = offenceBook(), D = defenceBook(), oi = new Map(O.map((p, i) => [p.id, i])), di = new Map(D.map((d, i) => [d.id, i])), out = [];
for (let ti = 0; ti < GRID.length; ti++) { const t0 = Date.now(); unfix(ti); runWhole(camp(ti, cg)); runWhole(preseason(ti, pg)); const b = teamBook(ti);
  out.push({ off: [...b.off].map((id) => oi.get(id)).filter((x) => x != null).sort((a, b2) => a - b2).map((x) => x.toString(36)).join(' '), def: [...b.def].map((id) => di.get(id)).filter((x) => x != null).sort((a, b2) => a - b2).map((x) => x.toString(36)).join(' ') });
  console.log(GRID[ti].code, b.off.size, b.def.size, `${((Date.now() - t0) / 1000).toFixed(1)} s`); }
writeFileSync(new URL('../js/content/gridcamp.js', import.meta.url), `// GL-4 GL-5 season 0's practised books (tools/book-camp.mjs: camp ${cg} games' worth, the preseason ${pg}): each team's\n// plays and defensive calls as indexes (base 36) into the league's book of ${O.length} plays and ${D.length} calls. Made by\n// the tool; not edited by hand. Ignored if the league's book has changed size since.\nexport const CAMP0 = { off: ${O.length}, def: ${D.length}, books: ${JSON.stringify(out)} };\n`);
