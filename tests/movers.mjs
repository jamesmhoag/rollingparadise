// Movers: a chip slipped into a stack at a depth carries itself and everything on it. Drag (Expense, the Hog's),
// Avoid (Insurance, the Fox's) and Advance (Investment, the Owl's), the physical slide (push what is in the way, fall
// onto what is lower), the sunk Pit and the forever hole, chips that last until resolved, Debt in the Pit.
import * as R from '../js/run.js'; import * as B from '../js/bout.js'; import * as D from '../js/data.js';
import { quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); };
const drain = (g) => { const out = []; for (const st of g) out.push(st); return out; };
const table = (cls = 'hustler', seed = 11) => { const run = R.newRun(cls, 'standard', seed); R.enterFloor(run, 1); run.purse = 3000; const { bout } = R.startTable(run, R.newPrep(run, 'table', 0)); return { bout, me: bout.sides[0], opp: bout.sides[1] }; };
const std = (b, v, by) => ({ id: b.nextId++, kind: 'std', value: v, ...(by != null ? { own: by } : {}) });
const clear = (s) => { for (const row of s.grid) for (const cell of row) cell.chips = []; };
const vals = (cell) => cell.chips.map((c) => (c.kind === 'std' ? c.value : c.kind === 'made' ? c.model[0].toUpperCase() : c.kind[0])).join('');
const entry = (id, dice, target) => ({ uid: 700 + dice.length, trick: { id }, dice: dice.map((v) => ({ value: v, type: D.TRICKS[id].die })), bid: [], bidValue: 0, paid: [], lingerLeft: 0, state: 'play', target, stack: [] });
// play a trick and then its chip's work in its phase (both sides' made chips, as the House does)
function play(T, id, dice, target, phase = D.TRICKS[id].type) { const { bout, me } = T, e = entry(id, dice, target); me.run.push(e); me.fz = { ...me.mods }; const st = drain(B._test.play(bout, me, e)); me.run.splice(me.run.indexOf(e), 1);
  for (const s of bout.sides) st.push(...drain(B._test.madeWork(bout, s, phase, true))); return st; }
const turnAgain = (T, phase) => { const st = []; for (const s of T.bout.sides) st.push(...drain(B._test.madeWork(T.bout, s, phase, false))); return st; };

ok(['owl', 'fox', 'hog'].every((r) => D.ROLLERS[r].tricks.length === 6) && D.ROLLERS.hog.tricks.includes('drag') && D.ROLLERS.fox.tricks.includes('avoid') && D.ROLLERS.owl.tricks.includes('advance'), 'each Roller starts with its mover as a sixth trick');
ok(D.TRICKS.fallback?.name === 'Fall Back' && D.TRICKS.advance.type === 'investment' && D.TRICKS.drag.type === 'expense' && D.TRICKS.avoid.type === 'insurance', 'the workbook\'s Advance is Fall Back now; Advance is the Owl\'s Investment');
ok(['drag', 'avoid', 'advance'].every((id) => D.MADE_CHIPS[id].lasts === 'done' && D.MADE_CHIPS[id].actions[0].carry === 'above' && D.MADE_CHIPS[id].value === 0), 'the movers are made chips: no value, carrying themselves and what is on them, lasting until resolved');

// ---------- depth: up to the roll, never between chips stuck together, under your own chips only ----------
{ const T = table(), { bout, me, opp } = T; clear(me); clear(opp);
  opp.grid[1][0].chips = [std(bout, 1), std(bout, 2), std(bout, 3)];
  const e = entry('drag', [2], { side: 1, r: 1, c: 0 });
  ok(B.depthsAt(bout, me, e, opp, 1, 0, 2).join() === '0,1,2', 'Drag rolled 2: it may go in with up to 2 chips over it');
  ok(B.depthsAt(bout, me, e, opp, 1, 0, 8).join() === '0,1,2,3', 'never deeper than the stack');
  opp.grid[1][0].chips[1].frozen = true; opp.grid[1][0].chips[2].frozen = true;
  ok(B.depthsAt(bout, me, e, opp, 1, 0, 8).join() === '0,2,3', 'not between chips frozen together');
  me.grid[1][1].chips = [std(bout, 1), std(bout, 2), std(bout, 3, 1)]; const a = entry('avoid', [6], { side: 0, r: 1, c: 1 });
  ok(B.depthsAt(bout, me, a, me, 1, 1, 6).length === 0, 'Avoid: never over or under your opponent\'s chip on top');
  me.grid[1][1].chips = [std(bout, 1, 1), std(bout, 2), std(bout, 3)];
  ok(B.depthsAt(bout, me, a, me, 1, 1, 6).join() === '0,1,2', 'Avoid: only as deep as your own chips on top go');
  opp.grid[2][2].chips = [std(bout, 5, 0), std(bout, 6, 0)];
  ok(B.validTargets(bout, me, a).some((x) => x.side === 1 && x.r === 2 && x.c === 2) && B.depthsAt(bout, me, a, opp, 2, 2, 6).join() === '0,1,2', 'your chips on top of their stack: you may slip in under them (and take them back)');
  ok(B.setTarget({ ...bout, phase: 'aim' }, me, a, { side: 1, r: 2, c: 2, depth: 9 }) && a.target.depth === 2, 'an aim keeps its depth, the nearest that fits');
}
// ---------- Drag: slides what it carries toward the Pit, falling onto what is lower (their stacks are 3 high: a full one cannot be aimed at) ----------
{ const T = table('technician'), { bout, me, opp } = T; clear(me); clear(opp);
  opp.grid[1][0].chips = [std(bout, 1), std(bout, 3)]; opp.grid[0][0].chips = [std(bout, 5)];
  const L = B.landing(bout, me, entry('drag', [1], null), { side: 1, r: 1, c: 0, depth: 1 });
  ok(L[0]?.lvl === 1 && L[0].depth === 1, 'the preview shows the chip going in under the top chip');
  play(T, 'drag', [1], { side: 1, r: 1, c: 0, depth: 1 });
  ok(vals(opp.grid[1][0]) === '1' && vals(opp.grid[0][0]) === '53', 'Drag (1): under the 3, it slides the 3 a space and falls onto the lower stack; the mover is gone once resolved');
  // pushing what stands in the way at its height
  clear(opp); opp.grid[1][1].chips = [std(bout, 1), std(bout, 3)]; opp.grid[0][1].chips = [std(bout, 7), std(bout, 9)]; const paid = bout.stage.paid[1];
  play(T, 'drag', [1], { side: 1, r: 1, c: 1, depth: 1 });
  ok(vals(opp.grid[0][1]) === '73' && bout.stage.paid[1] === paid + 9 && B.pitOf(bout, 1).some((x) => x.value === 9), 'a chip standing in its way is pushed on ahead, off the front and into their Pit as a fee');
  // the bonus: one each side, at the same depth or the nearest that fits, or not at all
  clear(opp); opp.grid[2][1].chips = [std(bout, 1), std(bout, 1)]; opp.grid[2][2].chips = [std(bout, 2), std(bout, 2)]; opp.grid[2][3].chips = [std(bout, 3)];
  const L3 = B.landing(bout, me, entry('drag', [2], null), { side: 1, r: 2, c: 2, depth: 2 }), at = (c) => L3.find((x) => x.c === c);
  ok(D.TRICKS.drag.bonus.cond === 'under:3' && at(2)?.depth === 2 && at(1)?.depth === 2 && at(3)?.depth === 1, 'Drag\'s Bonus (3 or under): a chip each side too, at the same depth or the nearest that fits');
  clear(opp); opp.grid[2][2].chips = [std(bout, 2), std(bout, 2)];
  const L4 = B.landing(bout, me, entry('drag', [2], null), { side: 1, r: 2, c: 2, depth: 1 });
  ok(L4.filter((x) => x.nofit).length === 2 && L4.find((x) => x.c === 2)?.ch, 'an empty space beside it takes no chip, and the preview says so');
}
// ---------- blocked: it waits, and tries again next turn ----------
{ const T = table(), { bout, me, opp } = T; clear(me); clear(opp);
  me.grid[2][2].chips = [std(bout, 1), std(bout, 2)]; for (const c of [1, 3]) me.grid[2][c].chips = Array.from({ length: me.dims.stackMax }, () => std(bout, 1));
  const st = play(T, 'avoid', [1], { side: 0, r: 2, c: 2, depth: 1 }); const mover = me.grid[2][2].chips.find((c) => c.model === 'avoid');
  ok(mover && st.some((x) => /waits/.test(x.text)) && vals(me.grid[2][2]) === '1A2', 'Avoid with no room either side: it stays, and the feed says it waits');
  me.grid[2][3].chips = [std(bout, 4)]; turnAgain(T, 'insurance');
  ok(vals(me.grid[2][3]) === '42' && vals(me.grid[2][2]) === '1' && !me.grid[2][2].chips.some((c) => c.model === 'avoid'), 'next turn, with the way clear, it hops and is gone');
}
// ---------- Avoid: hops to the lower side; its Bonus reaches further ----------
{ const T = table('rascal'), { bout, me, opp } = T; clear(me); clear(opp);
  me.grid[2][2].chips = [std(bout, 1), std(bout, 2)]; me.grid[2][1].chips = [std(bout, 5)];
  play(T, 'avoid', [6], { side: 0, r: 2, c: 2, depth: 1 });
  ok(vals(me.grid[2][3]) === '2' && vals(me.grid[2][2]) === '1' && vals(me.grid[2][1]) === '5', 'Avoid: the chips over it hop to the lower side beside it (here an empty space), pushing nothing');
  clear(me); me.grid[2][2].chips = [std(bout, 1), std(bout, 2)]; for (const c of [1, 3]) me.grid[2][c].chips = Array.from({ length: me.dims.stackMax }, () => std(bout, 1)); me.grid[2][4].chips = [];
  play(T, 'avoid', [2], { side: 0, r: 2, c: 2, depth: 1 });
  ok(D.TRICKS.avoid.bonus.k === 'further' && vals(me.grid[2][0]) === '2' && vals(me.grid[2][2]) === '1', 'Avoid\'s Bonus (2 or under): it looks further, over the full stacks, as many more spaces as the roll');
}
// ---------- Advance: your load goes forward a space a point; the front is your own Pit ----------
{ const T = table(), { bout, me, opp } = T; clear(me); clear(opp);
  me.grid[2][0].chips = [std(bout, 1), std(bout, 2)]; me.grid[1][0].chips = [std(bout, 4)];
  const fc = B.forecastMove(bout, me, entry('advance', [3], null), { side: 0, r: 2, c: 0, depth: 1 });
  ok(fc && fc.lost.mine === 2 && fc.moves.some((m) => m.to.pit), 'the forecast shows your own chip going into your Pit before you commit');
  play(T, 'advance', [3], { side: 0, r: 2, c: 0, depth: 1 });
  ok(vals(me.grid[2][0]) === '1' && vals(me.grid[1][0]) === '4' && B.pitOf(bout, 0).some((x) => x.value === 2), 'Advance (3): the 2 rides forward, falls on the 4... and on off the front into your Pit');
}
// ---------- the Pit: sunk, its stacks as tall as its Balance and yours, in the way when they stand out of it ----------
{ const T = table(), { bout, me } = T; clear(me); const P = B.pitDims(bout, 0);
  ok(P.floor === D.TUNING.pit.balance && P.stackMax === P.floor + me.dims.stackMax - D.BASE_DIMS.stackMax, 'a side\'s Pit stacks hold the Pit\'s Balance plus that Roller\'s');
  for (let k = 0; k < P.stackMax; k++) { bout.stage.paid[0] += 1; bout.pit[0].push({ id: bout.nextId++, kind: 'std', value: 1, from: 'fee', turn: 1, col: P.cols - 1, row: 0 }); }
  me.grid[0][0].chips = [std(bout, 9)]; const before = B.pitStack(bout, 0, P.cols - 1, 0).length;
  const res = B.slide(bout, me, 0, 0, -1, 0);
  const back = B.pitStack(bout, 0, P.cols - 1, 0), next = B.pitStack(bout, 0, P.cols - 2, 0);
  ok(res && back.length === P.floor + 1 && back[back.length - 1].value === 9 && next.length === before - P.floor, 'a stack standing out of the Pit is in the way: what stands above the felt is pushed on toward the middle, and the chip pushed in falls onto what is left');
  ok(me.grid[0][0].chips.length === 0, 'nothing comes back out onto the table');
}
{ const T = table(), { bout, me } = T; clear(me); const P = B.pitDims(bout, 0);
  for (let col = 0; col < P.cols; col++) for (let k = 0; k < P.floor; k++) { bout.stage.paid[0] += 1; bout.pit[0].push({ id: bout.nextId++, kind: 'std', value: 1, from: 'fee', turn: 1, col, row: 1 }); }
  for (let col = 0; col < P.cols; col++) for (let k = 0; k < P.stackMax - P.floor; k++) { bout.stage.paid[0] += 1; bout.pit[0].push({ id: bout.nextId++, kind: 'std', value: 1, from: 'fee', turn: 1, col, row: 1 }); }
  me.grid[0][1].chips = [std(bout, 7)]; const gone = B.goneOf(bout, 0).length, paid = bout.stage.paid[0];
  ok(B.slide(bout, me, 0, 1, -1, 0) && B.goneOf(bout, 0).length > gone && bout.stage.paid[0] <= paid + 7, 'full stacks the whole way: what is pushed goes down the middle, gone for good and out of the Stage total');
}
// ---------- Debt pushed into the Pit settles there, and what pays is laid back on top ----------
{ const T = table(), { bout } = T, P = B.pitDims(bout, 0); bout.stage.paid[0] = 7;
  bout.pit[0].push({ id: 1e7, kind: 'std', value: 5, from: 'fee', turn: 1, col: 0, row: 3 }, { id: 1e7 + 1, kind: 'std', value: 2, from: 'fee', turn: 1, col: 0, row: 3 }, { id: 1e7 + 2, kind: 'debt', value: 3, by: 1, from: 'push', turn: 1, col: 0, row: 3 });
  drain(B._test.settleAll(bout, 'expense'));
  const debt = B.pitOf(bout, 0).find((x) => x.id === 1e7 + 2), two = B.pitOf(bout, 0).find((x) => x.id === 1e7 + 1);
  ok(debt?.value === 1 && two && B.pitStack(bout, 0, two.col, two.row).slice(-1)[0] === two && bout.stage.paid[0] === 7, 'the 2 under it pays (whole), and is laid back on top of the Pit; the 5 is too big; the Stage total is unchanged');
  void P;
}
// ---------- holding every stack a Roller has wins the table ----------
{ const T = table(), { bout, me, opp } = T; clear(me); clear(opp);
  me.grid[2][1].chips = [std(bout, 5), std(bout, 1, 1)]; me.grid[3][2].chips = [std(bout, 2), { id: bout.nextId++, kind: 'debt', value: 3, own: 1 }]; me.grid[0][0].chips = [std(bout, 1), { id: bout.nextId++, kind: 'made', model: 'drag', value: 0 }]; opp.grid[1][1].chips = [std(bout, 9)];
  ok(B.controlOf(me, me.grid[2][1]) === 1 && B.controlOf(me, me.grid[3][2]) === 1 && B.controlOf(me, me.grid[0][0]) === 0 && !B.overrun(me), 'a stack is held by whoever\'s trick laid its top chip, Debt too; a chip no trick laid holds nothing');
  me.grid[0][0].chips = [];
  ok(B.overrun(me) && !B.overrun(opp), 'every stack you have held by your opponent: overrun');
  bout.phase = 'resolve'; drain(B.resolve(bout));
  ok(bout.over && bout.winner === 1 && bout.overrun, 'the table is theirs at the end of the turn, whatever the Worth');
}
// A mover carries as many chips as its effect value (MV-5), its own kind riding free as one (MV-6), nothing out of an
// anchored stack (MV-2), and the Anchor never (MV-1)
D.MADE_CHIPS.testmover = { name: 'Test mover', move: 'retreating', value: 0, actions: [], triggers: [] };
{
  const { bout, me } = table(); const cell = me.grid[0][0], to = me.grid[1][0]; to.chips = []; delete to.hole; delete to.link;
  const mv = { id: 7.1e6, kind: 'made', model: 'testmover', power: 2, value: 0 }, std = (k) => ({ id: 7.2e6 + k, kind: 'std', value: 1 });
  cell.chips = [std(0), mv, std(1), std(2), std(3)];
  ok(B._test.carryMove(bout, me, { r: 0, c: 0, cell }, mv, 1, 0), 'the mover moves');
  ok(to.chips.length === 3 && to.chips[0] === mv && cell.chips.length === 2, `it carries its effect value, 2 chips (${to.chips.length - 1} carried, ${cell.chips.length} left)`);
  const mv2 = { id: 7.3e6, kind: 'made', model: 'testmover', power: 1, value: 0 }, mv3 = { id: 7.4e6, kind: 'made', model: 'testmover', power: 1, value: 0 };
  cell.chips = [std(4), mv2, mv3, std(5)]; to.chips = [];
  ok(B._test.carryMove(bout, me, { r: 0, c: 0, cell }, mv2, 1, 0) && to.chips.includes(mv3) && to.chips.some((y) => y.id === 7.2e6 + 5), 'its own kind rides as one and does not count against what it carries');
  cell.chips = [{ id: 7.5e6, kind: 'std', value: 1, resist: 'anchor' }, mv, std(6)]; to.chips = [];
  ok(B._test.carryMove(bout, me, { r: 0, c: 0, cell }, mv, 1, 0) && to.chips.length === 1 && cell.chips.length === 2, 'out of an anchored stack it moves alone');
  // ST-1: what it carries onto a full stack slides off to the nearest space that takes it, else falls in the Pit
  for (const row of me.grid) for (const x of row) { x.chips = []; delete x.hole; delete x.link; delete x.anchor; delete x.roost; }
  const full = () => Array.from({ length: me.dims.stackMax - 1 }, (_, k) => std(100 + k));
  cell.chips = [mv, std(20), std(21)]; to.chips = full();
  ok(B._test.carryMove(bout, me, { r: 0, c: 0, cell }, mv, 1, 0) && to.chips.includes(mv) && !to.chips.some((y) => y.id === 7.2e6 + 20 || y.id === 7.2e6 + 21), 'the mover takes the last room; what it carries cannot sit there');
  const slid = [20, 21].map((k) => me.grid.flat().find((x) => x.chips.some((y) => y.id === 7.2e6 + k)));
  ok(slid.every((x) => x && x !== to && Math.abs(me.grid.findIndex((row) => row.includes(x)) - 1) <= 1 && Math.abs(me.grid.find((row) => row.includes(x)).indexOf(x)) <= 1), 'each slides off to the nearest space that takes it');
  for (const row of me.grid) for (const x of row) x.chips = full().map((y, k) => ({ ...y, id: y.id + 1000 * (row.indexOf(x) + 10 * me.grid.indexOf(row)) + k }));
  for (const row of me.grid) for (const x of row) x.chips.push(std(9000 + me.grid.indexOf(row) * 10 + row.indexOf(x)));
  cell.chips = [mv, std(30)]; to.chips = full(); const pit0 = (bout.pit?.[me.idx] || []).length, paid0 = bout.stage.paid[me.idx];
  ok(B._test.carryMove(bout, me, { r: 0, c: 0, cell }, mv, 1, 0), 'the mover moves into the last room');
  ok(!me.grid.flat().some((x) => x.chips.some((y) => y.id === 7.2e6 + 30)) && bout.pit[me.idx].length === pit0 + 1 && bout.stage.paid[me.idx] === paid0 + 1, 'with nowhere to go, what it carried falls in the Pit (a 1¢ chip, as a fee)');
  // MV-7: two of the same kind that pick their way at random separate when they pick different ways
  D.MADE_CHIPS.testjumper = { name: 'Test jumper', move: 'jumping', value: 0, actions: [], triggers: [] };
  for (const row of me.grid) for (const x of row) { x.chips = []; delete x.hole; delete x.link; delete x.anchor; delete x.roost; }
  const j = (k) => ({ id: 7.6e6 + k, kind: 'made', model: 'testjumper', power: 1, value: 0 }), pick0 = bout.rng.pick;
  const go = (roll) => { const a = j(1), z = j(2), top = std(40); cell.chips = [a, z, top]; to.chips = []; bout.rng.pick = () => roll;
    B._test.carryMove(bout, me, { r: 0, c: 0, cell }, a, 1, 0); bout.rng.pick = pick0; return { z, top }; };
  let r1 = go([1, 0]); ok(to.chips.includes(r1.z) && to.chips.includes(r1.top), 'the same way: they go together, with what lies on them');
  r1 = go([0, 1]); ok(cell.chips.includes(r1.z) && cell.chips.includes(r1.top) && !to.chips.includes(r1.z), 'different ways: they separate, the top one keeping what lies on it');
  delete D.MADE_CHIPS.testjumper;
  delete D.MADE_CHIPS.testmover;
}
{ // MV-4: the Heli lifts its stack, the Anchor holds it down
  const cell = { chips: [{ id: 1, kind: 'std', value: 1 }, { id: 2, kind: 'std', value: 1, shop: 'heli', resist: 'heli' }] };
  ok(B.lifted(cell), 'a Heli-Chipter lifts its stack');
  cell.chips.unshift({ id: 3, kind: 'std', value: 1, shop: 'anchor', resist: 'anchor' });
  ok(!B.lifted(cell), 'an anchored stack does not fly');
}
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, movers: depths, Drag, Avoid, Advance, pushing and falling, the sunk Pit, Debt in the Pit');
