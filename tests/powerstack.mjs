// Power in a stack: a Power chip's effect value is 1, lent to every chip of another kind in its stack (one more of
// whatever it does, one better against checks), up to the Roller's stack height; Power chips don't lift each other,
// hits are not effect value, and Power no longer adds to roll effects.
import * as R from '../js/run.js'; import * as B from '../js/bout.js'; import * as D from '../js/data.js';
import { quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exit(1); } };
const drain = (g) => { const out = []; for (const st of g) out.push(st); return out; };
function table(seed = 3, cls = 'hustler') {
  const run = R.newRun(cls, 'standard', seed); R.enterFloor(run, 2); run.purse = 3000;
  const { bout } = R.startTable(run, R.newPrep(run, 'table', 0)); return { run, bout, me: bout.sides[0], opp: bout.sides[1] };
}
let id = 1e6; const chip = (kind, extra = {}) => ({ id: id++, kind, value: kind === 'std' ? 1 : 0, ...extra });
const fx = (shop) => chip('fx', { shop, resist: shop, life: 3 });
const power = () => fx('power');
const clear = (s) => { for (const row of s.grid) for (const cell of row) { cell.chips = []; delete cell.due; } };

{
  const { me } = table();
  assert(D.shopVars('power').stack === 1, 'a Power chip has effect value 1');
  me.dims.stackMax = 2; // a stack 2 high, for the cap
  const cell = { chips: [chip('std'), fx('reducer')] };
  assert(B.stackPower(me, cell, cell.chips[1]) === 0, 'no Power chip, no lift');
  cell.chips.push(power());
  assert(B.stackPower(me, cell, cell.chips[1]) === 1, 'one Power chip lifts the other chips in its stack by 1');
  cell.chips.push(power());
  assert(B.stackPower(me, cell, cell.chips[1]) === 2, 'two lift by 2');
  cell.chips.push(power());
  assert(B.stackPower(me, cell, cell.chips[1]) === 2, 'never more than the Roller\'s stack height');
  me.dims.stackMax = D.BASE_DIMS.stackMax;
  assert(B.stackPower(me, cell, cell.chips[1]) === 3, 'Balance 0: the base stack height (3) is the cap');
  assert(B.stackPower(me, cell, cell.chips[2]) === 0, 'a Power chip does not lift itself or another Power chip');
  const other = { chips: [chip('std'), fx('reducer')] };
  assert(B.stackPower(me, other, other.chips[1]) === 0, 'only its own stack');
}

// hits are not effect value: a Clay chip under Power breaks as it would without
{
  const { bout, me, opp } = table(); clear(me); me.status.resist = 0; me.status.evade = null; me.status.reflect = 0;
  const cell = me.grid[0][0]; cell.chips = [chip('std'), power(), power(), chip('clay', { hits: 1 })];
  B._test.engage(bout, opp, me, 0, 0, 5, {});
  assert(!cell.chips.some((ch) => ch.kind === 'clay'), 'the Clay chip breaks on its last hit, Power or not');
}

// Empower piles more Power chips on its target and spills onto the Bet stacks next to it
{
  const { bout, me } = table(); clear(me); const t = { side: 0, r: 0, c: 2 };
  const e = { uid: 'em', trick: { id: 'empower', up: 0 }, dice: [{ id: 'a', type: 'd6', value: 6, up: [] }, { id: 'b', type: 'd6', value: 6, up: [] }], bid: [], bidValue: 1, state: 'play', lingerLeft: 0, lingerTotal: 0, target: t };
  drain(B._test.play(bout, me, e));
  const n = B.powerChips(me).length, there = me.grid[0][2].chips.filter((ch) => ch.resist === 'power').length;
  assert(n >= 2 + Math.floor(12 / 3) - 1 && there === me.dims.stackMax, `Empower fills its target (${there}) and spills the rest next door (${n} in all)`);
  assert(B.powerChips(me).every((x) => x.r < me.dims.meterRows && Math.abs(x.c - 2) <= 1), 'the spill stays on the Bet, next to the target');
}

// Press's Power goes to the stacks it can work on
{
  const { bout, me } = table(); clear(me);
  me.grid[1][0].chips = [chip('std'), fx('reducer')]; me.grid[3][4].chips = [chip('std'), chip('made', { model: 'x', power: 1 })];
  bout.phase = 'resolve'; const n = B.addPower(bout, me, 3);
  const on = (r, c) => me.grid[r][c].chips.filter((ch) => ch.resist === 'power').length;
  assert(n === 3 && on(3, 4) === 2 && on(1, 0) === 1, `one on each stack with an effect value, made chips first, then round again (${on(3, 4)}, ${on(1, 0)})`);
  assert(me.mods.boost === 0, 'and it boosts no rolls');
}

// a Reducer takes one more ¢ off a fee for each Power chip with it
{
  const { bout, me, opp } = table(); clear(me); 
  me.status.resist = 0; me.status.evade = null; me.status.reflect = 0;
  const cell = me.grid[0][0]; const absorb = D.shopVars('reducer').absorb;
  cell.chips = [chip('std'), chip('std'), fx('reducer')];
  const plain = B._test.engage(bout, opp, me, 0, 0, 10, {}).placed; delete cell.due; cell.chips = cell.chips.filter((ch) => ch.kind !== 'debt');
  cell.chips.push(power(), power());
  const lifted = B._test.engage(bout, opp, me, 0, 0, 10, {}).placed;
  assert(plain === 10 - absorb && lifted === 10 - absorb - 2, `two Power chips make the Reducer cut 2 more (${plain} → ${lifted})`);
}

// a Reducer brings worth down as well as fees, in whoever's stack it is in, only while it is there
{
  const run = (withReducer) => {
    const { bout, me, opp } = table(); clear(opp); opp.status.resist = 0; opp.status.evade = null; opp.status.reflect = 0;
    const cell = opp.grid[0][0]; cell.chips = [...(withReducer ? [fx('reducer')] : []), chip('std', { value: 3 }), chip('std', { value: 3 }), chip('std', { value: 3 })];
    B._test.engage(bout, me, opp, 0, 0, 7, {}); drain(B._test.settleAll(bout, 'expense'));
    return { left: cell.chips.filter((ch) => ch.kind === 'std').length, debt: cell.chips.filter((ch) => ch.kind === 'debt').reduce((n, ch) => n + ch.value, 0), red: B.reductionIn(opp, cell) };
  };
  const plain = run(false), red = run(true);
  assert(plain.left === 1 && plain.debt === 1, `without it, a 7¢ fee takes two 3¢ chips and leaves 1¢ of Debt (${plain.left}, ${plain.debt})`);
  assert(red.left === 0 && red.debt === 0, `with it in the opponent's stack, the fee is 6¢ and each 3¢ chip counts 2¢: all three go (${red.left}, ${red.debt})`);
}

// growth (play-test): a switch chip with Power in its stack grows to a flat 2×2 laid inward and works on every stack
// under it; without Power, or with a Hole in the way, it stays its size
{
  const { bout, me } = table(); clear(me);
  const res = { ...fx('shock'), shop: 'shock' }; me.grid[0][0].chips = [chip('std'), res];
  for (const [r, c] of [[0, 1], [1, 0], [1, 1], [2, 2]]) me.grid[r][c].chips = [chip('std')];
  const isShock = (ch) => ch.shop === 'shock';
  assert(!B.grownAt(me, 1, 1, isShock), 'without Power it covers only its own stack');
  me.grid[0][0].chips.push(power());
  assert(B.grows(me, 0, 0) && [[0, 1], [1, 0], [1, 1]].every(([r, c]) => B.grownAt(me, r, c, isShock)) && !B.grownAt(me, 2, 2, isShock), 'with Power it covers the 2×2 inward from its corner, and no further');
  const x = { r: 1, c: 1, cell: me.grid[1][1] };
  assert(B._test.strike(bout, me, x) === 'resisted', 'a lightning strike on a covered stack is resisted');
  me.grid[1][1].hole = true;
  assert(!B.grows(me, 0, 0) && !B.grownAt(me, 0, 1, isShock), 'a Hole in the 2×2: no growth');
}

// a made chip reaching its lane widens to the next lane inward with Power in its stack (SZ-5)
{
  const { bout, me } = table(); clear(me); const ch = chip('made', { model: 'x', power: 1 }), cell = me.grid[2][0]; cell.chips = [chip('std'), ch];
  const span = () => [...new Set(B._test.reachSpan(bout, me, { r: 2, c: 0, cell, ch }, { reach: { to: 'lane' } }).map((x) => x.c))].sort();
  assert(span().join() === '0', 'its own lane');
  cell.chips.push(power());
  assert(span().join() === '0,1', `and the next one inward with Power (${span()})`);
}

// a Big chip falling into the Pit: one spot as it is, or (tuner: Pit → big: 'break') broken into its worth
{
  const { TUNING } = await import('../js/content/tuning.js');
  const drop = (how) => { const { bout, me } = table(); bout.pit[me.idx] = []; const was = TUNING.pit.big; TUNING.pit.big = how;
    B._test.toPit(bout, me.idx, chip('std', { value: 4 * (bout.rules.maxDenom || 1), big: true }), 'fee'); TUNING.pit.big = was; return bout.pit[me.idx]; };
  const one = drop('spot'), broke = drop('break'), foot = drop('footprint');
  assert(one.length === 1 && one[0].big, 'one spot, as it is');
  assert(foot.length === 1 && foot[0].pitFoot === 2 && foot[0].col === 0, 'its 2×2 footprint: one chip standing on a block of four spots');
  assert(broke.length >= 2 && !broke.some((x) => x.big) && broke.reduce((n, x) => n + x.value, 0) === one[0].value, `broken into basic chips worth the same (${broke.map((x) => x.value)})`);
}

// the table outlines what a stack reaches beyond itself: a ring chip's 2×2, a switch chip grown with Power
{
  const { bout, me } = table(); clear(me);
  me.grid[0][0].chips = [chip('std'), { ...fx('shock'), shop: 'shock' }];
  assert(B.coverOf(bout, me, 0, 0).length === 0, 'a switch chip without Power reaches nothing beyond its stack');
  me.grid[0][0].chips.push(power());
  assert(B.coverOf(bout, me, 0, 0).map((x) => x.r + ':' + x.c).sort().join() === '0:1,1:0,1:1', 'with Power, the three spaces of its 2×2');
  me.grid[2][4].chips = [chip('std'), { ...fx('harmony'), shop: 'harmony' }];
  assert(B.coverOf(bout, me, 2, 4).length === 3, 'a Harmony chip: its flat 2×2');
}

// a Resist chip deters fees one bigger per Power chip
{
  const { bout, me, opp } = table(); clear(me); 
  me.status.resist = 0; me.status.evade = null; me.status.reflect = 0;
  const cell = me.grid[0][0]; cell.chips = [chip('resist', { r: 2 }), chip('std')];
  assert(B._test.engage(bout, opp, me, 0, 0, 2, {}).placed === 2, 'a 2¢ fee gets past r 2');
  cell.chips = cell.chips.filter((ch) => ch.kind !== 'debt'); delete cell.due; cell.chips.push(power());
  assert(B._test.engage(bout, opp, me, 0, 0, 2, {}).placed === 0, 'with a Power chip in the stack, r 2 holds out against it');
}

// Control: each chip weakens the other Roller's rolls 1 more per Power chip with it; the Power chips still boost
{
  const { bout, me, opp } = table(); clear(me); 
  me.grid[0][0].chips = [chip('std'), fx('control'), power()]; me.grid[0][1].chips = [chip('std'), fx('control')];
  me.mods.boost = 0; opp.mods.enfeeble = 0; drain(B._test.chipPhase(bout, me, 'investment'));
  const per = D.shopVars('control').enfeeble || 1;
  assert(opp.mods.enfeeble === 2 * per + 1, `Control lifted in one stack only (${opp.mods.enfeeble})`);
  assert(me.mods.boost === 0, 'the Power chip adds nothing to roll effects');
}

// a made chip's effect value counts the Power in its stack
{
  const { me } = table(); 
  const ch = chip('made', { model: 'x', power: 3 }), cell = { chips: [chip('std'), ch, power(), power()] };
  assert(B.effectOf(me, { ch, cell }) === 5, 'a made chip made with 3 works at 5 under two Power chips');
}
// every chip states its effect value (EV-1); worth and strength chips have none (EV-3); Power reaches the chips that
// count something: a Nest Egg pays once more, a Block absorbs 1¢ more, Uranium mutates once more, a bee more a send
{
  for (const id of ['power', 'reducer', 'rebound', 'harmony', 'ward', 'control', 'lucky', 'crown', 'uranium', 'hive', 'nest', 'tesla', 'absorb', 'sprinkler', 'repeater', 'forgetter', 'mimic', 'battery'])
    assert(D.effectValue({ kind: 'fx', shop: id, resist: id })?.n >= 1, `${id} states an effect value`);
  assert(D.effectValue({ kind: 'std', value: 5 }) === null && D.effectValue({ kind: 'clay' }) === null, 'worth and strength chips have none');
  assert(D.effectValue({ kind: 'fx', shop: 'anchor', resist: 'anchor' }).sw, 'the Anchor is a switch');
  assert(D.effectValue({ kind: 'made', power: 4 }).n === 4, 'a made chip: what it was made with');
  const { bout, me } = table(); const nest = chip('std', { shop: 'nest', resist: 'nest' });
  clear(me); me.grid[0][0].chips = [chip('std'), nest]; const plain = B.summary(bout, 0).nest;
  me.grid[0][0].chips.push(power()); const lifted = B.summary(bout, 0).nest;
  assert(lifted === plain * 2 && plain > 0, `a Nest Egg pays once more under a Power chip (${plain} → ${lifted})`);
  for (const k of ['block', 'counter', 'uranium', 'hive', 'egg', 'nest', 'food', 'tesla', 'absorb', 'sprinkler'])
    assert(B.liftable({ kind: k === 'block' || k === 'counter' || k === 'food' || k === 'egg' ? k : 'fx', resist: k }), `${k} is lifted by Power`);
}
console.log('powerstack: ok');
