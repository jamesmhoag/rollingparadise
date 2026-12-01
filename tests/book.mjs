// The Sports Book's settings (docs/SPORTS-TV.md, Stage 4): the TVs on each floor, the least stake, several tickets on a
// game placed together off a slip, and each sport's bets switched on or off and their numbers tuned. Each check names
// the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import * as FC from '../js/sport/fastcar.js';
import * as GL from '../js/sport/globall.js';
import * as KB from '../js/sport/kickball.js';
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const keep = JSON.parse(JSON.stringify(TUNING));
const restore = () => { for (const k of Object.keys(keep)) TUNING[k] = JSON.parse(JSON.stringify(keep[k])); };
const fresh = (seed = 7, floor = 1) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, floor); run.purse = 1e7; return run; };

// SB-1: each sport's TV only on the floors the tuner puts it on; as many games as the floor has TVs
{ TUNING.bookTvs.fastcar = [2]; TUNING.bookTvs.kickball = [3, 4];
  let seen1 = new Set(), seen2 = new Set();
  for (let s = 1; s <= 30; s++) { for (const e of fresh(s, 1).fs.book.events) seen1.add(e.sport); for (const e of fresh(s, 2).fs.book.events) seen2.add(e.sport); }
  ok(!seen1.has('fastcar') && !seen1.has('kickball'), 'SB-1 a sport is off the floors the tuner keeps it off');
  ok(seen2.has('fastcar') && !seen2.has('kickball'), 'SB-1 and on the floors it puts it on');
  ok(R.bookSports(7).map((s) => s.id).join() === R.bookSports(4).map((s) => s.id).join(), 'SB-1 floors past the fourth take the fourth\'s TVs');
  TUNING.book.screens = [2, 3, 7, 0];
  ok(fresh(3, 1).fs.book.events.length === 2 && fresh(3, 2).fs.book.events.length === 3, 'SB-2 a floor has as many games as its TVs');
  ok(fresh(3, 3).fs.book.events.length === R.bookSports(3).length, 'SB-2 never more games than the sports on that floor');
  ok(fresh(3, 4).fs.book.events.length === 0, 'SB-2 a floor with no TVs has no games');
  restore(); }

// SB-3: the least stake is the tuned number times the floor squared
{ TUNING.book.minStake = 25; ok(fresh(5, 2).fs.book.min === 100, 'SB-3 the least stake: minStake × floor²'); restore(); }

// SB-4: several tickets on one game, off one slip, placed together; then the game takes no more
{ const run = fresh(11), ev = R.bookEvent(run, 'kickball'); run.fs.book.events.push(ev); const min = run.fs.book.min, purse = run.purse;
  const open = R.marketsOf('kickball').filter((m) => !ev.field[0].mk[m].off);
  ok(!R.placeBets(run, ev.key, [{ pick: 0, stake: min, market: 'win' }, { pick: 0, stake: min, market: 'win' }]) && !ev.bet, 'SB-4 the same bet twice on a slip is refused');
  TUNING.book.maxBets = 2;
  ok(!R.placeBets(run, ev.key, [{ pick: 0, stake: min, market: 'win' }, { pick: 1, stake: min, market: 'win' }, { pick: 1, stake: min, market: 'runs2' }]) && !ev.bet, 'SB-4 no more tickets than the Book allows a game');
  ok(!R.placeBets(run, ev.key, [{ pick: 0, stake: min, market: 'win' }, { pick: 1, stake: min - 1, market: 'win' }]) && run.purse === purse, 'SB-4 every ticket at least the minimum, or none go on');
  TUNING.book.maxBets = 3;
  const slip = [{ pick: 0, stake: min, market: 'win' }, { pick: 1, stake: 2 * min, market: 'win' }, ...open.filter((m) => m !== 'win').slice(0, 1).map((m) => ({ pick: 0, stake: 3 * min, market: m }))];
  const staked = slip.reduce((n, b) => n + b.stake, 0);
  ok(R.placeBets(run, ev.key, slip) && R.ticketsOf(ev).length === slip.length && run.purse === purse - staked && ev.match?.kind === 'kickball', 'SB-4 a slip goes on together, every stake paid, and the game starts');
  { const other = fresh(11), ev2 = R.bookEvent(other, 'kickball'); other.fs.book.events.push(ev2); R.placeBets(other, ev2.key, [{ pick: 1, stake: min, market: 'win' }]);
    ok(ev2.match.winner === ev.match.winner && ev2.match.score.join() === ev.match.score.join(), 'SB-5 the game is simulated from its seed: the same game whatever tickets are on it'); }
  ok(!R.placeBet(run, ev.key, 0, min, 'win'), 'SB-4 once a game has tickets it takes no more');
  const before = run.purse, tk = R.settleWatched(run, ev.key);
  const hits = R.ticketsOf(ev).map((b) => KB.kickHit(ev.match, b.pick, b.market)), pays = R.ticketsOf(ev).map((b, i) => (hits[i] ? Math.round(b.stake * (1 + R.priceOf(ev.field[b.pick], b.market).pay)) : 0));
  ok(tk && tk.tickets.length === slip.length && tk.tickets.every((k, i) => k.won === hits[i] && k.pay === pays[i]), 'SB-6 each ticket settles by the game the TV played');
  ok(run.purse === before + pays.reduce((a, b) => a + b, 0) && tk.pay === pays.reduce((a, b) => a + b, 0), 'SB-6 every winning ticket paid in');
  ok(hits.slice(0, 2).filter(Boolean).length === 1, 'SB-6 a ticket on each side: exactly one of them wins');
  ok(R.settleWatched(run, ev.key) === null && R.resolveBets(run).tickets.length === 0, 'SB-6 never settled twice');
  restore(); }
// SB-6: away at a table, every ticket on every game settles, a ticket each
{ const run = fresh(12); TUNING.book.maxBets = 2; const evs = run.fs.book.events.slice(0, 2); let n = 0;
  for (const ev of evs) { const ms = R.marketsOf(ev.sport).filter((m) => !R.priceOf(ev.field[0], m).off); const slip = ev.field.map((x, i) => i).filter((i) => !R.priceOf(ev.field[i], 'win').off).slice(0, 2).map((pick) => ({ pick, stake: run.fs.book.min, market: 'win' })); if (R.placeBets(run, ev.key, slip)) n += 2; void ms; }
  const out = R.resolveBets(run); ok(n === 4 && out.tickets.length === 4 && out.length === 4, 'SB-6 settled at the table: a ticket and a news line for each bet');
  restore(); }
// SB-7: the refund on a restock hands back every ticket's stake
{ const run = fresh(13); TUNING.book.maxBets = 2; const ev = run.fs.book.events[0], min = run.fs.book.min;
  R.placeBets(run, ev.key, [{ pick: 0, stake: min, market: 'win' }, { pick: 1, stake: 2 * min, market: 'win' }]); const p = run.purse;
  R.devRestock?.(run, 'book'); if (R.devRestock) ok(run.purse === p + 3 * min, 'SB-7 new games hand back every open ticket');
  restore(); }

// SB-8: each sport's bets past the win switch off (gone from the board) and their numbers tune what they pay on
{ TUNING.globall.betBy = false; TUNING.kickball.betRunsBig = false; TUNING.packing.betRound = false; TUNING.fastcar.betTop = false;
  ok(R.marketsOf('globall').join() === 'win,reg' && R.marketsOf('kickball').join() === 'win,runs2' && R.marketsOf('packing').join() === 'win,finish' && R.marketsOf('fastcar').join() === 'win,podium', 'SB-8 a bet switched off is not offered');
  { const run = fresh(14), ev = R.bookEvent(run, 'globall'); run.fs.book.events.push(ev); ok(!R.placeBet(run, ev.key, 0, run.fs.book.min, 'by2'), 'SB-8 nor can it be placed'); }
  restore();
  const m = { winner: 0, reg: [4, 1], score: [7, 3] };
  TUNING.globall.byGoals = 3; ok(GL.globHit(m, 0, 'by2'), 'SB-9 Globall\'s margin is the tuned one (3: a 4–1 comes in)'); TUNING.globall.byGoals = 4; ok(!GL.globHit(m, 0, 'by2'), 'SB-9 … and 4: it does not');
  TUNING.kickball.runsLow = 4; TUNING.kickball.runsHigh = 5; ok(KB.kickHit(m, 0, 'runs2') && !KB.kickHit(m, 0, 'runs5'), 'SB-9 Kickball\'s margins are the tuned ones');
  TUNING.fastcar.podium = 5; TUNING.fastcar.top = 6; ok(FC.hits([3, 2, 1, 0, 9], 9, 'podium') && !FC.hits([0, 1, 2, 3, 4, 5, 7], 7, 'top10') && FC.hits([0, 1, 2, 3, 4, 7], 7, 'top10'), 'SB-9 FastCar\'s places are the tuned ones');
  const pr = FC.prices(Array(24).fill(0)), sum = (k) => pr.reduce((n, x) => n + x[k], 0);
  ok(Math.abs(sum('podium') - 5) < 0.01 && Math.abs(sum('top10') - 6) < 0.01, 'SB-9 … and its prices follow them');
  ok(R.marketName('fastcar', 'top10').includes('6') && t('floor.col.top10', { n: R.marketN('fastcar', 'top10') }) === 'Top 6' && R.marketName('kickball', 'runs2').includes('4'), 'SB-9 the bets are named by their tuned numbers');
  restore(); }

// SB-10: every Book setting has a hover (and the tests above leave the tuning as it was)
ok(['minStake', 'screens', 'maxBets'].every((k) => k in TUNING.book && t(`help.tuner.book.${k}`) !== `help.tuner.book.${k}`), 'SB-10 the Book\'s settings each have a hover');
ok(D.SPORTS.every((sp) => Array.isArray(TUNING.bookTvs[sp.id]) && t(`help.tuner.bookTvs.${sp.id}`) !== `help.tuner.bookTvs.${sp.id}`), 'SB-10 every sport has its floors, with a hover');
ok(JSON.stringify(TUNING) === JSON.stringify(keep), 'the checks put the tuning back');

if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, the Sports Book: TVs by floor, the least stake, several tickets a game, and each sport\'s bets tuned');
