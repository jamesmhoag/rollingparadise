// Trick trades, the Offer and the take (docs/DESIGN.md "Trick trades, the Offer and the take";
// the requirements: the project's trick-trades-and-take-requirements.md, TR / OF / TA).
import * as D from '../js/data.js';
import * as R from '../js/run.js';
import { shortGames, quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)
shortGames(); // (the floors' Books are dealt from short games: the trades are what is checked here)

const fails = []; const assert = (c, m) => { if (!c) fails.push(m); };
const q = (id) => D.qualityOf(D.TRICKS[id]);
const better = (T) => { const top = Math.max(...T.asks.map((a) => q(a.id))); return q(T.prize.id) > top || (q(T.prize.id) === top && (T.prize.foil || T.prize.rar !== 'basic')); };

// ---------- TR: the trades ----------
// (TS-12 every trade posted on four runs' four floors: each a trade the rules make, not a share of many)
for (let seed = 1; seed <= 4; seed++) for (const floor of [1, 2, 3, 4]) {
  const run = R.newRun(['hustler', 'rascal', 'technician'][seed % 3], 'standard', seed); R.enterFloor(run, floor);
  const T = R.tradesOf(run), tag = `seed ${seed} floor ${floor}`;
  assert(T.length >= 1 && T.length <= 3, `${tag}: 1 to 3 trades (${T.length})`);
  assert(new Set(T.map((x) => x.asks.length)).size === T.length, `${tag}: the trades differ in size`);
  for (const x of T) {
    assert(x.asks.length >= 2 && x.asks.length <= 4, `${tag}: a trade asks for 2 to 4 tricks`);
    assert(better(x), `${tag}: the prize is better than what goes in (${x.prize.id} for ${x.asks.map((a) => a.id)})`);
    assert(!x.asks.some((a) => a.id === x.prize.id), `${tag}: never a trick asked for`);
    const top = Math.max(...x.asks.map((a) => q(a.id)));
    assert(q(x.prize.id) - top <= (x.asks.length >= 4 ? 2 : 1), `${tag}: no two-step leap on a small trade`);
    assert(q(x.prize.id) <= Math.min(4, floor + (x.asks.length >= 4 ? 1 : 0)), `${tag}: within the floor's reach`);
    assert(x.fee === D.perFloor(D.SHOPS.trader.tradeFee, floor) * q(x.prize.id), `${tag}: the fee is the floor's × the prize's quality`);
    const srcs = new Set(x.asks.map((a) => a.src)); assert(srcs.size >= 2 || x.asks.every((a) => a.src !== 'book'), `${tag}: spread over the places (${[...srcs]})`);
  }
}
{ // the same run and floor post the same trades
  const a = R.newRun('rascal', 'standard', 7), b = R.newRun('rascal', 'standard', 7); R.enterFloor(a, 2); R.enterFloor(b, 2);
  assert(JSON.stringify(R.tradesOf(a).map((x) => [x.prize.id, x.asks])) === JSON.stringify(R.tradesOf(b).map((x) => [x.prize.id, x.asks])), 'trades come from the seed');
}
{ // doing a trade: the tricks and the fee go, the prize comes in Mint, once
  const run = R.newRun('technician', 'standard', 3); R.enterFloor(run, 2); run.purse = 5000;
  const T = R.tradesOf(run)[0]; assert(!R.tradeReady(run, T) || T.asks.every((a) => run.tricks.some((t) => t.id === a.id)), 'not ready without the tricks');
  for (const a of T.asks) if (!run.tricks.some((t) => t.id === a.id && !R.tradeHold(run, T).includes(t))) run.tricks.push({ uid: run.nextId++, id: a.id, wear: 40, rar: 'basic' });
  assert(R.tradeReady(run, T) && T.asks.every((_, i) => R.askState(run, T, i) === 'held'), 'every trick held: ready');
  const n = run.tricks.length, purse = run.purse, cost = R.tradeCost(run, T);
  assert(R.doTrade(run, T.key), 'the trade goes through');
  assert(run.tricks.length === n - T.asks.length + 1 && run.tricks.some((t) => t.id === T.prize.id && t.wear === D.WEAR.mint), 'the tricks go and the prize comes in Mint');
  assert(run.purse === purse - cost, 'the fee is paid'); assert(T.done && !R.doTrade(run, T.key), 'a trade is done once');
}
{ // a sealed pack the trades point into is the pack you open
  const run = R.newRun('hustler', 'standard', 12); R.enterFloor(run, 1); run.purse = 5000;
  const sealed = run.fs.packRolls[1][0].map((t) => t.id), got = R.buyPack(run, 1);
  assert(JSON.stringify(got.map((t) => t.id)) === JSON.stringify(sealed), 'the first pack of a set is the one sealed with the floor');
}
{ // a Roller's trick out of reach once their table closes
  for (let seed = 1; seed < 60; seed++) { const run = R.newRun('hustler', 'standard', seed); R.enterFloor(run, 1);
    const hit = R.tradesOf(run).flatMap((T) => T.asks.map((a, i) => ({ T, a, i }))).find(({ a }) => a.src === 'table' && a.k === 0 && !run.tricks.some((t) => t.id === a.id));
    if (!hit) continue; assert(R.askState(run, hit.T, hit.i) === 'table', 'at a table while it is open');
    run.fs.tables[0].beaten = true; assert(R.askState(run, hit.T, hit.i) === 'gone', 'out of reach once the table is played'); break; }
}

{ // the least valuable copy goes, whatever its condition; the prize is Mint; the marks show once the Trader is seen
  const run = R.newRun('technician', 'standard', 9); R.enterFloor(run, 2); const T = R.tradesOf(run)[0], id = T.asks[0].id;
  run.tricks.push({ uid: run.nextId++, id, wear: 95, rar: 'basic' }, { uid: run.nextId++, id, wear: 20, rar: 'basic' }, { uid: run.nextId++, id, wear: 10, rar: 'foil', foil: 1 });
  const got = R.tradeHold(run, T)[0], low = Math.min(...run.tricks.filter((t) => t.id === id).map((t) => R.trickValue(run, t)));
  assert(R.trickValue(run, got) === low, 'the trade takes the least valuable copy');
  for (const x of R.tradesOf(run)) assert(x.prize.wear === D.WEAR.mint && !x.prize.gem, 'a trade is for a Mint trick');
  assert(!R.wantedBy(run, id).length && !R.tradesFor(run, id).length, 'no marks before the Trader is seen');
  R.sawTrader(run); assert(R.wantedBy(run, id).includes(1) && R.tradesFor(run, id).length, 'marked once the Trader is seen');
  R.enterFloor(run, 3); assert(!R.traderSeen(run), 'a new floor: the Trader not yet seen');
}

// ---------- OF: the Offer ----------
{
  const run = R.newRun('rascal', 'standard', 21); R.enterFloor(run, 2); run.purse = 5000;
  const t = run.tricks.find((x) => q(x.id) === 1 && D.TRICKS[x.id].type), offers = R.offerFor(run, t.uid);
  assert(offers.length >= 1 && offers.length <= R.offerCount(run), 'as many laid out as the Cs allow (at least 1)');
  assert(JSON.stringify(offers) === JSON.stringify(R.offerFor(run, t.uid)), 'the same trick laid out again shows the same');
  for (const o of offers) { assert(D.TRICKS[o.trick.id].type === D.TRICKS[t.id].type, 'an offer is of the same type');
    assert(q(o.trick.id) === q(t.id) + 1 ? o.trick.rar === 'basic' : q(o.trick.id) === q(t.id) && o.trick.rar !== 'basic', 'one step better');
    assert(q(o.trick.id) <= 2, 'within the floor'); }
  run.jacket = 'sports'; assert(R.offerCount(run) === 2, 'Charisma + Cunning + Conviction set the count');
  const n = run.tricks.length, cost = R.offerCost(run, offers[0]), purse = run.purse;
  assert(R.takeOffer(run, t.uid, 0) && run.tricks.length === n && !run.tricks.some((x) => x.uid === t.uid) && run.purse === purse - cost, 'the Offer swaps the trick for the fee');
  assert(!R.offersLeft(run) && !R.takeOffer(run, run.tricks[0].uid, 0), 'once a floor');
}

// ---------- TA: the take ----------
assert(R.pocketsOf('standard') === 2 && R.pocketsOf(undefined) === 2, 'two pockets by default');
{ D.JACKETS.standard.pockets = 0; assert(R.pocketsOf('standard') === 0, 'a jacket can set no pockets'); delete D.JACKETS.standard.pockets; }
{ // a won bout: the take lays out their Pit chips, Book and dice, and claims up to the pockets
  const run = R.newRun('hustler', 'standard', 4); R.enterFloor(run, 1); run.purse = 500;
  const start = R.autoClear(run, R.newPrep(run, 'table', 0), { win: true });
  const res = R.settle(run, start.ctx, start.bout), L = res.take, opp = start.ctx.opp;
  assert(L && L.pockets === R.pocketsOf(opp.jacket), 'the take has the loser\'s pockets');
  assert(L.tricks.length === opp.tricks.length && L.dice.length === opp.dice.length, 'their whole Book and every die are laid out');
  const nT = run.tricks.length, nD = run.dice.length;
  R.claimTake(run, start.ctx, res, { tricks: [0, 1], dice: [0] });
  assert(run.tricks.length === nT + 2 && run.dice.length === nD, 'no more than the pockets are taken');
}
{ // a lost bout: the winner takes up to your pockets, and you keep a trick and a die
  const run = R.newRun('hustler', 'standard', 5); R.enterFloor(run, 1); run.purse = 500;
  const nT = run.tricks.length, nD = run.dice.length;
  const start = R.autoClear(run, R.newPrep(run, 'table', 0), { win: false }); const res = R.settle(run, start.ctx, start.bout);
  assert(res.taken.length === Math.min(2, nT + nD - 2) && run.tricks.length + run.dice.length === nT + nD - res.taken.length, 'the winner takes up to your pockets');
  assert(run.tricks.length >= 1 && run.dice.length >= 1, 'you keep a trick and a die');
}
{ // Pit chips: a plain one pays its ¢, a shop chip comes back to the rack
  const run = R.newRun('rascal', 'standard', 8); run.purse = 0; const res = { base: 0, winnings: 0, take: { pockets: 2, chips: [{ id: 1, value: 10 }, { id: 2, value: 1, resist: D.SHOP_IDS()[0] }], tricks: [], dice: [] } };
  R.claimTake(run, { opp: { name: 'x', worth: 0 }, committed: 0, wager: 0 }, res, { chips: [0, 1] });
  assert(run.purse === 10 && R.owned(run, D.SHOP_IDS()[0]) === 1, 'a plain chip pays its ¢, a shop chip goes to the rack');
}

// ---------- gift cards: each traded at its own shop for its gift ----------
for (const [shop, id] of [['trader', 'gift_trader'], ['dice', 'gift_dice'], ['diesmith', 'gift_diesmith'], ['lounge', 'gift_lounge'], ['exchange', 'gift_exchange']]) {
  const run = R.newRun('hustler', 'standard', 3); R.enterFloor(run, 2); run.coupons = []; const purse = run.purse;
  assert(R.addCoupon(run, id) && R.giftsAt(run, shop).includes(id) && !R.giftsAt(run, shop === 'trader' ? 'dice' : 'trader').length, `${id} rides in the fold, for its shop`);
  const n = run.tricks.length + run.dice.length, got = R.redeemGift(run, id);
  assert(got && !run.coupons.includes(id) && run.purse === purse, `${id} is traded for its gift, the cost covered`);
  if (got.trick) assert(got.trick.gem && got.trick.foil && run.tricks.length + run.dice.length === n + 1, 'the Trader gives a Gem Mint Foil');
  if (got.die) assert(run.dice.includes(got.die), 'a die goes in the pouch');
}
// ---------- a table's theme: its felt's chips laid with the House's tilts ----------
{ const B = await import('../js/bout.js');
  const run = R.newRun('hustler', 'standard', 3); R.enterFloor(run, 1); run.purse = 3000; const { bout } = R.startTable(run, R.newPrep(run, 'table', 0));
  bout.rules.felt = 'molten'; const me = bout.sides[0]; me.tilts = { hazard: true }; const keep = { ...D.TILTS.hazard }; Object.assign(D.TILTS.hazard, { base: 1, cap: 1, per: 0 }); bout.turn = 3;
  const burns = () => me.grid.flat().reduce((n, c) => n + c.chips.filter((x) => x.kind === 'burn').length, 0), n0 = burns();
  for (const st of B._test.houseTilts(bout, me)) void st;
  assert(burns() > n0, 'a Molten table lays Burning chips when the House plays a Challenge');
  Object.assign(D.TILTS.hazard, keep); }
if (fails.length) { console.log('FAIL ' + [...new Set(fails)].slice(0, 30).join('\nFAIL ')); process.exit(1); }
console.log('ok, trick trades, the Offer and the take');
