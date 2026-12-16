// Refills at the lounge: the drink in your hand poured full again, at its own price, from the same stock; only that
// drink, only once some is drunk, and not when the lounge is out of it.
import * as R from '../js/run.js'; import * as D from '../js/data.js';
import * as Draft from '../js/build/draft.js';
import { quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const run = R.newRun('hustler', 'standard', 5); R.enterFloor(run, 1); run.purse = 1e6; run.cards = [];
const d = run.fs.lounge.drinks[0];
ok(!R.refillable(run), 'no refill with nothing in your hand');
ok(R.buyDrink(run, d.id) && run.drink.id === d.id, 'a drink bought');
ok(!R.refillable(run), 'no refill of a full glass');
run.drink.sips = 1; const left = R.drinkLeft(run, d), purse = run.purse;
ok(R.refillable(run)?.id === d.id, 'a refill of the drink in your hand once some is drunk');
ok(d.refill === Math.round(D.refillOf(D.DRINKS.find((x) => x.id === d.id)) * (run.fs.lounge.happy ? 0.5 : 1) * D.perFloor(D.SHOPS.lounge.priceMult, 1, 1)), 'its price is its own (half the drink by default), as the lounge prices it');
ok(R.refillDrink(run) && run.drink.sips === run.drink.max && run.purse === purse - R.price(run, 'lounge', d.refill) && R.drinkLeft(run, d) === left - 1, 'a refill fills it, costs its price and takes from that drink\'s stock');
run.drink.sips = 0; while (R.drinkLeft(run, d) > 0) R.refillDrink(run) || (run.drink.sips = 0); run.drink.sips = 0;
ok(!R.refillDrink(run), 'no refill once the lounge is out of it');
run.drink = { ...run.drink, id: 'nonesuch', sips: 0 };
ok(!R.refillable(run), 'no refill of a drink the lounge does not pour');
Draft.setValue(D.subPath('DRINKS', '0') + '.refill', 123);
ok(D.refillOf(D.DRINKS[0]) === 123, 'a refill price can be set for each drink');
if (fails.length) { for (const f of fails) console.log('FAIL', f); process.exit(1); }
console.log('ok, refills: the drink in your hand, its own price, its own stock');
