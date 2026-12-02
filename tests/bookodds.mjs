// The Book's odds (docs/BOOKIE.md, Stage 1): prices that tell the truth, a vig on every market, a finer ladder rounded
// toward the House, parity, and no bet better than even for the Roller. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import * as PK from '../js/sport/packing.js';
import * as GL from '../js/sport/globall.js';
import * as FCO from '../js/sport/fastcar-odds.js';
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const fresh = (seed = 7, floor = 1) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, floor); run.purse = 1e7; return run; };

// BK-4: the ladder runs longest first, and a price never pays more than fair after the vig
{ const pays = D.ODDS.map((o) => o[1]);
  ok(pays.every((p, i) => i === 0 || p < pays[i - 1]), 'BK-4 the ladder runs from the longest price to the shortest');
  ok(D.ODDS.length >= 40 && pays.includes(1.5) && pays.includes(0.25), 'BK-4 the ladder has steps between the old ones (6:4, 1:4 …)');
  let worst = 0;
  for (let k = 1; k < 2000; k++) { const r = k / 2000; for (const n of [2, 12, 24]) { const q = R.quote(r, n); if (!q.off) worst = Math.max(worst, r * (1 + q.pay) * (1 + R.vigOf(n))); } }
  ok(worst <= 1 + 1e-9, `BK-4 no price pays over fair after the vig (worst ${worst.toFixed(4)})`);
  const top = D.ODDS[D.ODDS.length - 1][1];
  ok(R.quote(0.97, 2).off && !R.quote(0.5, 2).off, 'BK-4 a chance too short for the last step is not offered');
  ok(R.quote(0.3, 2).pay >= top, 'BK-4 … the last step is the shortest price there is');
  ok(R.quote(0.5, 2, 200).pay <= R.quote(0.5, 2).pay, 'BK-3 a sampled chance is shaded shorter than an exact one'); }

// BK-3: a vig on every market, both sides of a game: the implied chances add to more than one by the margin
{ for (const sport of ['packing', 'globall', 'kickball']) {
    const run = fresh(21), ev = R.bookEvent(run, sport);
    const implied = ev.field.reduce((n, x) => n + 1 / (1 + x.mk.win.pay), 0);
    ok(implied >= 1 + TUNING.book.vig - 1e-9, `BK-3 ${sport}: both sides' win prices add to at least 1 + the vig (${implied.toFixed(3)})`);
    ok(ev.field.every((x) => R.marketsOf(sport).every((m) => x.mk[m].off || x.mk[m].real * (1 + x.mk[m].pay) * (1 + TUNING.book.vig) <= 1 + 1e-9)), `BK-3 ${sport}: every bet priced under its real chance by at least the vig`); }
  const run = fresh(22), ev = R.bookEvent(run, 'beast'), implied = ev.field.reduce((n, x) => n + (x.mk.win.off ? x.mk.win.real : 1 / (1 + x.mk.win.pay)), 0);
  ok(implied >= 1 + TUNING.book.vigField * 0.9, `BK-3 a race takes the field's margin (${implied.toFixed(3)})`); }

// BK-1: prices mean something: by default the games are played at the price, not a coin flip
{ ok(['packing', 'globall', 'kickball', 'dribblehoops'].every((s) => TUNING[s].trueOdds === 1), 'BK-1 every two-sided sport plays at its price by default');
  ok(R.packingChance(0.7) === 0.7 && R.globallChance(0.7) === 0.7 && R.kickballChance(0.7) === 0.7, 'BK-1 the real chance is the price');
  // played out: a packer priced at 70% wins about 70% of matches at that strength
  const s = [PK.strengthOf(0.7), PK.strengthOf(0.3)], got = PK.packChances(s, 991, 1200)[0].win;
  ok(Math.abs(got - 0.7) < 0.05, `BK-1 a packer priced at 70% wins about that often when played (${(got * 100).toFixed(1)}%)`);
  // FastCar's table: every slot finishes somewhere, every place is someone's, and the front of the grid wins more
  const D0 = FCO.DIST, n = D0.length;
  ok(D0.every((row) => Math.abs(row.reduce((a, b) => a + b, 0) - 1) < 0.01), 'BK-1 FastCar: each grid slot finishes somewhere');
  ok(D0[0][0] > D0[n - 1][0] && FCO.RACES >= 200, 'BK-1 FastCar: priced from the House\'s own races, the front of the grid the likelier'); }

// BK-2: parity: every price between two inside the band
{ let lo = 1, hi = 0;
  for (let k = 1; k <= 40; k++) { const run = fresh(100 + k); for (const sport of ['packing', 'globall', 'kickball']) { const ev = R.bookEvent(run, sport); for (const x of ev.field) { lo = Math.min(lo, x.p); hi = Math.max(hi, x.p); } } }
  ok(lo >= TUNING.book.bandLo - 1e-9 && hi <= TUNING.book.bandHi + 1e-9, `BK-2 every price between two inside the band (${lo.toFixed(2)} … ${hi.toFixed(2)})`); }

// BK-5: no bet better than even. Every offered bet's chance measured again, from games the House did not price from
// (other seeds), at the strengths those games are played at.
{ const cells = [], check = (sport, field, real) => field.forEach((x, i) => { for (const m of Object.keys(x.mk)) if (!x.mk[m].off) cells.push({ sport, m, q: x.p, ev: real[i][m] * (1 + x.mk[m].pay) }); });
  for (const q of [0.25, 0.4, 0.5, 0.6, 0.75]) {
    const fp = [{ p: q, win: q, mk: {} }, { p: 1 - q, win: 1 - q, mk: {} }], rp = PK.packChances([PK.strengthOf(q), PK.strengthOf(1 - q)], 4242, 8000), N = 4000;
    const sampled = PK.packChances([PK.strengthOf(q), PK.strengthOf(1 - q)], 17, 4000); fp.forEach((x, i) => { for (const m of PK.PACK_MARKETS) x.mk[m] = R.quote(sampled[i][m], 2, 4000, m !== 'win'); }); check('packing', fp, rp);
    const fg = [{ p: q, mk: {} }, { p: 1 - q, mk: {} }], sg = GL.globChances([GL.strengthOf(q), GL.strengthOf(1 - q)], 0x61c88647, 240), rg = GL.globChances([GL.strengthOf(q), GL.strengthOf(1 - q)], 777, 300);
    fg.forEach((x, i) => { for (const m of GL.GL_MARKETS) x.mk[m] = R.quote(sg[i][m], 2, 240, m !== 'win'); }); check('globall', fg, rg); }
  const mean = cells.reduce((n, c) => n + c.ev, 0) / cells.length, worst = cells.reduce((a, c) => (c.ev > a.ev ? c : a), cells[0]);
  ok(mean < 0.97, `BK-5 a stake returns under 0.97 on average across every bet and price (${mean.toFixed(3)})`);
  ok(worst.ev < 1.04, `BK-5 no bet is clearly better than even (worst: ${worst.sport} ${worst.m} at ${worst.q}, ${worst.ev.toFixed(3)} measured on other seeds)`); }

// BK-8: every new Book number has a hover
ok(['vig', 'vigField', 'fieldAt', 'shade', 'bandLo', 'bandHi', 'stackVig', 'parlayVig'].every((k) => k in TUNING.book && t(`help.tuner.book.${k}`) !== `help.tuner.book.${k}` && t(`tuner.book.${k}`) !== `tuner.book.${k}`), 'BK-8 the Book\'s margins and band each have a name and a hover');

if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, the Book\'s odds: true prices, a vig on every market, a finer ladder, parity, and no bet better than even');
