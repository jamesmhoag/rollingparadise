// The Sports Book's math (docs/BOOK.md, Stage 1): prices at the fair odds with no House margin (BW-5), a
// fine ladder rounded toward the House, no bet better than even, no hedging a game against itself, stacked bets.
import * as PK from '../js/content/packers.js';
import { TUNING } from '../js/content/tuning.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import * as P from '../js/sport/packing.js';
import * as G from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import * as DH from '../js/sport/dribblehoops.js';
import { t } from '../js/text.js';
import * as LN from '../js/sport/lines.js';
import * as STATS from '../js/sport/stats.js';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, keep = JSON.stringify(TUNING);
const fresh = (seed = 7, floor = 1) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, floor); run.purse = 1e9; return run; };

// BK-4, BW-5: a bookmaker's ladder, rising; a price is the step of the ladder nearest the fair price, nothing added,
// neither side's way (the step just under and just over it are each no nearer)
ok(D.ODDS.every((o, i) => i === 0 || o[0] > D.ODDS[i - 1][0]), 'BK-4 the ladder rises');
ok(D.ODDS.every((o) => /^(\d+:\d+|Evens)$/.test(o[1]) && o[1].length <= 7), 'BK-4 tidy prices');
const near = (pay, fair) => { const d = (x) => Math.abs(Math.log((x + 1e-9) / (fair + 1e-9))), k = D.ODDS.findIndex((x) => x[0] === pay); return k >= 0 && [D.ODDS[k - 1], D.ODDS[k + 1]].every((x) => !x || d(x[0]) >= d(pay) - 1e-12); };
for (const p of [0.03, 0.1, 0.27, 0.4, 0.5, 0.62, 0.74, 0.9]) for (const n of [2, 6, 12, 24]) {
  const o = R.oddsFor(p, n), fair = 1 / p - 1;
  ok(near(o.pay, fair), `BW-5 ${p} of ${n}: ${o.label} is the ladder's step nearest the fair price (${fair.toFixed(3)})`);
}
ok(R.marginOf({ known: 0 }) === 0 && R.marginOf({ n: 12, known: 0, swing: 1, thin: true }) === 0, 'BW-5 no House margin, whatever the game');

// BW-5 on the Book's real boards (many runs, every floor): every bet priced at the ladder's step nearest its fair price,
// so its return (chance × what it pays back) is 1 but for the ladder's rounding, either way; a two-sided win market's
// chances add to 1 but for the same rounding
const evs = []; for (let s = 1; s <= 24; s++) for (const f of [1, 2, 3]) evs.push(...fresh(s, f).fs.book.events.filter((e) => R.tvGame(e.sport)));
let priced = 0, offFair = [];
for (const ev of evs) for (const m of R.marketsOf(ev.sport)) for (const x of ev.field.map((y) => R.priceOf(y, m)).filter((y) => !y.off)) {
  priced++; const r = x.real ?? x.p; if ((x.vig ?? 0) !== 0 || !near(x.pay, 1 / Math.max(r, 1e-6) - 1)) offFair.push(`${ev.sport} ${m} ${x.label} at ${r.toFixed(3)}`);
}
ok(evs.length > 100 && priced > 1000 && !offFair.length, `BW-5 every price on ${evs.length} boards is the fair price's nearest step, nothing added (${priced} prices; ${offFair.slice(0, 3).join('; ') || 'none off'})`);

// BK-1: withdrawn for every sport by BW-1 (10 December: no game is played from its odds, so a price is the House's
// guess, not a promise): how often a price lands is calibration, printed by npm run report:book

// (BK-6 and BK-7, the ticket rules, are the tickets and wallet work's: docs/BOOK.md)

// BK-8: every number in the tuner, with a hover
ok(['priorGames', 'homeEdge'].every((k) => k in TUNING.book && t(`help.tuner.book.${k}`) !== `help.tuner.book.${k}` && t(`tuner.book.${k}`) !== `tuner.book.${k}`), 'BK-8 the Book\'s numbers in the tuner, each with a hover');

// BK-10: the spread on every two-sided game: both sides, the lines opposite and half a point, the favourite giving it,
// set about even, priced like any bet; a side covers when its margin plus its line is above 0; opposite sides' bets go
// on one ticket only where both can land
{ const two = evs.filter((e) => e.field.length === 2), bad = [];
  for (const ev of two) {
    const [a, b] = ev.field.map((x) => x.mk.spread); if (!a || !b) { bad.push(`${ev.sport}: no spread`); continue; }
    if (a.line !== -b.line || Math.abs(Math.abs(a.line) % 1 - 0.5) > 1e-9) bad.push(`${ev.sport}: lines ${a.line} / ${b.line}`);
    const fav = ev.field[0].p - ev.field[1].p >= 0.2 ? 0 : ev.field[1].p - ev.field[0].p >= 0.2 ? 1 : -1; if (fav >= 0 && ev.field[fav].mk.spread.line > 0.5) /* (a clear favourite: a close game's line can go either way) */ bad.push(`${ev.sport}: the favourite takes points (${ev.field[fav].mk.spread.line})`);
    if (Math.abs(a.p - 0.5) > (ev.sport === 'globall' ? 0.25 : 0.15)) bad.push(`${ev.sport}: the line is far from even (${a.p.toFixed(2)})`);
  }
  ok(two.length > 50 && !bad.length, `BK-10 a spread on every two-sided board, about even (${two.length} boards; ${bad.slice(0, 4).join('; ')})`);
  ok(['globall', 'kickball', 'dribblehoops'].every((sp) => R.marketsOf(sp).includes('spread')) && !R.marketsOf('packing').includes('spread') && !R.marketsOf('fastcar').includes('spread'), 'BK-10 on the two-sided sports, not the races (nor Prize Packing: BT-1)');
  ok(R.fmtLine(-2.5) === '−2.5' && R.fmtLine(2.5) === '+2.5', 'BK-10 a line written −2.5 / +2.5');
  // covering, settling, and what can share a ticket
  const run = fresh(41), ev = R.bookEvent(run, 'kickball'); run.fs.book.events.push(ev);
  const fav = ev.field[0].mk.spread.line < 0 ? 0 : 1, dog = 1 - fav, L = Math.abs(ev.field[fav].mk.spread.line), min = run.fs.book.min;
  ok(R.betName(ev, { pick: fav, market: 'spread' }).includes(`−${L}`), 'BK-10 the ticket names the line');
  ok(!R.slipCheck(run, { legs: [{ key: ev.key, pick: fav, market: 'spread', stake: min }, { key: ev.key, pick: dog, market: 'spread', stake: min }] }).ok, 'BK-10 both sides of the spread: refused');
  ok(!R.slipCheck(run, { legs: [{ key: ev.key, pick: fav, market: 'spread', stake: min }, { key: ev.key, pick: dog, market: 'win', stake: min }] }).ok, 'BK-10 the favourite giving points with the underdog to win: refused');
  ok(!R.slipCheck(run, { legs: [{ key: ev.key, pick: dog, market: 'spread', stake: min }, { key: ev.key, pick: fav, market: 'win', stake: min }] }).ok, 'BK-10 BK-21 one side a game: the underdog\'s points and the favourite\'s win are one tier');
  const t1 = R.placeTicket(run, { legs: [{ key: ev.key, pick: fav, market: 'spread', stake: min }] });
  ok(!!t1, 'BK-10 a spread bet goes on');
  const sc = [0, 0]; sc[fav] = Math.ceil(L) + 3; sc[dog] = 3; ev.match.score = sc; ev.match.winner = fav; R.finishGame(run, ev);
  ok(R.ticketResult(run, t1).won, `BK-10 the favourite winning by ${Math.ceil(L)} covers ${-L}`);
  sc[fav] = 3 + Math.floor(L); const r2 = R.ticketResult(run, t1); ok(!r2.won, `BK-10 winning by ${Math.floor(L)} does not cover ${-L}`); }
// BK-10: a line means what it says: over Kickball games played at a price, the favourite covers about as often as priced
{ let n = 0, hit = 0, want = 0; for (let k = 0; k < 40; k++) { const run = fresh(100 + k, 1 + (k % 3)), ev = R.bookEvent(run, 'kickball'), m = ev.match || KB.script((k * 7919 + 13) >>> 0, ev.field), fav = ev.field[0].mk.spread.line < 0 ? 0 : 1;
    for (let r = 0; r < 6; r++) { const mm = r ? KB.script((k * 104729 + r * 31) >>> 0, ev.field) : m; n++; if (mm.score[fav] - mm.score[1 - fav] + ev.field[fav].mk.spread.line > 0) hit++; want += ev.field[fav].mk.spread.real; } }
  ok(Math.abs(hit / n - want / n) < 0.08, `BK-10 the favourite covers about as often as priced (${(hit / n).toFixed(2)} against ${(want / n).toFixed(2)}, ${n} games)`); }

// BK-11: the lines are made up from the price, not played for. How long that takes depends on the machine, so it is
// printed, not checked (a wall-clock limit fails on a busy machine with nothing wrong)
// (the pricing alone, the House picking the props blind; then with each game played from its seed for BK-18's props)
{ TUNING.book.propTell = false; let t0 = performance.now(); for (let k = 0; k < 6; k++) fresh(500 + k, 3); const ms = (performance.now() - t0) / 6; TUNING.book.propTell = true; // (timing: printed, not a check)
  t0 = performance.now(); for (let k = 0; k < 6; k++) fresh(500 + k, 3); const ms2 = (performance.now() - t0) / 6; // (timing: printed, not a check)
  console.log(`(timing, not a check: a floor's Book priced in ${ms.toFixed(0)} ms, ${ms2.toFixed(0)} ms with its games played for BK-18's props)`); }

// BK-12: props on every two-sided game: T2 the game's and each side's count, T3 a key player's; a half-point line, over
// and under both priced; settled off the game's stats sheet; on a ticket with anything but the other side of the same
// prop; in a parlay like any bet
{ const run = fresh(61, 2), evs2 = ['packing', 'globall', 'kickball', 'dribblehoops'].map((sp) => R.bookEvent(run, sp));
  for (const ev of evs2) {
    const props = ev.props || [];
    // (Prize Packing's few counts swing with how soon a bout ends: a group that cannot be two truths and a lie is left off, BK-18)
    ok(ev.sport === 'packing' ? props.length >= 2 : props.some((p) => p.tier === 2) && props.some((p) => p.tier === 3), `BK-12 ${ev.sport}: game and player props (${props.map((p) => p.id)})`);
    ok(props.every((p) => Math.abs(p.line % 1 - 0.5) < 1e-9 && !R.priceOf(ev.field[0], `prop:${p.id}`).off && !R.priceOf(ev.field[1], `prop:${p.id}`).off), `BK-12 ${ev.sport}: half-point lines, over and under priced (${props.filter((p) => R.priceOf(ev.field[0], `prop:${p.id}`).off || R.priceOf(ev.field[1], `prop:${p.id}`).off).map((p) => `${p.id} ${p.line} ${R.priceOf(ev.field[0], `prop:${p.id}`).p?.toFixed(2)}/${R.priceOf(ev.field[1], `prop:${p.id}`).p?.toFixed(2)} vig ${ev.field.vig}`)})`);
    ok(props.filter((p) => p.tier === 3).every((p) => p.player), `BK-12 ${ev.sport}: a player prop names its player`);
    ok(/: \d+ or more$/.test(R.betName(ev, { pick: 0, market: `prop:${props[0].id}` })) && /: under \d+$/.test(R.betName(ev, { pick: 1, market: `prop:${props[0].id}` })), `BK-12 ${ev.sport}: the ticket names the prop (${R.betName(ev, { pick: 0, market: `prop:${props[0].id}` })})`);
  }
  // settled off the stats: play the games, count, and each prop's over lands exactly when the count is past the line
  const r2 = fresh(62, 2); let checked = 0;
  for (const sp of ['packing', 'globall', 'kickball', 'dribblehoops']) {
    const ev = R.bookEvent(r2, sp); r2.fs.book.events.push(ev); const min = r2.fs.book.min, pr = ev.props.find((p) => p.tier === 3) || ev.props[0], m = `prop:${pr.id}`;
    const tk = R.placeTicket(r2, { stake: min, legs: [{ key: ev.key, pick: 0, market: 'win' }, { key: ev.key, pick: 0, market: m }] }); ok(!!tk, `BK-12 ${sp}: a prop bet goes on (with a side, BK-21)`); if (!tk) continue;
    R.finishGame(r2, ev); const sheet = R.statsOf(ev), n = LN.propCount(sp, pr, sheet, ev.match), res = R.ticketResult(r2, tk);
    ok(res.legs[1] === n > pr.line, `BK-12 ${sp}: over ${pr.line} settles by the count (${n})`); checked++;
    R.checkTicket(r2, tk.id);
  }
  ok(checked === 4, 'BK-12 every sport settled a prop');
  // what can share a ticket
  const r3 = fresh(63, 2), ev = R.bookEvent(r3, 'dribblehoops'); r3.fs.book.events.push(ev); const min = r3.fs.book.min, m0 = `prop:${ev.props.find((p) => p.tier === 2).id}`, m1 = `prop:${ev.props.find((p) => p.tier === 3).id}`;
  ok(!R.slipCheck(r3, { legs: [{ key: ev.key, pick: 0, market: m0, stake: min }, { key: ev.key, pick: 1, market: m0, stake: min }] }).ok, 'BK-12 over and under of one prop: refused');
  ok(R.slipCheck(r3, { legs: [{ key: ev.key, pick: 0, market: m0, stake: min }, { key: ev.key, pick: 1, market: m1, stake: min }, { key: ev.key, pick: 0, market: 'win', stake: min }] }).ok, 'BK-12 BK-21 a side, a game stat and a player stat: one ticket');
  const ev2 = R.bookEvent(r3, 'kickball'); r3.fs.book.events.push(ev2);
  const pc = R.slipCheck(r3, { parlay: true, stake: min, legs: [{ key: ev.key, pick: 0, market: 'win' }, { key: ev.key, pick: 0, market: m0 }, { key: ev2.key, pick: 0, market: 'win' }, { key: ev2.key, pick: 1, market: `prop:${ev2.props.find((p) => p.tier === 3).id}` }] });
  ok(pc.ok && pc.price.pay > 1, `BK-12 props make a parlay (${pc.why ?? pc.price.label})`);
  TUNING.kickball.betProps = false; ok(!R.slipCheck(r3, { legs: [{ key: ev2.key, pick: 0, market: `prop:${ev2.props[0].id}`, stake: min }] }).ok, 'BK-12 props switched off in the tuner: not taken'); TUNING.kickball.betProps = true; }
// BK-11 / BK-14 how often the made-up lines land against their prices is calibration, over hundreds of games: run
// npm run report:book (tools/book-calibration.mjs), not part of npm test
// BK-14: the props come from the sides' and players' history: different games, different props; every player prop's
// player is of their side; a line where the over comes in between about one time in four and two in three
{ const r4 = fresh(71, 2), evs4 = []; for (let k = 0; k < 6; k++) for (const sp of ['globall', 'kickball', 'dribblehoops']) evs4.push(R.bookEvent(r4, sp));
  const sigs = new Set(evs4.map((ev) => ev.props.map((p) => `${p.stat}:${p.player ?? p.side}`).join(',')));
  ok(sigs.size >= evs4.length - 2, `BK-14 different games, different props (${sigs.size} of ${evs4.length})`);
  const F = await import('../js/sport/form.js');
  ok(evs4.every((ev) => ev.props.filter((p) => p.tier === 3).every((p) => F.squadOf(ev.sport, ev.field[p.side].club ?? ev.field[p.side].team).some((x) => x.name === p.player))), 'BK-14 a player prop is on a player of that side');
  const kinds = new Set(evs4.filter((ev) => ev.sport === 'kickball').flatMap((ev) => ev.props.filter((p) => p.tier === 3).map((p) => p.stat)));
  ok(kinds.size >= 3, `BK-14 Kickball's player props vary (${[...kinds]})`);
  // BK-15: a bet's hover: the table with the side picked; a side's counts against the league's; a player against their position
  const ev = evs4.find((e) => e.sport === 'kickball'), ht = R.betHistory(ev, 0, 'win'), p3 = ev.props.find((p) => p.tier === 3), hp = R.betHistory(ev, p3.side, `prop:${p3.id}`), p2 = ev.props.find((p) => p.tier === 2), h2 = R.betHistory(ev, 0, `prop:${p2.id}`);
  ok(ht.kind === 'table' && ht.rows.length === (ev.sport === 'kickball' ? 24 : 12) && ht.rows.some((r) => r.name === ht.pick) && ht.pick === ev.field[0].name, 'BK-15 a line\'s hover: the league table, the side picked in it');
  ok(hp.kind === 'player' && hp.name === p3.player && hp.rows[0].on && hp.rows.every((r) => r.avg >= 0), 'BK-15 a player prop\'s hover: their line against their position\'s');
  ok(h2.kind === 'team' && h2.rows.length === 2 && h2.avg > 0, 'BK-15 a side\'s prop: each side\'s count a game and the league\'s'); }

ok(JSON.stringify(TUNING) === keep, 'the checks put the tuning back');
if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, the Book\'s math: fair prices with no House margin at the ladder\'s nearest step, spreads, made-up lines and props');
