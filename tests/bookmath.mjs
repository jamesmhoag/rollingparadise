// The Sports Book's math (docs/BOOK.md, Stage 1): prices that mean what they say, parity, a vig on every market, a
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

// BK-4: a bookmaker's ladder, rising; a price is the step at or below the fair price after the margin (the House's way)
ok(D.ODDS.every((o, i) => i === 0 || o[0] > D.ODDS[i - 1][0]), 'BK-4 the ladder rises');
ok(D.ODDS.every((o) => /^(\d+:\d+|Evens)$/.test(o[1]) && o[1].length <= 7), 'BK-4 tidy prices');
for (const p of [0.03, 0.1, 0.27, 0.4, 0.5, 0.62, 0.74]) for (const n of [2, 6, 12, 24]) {
  const o = R.oddsFor(p, n), fair = 1 / (p * R.overround(n)) - 1, next = D.ODDS.find((x) => x[0] > o.pay + 1e-9);
  if (fair < D.ODDS[0][0]) continue; // (too short for the ladder: not offered)
  ok(o.pay <= fair + 1e-9 && (!next || next[0] > fair - 1e-9), `BK-4 ${p} of ${n}: ${o.label} is the step at or below fair after the margin (${fair.toFixed(3)})`);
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
ok(mean < 0.97 && mean > 0.8, `BK-5 a bet returns under its stake on average (${mean.toFixed(3)})`);
ok(worst[1] < 1, `BK-5 no bet pays over the odds (best: ${worst[0]} returns ${worst[1].toFixed(3)})`);

// BK-3: the margin from what the House knows: thin history, a fat margin; a long one, thin; form pulling, a little more
{ const B = TUNING.book, m0 = R.marginOf({ known: 0 }), m1 = R.marginOf({ known: 400 }), half = R.marginOf({ known: B.knowAt });
  ok(Math.abs(m0 - B.vigHi) < 1e-9 && m1 < B.vigLo + 0.005 && Math.abs(half - (B.vigLo + B.vigHi) / 2) < 1e-9, `BK-3 the margin runs from ${B.vigHi} (nothing known) to ${B.vigLo} (much known), half way at ${B.knowAt} games`);
  ok(R.marginOf({ known: 40, swing: 1 }) > R.marginOf({ known: 40 }) && R.marginOf({ known: 40, thin: true }) > R.marginOf({ known: 40 }), 'BK-3 form pulling hard, or a key player barely seen, adds to it');
  ok(R.marginOf({ n: 12, known: 0 }) === B.vigFieldHi && R.marginOf({ n: 12, known: 1e6 }) < B.vigFieldLo + 0.001, 'BK-3 a race has its own range');
  const vigs = evs.map((e) => e.field[0].mk?.win?.vig).filter((v) => v != null);
  ok(vigs.length > 50 && Math.max(...vigs) > Math.min(...vigs), `BK-3 boards carry their own margins (${Math.min(...vigs).toFixed(3)} … ${Math.max(...vigs).toFixed(3)})`); }
ok(evs.length > 100, `BK-5 checked on ${evs.length} boards`);

// BK-1: prices mean something: a side priced at p wins about p of the time (each sport's games played from their seeds
// at the strengths their prices say; brackets of chance, each within 5 points)
const N = Number(process.env.BOOK_N || 2000), play = {

  globall: (sd, f, a, b) => G.script(sd, [{ ...f[0], club: a }, { ...f[1], club: b }]),
  // (Kickball is played at even since 9 December, KS-3: its prices are the House's guess, not a strength, so it is not here)
  dribblehoops: (sd, f, a, b) => DH.script(sd, [{ ...f[0], team: a }, { ...f[1], team: b }], true),
};
// (Prize Packing, PU-2: its price is the matchup scouted, so a price lands as often as it says over real pairings)
{ const br = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let k = 0; k < 600; k++) { const ps = PK.PACKERS.filter((x) => PK.classOf(x) === PK.CLASSES[k % 5].id), a = ps[k % 12], b = ps[(k % 12 + 1 + (k % 11)) % 12], p = P.matchupChance(a.past, b.past), m = P.script((0x2545f491 + k * 2654435761) >>> 0, [{ ...a, p }, { ...b, p: 1 - p }]), i = p < 0.4 ? 0 : p < 0.6 ? 1 : 2;
    br[i][0]++; br[i][1] += m.winner === 0 ? 1 : 0; br[i][2] += p; }
  ok(br.every(([c, w, ps]) => !c || Math.abs(w / c - ps / c) <= 0.07), `BK-1 packing: a price lands as often as it says (${br.map(([c, w, ps]) => `${(ps / c).toFixed(2)} → ${(w / c).toFixed(2)}`).join(', ')})`); }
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
ok(['vigLo', 'vigHi', 'vigFieldLo', 'vigFieldHi', 'fieldAt', 'knowAt', 'swingVig', 'thinVig', 'shade', 'bandLo', 'bandHi'].every((k) => k in TUNING.book && t(`help.tuner.book.${k}`) !== `help.tuner.book.${k}` && t(`tuner.book.${k}`) !== `tuner.book.${k}`), 'BK-8 the Book\'s numbers in the tuner, each with a hover');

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

// BK-11: the lines are made up from the price, not played for: a whole Book is priced in a moment
// (the pricing alone, the House picking the props blind; then with each game played from its seed for BK-18's props)
{ TUNING.book.propTell = false; let t0 = Date.now(); for (let k = 0; k < 6; k++) fresh(500 + k, 3); const ms = (Date.now() - t0) / 6; TUNING.book.propTell = true;
  ok(ms < 400, `BK-11 a floor's Book is priced in a moment (${ms.toFixed(0)} ms)`);
  t0 = Date.now(); for (let k = 0; k < 6; k++) fresh(500 + k, 3); const ms2 = (Date.now() - t0) / 6;
  ok(ms2 < ms + 400, `BK-18 and its games played for the props, still quick (${ms2.toFixed(0)} ms)`); }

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
// BK-11 / BK-12: the made-up lines hold up: over games played at a price, the spread, the totals and the players' props land
// about as often as their lines say
{ const PK = (await import('../js/content/packers.js')).PACKERS, two = (n) => { const a = PK[n % PK.length], rv = (D.rivalsOf || (() => PK))(a); return [a, rv[n % rv.length] || PK[(n + 1) % PK.length]]; };
  const play = { packing: (sd, p, n) => { const [a, b] = two(n); return [P.script(sd, [{ ...a, p }, { ...b, p: 1 - p }]), { names: [a.name, b.name] }]; }, kickball: (sd, p, n, a, b) => [KB.script(sd, [{ p, team: a }, { p: 1 - p, team: b }]), { teams: [a, b] }], globall: (sd, p, n, a, b) => [G.script(sd, [{ p, club: a }, { p: 1 - p, club: b }]), { clubs: [a, b] }] };
  for (const [sp, go] of Object.entries(play)) {
    const acc = {}; const add = (k, want, hit) => { const x = (acc[k] ||= [0, 0, 0]); x[0]++; x[1] += want; x[2] += hit ? 1 : 0; };
    for (let n = 0; n < 90; n++) for (const p of [0.35, 0.5, 0.65]) {
      const a = n % 12, b = (a + 1 + (n % 11)) % 12, [m, who] = go((0x3c6ef372 + n * 7919 + Math.round(p * 100) * 31) >>> 0, p, n, a, b), sheet = STATS.statsOf(sp, m, who), spd = LN.spreadOf(sp, p);
      add('spread', spd.cover[0], m.score[0] - m.score[1] + spd.line > 0);
      for (const pr of LN.pickProps(LN.propsOf(sp, p, who, { seed: n }))) add(`T${pr.tier}`, pr.over, LN.propCount(sp, pr, sheet, m) > pr.line);
    }
    ok(Object.values(acc).every(([c, w, h]) => Math.abs(h / c - w / c) < 0.09), `BK-11 / BK-14 ${sp}: the lines land about as often as they say (${Object.entries(acc).map(([k, [c, w, h]]) => `${k} ${(w / c).toFixed(2)} → ${(h / c).toFixed(2)}`).join(', ')})`);
  } }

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
console.log('ok, the Book\'s math: prices that mean it, parity, a margin from what the House knows, a tidy ladder the House\'s way, no bet over the odds, spreads, made-up lines and props');
