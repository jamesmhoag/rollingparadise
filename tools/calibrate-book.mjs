// The Book's calibration (docs/BOOK.md, BK-1): how often the first side (the home side) wins a team game played at
// strengths [s, −s], over random pairings of the league's sides, for s from −1 to 1. run.js plays a side priced at p at
// the strength this table gives for p, so a price means what it says. Writes js/content/calibration.js.
//   node tools/calibrate-book.mjs [games a point, default 600] [sports, default globall,kickball,dribblehoops,gridiron]
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import * as G from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import * as GI from '../js/sport/gridiron.js';
import * as P from '../js/sport/packing.js';
import * as PK from '../js/content/packers.js';
import { CLUBS } from '../js/content/clubs.js';
import { TEAMS } from '../js/content/teams.js';
import { HOOPS } from '../js/content/hoopteams.js';
import { GRID } from '../js/content/gridteams.js';

const N = Number(process.argv[2] || 600), want = (process.argv[3] || 'globall,kickball,dribblehoops,gridiron').split(',');
const SIM = { packing: [2, (sd, s) => { const cl = PK.CLASSES[sd % PK.CLASSES.length].id, pool = PK.PACKERS.filter((x) => PK.classOf(x) === cl), a = pool[(sd >>> 3) % 12], b = pool[((sd >>> 7) % 11 + 1 + ((sd >>> 3) % 12)) % 12]; return P.simulate(sd, s, [a.past, b.past]); }], globall: [CLUBS.length, (sd, s) => G.simulate(sd, s, null)], kickball: [TEAMS.length, (sd, s, t) => KB.simulate(sd, s, t)], dribblehoops: [HOOPS.length, (sd, s, t) => DH.simulate(sd, s, t, true)] , gridiron: [GRID.length, (sd, s, t) => GI.simulate(sd, s, t, true)] };
const file = new URL('../js/content/calibration.js', import.meta.url), had = {};
if (existsSync(file)) { const m = readFileSync(file, 'utf8').match(/CALIBRATION = (\{[\s\S]*\});/); if (m) Object.assign(had, JSON.parse(m[1])); }
const S = Array.from({ length: 21 }, (_, i) => Math.round((i / 10 - 1) * 10) / 10);
for (const sport of want) {
  const [n, sim] = SIM[sport], t0 = Date.now(), raw = [];
  for (const s of S) { let w = 0; for (let k = 0; k < N; k++) { const a = (((k * 5 + Math.round(s * 10)) % n) + n) % n, b = n > 2 ? (a + 1 + ((k * 7) % (n - 1))) % n : 1 - a; if (sim((0x51ed27 + k * 7919 + Math.round(s * 1000) * 104729) >>> 0, [s, -s], [a, b]).winner === 0) w++; } raw.push(w / N); }
  // (made to rise with the strength: pooled where a noisy point dips below the one before)
  const blocks = raw.map((v) => [v, 1]);
  for (let i = 1; i < blocks.length; i++) if (blocks[i][0] < blocks[i - 1][0]) { let j = i; while (j > 0 && blocks[j][0] < blocks[j - 1][0]) { const [a, na] = blocks[j - 1], [b, nb] = blocks[j]; const v = (a * na + b * nb) / (na + nb); blocks.splice(j - 1, 2, [v, na + nb]); j--; } i = j; }
  const fit = blocks.flatMap(([v, k]) => Array(k).fill(Math.round(v * 1000) / 1000));
  had[sport] = S.map((s, i) => [fit[i], s]);
  console.log(sport, `${((Date.now() - t0) / 1000).toFixed(0)}s`, had[sport].map(([p, s]) => `${s}:${p}`).join(' '));
}
writeFileSync(file, `// The Book's calibration (tools/calibrate-book.mjs; docs/BOOK.md, BK-1): for each team sport, [how often the first side\n// (the home side) wins, the strength s it was played at against −s], over random pairings of the league's sides. A side\n// priced at p is played at the strength this says wins p of the time (run.js calibrated()).\nexport const CALIBRATION = ${JSON.stringify(had)};\n`);
