// Athlete cards (docs/ATHLETE-CARDS.md): a set a season, seven collections of the top nine of each sport, kept once
// made; packs from the Book put cards straight into the collection.
import * as R from '../js/run.js';
import * as AC from '../js/athletes.js';
import * as D from '../js/data.js';
import { quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)

const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
AC.resetCollection();
const set = R.athleteSet();
ok(set.collections.length === 7 && set.collections.map((c) => c.sport).join() === AC.SPORTS.join(), 'seven collections, one a sport');
ok(set.collections.every((c) => c.cards.length === AC.PER), 'each the top nine');
ok(new Set(AC.cardsOf(set).map((c) => c.id)).size === 7 * AC.PER, 'every card its own id');
for (const c of set.collections) if (['globall', 'kickball', 'dribblehoops', 'gridiron'].includes(c.sport)) {
  const per = {}; for (const x of c.cards) per[x.team] = (per[x.team] || 0) + 1; ok(Math.max(...Object.values(per)) <= 2, `${c.sport}: at most two from a side`); }
ok(R.athleteSet() === set || JSON.stringify(R.athleteSet()) === JSON.stringify(set), 'a set, once made, is kept');
const run = R.newRun('hustler', 'standard', 5); R.enterFloor(run, 2); run.purse = 1000;
const cost = R.athletePackPrice(run), got = R.buyAthletePack(run);
ok(got && got.length === D.TUNING.athletes.perPack && run.purse === 1000 - cost, 'a pack: its cards, its price');
ok(got.every((c) => AC.owned(c.id) >= 1), 'the cards go into the collection');
const p = AC.progress(set, got[0].sport); ok(p.got >= 1 && p.of === AC.PER, 'progress counts what you have');
run.purse = 0; ok(R.buyAthletePack(run) === null, 'no purse, no pack');
ok(R.athleteBack(got[0]).length >= 2, 'a card has a back');
// the chase cards: the top three of a collection come a third as often
const tally = { top: 0, rest: 0 }; AC.resetCollection(); const s2 = R.athleteSet();
for (let k = 0; k < 200; k++) for (const c of AC.openPack(s2, 1000 + k, 5)) tally[c.rank <= 3 ? 'top' : 'rest']++;
ok(tally.top / (tally.top + tally.rest) < 0.25, `the top three are rarer (${tally.top} of ${tally.top + tally.rest})`);
AC.resetCollection();
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, athlete cards');
