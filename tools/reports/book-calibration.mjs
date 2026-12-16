// npm run report:book [games]: how often the Book's made-up lines land against what they say (docs/BOOK.md BK-11, BK-14).
// For each sport, games played at a price of 0.35, 0.5 and 0.65: the spread, the game's counts (T2) and the players'
// props (T3), each as priced (the chance the line says) and as it landed. A line more than 0.09 off its price is marked
// OFF: the Book's lines for that sport want calibrating against the game as it now plays. Nothing passes or fails.
import * as PK0 from '../../js/content/packers.js';
import * as D from '../../js/data.js';
import * as P from '../../js/sport/packing.js';
import * as G from '../../js/sport/globall.js';
import * as KB from '../../js/sport/kickball.js';
import * as DH from '../../js/sport/dribblehoops.js';
import * as LN from '../../js/sport/lines.js';
import * as STATS from '../../js/sport/stats.js';
const GAMES = Number(process.argv[2]) || 90;
{ const PK = PK0.PACKERS, two = (n) => { const a = PK[n % PK.length], rv = (D.rivalsOf || (() => PK))(a); return [a, rv[n % rv.length] || PK[(n + 1) % PK.length]]; };
  const play = { packing: (sd, p, n) => { const [a, b] = two(n); return [P.script(sd, [{ ...a, p }, { ...b, p: 1 - p }]), { names: [a.name, b.name] }]; }, kickball: (sd, p, n, a, b) => [KB.script(sd, [{ p, team: a }, { p: 1 - p, team: b }]), { teams: [a, b] }], globall: (sd, p, n, a, b) => [G.script(sd, [{ p, club: a }, { p: 1 - p, club: b }]), { clubs: [a, b] }] };
  for (const [sp, go] of Object.entries(play)) {
    const acc = {}; const add = (k, want, hit) => { const x = (acc[k] ||= [0, 0, 0]); x[0]++; x[1] += want; x[2] += hit ? 1 : 0; };
    for (let n = 0; n < GAMES; n++) for (const p of [0.35, 0.5, 0.65]) {
      const a = n % 12, b = (a + 1 + (n % 11)) % 12, [m, who] = go((0x3c6ef372 + n * 7919 + Math.round(p * 100) * 31) >>> 0, p, n, a, b), sheet = STATS.statsOf(sp, m, who), spd = LN.spreadOf(sp, p);
      add('spread', spd.cover[0], m.score[0] - m.score[1] + spd.line > 0);
      for (const pr of LN.pickProps(LN.propsOf(sp, p, who, { seed: n }))) add(`T${pr.tier}`, pr.over, LN.propCount(sp, pr, sheet, m) > pr.line);
    }
    { const off = Object.values(acc).some(([c, w, h]) => Math.abs(h / c - w / c) >= 0.09); console.log(`${off ? 'OFF' : 'ok '} ${sp.padEnd(12)} lines as priced → as landed: ${Object.entries(acc).map(([k, [c, w, h]]) => `${k} ${(w / c).toFixed(2)} → ${(h / c).toFixed(2)}`).join(', ')}`); }
  } }

// BK-11 how long a floor's Book takes to make: its prices alone (the House picking props blind), then with each TV game
// played from its seed for BK-18's props (moved here from tests/bookmath.mjs: a time is measured, not checked)
{ const R = await import('../../js/run.js'), { TUNING } = await import('../../js/content/tuning.js');
  const floor = (seed) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, 3); };
  TUNING.book.propTell = false; let t0 = performance.now(); for (let k = 0; k < 6; k++) floor(500 + k); const blind = (performance.now() - t0) / 6; TUNING.book.propTell = true;
  t0 = performance.now(); for (let k = 0; k < 6; k++) floor(500 + k); const told = (performance.now() - t0) / 6;
  console.log(`a floor's Book: ${blind.toFixed(0)} ms priced, ${told.toFixed(0)} ms with its games played for the props`); }
