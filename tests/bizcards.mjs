// Business card effects: a card is a list of effects, each a trigger, its conditions, what it does and its target.
// Every trigger, condition, effect and target the vocabulary names is played here on a real table.
import * as R from '../js/run.js'; import * as B from '../js/bout.js'; import * as D from '../js/data.js';
import { TRIGGERS, CONDITIONS, EFFECTS } from '../js/content/bosstraits.js';
import { quickFloors } from './fixtures.mjs';
quickFloors(); // (TS-12 a floor's Book dealt round short games and priced blind: what this file checks is the rest of the floor)

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const drain = (g) => { for (const x of g) void x; };
let nextStd = 9e6; const std = (v) => ({ id: nextStd++, kind: 'std', value: v }); // (ids counted, never random: a run is the same every time)
// a table with bare positions; `effects` is the card the player (side 0) holds
function table(effects) {
  const run = R.newRun('technician', 'standard', 5); R.enterFloor(run, 2); run.purse = 3000; const { bout } = R.startTable(run, R.newPrep(run, 'table', 0));
  for (const s of bout.sides) { for (const row of s.grid) for (const cell of row) cell.chips = []; s.traits = []; s.cardMods = []; s.cardLive = {}; s.cardFired = {}; s.cardWas = {}; }
  D.BOSS_TRAITS._card = { name: 'Test Card', title: '', flavor: '', effects }; bout.sides[0].traits = ['_card'];
  const me = bout.sides[0], opp = bout.sides[1], bet = me.dims.meterRows;
  me.grid[bet][0].chips = [std(5), std(5)]; opp.grid[bet][0].chips = [std(5), std(5)]; // something to be worth
  return { bout, me, opp, bet };
}
const fire = (bout, on, o) => B.cardEvent(bout, on, o);
const count = (s, test) => s.grid.flat().reduce((n, cell) => n + cell.chips.filter(test).length, 0);

try {
  { // stats: for the turn, for good (adding up), and while a condition holds; read live by the table
    const { bout, me } = table([{ when: { on: 'turn' }, do: { k: 'stat', stats: ['trickery'], n: 2, how: 'turn' } },
      { when: { on: 'turn' }, do: { k: 'stat', stats: ['conviction'], n: 1, how: 'match' } },
      { when: { on: 'always' }, if: [{ k: 'worth', cmp: '<', n: 50, unit: '%' }], do: { k: 'stat', stats: ['cunning'], n: 3, how: 'while' } },
      { when: { on: 'turn' }, do: { k: 'stat', stats: ['sips', 'vigor', 'balance'], n: 1, how: 'turns', turns: 1 } }]);
    const t0 = B.tipOf(me, 'trickery'), c0 = B.cOf(me, 'conviction'), stack0 = me.dims.stackMax;
    fire(bout, 'turn'); ok(B.tipOf(me, 'trickery') === t0 + 2 && B.cOf(me, 'conviction') === c0 + 1, 'a stat change for the turn and one for good both count at once');
    ok(B.sipsOf(me) === D.TUNING.drinks.sipsPerRound + 1 && B.keepOf(me, 'vigor') === (me.keep.vigor || 0) + 1 && me.dims.stackMax === stack0 + 1, 'Sips, Vigor (focus restoration) and Balance (stack height) change too');
    me.cardMods = me.cardMods.filter((m) => m.until == null || m.until > bout.turn + 1); fire(bout, 'turn'); // the next turn
    ok(B.tipOf(me, 'trickery') === t0 + 2 && B.cOf(me, 'conviction') === c0 + 2, 'the turn\'s change runs out; the one for good adds up each time it goes off');
    me.startWorth = 10; fire(bout, 'phase', { phase: 'draw' }); const cu = B.cOf(me, 'cunning'); me.startWorth = 100; fire(bout, 'phase', { phase: 'draw' }); ok(B.cOf(me, 'cunning') === cu + 3, 'a change held while its condition holds: Worth below 50% of what it sat down with');
    me.startWorth = 10; fire(bout, 'phase', { phase: 'roll' }); ok(B.cOf(me, 'cunning') === cu, 'and gone as soon as it does not');
  }
  { // a stat on the other Roller, and Resist (¢ off every fee) as the turn opens
    const { bout, me, opp } = table([{ when: { on: 'always' }, do: { k: 'stat', stats: ['proficiency'], n: -1, how: 'while', who: 'foe' } }, { when: { on: 'always' }, do: { k: 'stat', stats: ['resist'], n: 2, how: 'while' } }]);
    const p0 = opp.tip.proficiency; fire(bout, 'turn'); ok(B.tipOf(opp, 'proficiency') <= p0 + (B.occBonus(opp).proficiency || 0) - 1 + (opp.turnBonus.proficiency || 0) && B.cardStat(me, 'resist') === 2, 'a card can change the other Roller\'s stats, and Resist');
    bout.phase = 'drink'; B.nextTurn(bout); ok(me.status.resist >= 2, 'Resist is on as the next turn opens');
  }
  { // adding chips: where they fit, on a designated space, and by default on one random space in either position
    const { bout, me, opp, bet } = table([{ when: { on: 'turnEnd' }, do: { k: 'add', chip: 'std', value: 2, n: 3 }, to: { side: 'foe', zone: 'bet', row: 0, col: 2, pick: 'all' } }]);
    fire(bout, 'turnEnd'); const cell = opp.grid[0][2]; ok(cell.chips.filter((ch) => ch.kind === 'std' && ch.value === 2).length === Math.min(3, opp.dims.stackMax), 'three 2¢ chips on the other Roller\'s Bet, row 1, column 3 (as many as fit)');
    cell.chips = Array.from({ length: opp.dims.stackMax }, () => std(1)); const before = cell.chips.length; fire(bout, 'turnEnd'); ok(cell.chips.length === before, 'a full stack takes nothing: the chip has to fit');
    D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, if: [{ k: 'fits' }], do: { k: 'add', chip: 'block', n: 1 }, to: { side: 'foe', row: 0, col: 2, pick: 'all' } }];
    ok(!fire(bout, 'turnEnd').length, 'fitting the space can be the condition: a full space does not set it off');
    D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'add', chip: 'burn', n: 1, turns: 5 } }];
    const hz = count(me, (ch) => ch.kind === 'burn') + count(opp, (ch) => ch.kind === 'burn'); fire(bout, 'turnEnd');
    ok(count(me, (ch) => ch.kind === 'burn') + count(opp, (ch) => ch.kind === 'burn') === hz + 1, 'no target: one random space, in either position (a Burning chip)');
    D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'add', chip: 'std', value: 1, n: 0, per: 5, of: 'worth', max: 2 }, to: { side: 'self', zone: 'bet', pick: 'random', n: 0 } }];
    const w0 = B.worth(me); fire(bout, 'turnEnd'); ok(B.worth(me) === w0 + 2, 'an amount can grow with Worth, up to a cap'); void bet;
  }
  { // moving chips: out of the other Roller's Pit onto your Bet (from where and whose, to where and whose)
    const { bout, me, opp } = table([{ when: { on: 'turnEnd' }, do: { k: 'move', n: 2, unit: 'chips' }, from: { side: 'foe', zone: 'pit' }, to: { side: 'self', zone: 'bet', pick: 'front', n: 0 } }]);
    for (const v of [1, 1, 1]) { const ch = std(v); B._test.toPit(bout, 1, ch, 'fee'); bout.stage.paid[1] += v; }
    const w0 = B.worth(me), pit0 = B.pitOf(bout, 1).length; fire(bout, 'turnEnd');
    ok(B.worth(me) === w0 + 2 && B.pitOf(bout, 1).length === pit0 - 2, 'two chips come out of the other Roller\'s Pit onto your Bet');
  }
  { // moving on the table: a shift, a move to a target, and into a Pit
    const { bout, me, opp, bet } = table([]); D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'move', carry: 'top', to: 'shift', dir: 'down', steps: 1 }, from: { side: 'self', row: bet, col: 0, pick: 'all' } }];
    fire(bout, 'turnEnd'); ok(me.grid[bet][0].chips.length === 1 && me.grid[bet + 1][0].chips.length === 1, 'a shift: the top chip goes one space back');
    D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'move', carry: 'whole' }, from: { side: 'foe', pick: 'richest', n: 1, has: 'stack' }, to: { side: 'self', zone: 'bet', has: 'empty', pick: 'front', n: 1 } }];
    const w0 = B.worth(me), wo = B.worth(opp); fire(bout, 'turnEnd'); ok(B.worth(me) === w0 + 10 && B.worth(opp) === wo - 10, 'the other Roller\'s richest stack, whole, onto an empty space on your Bet');
    D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'move', carry: 'top' }, from: { side: 'self', has: 'stack', pick: 'all' }, to: { side: 'self', zone: 'pit' } }];
    const p0 = bout.stage.paid[0]; fire(bout, 'turnEnd'); ok(bout.stage.paid[0] > p0, 'a move into a Pit pays the chips away');
  }
  { // changing chips in place: stacks into Hives, wealth into Debt, a material
    const { bout, me, opp, bet } = table([]); D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'change', what: 'value', into: 'chip', as: 'hive' }, to: { side: 'foe', row: bet, col: 0, pick: 'all' } }];
    fire(bout, 'turnEnd'); ok(opp.grid[bet][0].chips.every((ch) => ch.kind === 'hive'), 'a stack turned into Hives');
    D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'change', what: 'value', into: 'debt' }, to: { side: 'self', row: bet, col: 0, pick: 'all' } }];
    me.grid[bet][0].chips = [std(5), std(1)]; fire(bout, 'turnEnd'); ok(B.debtOf(me.grid[bet][0]) === 6 && !me.grid[bet][0].chips.some((ch) => ch.kind === 'std'), 'wealth turned into Debt of its value');
    D.BOSS_TRAITS._card.effects = [{ when: { on: 'turnEnd' }, do: { k: 'change', what: 'any', into: 'material', mat: 'gold' }, to: { side: 'self', has: 'stack', pick: 'all' } }];
    me.grid[bet][1].chips = [std(2)]; fire(bout, 'turnEnd'); ok(me.grid[bet][1].chips[0].gold, 'a material: Gold');
  }
  { // immunity: Fire takes nothing from a card holder's stacks
    const { bout, me, bet } = table([{ when: { on: 'always' }, do: { k: 'immune', elements: ['burn'], how: 'while' } }]);
    fire(bout, 'turn'); me.grid[bet][0].chips.push({ id: 7e6, kind: 'burn', value: 0, life: 3 }); const w0 = B.worth(me); drain(B._test.ticks(bout));
    ok(B.worth(me) === w0, 'its stacks shrug off Fire');
  }
  { // triggers: whose event, a phase, an edge that goes off once, a limit
    const { bout, me } = table([{ when: { on: 'drawn', who: 'foe' }, do: { k: 'stat', stats: ['charisma'], n: 1, how: 'match' } },
      { when: { on: 'phase', phase: 'bid' }, do: { k: 'stat', stats: ['ingenuity'], n: 1, how: 'match' }, limit: 1 },
      { when: { on: 'becomes' }, if: [{ k: 'turn', cmp: '>=', n: 1 }], do: { k: 'stat', stats: ['depth'], n: 1, how: 'match' } }]);
    fire(bout, 'drawn', { si: 0 }); ok(!B.cardStat(me, 'charisma'), 'its holder\'s draw does not set off a card watching the other Roller');
    fire(bout, 'drawn', { si: 1 }); ok(B.cardStat(me, 'charisma') === 1, 'the other Roller\'s does');
    fire(bout, 'phase', { phase: 'bid' }); fire(bout, 'phase', { phase: 'bid' }); ok(B.cardStat(me, 'ingenuity') === 1, 'a phase beginning sets it off, and a limit caps it');
    ok(B.cardStat(me, 'depth') === 1, 'its conditions coming true set it off, once while they stay true');
  }
  { // the match: the events fire as a bout is played
    const { bout, me } = table([{ when: { on: 'rolled' }, do: { k: 'stat', stats: ['charisma'], n: 1, how: 'match' } }, { when: { on: 'phaseEnd', phase: 'expense' }, do: { k: 'stat', stats: ['cunning'], n: 1, how: 'match' } }, { when: { on: 'turnEnd' }, do: { k: 'stat', stats: ['conviction'], n: 1, how: 'match' } }]);
    bout.sides[0].ai = true; bout.sides[1].ai = true; let guard = 0;
    while (!bout.over && bout.turn < 3 && guard++ < 50) { while (B.PHASES.includes(bout.phase)) B.advance(bout, true); if (bout.phase === 'resolve') drain(B.resolve(bout)); if (bout.phase === 'drink') B.nextTurn(bout); }
    ok(B.cardStat(me, 'conviction') >= 2, 'turn ends set it off as the bout is played');
    ok(B.cardStat(me, 'charisma') >= 2, 'rolls set it off as the Roll closes');
  }
  { // a match-start Versatility change shapes the position before it is laid
    D.BOSS_TRAITS._card = { name: 'Rows', effects: [{ when: { on: 'start' }, do: { k: 'stat', stats: ['versatility'], n: 1, how: 'match' } }] };
    const d = B.cardDims({ trait: '_card', dims: { cols: 5, stackMax: 3, meterRows: 2, barRows: 2 } }, {}); ok(d.meterRows === 3, 'a Bet row more');
  }
  { // an old card, written as a rule, still plays (as effects)
    const T = { name: 'Old', k: 'interest', vars: { per: 10, max: 2 } }; ok(B.cardEffects(T).length === 1 && /every 10¢ of Worth \(at most 2\)/.test(B.cardRule(T)), 'an old rule plays as effects, its words written from them');
  }
  { // every trigger, condition and effect has words
    for (const on of Object.keys(TRIGGERS)) ok(!/bc\./.test(B.cardLine({ when: { on, phase: 'draw', type: 'expense' }, do: { k: 'stat', stats: ['trickery'], n: 1 } })), `words for the trigger ${on}`);
    for (const k of Object.keys(CONDITIONS)) ok(!/bc\./.test(B.cardLine({ when: { on: 'turn' }, if: [{ k }], do: { k: 'stat', stats: ['trickery'], n: 1 } })), `words for the condition ${k}`);
    for (const k of Object.keys(EFFECTS)) ok(!/bc\./.test(B.cardLine({ when: { on: 'turn' }, do: { k } })), `words for the effect ${k}`);
    for (const id of Object.keys(D.BOSS_TRAITS)) ok(B.traitRule(D.BOSS_TRAITS[id]).length > 10 && !/bc\.|undefined|NaN/.test(B.traitRule(D.BOSS_TRAITS[id])), `the rule of ${id} is written out`);
  }
} finally { delete D.BOSS_TRAITS._card; }
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, business cards: triggers, conditions, stats, adds, moves, changes and immunities, on their targets');
