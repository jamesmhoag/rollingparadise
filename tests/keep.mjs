// Restoring: what is tapped this turn waits out the next; Vigor and Tenacity bring back tricks and dice whatever the
// position holds, and what they have spare sends a shown trick back to the Book or a die in the roll to the Pouch.
import * as R from '../js/run.js'; import * as B from '../js/bout.js'; import * as D from '../js/data.js';
import { quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
const run = R.newRun('hustler', 'standard', 11); R.enterFloor(run, 1); run.purse = 3000;
const { bout } = R.startTable(run, R.newPrep(run, 'table', 0)), s = bout.sides[0];
for (const row of s.grid) for (const cell of row) cell.chips = [];
s.grid[0][0].chips = [{ id: 9e5, kind: 'std', value: 1 }]; // one Bet column held: one trick back
const t1 = s.book.shift(), t2 = s.book.shift();
s.tapped.tricks = [{ trick: t1, at: 1, turn: bout.turn }, { trick: t2, at: 0, turn: bout.turn - 1 }];
let P = B.restorePlan(bout, s);
ok(P.tricks.length === 1 && P.tricks[0] === t2.uid && P.waiting.tricks.includes(t1.uid), 'a trick tapped this turn waits: only the one tapped before comes back');
s.keep.vigor = 2; P = B.restorePlan(bout, s);
ok(P.nTricks === 3 && P.tricks.length === 1 && P.tricks[0] === t2.uid && P.spare.vigor === 2, 'Vigor brings back more whatever the Bet holds; what it has nothing to bring back is spare');
bout.turn++; P = B.restorePlan(bout, s);
ok(P.tricks.includes(t1.uid) && P.spare.vigor === 1, 'the next turn, the trick tapped before is ripe');
// spending spare Vigor and Tenacity
bout.phase = 'draw'; const t3 = s.book.shift(); s.run.push({ uid: 'shown1', trick: t3, dice: [], bid: [], bidValue: 0, state: 'shown', stack: [], drawn: bout.turn - 1 });
ok(!B.canShelve(bout, s, 'shown1') && B.shelve(bout, s, 'shown1') && s.book.includes(t3) && !s.run.length && B.restorePlan(bout, s).spare.vigor === 0, 'spare Vigor sends a shown trick back to the Book, and is spent');
ok(!!B.canShelve(bout, s, 'nope'), 'only a trick shown on the Run');
const d = s.pouch.shift(); s.tray.push({ ...d, value: 3, t: 1 }); s.keep.tenacity = 1;
ok(!B.canPocket(bout, s, d.id) && B.pocket(bout, s, d.id) && s.pouch.some((x) => x.id === d.id && x.value == null) && !s.tray.length, 'spare Tenacity sends a die left in the roll back to the Pouch, unrolled');
s.tapped.dice = [{ die: s.pouch.shift(), at: 0, turn: 0 }]; s.keep.tenacity = 1; s.spare = {}; s.tray.push({ ...s.pouch[0], value: 2, t: 1 });
ok(!!B.canPocket(bout, s, s.tray[0].id), 'with a die to bring back, Tenacity is not spare');
ok(D.STATS.vigor && D.STATS.tenacity, 'Vigor and Tenacity are stats gear and drinks can raise');
// ---------- a jacket's pocket money, wager modifier and reward chips ----------
{ D.JACKETS.test_coat = { name: 'Test Coat', mods: { vigor: 1, tenacity: 2 }, purse: 40, wager: 50, reward: { bid: 'block' }, price: 0, level: 0 };
  const r = R.newRun('hustler', 'test_coat', 3);
  ok(r.jacket === 'test_coat' && r.purse === 40 && r.pocketed.includes('test_coat') && R.pocketMoney(r) === 0 && r.purse === 40, 'money in the pocket: paid the first time the jacket is worn in a run, once');
  R.enterFloor(r, 1); const plain = { ...r, jacket: 'standard' };
  ok(R.wagerOf(r, 'table', 0) === Math.round(R.wagerOf(plain, 'table', 0) * 1.5), 'the wager modifier puts a percent on the table wager');
  r.purse = 3000; const { bout: b2 } = R.startTable(r, R.newPrep(r, 'table', 0)), me = b2.sides[0];
  ok(me.keep.vigor === 1 && me.keep.tenacity === 2, 'its Vigor and Tenacity come to the table');
  for (const row of me.grid.slice(0, me.dims.meterRows)) for (const cell of row) cell.chips = [];
  const nb = () => me.grid.flat().flatMap((c) => c.chips).filter((c) => c.kind === 'block').length, b0 = nb(); me.held = [{ phase: 'bid', unused: 1, turn: 1 }]; me.c.cunning = 2; b2.phase = 'resolve';
  for (const _ of B._test.deployHeld(b2, me, 'insurance')); // eslint-disable-line no-unused-vars
  const blocks = nb() - b0;
  ok(blocks === B.cOf(me, 'cunning') && blocks > 0, `its reward chip: a Block chip for each point of Cunning on an unused bid (${blocks})`); delete D.JACKETS.test_coat; }
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, keep: tapped this turn waits a turn, Vigor and Tenacity, spare ones send things back');
