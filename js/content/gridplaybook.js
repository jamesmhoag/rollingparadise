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
import { OFF_PERS, offenceBook } from './gridbook.js';
import { PRACTICE } from './gridpractice.js';

// personnel (as football names it: backs then tight ends): who is on the field. sub: the squad's place taken by a man
// off the bench (BENCH: 0 QB, 1 RB, 2 WR, 3 OL, 4 DL, 5 DB, after the squad's 22): 21 brings the bench back in as a
// fullback for the third receiver; 12 a lineman in as a second tight end for him; 10 the bench receiver for the tight end
// (GK-20: 13 brings the bench lineman and the bench defensive lineman on as the second and third ends; 20 the bench back
// and receiver; 22 the bench back as the fullback and the bench lineman as the second end)
export const PERSONNEL = Object.fromEntries(Object.entries(OFF_PERS).map(([k, v]) => [k, v.sub]));
// the formations each personnel group lines up in (the engine's bases; the book's own formations: content/gridbook.js)
export const FORMS_OF = { 11: ['under', 'gun', 'pistol'], 21: ['iform', 'jumbo', 'pistol'], 12: ['under', 'gun', 'pistol'], 10: ['gun', 'pistol'], 13: ['under', 'pistol'], 20: ['gun', 'pistol'], 22: ['iform', 'jumbo'] };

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
  screen: R('out', 'agi', 'verticals', [[11, 'gun'], [10, 'gun'], [11, 'pistol']]), // (PC-1 a throw behind the line: an outside run's family)
  hail: R('deep', 'spd', null, [[10, 'gun'], [11, 'gun']], { hail: true }),
};
// the playbook: every scheme from every personnel and formation it is run from
export const PLAYBOOK = Object.entries(SCHEMES).flatMap(([sim, s]) => s.forms.map(([pers, form]) => ({ id: `${sim}/${pers}/${form}`, sim, pers: String(pers), form, ...s })));
// GK-17 and the plays drawn up in Build → Playbook (content/griddesigns.js), every team's too: each as its own entry,
// its sim the design's ('dz:' and its id), its flip another design or a scheme
let BOOK = null, BOOK_KEY = [];
export const PRACTICE_CUT = 1.5; // (yards a carry in practice under which a run is cut)
export function playbook() {
  const ents = Object.entries(DESIGNS); if (BOOK && BOOK_KEY.length === ents.length && ents.every(([k, v], i) => BOOK_KEY[i][0] === k && BOOK_KEY[i][1] === v)) return BOOK; BOOK_KEY = ents; // (rebuilt when a drawn play is added, removed or replaced: the editor replaces a design whole)
  const dz = Object.entries(DESIGNS).filter(([, d]) => d && d.side === 'off').map(([id, d]) => ({ id: `dz/${id}`, sim: `dz:${id}`, pers: String(d.pers || '11'), form: d.form || 'gun', call: d.call || 'tec', flip: d.flip ? (DESIGNS[d.flip] ? `dz:${d.flip}` : d.flip) : null, design: d, name: d.name, ...tagsOf(d) }));
  // (GK-26 a run that loses ground in practice is not on any sheet: the engine cannot block that concept from there)
  const gen = offenceBook().map((p) => (PRACTICE[p.id] != null ? { ...p, grade: PRACTICE[p.id] } : p)).filter((p) => p.grade == null || p.grade >= PRACTICE_CUT);
  BOOK = [...gen, ...dz]; BY_ID = new Map(BOOK.map((p) => [p.id, p])); for (const p of PLAYBOOK) BY_ID.set(p.id, p); return BOOK; // (GK-24 the book: every concept from every personnel and formation; the old schemes stay for the last heave)
}
let BY_ID = new Map();
export const playOf = (id) => { playbook(); return BY_ID.get(id); };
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
  // (GK-22 the big groups and the jumbo looks are for a yard to go, the goal line and running the clock out; the quick
  // outs for stopping the clock)
  if (p.formation && (['13', '23', '30', '31'].includes(p.pers) || ['jumbo', 'jumbo6', 'goalLine'].includes(p.formation)) && !(togo <= 2 || toGoal <= 5 || S.protect)) return false;
  if (p.sideline && !(S.chase || (down >= 3 && togo >= 3 && togo <= 9))) return false;
  if (S.last && toGoal > 25) return false;
  if (p.inches && !(togo <= 1 && (down >= 3 || yl >= 97))) return false;
  if (p.room && p.room > toGoal + 8) return false; // (no room behind the defence for it)
  if (zone === 'goal' && (p.edge || p.room || p.o === 'screen')) return false; // (backed up: nothing that loses ground toward the end zone)
  if (S.protect) return run && !p.edge ? true : p.o === 'quick' && down >= 3;
  if (S.chase) return !run || (togo <= 2 && p.short) || (p.passLook && togo >= 8);
  if (zone === 'goal' && run) return true; // (GK-3 backed up on its own goal line: runs for breathing room, any down)
  if (togo <= 2) return run ? p.short : (togo === 2 || down <= 2) && (p.o === 'quick' && p.short || (down <= 2 && p.o === 'pa')); // (a yard to go: run it; two: the quick game too)
  if (zone === 'mid' && p.o === 'deep' && togo < 10 && !S.chase) return false; // (around midfield: short and sure, into field-goal range)
  if (down === 1) return togo <= 12 ? !p.hail : !run || p.passLook;
  if (down === 2) return togo <= 6 ? true : togo <= 10 ? p.o !== 'in' || p.passLook || p.call === 'agi' : !run || p.passLook;
  // third (and fourth, when going for it)
  if (togo <= 4) return p.short || p.o === 'quick' || p.call === 'agi';
  if (togo <= 8) return !run || p.passLook;
  return (!run && p.o !== 'quick') || p.passLook || p.sim === 'stick';
}
// ---- GK-33 every play tagged for its situations, once: the downs, the distances, the field and the clock it fits (the
// filter above, run at each situation's middle), kept as an index so a staff looks the situation up ----
export const DISTS = { in: 1, sh: 2.5, md: 5, lg: 9, xl: 14 }, FIELDS = { bk: 5, own: 25, mid: 50, plus: 70, red: 87, gl: 97 }, CLOCKS = ['norm', 'two', 'four', 'last'];
const distOf = (t) => (t <= 1 ? 'in' : t <= 3 ? 'sh' : t <= 6 ? 'md' : t <= 10 ? 'lg' : 'xl'), fieldOf = (yl) => (yl < 10 ? 'bk' : yl < 40 ? 'own' : yl <= 60 ? 'mid' : yl < 80 ? 'plus' : yl < 95 ? 'red' : 'gl');
const clockOf = (S) => (S.last ? 'last' : S.chase ? 'two' : S.protect ? 'four' : 'norm');
export const sitKey = (S) => `${Math.min(4, S.down)}:${distOf(S.togo)}:${fieldOf(S.yl)}:${clockOf(S)}`;
const zoneOf = (yl) => (yl < 10 ? 'goal' : yl < 40 ? 'own' : yl <= 60 ? 'mid' : yl < 80 ? 'theirs' : 'red');
export const SIT_KEYS = []; for (let down = 1; down <= 4; down++) for (const d of Object.keys(DISTS)) for (const f of Object.keys(FIELDS)) for (const c of CLOCKS) SIT_KEYS.push(`${down}:${d}:${f}:${c}`);
export const sitOf = (key) => { const [down, d, f, c] = key.split(':'), yl = FIELDS[f], togo = Math.min(DISTS[d], 100 - yl); return { down: +down, togo, yl, zone: zoneOf(yl), chase: c === 'two', protect: c === 'four', last: c === 'last', late: c === 'norm' ? 0 : 0.85, m: c === 'two' ? -7 : c === 'four' ? 7 : 0 }; };
let SIT = null, SIT_BOOK = null;
// (things filed by the situations each fits: key → [things], each thing's own keys on it as .sit)
export function indexBy(list, test) { const I = new Map(SIT_KEYS.map((k) => [k, []])), reps = SIT_KEYS.map((k) => [k, sitOf(k)]); for (const p of list) { p.sit = []; for (const [k, S] of reps) if (test(p, S)) { I.get(k).push(p); p.sit.push(k); } } return I; }
// key → the plays of the whole book that fit it; and each play's own tags (p.sit: its keys; p.tags: its downs, distances,
// fields and clocks as words a search can use)
export function sitIndex() {
  const B = playbook(); if (SIT && SIT_BOOK === B) return SIT; SIT_BOOK = B; SIT = indexBy(B, fits);
  for (const p of B) { const keys = p.sit, parts = [0, 1, 2, 3].map((i) => [...new Set(keys.map((k) => k.split(':')[i]))]);
    p.tags = [...parts[0].map((d) => ['', '1st', '2nd', '3rd', '4th'][d]), ...parts[1].map((d) => ({ in: 'inches', sh: 'short', md: 'medium', lg: 'long', xl: 'very-long' })[d]), ...parts[2].map((f) => ({ bk: 'backed-up', own: 'own-territory', mid: 'midfield', plus: 'plus-territory', red: 'red-zone', gl: 'goal-line' })[f]), ...parts[3].map((c) => ({ norm: 'normal', two: 'two-minute', four: 'four-minute', last: 'last-play' })[c])]; }
  return SIT;
}
export const playsFor = (S) => sitIndex().get(sitKey(S)) || [];

// the defence's book: its calls and each one's trait in the play call (box: load up against the downhill run;
// zone: stay home, everyone his area, against the misdirection; prevent: a lid on it, against the perimeter and the
// deep game; man and the blitz: press and pressure, against the timing game)
export const DEF_BOOK = { box: 'pow', zone: 'agi', prevent: 'spd', man: 'tec', blitz: 'tec' };
export function defFits(d, S) {
  const toGoal = 100 - S.yl;
  if (d === 'prevent') return (S.protect && S.late > 0.6) || (S.last && toGoal > 25) || (S.down >= 3 && S.togo >= 15 && S.late > 0.5);
  if (S.last && toGoal > 25) return false;
  if (d === 'box') return S.togo <= 6 || toGoal <= 10 || S.protect || (S.down <= 2 && S.togo <= 10); /* (GK-46 and the early downs: the run's downs) */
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
