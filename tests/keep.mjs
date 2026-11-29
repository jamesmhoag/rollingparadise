// Restoring: what is tapped this turn waits out the next; Vigor and Tenacity bring back tricks and dice whatever the
// position holds, and what they have spare sends a shown trick back to the Book or a die in the roll to the Pouch.
import * as R from '../js/run.js'; import * as B from '../js/bout.js'; import * as D from '../js/data.js';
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
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, keep: tapped this turn waits a turn, Vigor and Tenacity, spare ones send things back');
