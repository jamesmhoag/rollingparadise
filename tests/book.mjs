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
import { memStore, shortGames, BOOK_SHORT } from './fixtures.mjs';
shortGames(BOOK_SHORT); // (TS-12 the Book round a game is the same round a short one)

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
// the ladder's step nearest a price (BW-5: prices are the fair price's nearest step, neither side's way)
const stepNear = (pay, fair) => { const d = (x) => Math.abs(Math.log((x + 1e-9) / (fair + 1e-9))), k = D.ODDS.findIndex((x) => x[0] === pay); return k >= 0 && [D.ODDS[k - 1], D.ODDS[k + 1]].every((x) => !x || d(x[0]) >= d(pay) - 1e-12); };
const keep = JSON.parse(JSON.stringify(TUNING));
const restore = () => { for (const k of Object.keys(keep)) TUNING[k] = JSON.parse(JSON.stringify(keep[k])); };
const fresh = (seed = 7, floor = 1) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, floor); run.purse = 1e7; return run; };

// SB-1: each sport's TV only on the floors the tuner puts it on; as many cards and races as the floor has TVs (SL-3:
// the team sports are the day's slate, whatever the screens)
{ TUNING.bookTvs.fastcar = [2]; TUNING.bookTvs.beast = [3, 4];
  // (the floor's sports are bookSports; a Book is dealt only from them: checked on the list and on a few Books, not thirty)
  const ids = (f) => R.bookSports(f).map((s) => s.id), team = ['globall', 'kickball', 'dribblehoops', 'gridiron'];
  ok(!ids(1).includes('fastcar') && !ids(1).includes('beast'), 'SB-1 a sport is off the floors the tuner keeps it off');
  ok(ids(2).includes('fastcar') && !ids(2).includes('beast'), 'SB-1 and on the floors it puts it on');
  ok([1, 2, 3].every((s) => [1, 2].every((f) => fresh(s, f).fs.book.events.every((e) => team.includes(e.sport) || ids(f).includes(e.sport)))), 'SB-1 a floor\'s Book is dealt only from its sports');
  ok(R.bookSports(7).map((s) => s.id).join() === R.bookSports(4).map((s) => s.id).join(), 'SB-1 floors past the fourth take the fourth\'s TVs');
  TUNING.book.screens = [1, 2, 7, 0]; const nonSlate = (r) => r.fs.book.events.filter((e) => !e.slate).length, nonTeam = (f) => R.bookSports(f).filter((s) => !['globall', 'kickball', 'dribblehoops', 'gridiron'].includes(s.id)).length;
  const all = (r) => r.fs.book.events.length; // (SIM-G the floor's N is its TVs: the team games, the cards and the races together, rarest first)
  ok(all(fresh(3, 1)) === 1 && all(fresh(3, 2)) === 2, 'SIM-G a floor\'s Book holds as many events as its TVs');
  ok(nonSlate(fresh(3, 3)) <= nonTeam(3), 'SB-2 never more cards and races than the sports on that floor');
  ok(all(fresh(3, 4)) === 0, 'SB-2 a floor with no TVs has nothing on its Book');
  ok(fresh(3, 1).fs.book.events.every((e) => !['globall', 'kickball', 'dribblehoops', 'gridiron'].includes(e.sport) || e.slate), 'SL-3 the team sports\' games on the Book are the day\'s slate');
  restore(); }

// SB-3: the least stake is the tuned number times the floor squared
{ TUNING.book.minStake = 25; ok(fresh(5, 2).fs.book.min === 100, 'SB-3 the least stake: minStake × floor²'); restore(); }

// SB-4, TK-2, BK-21: one pick a tier on a game (a side, a game stat, a player stat), placed as one ticket; a parlay on
// the one game when there is more than one; then the game takes no more
{ const run = fresh(11), ev = R.bookEvent(run, 'kickball'); run.fs.book.events.push(ev); const min = run.fs.book.min, purse = run.purse;
  const g2 = ev.props.find((p) => p.tier === 2), p3 = ev.props.find((p) => p.tier === 3), m2 = `prop:${g2.id}`, m3 = `prop:${p3.id}`;
  ok(!R.placeBets(run, ev.key, [{ pick: 0, stake: min, market: 'win' }, { pick: 0, stake: min, market: 'win' }]) && !ev.bet, 'SB-4 the same bet twice on a ticket is refused');
  ok(R.slipCheck(run, { stake: min, legs: [{ key: ev.key, pick: 0 }, { key: ev.key, pick: 1, market: 'spread' }] }).why === 'book.why.tier', 'BK-21 one side a game: the win and the other side\'s spread are one tier');
  ok(R.slipCheck(run, { stake: min, legs: [{ key: ev.key, pick: 0, market: m2 }] }).why === 'book.why.first', 'BK-21 the stats open on a side picked');
  ok(!R.placeBets(run, ev.key, [{ pick: 0, stake: min - 1, market: 'win' }]) && run.purse === purse, 'SB-4 at least the minimum, or nothing goes on');
  // (the board's way: a pick in a tier taken swaps it; the side taken off takes the stats with it)
  let legs = R.pickLeg(run, [], { key: ev.key, pick: 0, market: 'win' }); legs = R.pickLeg(run, legs, { key: ev.key, pick: 0, market: m2 }); legs = R.pickLeg(run, legs, { key: ev.key, pick: 1, market: 'spread' });
  ok(legs.length === 2 && legs.some((l) => l.pick === 1 && l.market === 'spread') && legs.some((l) => l.market === m2), 'BK-21 a pick in a tier taken swaps it, and the stats stay on the new side');
  ok(R.pickLeg(run, legs, { key: ev.key, pick: 1, market: 'spread' }).length === 0, 'BK-21 the side taken off takes its stats with it');
  const slip = [{ pick: 0, stake: min, market: 'win' }, { pick: 0, market: m2 }, { pick: 1, market: m3 }];
  ok(R.placeBets(run, ev.key, slip) && R.ticketsHeld(run).length === 1 && R.ticketsOf(ev).length === 3 && run.purse === purse - min && ev.match?.kind === 'kickball', 'SB-4 TK-3 a ticket goes on together, one stake paid, into the wallet, and the game starts');
  const tk = R.ticketsHeld(run)[0], each = tk.legs.map((l) => 1 + l.pay).reduce((x, y) => x * y, 1); // (BW-5: nothing taken off)
  ok(tk.parlay && stepNear(tk.pay, each - 1) && tk.pay > Math.max(...tk.legs.map((l) => l.pay)), `BK-21 three picks on a game: one parlay, every price multiplied (${tk.label})`);
  { const other = fresh(11), ev2 = R.bookEvent(other, 'kickball'); other.fs.book.events.push(ev2); R.placeBets(other, ev2.key, [{ pick: 1, stake: min, market: 'win' }]);
    ok(ev2.match.winner === ev.match.winner && ev2.match.score.join() === ev.match.score.join(), 'SB-5 the game is simulated from its seed: the same game whatever tickets are on it'); }
  ok(!R.placeBet(run, ev.key, 0, min, 'win'), 'SB-4 once a game has a ticket it takes no more');
  const ev3 = R.bookEvent(run, 'kickball'); run.fs.book.events.push(ev3);
  ok(R.slipCheck(run, { legs: [{ key: ev3.key, pick: 0, stake: min }] }).ok, 'TK-2 one ticket a game, not a sport: another Kickball game takes its own');
  const before = run.purse;
  ok(R.checkTicket(run, tk.id) === null, 'TK-5 a ticket is not checked before its game is over');
  ok(R.resolveBets(run).length === 1 && ev.done && run.purse === before && R.ticketReady(run, tk), 'TK-5 the game finishes at the table, and nothing settles itself');
  const r = R.checkTicket(run, tk.id), pay = r && r.legs.every(Boolean) ? Math.round(min * (1 + tk.pay)) : 0;
  ok(r && r.legs.length === 3 && r.pay === pay && run.purse === before + pay && !R.ticketsHeld(run).length, 'SB-6 TK-5 checked at the Book: every pick by the game as played, paid in only if all land, the ticket gone');
  ok(R.checkTicket(run, tk.id) === null && R.resolveBets(run).length === 0, 'TK-6 never settled twice');
  restore(); }
// BK-21: a race: a winner, a podium and a top ten, a runner once; a card's races each their own
{ const run = fresh(13), fc = R.bookEvent(run, 'fastcar'); run.fs.book.events.push(fc); const min = run.fs.book.min;
  ok(R.boardMarkets('fastcar').join() === 'win,podium,top10' && R.boardMarkets('beast').join() === 'win,place,show' && R.boardMarkets('globall').join() === 'win,spread', `BK-21 the board's bets (${R.boardMarkets('kickball')})`);
  const open = (m) => fc.field.map((x, i) => i).filter((i) => !R.priceOf(fc.field[i], m).off);
  const [a, b, c] = [open('win')[0], open('podium').find((i) => i !== open('win')[0]), open('top10').find((i) => i !== open('win')[0] && i !== open('podium').find((j) => j !== open('win')[0]))];
  let legs = [['win', a], ['podium', b], ['top10', c]].reduce((ls, [m, i]) => R.pickLeg(run, ls, { key: fc.key, pick: i, market: m }), []);
  ok(legs.length === 3 && R.slipCheck(run, { stake: min, legs }).ok, 'BK-21 a winner, a podium and a top ten: one parlay');
  legs = R.pickLeg(run, legs, { key: fc.key, pick: a, market: 'podium' });
  ok(legs.length === 2 && !legs.some((l) => l.pick === b) && legs.filter((l) => l.pick === a).length === 1, 'BK-21 a runner once: put on the podium, it comes off the win, and the podium\'s other runner swaps out');
  const bc = R.bookEvent(run, 'beast'); run.fs.book.events.push(bc);
  const r0 = bc.field.findIndex((x) => x.race === 0 && !R.priceOf(x, 'win').off), r1 = bc.field.findIndex((x) => x.race === 1 && !R.priceOf(x, 'win').off);
  if (r0 >= 0 && r1 >= 0) ok(R.pickLeg(run, R.pickLeg(run, [], { key: bc.key, pick: r0, market: 'win' }), { key: bc.key, pick: r1, market: 'win' }).length === 2, 'BK-21 a card: a winner in each race'); }
// TK-2: the wallet's fold holds so many tickets
{ const run = fresh(12); run.wallet = 'duct_tape'; const cap = R.ticketCap(run), evs = run.fs.book.events; let n = 0;
  for (const ev of evs) { const i = ev.field.findIndex((x) => !R.priceOf(x, 'win').off); if (i >= 0 && R.placeBet(run, ev.key, i, run.fs.book.min, 'win')) n++; }
  ok(cap === D.WALLETS.duct_tape.tickets && n === Math.min(cap, evs.length) && R.ownTickets(run).length === n, `TK-2 a wallet holds its tickets and no more (${n} of ${cap})`);
  restore(); }
// BK-9: a parlay across games: one stake, the legs' prices multiplied, pays only if every leg lands
{ const run = fresh(14); run.wallet = 'royal_luxury'; const evs = run.fs.book.events.filter((e) => e.field.some((x) => !R.priceOf(x, 'win').off)).slice(0, 3), min = run.fs.book.min;
  const legs = evs.map((ev) => ({ key: ev.key, pick: ev.field.findIndex((x) => !R.priceOf(x, 'win').off), market: 'win' }));
  const pr = R.parlayPrice(run, legs), single = legs.map((l) => R.priceOf(R.eventOf(run, l.key).field[l.pick], 'win'));
  ok(pr.pay > Math.max(...single.map((x) => x.pay)) && stepNear(pr.pay, single.reduce((n, x) => n * (1 + x.pay), 1) - 1), 'BK-9 BW-5 a parlay pays more than any of its legs: their prices multiplied, nothing taken off (the ladder\'s nearest step)');
  ok(R.parlayPrice(run, legs.slice(0, 2)).pay < pr.pay, 'BK-9 every leg added lengthens the price');
  { const ev = evs[0], two = ev.field.length === 2 ? R.marketsOf(ev.sport).filter((m) => !R.priceOf(ev.field[legs[0].pick], m).off).slice(0, 2).map((m) => ({ key: ev.key, pick: legs[0].pick, market: m })) : [];
    if (two.length === 2) ok(R.parlayPrice(run, two).real <= Math.min(...two.map((l) => R.priceOf(ev.field[l.pick], l.market).real)) + 1e-9, 'BK-9 legs on one game priced as the least likely of them'); }
  run.wallet = 'duct_tape';
  ok(R.slipCheck(run, { parlay: true, stake: min, legs }).why === (legs.length > R.ticketCap(run) ? 'book.why.parlayGames' : undefined), 'BK-9 a parlay spans no more games than the wallet holds tickets');
  run.wallet = 'royal_luxury';
  ok(R.slipCheck(run, { parlay: true, stake: min, legs: legs.slice(0, 1) }).why === 'book.why.parlay1', 'BK-9 a parlay needs two legs');
  const purse = run.purse, tk = R.placeTicket(run, { parlay: true, stake: min, legs });
  ok(tk && tk.parlay && run.purse === purse - min && R.ownTickets(run).length === 1 && evs.every((e) => e.bet && e.match !== undefined || !R.tvGame(e.sport)), 'BK-9 a parlay goes on as one ticket and starts its games');
  ok(evs.every((e) => R.slipCheck(run, { legs: [{ key: e.key, pick: 0, stake: min }] }).ok === false), 'TK-2 a parlay holds a slot for each sport it covers');
  R.resolveBets(run); const hit = tk.legs.map((l) => { const e = R.eventOf(run, l.key); return R.ticketResult(run, { ...tk, legs: [l], parlay: false, stake: 0 }).legs[0]; });
  const r = R.checkTicket(run, tk.id);
  ok(r && r.won === hit.every(Boolean) && r.pay === (r.won ? Math.round(min * (1 + tk.pay)) : 0) && run.purse === purse - min + r.pay, 'BK-9 it pays only if every leg lands');
  restore(); }
// TK-7: tickets travel: a new floor plays out the games on them, and they are checked at the next Book
{ const run = fresh(15), ev = run.fs.book.events.find((e) => R.tvGame(e.sport)), i = ev.field.findIndex((x) => !R.priceOf(x, 'win').off);
  R.placeBet(run, ev.key, i, run.fs.book.min, 'win'); const tk = R.ticketsHeld(run)[0];
  R.enterFloor(run, 2);
  ok(R.ticketsHeld(run).length === 1 && R.eventOf(run, ev.key)?.done && R.ticketReady(run, tk), 'TK-7 a ticket comes with you to the next floor, its game played out');
  ok(R.checkTicket(run, tk.id) && !R.ticketsHeld(run).length && !Object.keys(run.games || {}).length, 'TK-7 and is checked at the next Book (and the old game let go)');
  restore(); }
// SIM-1: a game finished without a frame drawn is the game the screen plays: its seed plays it once, and the result,
// the score and the order are the same played again
{ for (const sport of ['packing', 'globall', 'kickball', 'fastcar', 'beast']) {
    const run = fresh(31), ev = R.bookEvent(run, sport); run.fs.book.events.push(ev); const i = ev.field.findIndex((x) => !R.priceOf(x, 'win').off);
    R.placeBet(run, ev.key, i, run.fs.book.min, 'win'); const m = ev.match; R.resolveBets(run);
    const again = sport === 'globall' ? GL.replay(m) : sport === 'kickball' ? KB.simulate(m.seed, m.s, m.teams) : sport === 'fastcar' ? FC.replay(m) : null;
    ok(ev.done && ev.winner === m.winner && (!again || (again.winner ?? again.finish?.winner) === m.winner) && (!again?.score || again.score.join() === m.score.join()), `SIM-1 ${sport}: unwatched, the same game the screen plays`); }
  restore(); }
// WV-4: a ticket placed mid-segment starts its game at the end of the segment on screen (at most the Book's wait)
{ const { cutAt } = await import('../js/ui/channels/index.js');
  const show = { segs: [{ kind: 'desk', t: 0, dur: 10 }, { kind: 'hl', t: 10, dur: 6 }, { kind: 'ad', t: 16, dur: 14 }], total: Infinity };
  ok(cutAt(show, 3) === 10 && cutAt(show, 12.5) === 16 && cutAt(show, 31) === 40, 'WV-4 the cut lands on the end of the segment on screen, round the loop');
  ok(cutAt({ total: Infinity }, 7) === 7, 'WV-4 a set with no segments cuts at once'); }
// TK-8 … TK-10: tickets in the Dodgy Corner: strangers', mostly losers; and your own, given up, come back around
{ const mem = new Map(); globalThis.localStorage = memStore(mem);
  // (TK-10 a found ticket is a winner SHADY.ticketWin of the time: the rule is that its bet is picked to win or lose by
  // that chance, checked at both ends; how often it comes to over many is the tuning's, TS-6)
  const meta = {}; let found = 0, right = 0;
  for (const [k, win] of [[0, 1], [1, 0], [2, 1], [3, 0]]) { const was = D.SHADY.ticketWin; D.SHADY.ticketWin = win; const run = fresh(200 + k), tk = R.findTicket(run, null); D.SHADY.ticketWin = was; if (!tk) continue; found++;
    ok(tk.found && R.ticketsHeld(run).includes(tk) && !R.ownTickets(run).length && R.ticketReady(run, tk), 'TK-8 a found ticket goes in the fold, holds no sport\'s slot, and its game is played');
    const r = R.checkTicket(run, tk.id); if (!!r?.won === !!win) right++; }
  ok(found === 4 && right === found, `TK-10 a found ticket wins when its chance says it does, and loses when it says not (${right} of ${found})`);
  const run = fresh(240), ev = run.fs.book.events.find((e) => R.tvGame(e.sport)), i = ev.field.findIndex((x) => !R.priceOf(x, 'win').off);
  R.placeBet(run, ev.key, i, run.fs.book.min, 'win'); const mine = R.ticketsHeld(run)[0];
  ok(R.loseTicket(run, mine.id, meta) && !R.ticketsHeld(run).length && meta.lostTickets?.length === 1, 'TK-9 a ticket given up goes on the lost pile');
  const was = D.SHADY.mine; D.SHADY.mine = 1; const back = R.findTicket(run, meta); D.SHADY.mine = was;
  ok(back && back.found && back.legs[0].key === mine.legs[0].key && !meta.lostTickets.length && R.ticketReady(run, back), 'TK-9 and turns up again in a Dodgy Corner, its game played out');
  const was2 = { ...D.SHADY }; Object.assign(D.SHADY, { ticket: 1e9 }); const run2 = fresh(241), got = R.searchFloor(run2, meta); Object.assign(D.SHADY, was2);
  ok(got === 'ticket' && R.ticketsHeld(run2).length === 1, 'TK-8 searching the corner can find a ticket');
  delete globalThis.localStorage; restore(); }
// HA-1 … HA-3: home and away
{ const mem = new Map(); globalThis.localStorage = memStore(mem);
  const run = fresh(250), ev = R.bookEvent(run, 'globall'); run.fs.book.events.push(ev);
  const [a, b] = ev.field.map((x) => x.name), ha0 = R.homeAway('globall', a), hb0 = R.homeAway('globall', b), st = R.clubStats(a);
  ok(ha0[0] + ha0[2] === st.w && ha0[1] + ha0[3] === st.l, 'HA-1 home and road records add up to the record');
  ok(ev.field[0].home && /home/.test(ev.field[0].note) && /road/.test(ev.field[1].note), 'HA-3 the first side is at home, and the board says so with the records that apply');
  R.placeBet(run, ev.key, 0, run.fs.book.min, 'win'); R.resolveBets(run); const w = ev.winner;
  const ha1 = R.homeAway('globall', a), hb1 = R.homeAway('globall', b);
  ok(ha1[0] + ha1[1] === ha0[0] + ha0[1] + 1 && ha1[2] + ha1[3] === ha0[2] + ha0[3] && hb1[2] + hb1[3] === hb0[2] + hb0[3] + 1 && (w === 0 ? ha1[0] === ha0[0] + 1 : hb1[2] === hb0[2] + 1), 'HA-1 a settled game counts at home for one, on the road for the other');
  const p0 = R.globallPrice(a, b); TUNING.book.homeEdge = 0; const p1 = R.globallPrice(a, b);
  ok(p0 > p1 - 1e-9 && (p0 - p1 < 0.031 || p0 >= 0.98 - 1e-9), 'HA-2 home field adds the Book\'s edge to the home side');
  delete globalThis.localStorage; restore(); }
// SB-7: new games hand back every open ticket's stake
{ const run = fresh(13), ev = run.fs.book.events[0], min = run.fs.book.min, i = ev.field.findIndex((x) => !R.priceOf(x, 'win').off);
  R.placeBets(run, ev.key, [{ pick: i, stake: min, market: 'win' }]); const p = run.purse;
  R.devRestock?.(run, 'book'); if (R.devRestock) ok(run.purse === p + min && !R.ticketsHeld(run).length, 'SB-7 new games hand back every open ticket');
  restore(); }

// SB-8: each sport's bets past the win switch off (gone from the board) and their numbers tune what they pay on
{ TUNING.globall.betBy = false; TUNING.kickball.betRunsBig = false; TUNING.packing.betRound = false; TUNING.fastcar.betTop = false;
  ok(R.marketsOf('globall').join() === 'win,reg,draw,spread' && R.marketsOf('kickball').join() === 'win,runs2,spread' && R.marketsOf('packing').join() === 'win' && R.marketsOf('fastcar').join() === 'win,podium', 'SB-8 a bet switched off is not offered');
  TUNING.globall.betSpread = false; ok(R.marketsOf('globall').join() === 'win,reg,draw', 'SB-8 the spread switches off too (BK-10)'); TUNING.globall.betSpread = true;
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
ok(['minStake', 'screens', 'maxBets', 'cutWait'].every((k) => k in TUNING.book && t(`help.tuner.book.${k}`) !== `help.tuner.book.${k}`), 'SB-10 the Book\'s settings each have a hover');
ok(D.SPORTS.every((sp) => Array.isArray(TUNING.bookTvs[sp.id]) && t(`help.tuner.bookTvs.${sp.id}`) !== `help.tuner.bookTvs.${sp.id}`), 'SB-10 every sport has its floors, with a hover');
ok(JSON.stringify(TUNING) === JSON.stringify(keep), 'the checks put the tuning back');

// TK-11: a full wallet says so, and checking a ticket that is over (or giving one up) makes room; a game over and not
// yet checked survives new games on the wall; a game gone voids its legs rather than leaving the ticket stuck
{ const run = fresh(21), min = run.fs.book.min, cap = R.ticketCap(run), evs = [];
  for (let k = 0; k <= cap; k++) { const ev = R.bookEvent(run, 'kickball'); run.fs.book.events.push(ev); evs.push(ev); }
  for (let k = 0; k < cap; k++) R.placeBet(run, evs[k].key, 0, min, 'win');
  const last = { legs: [{ key: evs[cap].key, pick: 0, stake: min }] };
  ok(R.ticketsHeld(run).length === cap && R.slipCheck(run, last).why === 'book.why.wallet', 'TK-2 TK-11 several games of one sport each take a ticket, up to the wallet; then it is full');
  R.finishGame(run, evs[0]); const t0 = R.ticketsHeld(run).find((t) => t.legs[0].key === evs[0].key);
  ok(R.checkTicket(run, t0.id) && R.slipCheck(run, last).ok, 'TK-11 checking a ticket that is over makes room');
  R.placeTicket(run, last); ok(R.slipCheck(run, { legs: [{ key: R.bookEvent(run, 'globall').key, pick: 0, stake: min }] }).why !== 'book.why.sport', 'TK-2 no sport rule');
  const t1 = R.ticketsHeld(run).find((t) => t.legs[0].key === evs[1].key); ok(R.loseTicket(run, t1.id, null) !== false && R.ticketsHeld(run).length === cap - 1, 'TK-11 giving one up makes room');
  R.finishGame(run, evs[2]); R.devRestock(run, 'book'); const t2 = R.ticketsHeld(run).find((t) => t.legs[0].key === evs[2].key);
  ok(t2 && R.ticketReady(run, t2) && R.checkTicket(run, t2.id), 'TK-5 a game over and unchecked stays checkable when the wall gets new games');
  const v = fresh(22), ev = R.bookEvent(v, 'globall'); v.fs.book.events.push(ev); R.placeBet(v, ev.key, 0, v.fs.book.min, 'win');
  const t3 = R.ticketsHeld(v)[0]; v.fs.book.events = v.fs.book.events.filter((e) => e.key !== ev.key); const purse = v.purse, r = R.checkTicket(v, t3.id);
  ok(r && v.purse === purse + t3.stake && !R.ticketsHeld(v).length, 'TK-11 a game gone voids the ticket: checkable, the stake handed back'); }
// BK-18: two truths and a lie: of each three props a board shows (the game's, the players'), two come true over
// their line and one does not, as the game is played; Grid Iron takes props too (the game's, the teams', the players')
{ const LNm = await import('../js/sport/lines.js'); let groups = 0, bad = 0, short = 0;
  for (const sport of ['globall', 'kickball', 'dribblehoops', 'gridiron']) for (let s = 1; s <= 2; s++) {
    const run = fresh(40 + s), ev = R.bookEvent(run, sport); run.fs.book.events.push(ev); R.placeBet(run, ev.key, 0, run.fs.book.min, 'win'); R.resolveBets(run);
    const sheet = R.statsOf(ev), by = {};
    for (const pr of ev.props) (by[pr.tier === 2 ? 'game' : 'pl'] ||= []).push(LNm.propCount(sport, pr, sheet, ev.match) >= pr.n);
    for (const l of Object.values(by)) { groups++; if (l.length === 2 ? l.filter(Boolean).length !== 1 : l.length !== 3 || l.filter(Boolean).length !== 2) bad++; if (l.length !== 3) short++; } // (a group short of truths: one truth and one lie)
    ok(Object.keys(ev.field[0].mk).filter((m) => m.startsWith('prop:')).length === ev.props.length, `BK-18 ${sport}: only the props shown are priced`); }
  ok(groups >= 8 && !bad, `BK-18 every three props shown: two come true and one does not (${bad} of ${groups} groups off; ${short} of two, one true and one not)`);
  const gi = R.bookEvent(fresh(5), 'gridiron'); ok(gi.props.some((p) => p.tier === 2 && p.side != null) && gi.props.filter((p) => p.tier === 3).length === 3 && gi.props.every((p) => !t(`run.prop.stat.gridiron.${p.stat}`).startsWith('run.')), 'BK-12 Grid Iron: team and player props, each named');
  TUNING.book.propTell = false; const blind = R.bookEvent(fresh(6), 'kickball'); ok(blind.props.length === 6, 'BK-18 off: the House picks the props blind, three and three'); restore(); }

// every sport's markets have their column on the board and their name on a ticket (no raw keys like floor.col.by7)
for (const sp of D.SPORTS) for (const m of R.marketsOf(sp.id)) { const col = t(`floor.col.${m}`, { n: 1 }), nm = t(`run.market.${m}`, { n: 1 });
  ok(col && !col.startsWith('floor.col.') && (m === 'win' || (nm && !nm.startsWith('run.market.'))), `BK-8 ${sp.id}: the ${m} market has its column and name`); }

if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, the Sports Book: TVs by floor, the least stake, tickets in the wallet, parlays, settling at the Book, and each sport\'s bets tuned');
