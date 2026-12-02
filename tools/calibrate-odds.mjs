// The Book's odds tables for the games between two (BK-1, BK-2): Globall, Kickball and DribbleHoops. Writes
// js/sport/team-odds.js. For each sport:
//   1. how often a side wins at each strength (against the same strength the other way), so the Book can play a game at
//      exactly the chance it priced (a strength for each chance, by interpolation);
//   2. at each chance the Book prices at (a twentieth either side of evens), how often every bet lands, from
//      many games played at those strengths.
// The Book prices from these at once instead of playing a few hundred games when it opens. Run it again after changing
// a sport's rules or tuning (the Book falls back to sampling at runtime when a sport's tuning no longer matches):
//   node tools/calibrate-odds.mjs [games=1000] [sport …]
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { TUNING } from '../js/content/tuning.js';
import * as GL from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';

const args = process.argv.slice(2), N = Number(args.find((a) => /^\d+$/.test(a))) || 1000, only = args.filter((a) => !/^\d+$/.test(a));
const SPORTS = { globall: GL.globChances, kickball: KB.kickChances, dribblehoops: DH.hoopChances };
const S = [0, 0.03, 0.06, 0.1, 0.15, 0.2, 0.3, 0.4, 0.55, 0.75, 1];
// (both ways round: the first side listed is the home side, and some games favour it)
const Q = [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
const out = new URL('../js/sport/team-odds.js', import.meta.url);
let old = {};
if (existsSync(out)) { const m = readFileSync(out, 'utf8').match(/export const TABLES = (.*);/); if (m) old = JSON.parse(m[1]); }
const tables = { ...old };
const lerp = (x, xs, ys) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; };
for (const [sport, chances] of Object.entries(SPORTS)) {
  if (only.length && !only.includes(sport)) continue;
  const t0 = Date.now(), win = S.map((s, k) => (s === 0 ? 0.5 : chances([s, -s], 9001 + k, Math.round(N * 0.4))[0].win));
  for (let k = 1; k < win.length; k++) win[k] = Math.max(win[k], win[k - 1] + 1e-4); // (monotone, for the inverse)
  const strengthAt = (q) => lerp(q, win, S);
  const at = Q.map((q, k) => { const s = q >= 0.5 ? strengthAt(q) : -strengthAt(1 - q), c = chances([s, -s], 31337 + k, N); return { q, s: Math.round(s * 1e4) / 1e4, chances: c.map((x) => Object.fromEntries(Object.entries(x).map(([m, v]) => [m, Math.round(v * 1e4) / 1e4]))) }; });
  tables[sport] = { key: JSON.stringify(TUNING[sport]), N, strengths: S, wins: win.map((v) => Math.round(v * 1e4) / 1e4), at };
  console.log(`${sport}: ${((Date.now() - t0) / 1000).toFixed(0)}s; win by strength ${win.map((v) => v.toFixed(2)).join(' ')}; strength for 75%: ${strengthAt(0.75).toFixed(3)}`);
}
writeFileSync(out, `// The Book's odds tables for the games between two, written by tools/calibrate-odds.mjs (BK-1, BK-2). For each sport:
// key (the sport's tuning it was made with), N (games played for each chance), strengths and wins (how often a side wins
// at each strength), and at: for each chance q the Book prices at, the strength s that plays a side at it, and how often
// each bet lands for each side ([the side at q, the side at 1 − q]).
export const TABLES = ${JSON.stringify(tables)};
`);
console.log('wrote js/sport/team-odds.js');
