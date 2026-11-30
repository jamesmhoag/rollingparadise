// High Roller traits: each High Roller hands you their business card at the table, and it says what makes them
// different to play. Pick one for a High Roller in Build mode (Opponent maker) or set `trait` on its ROSTER entry.
// `title` is the line on their card and `flavor` the voice it is said in. What the card does is its `effects`: a
// list, each one a trigger, its conditions, what it does and where. Its rule is written from them (cardRule in
// bout.js), so the words always match the numbers. Edit them in Build mode → Cards → the card.
//
// One effect: { when, if, do, to, from, limit }
//   when   the event that sets it off: { on, phase?, type?, who? }       (TRIGGERS)
//            who: whose event counts, 'self' (the card's holder), 'foe' or 'any' (for draws, rolls, bids, taps...)
//   if     conditions that must all hold when it goes off: [{ k, ... }]  (CONDITIONS)
//   do     what it does: { k, ... }                                       (EFFECTS)
//   to     where it does it (the target)                (SIDES, ZONES, PICKS)
//   from   where a move takes chips from (moves only)   (SIDES, ZONES, PICKS)
//   limit  the most times it goes off in a match (blank: no limit)
//
// A target: { side, zone, pick, n, row, col, has, lacks }. Anything left out is the default: one random space,
// in either position. side: 'self' | 'foe' | 'either' (one pool, both positions) | 'both' (n on each). zone: 'any' |
// 'stake' | 'bet' | 'pit' (a Pit: moves only). row, col: one row or column (0 is the front row, the left column).
// has / lacks: what the space must or must not hold ('stack', 'empty', 'value', or a chip id).
//
// Amounts (add, move): n, plus one more for every `per` of `of` ('worth': the holder's Worth in ¢; 'amount': what
// the event counted: tricks drawn, total rolled, ¢ paid...), at most `max`.

// what sets an effect off
export const TRIGGERS = {
  start: 'The match starts (before the first turn)',
  turn: 'A turn begins',
  turnEnd: 'A turn ends (after the restore)',
  phase: 'A phase begins',
  phaseEnd: 'A phase ends',
  drawn: 'Tricks are drawn onto the Run (as the Draw closes)',
  rolled: 'Dice are rolled (as the Roll closes)',
  bid: 'Chips are bid (as the Bid closes)',
  tapped: 'Tricks are played out and tapped',
  played: 'Tricks of a type play',
  paid: 'Fees are paid (chips lost to the Pit)',
  becomes: 'Its conditions come true (each time they turn true)',
  always: 'Always: held while its conditions hold',
};
// every phase a turn passes through, in order: the four you plan, the House's four, the restore and the drink
export const CARD_PHASES = { draw: 'Draw', roll: 'Roll', bid: 'Bid', aim: 'Bluff', investment: 'Investment', insurance: 'Insurance', expense: 'Expense', correction: 'Correction', restore: 'Restore', drink: 'Drink' };
// whose event sets it off (for draws, rolls, bids, taps, plays and fees)
export const WHO = { self: 'Its holder', foe: 'The other Roller', any: 'Either Roller' };
export const WHOSE = { self: 'Its holder\'s', foe: 'The other Roller\'s' };

// conditions: all of an effect's must hold when it goes off
export const CONDITIONS = {
  worth: 'Worth is (in ¢, or % of what it sat down with)',
  lead: 'Its holder\'s Worth minus the other\'s is',
  turn: 'The turn number is',
  every: 'Every so many turns',
  stacks: 'Stacks on a position',
  chips: 'Chips of a kind on a position',
  space: 'A space holds',
  focus: 'Focus tier of a zone',
  pit: '¢ in a Pit',
  hand: 'Tricks or dice in a pile',
  amount: 'What the event counted (drawn, rolled, bid, tapped, paid)',
  fits: 'The chip it adds fits at its target',
  chance: 'A chance (%)',
};
// a new condition starts as this, by kind
export const NEW_CONDITION = { worth: { cmp: '<', n: 50, unit: '%' }, lead: { cmp: '>', n: 0 }, turn: { cmp: '>=', n: 3 }, every: { n: 2 }, stacks: { cmp: '>=', n: 3 }, chips: { chip: 'value', cmp: '>=', n: 5 },
  space: { r: 0, c: 0, holds: 'stack' }, focus: { zone: 'stake', cmp: '>=', n: 1 }, pit: { cmp: '>=', n: 10 }, hand: { pile: 'run', cmp: '>=', n: 2 }, amount: { cmp: '>=', n: 2 }, fits: {}, chance: { n: 50 } };
// a move takes from stacks, and a change turns chips in stacks, unless its target says otherwise
export const STACK_TARGET = { has: 'stack' };
export const CMP = { '<': 'below', '<=': 'at most', '=': 'exactly', '!=': 'not', '>=': 'at least', '>': 'above' };
export const ZONES = { any: 'Anywhere', stake: 'The Stake', bet: 'The Bet', pit: 'The Pit' };
export const PILES = { run: 'On the Run', book: 'In the Book', pouch: 'In the Pouch', tray: 'In the roll', tricks: 'Tapped tricks', dice: 'Tapped dice' };
export const SPACE_HOLDS = { stack: 'A stack', empty: 'Nothing', value: 'Value chips' };

// what an effect does
export const EFFECTS = {
  stat: 'Change a stat',
  add: 'Add chips to spaces (where they fit)',
  move: 'Move chips (to spaces, a Pit, or a shift)',
  change: 'Change chips in place (into another chip, or a material)',
  immune: 'Shrug off elements',
};
// the stats a card can change. CCC and TIP as at the table; BVD shape the position (Versatility and Depth add rows,
// so they only change when the match starts); Vigor and Tenacity are what focus restores; Sips a round; Resist
// takes ¢ off every fee.
export const CARD_STATS = { trickery: 'Trickery (Draw)', ingenuity: 'Ingenuity (Bid)', proficiency: 'Proficiency (Roll)', charisma: 'Charisma (Steal)', cunning: 'Cunning (Opportunity)', conviction: 'Conviction (Power)',
  balance: 'Balance (stack height)', versatility: 'Versatility (Bet rows: match start only)', depth: 'Depth (Stake rows: match start only)', vigor: 'Vigor (tricks restored)', tenacity: 'Tenacity (dice restored)', sips: 'Sips a round', resist: 'Resist (¢ off every fee)' };
// how long a stat change or an immunity lasts
export const HOW_LONG = { turn: 'This turn', turns: 'Some turns', match: 'The rest of the match (adds up each time)', while: 'While its conditions hold' };
// amounts can grow with the holder's Worth or with what the event counted
export const PER_OF = { worth: 'Worth (¢)', amount: 'The event\'s count' };
// what a move carries from each space
export const CARRY = { top: 'The top chip', some: 'Chips from the top (n)', whole: 'The whole stack' };
// where a move goes: to its target, or a shift along the position it is on
export const MOVE_TO = { target: 'To its target', shift: 'A shift in a direction' };
// what a move takes out of a Pit: chips one by one, or ¢ up to an amount
export const PIT_UNIT = { chips: 'Chips', cents: '¢' };
// which chips a change turns
export const CHANGE_WHAT = { value: 'Value chips (wealth)', any: 'Every chip', top: 'The top chip', debt: 'Debt', named: 'Chips of a kind' };
// what they turn into: a chip of any kind, Debt of their value, value chips, or a material
export const CHANGE_INTO = { chip: 'Another chip', debt: 'Debt (of their value)', value: 'Value chips (of their value)', material: 'A material' };
// chip materials: what a chip is made of, or how it is treated, rather than what it is
export const MATERIALS = { wet: 'Wet (cannot burn; passes electricity)', dry: 'Dry', gold: 'Gold (cannot be bid; pays double)', frozen: 'Frozen', sticky: 'Sticky', feather: 'Feather (for its turns)', hard: 'Hardened stack (for its turns)', plain: 'Plain (every material off)' };
export const ELEMENTS = { burn: 'Fire', lava: 'Lava', acid: 'Acid', shock: 'Electricity', corrupt: 'Corruption', poison: 'Poison', frost: 'Ice' };
// target picks and filters
export const SIDES = { either: 'Either position (one pool)', self: 'Its holder\'s position', foe: 'The other Roller\'s position', both: 'Both positions (n on each)' };
export const PICKS = { random: 'At random', all: 'All of them', richest: 'Richest first', poorest: 'Poorest first', tallest: 'Tallest first', shortest: 'Shortest first', front: 'Nearest the Pit first', back: 'Farthest back first',
  colFront: 'The front stack of each column', colBack: 'The back stack of each column' };
export const CARD_TARGET = { side: 'either', zone: 'any', pick: 'random', n: 1 };
// a new effect starts as this
export const NEW_EFFECT = { when: { on: 'turn' }, if: [], do: { k: 'stat', stats: ['trickery'], n: 1, how: 'turn' } };

// the first cards' rules, as effects (each card below is one of them, with its own numbers)
const pitback = (n) => [{ when: { on: 'turnEnd' }, do: { k: 'move', n, unit: 'cents', bids: true }, from: { side: 'self', zone: 'pit' }, to: { side: 'self', zone: 'bet', pick: 'front', n: 0 } }];
const interest = (per, max) => [{ when: { on: 'turnEnd' }, do: { k: 'add', chip: 'std', value: 1, n: 0, per, of: 'worth', max }, to: { side: 'self', zone: 'bet', pick: 'random', n: 0 } }];
const fireproof = () => [{ when: { on: 'start' }, do: { k: 'add', chip: 'burn', n: 1, turns: 99 }, to: { side: 'self', pick: 'all', has: 'stack', lacks: 'burn' } },
  { when: { on: 'always' }, do: { k: 'immune', elements: ['burn', 'lava', 'acid'], how: 'while' } }];
const tempo = (every) => [{ when: { on: 'turn' }, if: [{ k: 'every', n: every }], do: { k: 'stat', stats: ['trickery', 'proficiency', 'ingenuity'], n: 1, how: 'turn' } }];
const hardened = (turns) => [{ when: { on: 'start' }, do: { k: 'change', what: 'any', into: 'material', mat: 'hard', turns }, to: { side: 'self', pick: 'colFront' } }];
const soaked = () => [{ when: { on: 'start' }, do: { k: 'change', what: 'any', into: 'material', mat: 'wet', turns: 99 }, to: { side: 'self', pick: 'all', has: 'stack' } }];
const resist = (n) => [{ when: { on: 'always' }, do: { k: 'stat', stats: ['resist'], n, how: 'while' } }];

export const BOSS_TRAITS = {
  withdrawal: { name: 'Withdrawal', title: 'Automated Teller', flavor: 'Insert card. Enter PIN. Whatever you take, it dispenses right back to itself.', effects: pitback(1) },
  stacked: { name: 'Stacked', title: 'Loose Bills', flavor: 'It never counts the pile. It just keeps getting taller.', effects: interest(20, 3) },
  wildfire: { name: 'Wildfire', title: 'Rare Import', flavor: 'It came over in a crate stamped DO NOT FEED. Everything it sits on is already on fire, and it likes it that way.', effects: fireproof() },
  clockwork: { name: 'Clockwork', title: 'Keeps Perfect Time', flavor: 'Tick, tick, tick. On the third tick it moves twice as fast as you.', effects: tempo(3) },
  bullion: { name: 'Bullion', title: '24 Karat', flavor: 'Solid all the way through. You can scratch it, but you cannot take a bite.', effects: hardened(3) },
  rough_cut: { name: 'Rough Cut', title: 'Not Yet Polished', flavor: 'All edges. Small fees glance right off it.', effects: resist(1) },
  leased: { name: 'Leased', title: 'Fully Insured', flavor: 'Comprehensive coverage, zero deductible. Dents buff right out.', effects: hardened(2) },
  closing: { name: 'Closing', title: 'Signed and Sealed', flavor: 'Every term has a clawback clause. Read the fine print, if you can find it.', effects: pitback(2) },
  waterlogged: { name: 'Waterlogged', title: 'Salvage Rights Pending', flavor: 'Three hundred years at the bottom of the sea. It will not catch, and it will not dry.', effects: soaked() },
  protected: { name: 'Protected', title: 'On the List', flavor: 'Touch it and the paperwork alone will bankrupt you.', effects: resist(2) },
  vested: { name: 'Vested', title: 'Fully Matched', flavor: 'It does nothing at all, and every quarter it is worth a little more.', effects: interest(25, 4) },
  greenlit: { name: 'Greenlit', title: 'Fast-Tracked', flavor: 'Approved, staffed and moving before you have read the proposal.', effects: tempo(2) },
  old_money: { name: 'Old Money', title: 'Generational', flavor: 'It was rich before your grandmother was born and it will be rich after you leave.', effects: interest(30, 5) },
  time_lock: { name: 'Time Lock', title: 'Opens at Dawn', flavor: 'Two feet of steel and a timer nobody can override. Come back in the morning.', effects: hardened(4) },
  masterpiece: { name: 'Masterpiece', title: 'Beyond Appraisal', flavor: 'The price tag is a velvet rope. Nobody gets close enough to bargain.', effects: resist(3) },
  cursed_relic: { name: 'Cursed Relic', title: 'Unearthed', flavor: 'The tomb was burning when they found it. It has not stopped since.', effects: fireproof() },
};

// The rules the first cards were written in (`k` and `vars`), as effects: a card from an older save or export that
// still names one (and has no effects of its own) plays it this way.
export const OLD_RULES = { pitback: (v) => pitback(v.n || 1), interest: (v) => interest(v.per || 20, v.max || 3), fireproof, hardened: (v) => hardened(v.turns || 3), wet: soaked, resist: (v) => resist(v.n || 1), tempo: (v) => tempo(Math.max(2, v.every || 3)) };
