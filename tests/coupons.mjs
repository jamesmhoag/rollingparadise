// Coupons and memberships, and the Dice Shop's shelf.
//   Coupons replace discount cards: each is exchanged at its shop for one item (free), then spent. They ride in the
//   wallet's ticket fold (as many as it holds tickets), never a card slot. A shop's discount comes with its membership.
//   The Dice Shop stocks the same shelf on every floor: a d4, d6 and d8 in Plastic, Glass and Metal (10 each); one complex
//   die (d10, d12 or d20) in a random material (5); two dice of one other material in two different primaries (3 each);
//   one die in a mixed material (3).
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import { memStore, quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
// (entering a floor stages its Sports Book, which is slow: one run a floor, its shelf and corner rolled again as needed)
const FLOORED = {};
const fresh = (seed = 1, floor = 1) => { if (!FLOORED[floor]) { FLOORED[floor] = R.newRun('hustler', 'standard', 1); R.enterFloor(FLOORED[floor], floor); }
  const base = FLOORED[floor], run = R.newRun('hustler', 'standard', seed); run.floor = base.floor; run.phase = base.phase; run.fs = JSON.parse(JSON.stringify({ ...base.fs, dice: null, searched: false, found: null }));
  run.purse = 1e6; return run; };

// ---------- discounts are gone; memberships carry them ----------
ok(!Object.values(D.CARDS).some((c) => c?.kind === 'discount'), 'there are no discount cards');
for (const shop of D.CARD_SHOPS) ok(Object.values(D.CARDS).some((c) => c?.kind === 'membership' && c.shop === shop && c.pct > 0), `the ${shop} has a membership with a discount`);
{ const run = fresh(); run.cards = []; run.coupons = [];
  const p0 = R.chipCost(run, 'burn'); run.cards.push('membership_exchange');
  ok(R.chipCost(run, 'burn') === Math.max(1, Math.round(p0 * (1 - D.CARDS.membership_exchange.pct / 100))), 'a membership takes its discount off its shop');
  ok(R.offAt(run, 'lounge') === 0, 'and only off its own shop'); }
{ // an old save: its discount cards are gone, and it gets a ticket fold for coupons
  globalThis.localStorage = memStore();
  const run = fresh(); run.cards = ['discount_trader', 'membership']; delete run.coupons; R.saveRun(run); const back = R.loadRun();
  ok(back && !back.cards.includes('discount_trader') && back.cards.includes('membership') && Array.isArray(back.coupons), 'an old save loses its discount cards and gets a fold for coupons');
  delete globalThis.localStorage; }

// ---------- coupons ----------
ok(Object.values(D.CARDS).filter((c) => c?.kind === 'coupon').every((c) => D.CARD_SHOPS.includes(c.shop) && c.item), 'every coupon names a shop and an item');
ok(D.STARTER_COUPONS.length > 0 && !D.STARTER_CARDS.some((id) => D.CARDS[id].kind === 'coupon'), 'starter coupons are dealt into the fold, not the card slots');
{ const run = fresh(7);
  ok(R.couponsOf(run).length === Math.min(2, D.STARTER_COUPONS.length), 'a run starts with two coupons in the fold');
  ok(!run.cards.some((id) => D.CARDS[id]?.kind === 'coupon'), 'coupons take no card slot');
  // a coupon for a drink: that drink is free, and the coupon is spent
  run.coupons = ['coupon_lounge'];
  const drink = D.DRINKS.find((x) => x.id === D.CARDS.coupon_lounge.item);
  ok(R.price(run, 'lounge', drink.cost, drink.id) === 0 && R.freeBy(run, 'lounge', drink.id) === 'coupon', 'a coupon makes its item free');
  ok(R.price(run, 'lounge', 500, 'water') > 0, 'but nothing else');
  // a coupon for a die size at the Dice Shop
  run.coupons = ['coupon_dice']; const it = R.diceShop(run).find((x) => x.die.type === D.CARDS.coupon_dice.item);
  if (it) { const purse = run.purse, n = run.dice.length; ok(R.dieCost(run, it) === 0, 'a Dice Shop coupon prices its die at nothing');
    ok(R.buyShopDie(run, it.key) && run.dice.length === n + 1 && run.purse === purse && !R.couponsOf(run).length, 'exchanging it gives the die, costs nothing and spends the coupon');
    ok(R.dieCost(run, it) > 0, 'the next one is paid for'); }
  // a foil pack coupon at the Trader
  run.coupons = ['coupon_trader']; const q = +String(D.CARDS.coupon_trader.item).split(':')[1];
  ok(R.packCost(run, q) === 0, 'a pack coupon makes that pack free');
  // the fold: as many coupons as tickets
  run.coupons = []; const cap = R.couponCap(run); for (let i = 0; i < cap + 2; i++) R.addCoupon(run, 'coupon_dice');
  ok(R.couponsOf(run).length === cap && cap === R.ticketCap(run), 'the ticket fold holds as many coupons as tickets');
  ok(!R.addCoupon(run, 'membership'), 'only coupons go in the fold');
  ok(R.dropCoupon(run, 'coupon_dice') && R.couponsOf(run).length === cap - 1, 'a coupon can be thrown away'); }
{ // the Dodgy Corner finds coupons only with room in the fold
  let found = 0; for (let s = 1; s < 400 && !found; s++) { const run = fresh(s); run.coupons = []; const id = R.searchFloor(run, { lost: [] }); if (D.CARDS[id]?.kind === 'coupon') { found++; ok(R.couponsOf(run).includes(id) && !run.cards.includes(id), 'a coupon found goes into the fold'); } }
  ok(found, 'coupons turn up in the Dodgy Corner');
  for (let s = 1; s < 200; s++) { const run = fresh(s); run.coupons = []; while (R.addCoupon(run, 'coupon_dice')); const id = R.searchFloor(run, { lost: [] }); if (D.CARDS[id]?.kind === 'coupon') { fails.push('a coupon was found with the fold full'); break; } } }

// ---------- the Dice Shop's shelf ----------
const Z = D.SHOPS.dice;
for (let seed = 1; seed <= 40; seed++) for (const floor of [1, 2, 3, 4]) {
  const run = fresh(seed, floor), shop = R.diceShop(run), at = `(floor ${floor}, seed ${seed})`;
  const basic = shop.filter((x) => Z.basic.types.includes(x.die.type) && D.BASIC_MATS.includes(x.die.mat) && !x.die.dyes && x.left === Z.basic.stock[floor - 1]);
  ok(basic.length === 3 && new Set(basic.map((x) => x.die.type)).size === 3 && new Set(basic.map((x) => x.die.mat)).size === 3, `a d4, d6 and d8, one in each basic material ${at}`);
  ok(basic.every((x) => x.left === 10), `10 of each basic die ${at}`);
  const complex = shop.filter((x) => Z.complex.types.includes(x.die.type) && D.BASIC_MATS.includes(x.die.mat));
  ok(complex.length === 1 && complex[0].left === 5, `one complex die, 5 in stock ${at}`);
  ok(complex.every((x) => (D.DICE_SHOP.from[x.die.type] || 1) <= floor), `the complex die is a size the floor sells ${at}`);
  const dyed = shop.filter((x) => x.die.dyes?.length);
  ok(dyed.length === 2 && dyed.every((x) => x.left === 3), `two coloured dice, 3 of each ${at}`);
  ok(new Set(dyed.map((x) => x.die.mat)).size === 1 && dyed[0].die.mat !== complex[0]?.die.mat, `the coloured dice share a material that is not the complex die's ${at}`);
  ok(dyed.every((x) => D.PRIMARY_DYES.includes(x.die.dyes[0])) && dyed[0].die.dyes[0] !== dyed[1].die.dyes[0], `in two different primary colours ${at}`);
  ok(new Set(dyed.map((x) => x.die.type)).size === 1 && dyed.every((x) => x.die.faces?.length === D.DICE[x.die.type].faces), `the coloured dice are one size, their faces dyed ${at}`);
  const mixed = shop.filter((x) => ['swirling', 'glimmering', 'sparkling'].includes(x.die.mat));
  ok(mixed.length === 1 && mixed[0].left === 3, `one mixed die, 3 in stock ${at}`);
  ok(shop.length === 7, `seven dice listed ${at}`);
}
{ // floors differ: the complex die is a d10 on floor 1; d12 and d20 open later; prices rise
  const sizes = (f) => new Set(Array.from({ length: 60 }, (_, s) => R.diceShop(fresh(s + 1, f)).find((x) => Z.complex.types.includes(x.die.type) && D.BASIC_MATS.includes(x.die.mat))?.die.type));
  ok([...sizes(1)].join() === 'd10', 'floor 1 sells only a d10 as its complex die');
  ok(sizes(3).has('d20'), 'a d20 can be the complex die from floor 3');
  const p = (f) => R.diceShop(fresh(1, f)).find((x) => x.die.type === 'd4').cost;
  ok(p(4) > p(1), 'dice cost more on higher floors');
}
{ // a coloured die bought keeps its dye
  const run = fresh(3), it = R.diceShop(run).find((x) => x.die.dyes?.length); const got = R.buyShopDie(run, it.key);
  ok(got && got.die.dyes?.[0] === it.die.dyes[0] && got.die.faces.map((f) => f.v).join() === it.die.faces.map((f) => f.v).join(), 'a coloured die keeps its dye and faces');
  ok(got.die.dyes !== it.die.dyes, 'as its own copy'); }

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].slice(0, 30).join('\nFAIL ')); process.exit(1); }
console.log('ok, coupons in the ticket fold, memberships carry the discounts, the Dice Shop shelf on every floor');
