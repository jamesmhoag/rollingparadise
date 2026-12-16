// Developer mode's tools (ui/dev.js): free prices, restocking each shop, the Book's new games and early whistle, the
// Dodgy Corner searched again, a bout decided midway, and free moves. None of them reachable in play.
import * as R from '../js/run.js';
import * as B from '../js/bout.js';
import { quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const fresh = (seed = 41, floor = 2) => { const run = R.newRun('hustler', 'standard', seed); run.phase = 'floor'; R.enterFloor(run, floor); run.purse = 100000; return run; };

// Free: every shop price is 0, and buying takes nothing from the purse; off again, prices are back
{ const run = fresh(), it = run.fs.shop[0], before = R.price(run, 'trader', it.cost);
  ok(before > 0 && R.setDevFree(run, true) && R.price(run, 'trader', it.cost) === 0, 'free: shop prices are 0');
  const purse = run.purse; ok(R.restock(run) && run.purse === purse, 'free: a restock costs nothing');
  R.setDevFree(run, false); ok(R.price(run, 'trader', it.cost) === before, 'free off: prices are back'); }
// Restock: a new shelf for the Trader and the Dice Shop, stock back at the Exchange and the Lounge
{ const run = fresh(); const shelf = run.fs.shop.map((x) => x.key).join(); R.diceShop(run); const dice = run.fs.dice.map((x) => x.key).join();
  run.fs.taken = { 'chip:x': 2, 'drink:y': 1, 'pack:1': 1, other: 1 };
  ok(R.devRestock(run, 'trader') && run.fs.shop.map((x) => x.key).join() !== shelf && !run.fs.taken['pack:1'], 'restock: the Trader has a new shelf and its packs back');
  ok(R.devRestock(run, 'dice') && run.fs.dice.map((x) => x.key).join() !== dice, 'restock: the Dice Shop has new dice');
  ok(R.devRestock(run, 'exchange') && !run.fs.taken['chip:x'], 'restock: the Exchange has its chips back');
  ok(R.devRestock(run, 'lounge') && !run.fs.taken['drink:y'] && run.fs.taken.other === 1, 'restock: the Lounge has its drinks back, nothing else touched');
  ok(!R.devRestockable('smith') && !R.devRestock(run, 'smith'), 'the Diesmith has nothing to restock'); }
// The Book: new games with Prize Packing on, open tickets refunded; live games jump to their end
{ const run = fresh(); const ev = run.fs.book.events.find((e) => e.sport === 'packing') || Object.assign(run.fs.book.events[0], { sport: 'packing' });
  R.placeBet(run, ev.key, 0, run.fs.book.min); const purse = run.purse;
  ok(R.devEndGames(run) === 1 && Date.now() - ev.match.on > 3600e3, 'end live games: the TV match jumps past its end'); // (against the game's own clock: a match's start, an hour past)
  R.devRestock(run, 'book');
  ok(run.purse === purse + ev.bet.stake && run.fs.book.events.every((e) => !e.bet), 'new games: open tickets refunded, nothing riding');
  for (let s = 1; s < 25; s++) { const r2 = fresh(s); R.devRestock(r2, 'book'); ok(r2.fs.book.events.some((e) => e.sport === 'packing'), 'new games: Prize Packing is always on'); } }
// The Dodgy Corner: searched again, what it gave is taken back first
{ let done = 0;
  for (let s = 1; s < 80 && done < 3; s++) { const run = fresh(s), meta = { lost: [] }, got = R.searchFloor(run, meta); if (!got || got === 'none' || got === 'claim') continue;
    const dieId = run.fs.foundDie; R.devUnsearch(run);
    ok(!run.fs.searched, 'reroll: the corner is unsearched');
    ok(got === 'bone' ? !run.dice.some((d) => d.id === dieId) : !run.cards.includes(got) && run.pendingCard !== got, `reroll: the ${got === 'bone' ? 'Bone die' : 'card'} found is taken back`);
    ok(R.searchFloor(run, meta) !== null, 'reroll: the corner can be searched again'); done++; }
  ok(done > 0, 'reroll: checked a find'); }
// A bout decided midway: over, with the winner asked for
{ const run = fresh(), prep = R.newPrep(run, 'table', 0), { bout, ctx } = R.startTable(run, prep);
  R.decideBout(bout, ctx, { win: true }); ok(bout.over && bout.winner === 0, 'win it: the bout is over and yours');
  const b2 = R.startTable(fresh(7), R.newPrep(fresh(7), 'table', 0)).bout; R.decideBout(b2, null, { win: false }); ok(b2.over && b2.winner === 1, 'lose it: the bout is over and theirs'); }
// Free moves: no per-turn limit while on, the TIP again when off
{ const run = fresh(), s = R.startTable(run, R.newPrep(run, 'table', 0)).bout.sides[0];
  ok(B.capOf(s, 'trickery') === B.tipOf(s, 'trickery'), 'free moves off: the limit is the TIP');
  s.free = true; ok(B.capOf(s, 'ingenuity') === Infinity && B.capOf(s, 'proficiency') === Infinity, 'free moves: no limit on draws, rolls or bids'); }
if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, developer mode: free prices, restocks, the Book, the corner, bouts decided and free moves');
