// The Sports Book's math (docs/BOOK.md, Stage 1): prices that mean what they say, parity, a vig on every market, a
// fine ladder rounded toward the House, no bet better than even, no hedging a game against itself, stacked bets.
import { TUNING } from '../js/content/tuning.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import * as P from '../js/sport/packing.js';
import * as G from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import { t } from '../js/text.js';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, keep = JSON.stringify(TUNING);
const fresh = (seed = 7, floor = 1) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, floor); run.purse = 1e9; return run; };

// BK-4: a bookmaker's ladder, rising; a price is the step at or above the fair price after the vig (the player's way)
ok(D.ODDS.every((o, i) => i === 0 || o[0] > D.ODDS[i - 1][0]), 'BK-4 the ladder rises');
ok(D.ODDS.every((o) => /^(\d+:\d+|Evens)$/.test(o[1]) && o[1].length <= 7), 'BK-4 tidy prices');
for (const p of [0.03, 0.1, 0.27, 0.4, 0.5, 0.62, 0.74]) for (const n of [2, 6, 12, 24]) {
  const o = R.oddsFor(p, n), fair = 1 / (p * R.overround(n)) - 1, prev = [...D.ODDS].reverse().find((x) => x[0] < o.pay - 1e-9);
  const up = D.ODDS.find((x) => x[0] >= fair - 1e-9);
  ok(o.pay >= fair - 1e-9 ? !prev || prev[0] < fair + 1e-9 : !!up && (1 + up[0]) / (1 + fair) > 1.1 && D.ODDS[D.ODDS.indexOf(up) - 1][0] === o.pay, `BK-4 ${p} of ${n}: ${o.label} is the step at or above fair after the vig, or the one below where the ladder is sparse (${fair.toFixed(3)})`);
}

// BK-2 / BK-3 / BK-5: on the Book's real boards (many runs, every floor): two-sided prices inside the band; each win
// market keeps the House a margin (its prices' chances add to more than 1); on average a bet returns under its stake,
// and no bet is a steal (rounding the player's way is generous, not a giveaway)
const evs = []; for (let s = 1; s <= 24; s++) for (const f of [1, 2, 3]) evs.push(...fresh(s, f).fs.book.events.filter((e) => R.tvGame(e.sport)));
const rets = [];
for (const ev of evs) {
  const n = ev.field.length, two = n === 2;
  if (two) ok(ev.field.every((x) => x.p >= TUNING.book.bandLo - 1e-9 && x.p <= TUNING.book.bandHi + 1e-9), `BK-2 ${ev.sport}: prices inside the band (${ev.field.map((x) => x.p.toFixed(2))})`);
  for (const m of R.marketsOf(ev.sport)) {
    const pr = ev.field.map((x) => R.priceOf(x, m)), on = pr.filter((x) => !x.off);
    if (m === 'win' && on.length === n) { const sum = on.reduce((a, x) => a + 1 / (1 + x.pay), 0); ok(sum > 1, `BK-3 ${ev.sport}: the win market keeps the House a margin (${sum.toFixed(3)})`); }
    for (const x of on) rets.push([`${ev.sport} ${m} ${x.label}`, x.real * (1 + x.pay)]);
  }
}
const mean = rets.reduce((a, [, r]) => a + r, 0) / rets.length, worst = rets.reduce((a, b) => (b[1] > a[1] ? b : a));
ok(mean < 1 && mean > 0.85, `BK-5 a bet returns under its stake on average (${mean.toFixed(3)})`);
ok(worst[1] <= 1.15, `BK-5 no bet is a steal (best: ${worst[0]} returns ${worst[1].toFixed(3)})`);
ok(evs.length > 100, `BK-5 checked on ${evs.length} boards`);

// BK-1: prices mean something: a side priced at p wins about p of the time (each sport's games played from their seeds
// at the strengths their prices say; brackets of chance, each within 5 points)
const N = Number(process.env.BOOK_N || 2000), play = {
  packing: (sd, f) => P.script(sd, f),
  globall: (sd, f, a, b) => G.script(sd, [{ ...f[0], club: a }, { ...f[1], club: b }]),
  kickball: (sd, f, a, b) => KB.script(sd, [{ ...f[0], team: a }, { ...f[1], team: b }]),
  dribblehoops: (sd, f, a, b) => DH.script(sd, [{ ...f[0], team: a }, { ...f[1], team: b }], true),
};
for (const [sport, go] of Object.entries(play)) {
  const n = sport === 'dribblehoops' ? Math.round(N / 2) : N, br = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let k = 0; k < n; k++) {
    const p = 0.25 + 0.5 * ((k * 0.6180339887) % 1), a = k % 12, b = (a + 1 + (k % 11)) % 12, m = go((0x2545f491 + k * 2654435761) >>> 0, [{ p, win: p }, { p: 1 - p, win: 1 - p }], a, b), i = p < 0.4 ? 0 : p < 0.6 ? 1 : 2;
    br[i][0]++; br[i][1] += m.winner === 0 ? 1 : 0; br[i][2] += p;
  }
  const tol = 0.05; // (the calibration's own noise; tuned further later)
  ok(br.every(([c, w, ps]) => Math.abs(w / c - ps / c) <= tol), `BK-1 ${sport}: a price lands as often as it says (${br.map(([c, w, ps]) => `${(ps / c).toFixed(2)} → ${(w / c).toFixed(2)}`).join(', ')})`);
}

// (BK-6 and BK-7, the ticket rules, are the tickets and wallet work's: docs/BOOK.md)

// BK-8: every number in the tuner, with a hover
ok(['vig2', 'vigBig', 'bandLo', 'bandHi'].every((k) => k in TUNING.book && t(`help.tuner.book.${k}`) !== `help.tuner.book.${k}` && t(`tuner.book.${k}`) !== `tuner.book.${k}`), 'BK-8 the Book\'s numbers in the tuner, each with a hover');

ok(JSON.stringify(TUNING) === keep, 'the checks put the tuning back');
if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, the Book\'s math: prices that mean it, parity, the margin, a tidy ladder the player\'s way, the House ahead in the long run');
