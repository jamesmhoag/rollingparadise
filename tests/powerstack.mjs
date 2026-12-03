// Power in a stack: a Power chip's effect value is 1, lent to every chip of another kind in its stack (one more of
// whatever it does, one better against checks), up to the Roller's Balance in all; Power chips don't lift each other.
import * as R from '../js/run.js'; import * as B from '../js/bout.js'; import * as D from '../js/data.js';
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
  const { me } = table(); const bal = B.balanceOf(me);
  assert(D.shopVars('power').stack === 1, 'a Power chip has effect value 1');
  assert(bal === me.dims.stackMax - D.BASE_DIMS.stackMax && bal >= 2, `Balance is the extra stack height (${bal})`);
  me.dims.stackMax = D.BASE_DIMS.stackMax + 2; // Balance 2 for the cap checks
  const cell = { chips: [chip('std'), fx('reducer')] };
  assert(B.stackPower(me, cell, cell.chips[1]) === 0, 'no Power chip, no lift');
  cell.chips.push(power());
  assert(B.stackPower(me, cell, cell.chips[1]) === 1, 'one Power chip lifts the other chips in its stack by 1');
  cell.chips.push(power());
  assert(B.stackPower(me, cell, cell.chips[1]) === 2, 'two lift by 2');
  cell.chips.push(power(), power());
  assert(B.stackPower(me, cell, cell.chips[1]) === 2, 'never more than the Roller\'s Balance');
  assert(B.stackPower(me, cell, cell.chips[2]) === 0, 'a Power chip does not lift itself or another Power chip');
  me.dims.stackMax = D.BASE_DIMS.stackMax;
  assert(B.stackPower(me, cell, cell.chips[1]) === 0, 'Balance 0: Power lends nothing to its stack');
  const other = { chips: [chip('std'), fx('reducer')] }; me.dims.stackMax = D.BASE_DIMS.stackMax + 3;
  assert(B.stackPower(me, other, other.chips[1]) === 0, 'only its own stack');
}

// a Reducer takes one more ¢ off a fee for each Power chip with it
{
  const { bout, me, opp } = table(); clear(me); me.dims.stackMax = D.BASE_DIMS.stackMax + 3;
  me.status.resist = 0; me.status.evade = null; me.status.reflect = 0;
  const cell = me.grid[0][0]; const absorb = D.shopVars('reducer').absorb;
  cell.chips = [chip('std'), chip('std'), fx('reducer')];
  const plain = B._test.engage(bout, opp, me, 0, 0, 10, {}).placed; delete cell.due; cell.chips = cell.chips.filter((ch) => ch.kind !== 'debt');
  cell.chips.push(power(), power());
  const lifted = B._test.engage(bout, opp, me, 0, 0, 10, {}).placed;
  assert(plain === 10 - absorb && lifted === 10 - absorb - 2, `two Power chips make the Reducer cut 2 more (${plain} → ${lifted})`);
}

// a Resist chip deters fees one bigger per Power chip
{
  const { bout, me, opp } = table(); clear(me); me.dims.stackMax = D.BASE_DIMS.stackMax + 3;
  me.status.resist = 0; me.status.evade = null; me.status.reflect = 0;
  const cell = me.grid[0][0]; cell.chips = [chip('resist', { r: 2 }), chip('std')];
  assert(B._test.engage(bout, opp, me, 0, 0, 2, {}).placed === 2, 'a 2¢ fee gets past r 2');
  cell.chips = cell.chips.filter((ch) => ch.kind !== 'debt'); delete cell.due; cell.chips.push(power());
  assert(B._test.engage(bout, opp, me, 0, 0, 2, {}).placed === 0, 'with a Power chip in the stack, r 2 holds out against it');
}

// Control: each chip weakens the other Roller's rolls 1 more per Power chip with it; the Power chips still boost
{
  const { bout, me, opp } = table(); clear(me); me.dims.stackMax = D.BASE_DIMS.stackMax + 3;
  me.grid[0][0].chips = [chip('std'), fx('control'), power()]; me.grid[0][1].chips = [chip('std'), fx('control')];
  me.mods.boost = 0; opp.mods.enfeeble = 0; drain(B._test.chipPhase(bout, me, 'investment'));
  const per = D.shopVars('control').enfeeble || 1;
  assert(opp.mods.enfeeble === 2 * per + 1, `Control lifted in one stack only (${opp.mods.enfeeble})`);
  assert(me.mods.boost === (D.shopVars('power').boost || 1), 'the Power chip still adds to roll effects');
}

// a made chip's effect value counts the Power in its stack
{
  const { me } = table(); me.dims.stackMax = D.BASE_DIMS.stackMax + 3;
  const ch = chip('made', { model: 'x', power: 3 }), cell = { chips: [chip('std'), ch, power(), power()] };
  assert(B.effectOf(me, { ch, cell }) === 5, 'a made chip made with 3 works at 5 under two Power chips');
}
console.log('powerstack: ok');
