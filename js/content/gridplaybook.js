// GK-13 Grid Iron's playbook (docs/GRIDIRON.md Stage 29). A play is everything the eleven do: the personnel on the
// field, the formation they line up in, the scheme (the engine's play: its gaps, its blocking, its routes, its
// protection: sport/gridsim.js RUNS and PASSES), the side it goes to (rolled at the call by the field) and what it can
// become at the line (its flip: the same look the other way, a counter, a check to the play that beats what they see).
// Every team runs the whole book; which plays are in the call is the situation's filter, never a tendency.
//
// call: the play's trait in the play call (the 'call' matchup, content/gridmatch.js): pow a downhill run, agi
// misdirection (a counter, the trap, the draw, the screen, play action), spd the perimeter and the vertical game, tec
// the timing game. o: the old family (the read and the stats use it). flip: the play it turns into when the call does
// not fit what the situation says the defence will do.

import { DESIGNS, tagsOf } from './griddesigns.js';

// personnel (as football names it: backs then tight ends): who is on the field. sub: the squad's place taken by a man
// off the bench (BENCH: 0 QB, 1 RB, 2 WR, 3 OL, 4 DL, 5 DB, after the squad's 22): 21 brings the bench back in as a
// fullback for the third receiver; 12 a lineman in as a second tight end for him; 10 the bench receiver for the tight end
export const PERSONNEL = { 11: {}, 21: { 4: 1 }, 12: { 4: 3 }, 10: { 5: 2 } };
// the formations each personnel group lines up in
export const FORMS_OF = { 11: ['under', 'gun', 'pistol'], 21: ['iform', 'jumbo'], 12: ['under', 'pistol'], 10: ['gun'] };

// the schemes, each with the personnel and formations it is run from (forms: [personnel, formation])
const R = (o, call, flip, forms, tags = {}) => ({ o, call, flip, forms, ...tags });
export const SCHEMES = {
  // runs
  dive: R('in', 'pow', 'divecounter', [[11, 'under'], [11, 'pistol'], [12, 'under'], [21, 'iform'], [21, 'jumbo']], { short: true }),
  divecounter: R('in', 'agi', 'dive', [[11, 'under'], [11, 'pistol'], [12, 'under'], [21, 'iform']], { short: true }),
  iso: R('in', 'pow', 'trap', [[21, 'iform'], [21, 'jumbo']], { short: true }),
  trap: R('in', 'agi', 'iso', [[11, 'under'], [11, 'gun'], [12, 'under'], [21, 'iform']], { short: true }),
  power: R('out', 'pow', 'counter', [[21, 'iform'], [21, 'jumbo']], { short: true }),
  counter: R('out', 'agi', 'power', [[11, 'under'], [11, 'pistol'], [12, 'under'], [21, 'iform']], { short: true }),
  offtackle: R('out', 'pow', 'offtacklecounter', [[11, 'under'], [11, 'pistol'], [11, 'gun'], [12, 'under'], [21, 'iform']]),
  offtacklecounter: R('out', 'agi', 'offtackle', [[11, 'under'], [11, 'pistol'], [12, 'under'], [21, 'iform']]),
  sweep: R('out', 'spd', 'sweepcounter', [[11, 'under'], [11, 'pistol'], [12, 'under'], [21, 'iform']], { edge: true }),
  sweepcounter: R('out', 'agi', 'sweep', [[11, 'under'], [11, 'pistol'], [12, 'under']], { edge: true }),
  toss: R('out', 'spd', 'endaround', [[11, 'under'], [12, 'under'], [21, 'iform']], { edge: true }),
  endaround: R('out', 'agi', 'toss', [[11, 'under'], [11, 'gun'], [11, 'pistol'], [10, 'gun']], { edge: true }),
  fbdive: R('in', 'pow', 'iso', [[21, 'jumbo'], [21, 'iform']], { short: true, inches: true }),
  // GK-1 the draw: a run off a pass look (the drop, the line setting to pass protect, the back holding as if to block)
  draw: R('in', 'agi', 'screen', [[11, 'gun'], [10, 'gun']], { passLook: true }),
  // passes (drop, protection and routes in the engine's PASSES)
  quick: R('quick', 'tec', 'screen', [[11, 'gun'], [11, 'under'], [11, 'pistol'], [10, 'gun'], [12, 'under']], { short: true }),
  stick: R('quick', 'tec', 'draw', [[11, 'gun'], [11, 'pistol'], [10, 'gun'], [12, 'under']]),
  mesh: R('quick', 'tec', 'pashot', [[11, 'gun'], [10, 'gun']]),
  smash: R('deep', 'spd', 'screen', [[11, 'gun'], [11, 'under'], [10, 'gun']], { room: 12 }),
  verticals: R('deep', 'spd', 'draw', [[11, 'gun'], [10, 'gun']], { room: 25 }),
  pashot: R('pa', 'agi', 'quick', [[11, 'under'], [12, 'under'], [21, 'iform'], [11, 'pistol']], { room: 20 }),
  screen: R('screen', 'agi', 'verticals', [[11, 'gun'], [10, 'gun'], [11, 'pistol']]),
  hail: R('deep', 'spd', null, [[10, 'gun'], [11, 'gun']], { hail: true }),
};
// the playbook: every scheme from every personnel and formation it is run from
export const PLAYBOOK = Object.entries(SCHEMES).flatMap(([sim, s]) => s.forms.map(([pers, form]) => ({ id: `${sim}/${pers}/${form}`, sim, pers: String(pers), form, ...s })));
// GK-17 and the plays drawn up in Build → Playbook (content/griddesigns.js), every team's too: each as its own entry,
// its sim the design's ('dz:' and its id), its flip another design or a scheme
let BOOK = null, BOOK_KEY = '';
export function playbook() {
  const key = JSON.stringify(DESIGNS); if (BOOK && key === BOOK_KEY) return BOOK; BOOK_KEY = key;
  const dz = Object.entries(DESIGNS).filter(([, d]) => d && d.side === 'off').map(([id, d]) => ({ id: `dz/${id}`, sim: `dz:${id}`, pers: String(d.pers || '11'), form: d.form || 'gun', call: d.call || 'tec', flip: d.flip ? (DESIGNS[d.flip] ? `dz:${d.flip}` : d.flip) : null, design: d, name: d.name, ...tagsOf(d) }));
  return (BOOK = [...PLAYBOOK, ...dz]);
}
export const playOf = (id) => playbook().find((p) => p.id === id);
// the defences drawn up, by the family each is called as
export const defDesigns = (fam) => Object.entries(DESIGNS).filter(([, d]) => d && d.side === 'def' && d.call === fam).map(([id, d]) => ({ id, ...d }));

// GK-14 the situation's filter: which plays are good things to do here. S: { down, togo, yl (own goal 0 … 100),
// zone, chase, protect, late, last (the last play of a half), mustGain }. A play fits or it does not; nothing here is a
// chance. Football's own sense of it: short yardage wants the downhill runs and the quick game; a long way to go the
// passes that go that far, the screen and the draw to catch the rush; backed up on its own goal line no deep drops and
// nothing run behind the line toward the end zone; in the red zone no room for the verticals; chasing late the clock
// stops (passes, the sideline), protecting late it runs (runs, the quick game, nothing deep)
export function fits(p, S) {
  const { down, togo, yl, zone } = S, toGoal = 100 - yl, run = p.o === 'in' || p.o === 'out';
  if (p.hail) return !!S.last && toGoal > 25;
  if (S.last && toGoal > 25) return false;
  if (p.inches && !(togo <= 1 && (down >= 3 || yl >= 97))) return false;
  if (p.room && p.room > toGoal + 8) return false; // (no room behind the defence for it)
  if (zone === 'goal' && (p.edge || p.room || p.o === 'screen')) return false; // (backed up: nothing that loses ground toward the end zone)
  if (S.protect) return run && !p.edge ? true : p.o === 'quick' && down >= 3;
  if (S.chase) return !run || (togo <= 2 && p.short) || (p.passLook && togo >= 8);
  if (togo <= 2) return run ? p.short : (togo === 2 || down <= 2) && (p.o === 'quick' && p.short || (down <= 2 && p.o === 'pa')); // (a yard to go: run it; two: the quick game too)
  if (zone === 'mid' && p.o === 'deep' && togo < 10 && !S.chase) return false; // (around midfield: short and sure, into field-goal range)
  if (down === 1) return togo <= 12 ? !p.hail : !run || p.passLook;
  if (down === 2) return togo <= 6 ? true : togo <= 10 ? p.o !== 'in' || p.passLook || p.call === 'agi' : !run || p.passLook;
  // third (and fourth, when going for it)
  if (togo <= 4) return p.short || p.o === 'quick' || p.call === 'agi';
  if (togo <= 8) return !run || p.passLook;
  return (!run && p.o !== 'quick') || p.passLook || p.sim === 'stick';
}
// the defence's book: its calls and each one's trait in the play call (box: load up against the downhill run;
// zone: stay home, everyone his area, against the misdirection; prevent: a lid on it, against the perimeter and the
// deep game; man and the blitz: press and pressure, against the timing game)
export const DEF_BOOK = { box: 'pow', zone: 'agi', prevent: 'spd', man: 'tec', blitz: 'tec' };
export function defFits(d, S) {
  const toGoal = 100 - S.yl;
  if (d === 'prevent') return (S.protect && S.late > 0.6) || (S.last && toGoal > 25) || (S.down >= 3 && S.togo >= 15 && S.late > 0.5);
  if (S.last && toGoal > 25) return false;
  if (d === 'box') return S.togo <= 6 || toGoal <= 10 || S.protect;
  if (d === 'blitz') return S.togo >= 3 || toGoal <= 10;
  return true;
}
// what the down says the defence will do (the situation is the roller here): its weight on each counter for the play
// call's matchup (pow: they will load the box; agi: stay home; spd: keep a lid on it; tec: press and pressure). It is
// how plainly the down and distance, the field and the clock say run or pass, short or deep.
export function downSays(S) {
  const toGoal = 100 - S.yl, longWay = Math.min(1, Math.max(0, (S.togo - 3) / 12)), short = Math.max(0, 1 - (S.togo - 1) / 4);
  const pow = 0.2 + short * 0.8 + (toGoal <= 5 ? 0.5 : 0) + (S.protect ? 0.4 : 0);
  const spd = 0.15 + longWay * 0.6 + (S.chase ? 0.6 * S.late : 0) + (toGoal > 40 && S.down >= 3 ? 0.15 : 0);
  const tec = 0.2 + (S.down >= 3 ? 0.35 : 0) * (1 - short) + (S.togo >= 4 && S.togo <= 10 ? 0.25 : 0);
  const agi = 0.35;
  return { pow, agi, spd, tec };
}
