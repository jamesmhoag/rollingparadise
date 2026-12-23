// GK-40 the staff's read (docs/GRIDIRON.md Stage 40): a play is called for how well it is expected to do against what
// the other side is expected to call, and the other side does the same. Both read the same situation, and each knows
// the other knows it, so the situation is what each expects of the other, not a rule of what to call.
//
//   1. What the other side will call: its film (what it called in this kind of situation, sitClass: down, distance,
//      field) and what it has called so far today, over a prior of what the situation says (the defence: the down's
//      weights on its families; the offence: what the league's book has for this situation in the personnel it has on).
//      The defence sees the offence's personnel come on (nobody changes twice), so it expects only that personnel's
//      plays.
//   2. What each of our calls is worth against each thing they may call: our outcomes (the week's practice against
//      their film, and today's snaps), each over a prior from the call table (content/gridmatch.js call: what beats
//      what) until there are reps enough to say otherwise.
//   3. Each call's worth is its worth against their calls, weighed by how likely each is; the sheet is the best four
//      (each its own concept or front and cover, the offence's all from one personnel group) and one of them is called.
// No count of runs or passes: if all four are runs, they are the four runs that should beat what is coming.
import { TUNING } from '../content/tuning.js';
import { GRID_MATCH } from '../content/gridmatch.js';
import { DEF_BOOK } from '../content/gridplaybook.js';
import { epOf, wpOf } from './gridepa.js';
import { KO_YL } from '../content/gridep.js';

export const FAMS = ['box', 'zone', 'man', 'blitz', 'prevent'], OS = ['in', 'out', 'quick', 'deep', 'screen', 'pa'];
// (the kind of play each family of plays mostly is in the call table: the inside run downhill, the outside run and the
// deep ball on the perimeter, the quick game timing, the screen and play action misdirection)
export const O_TRAIT = { in: 'pow', out: 'spd', quick: 'tec', deep: 'spd', screen: 'agi', pa: 'agi' };
const TR = ['pow', 'agi', 'spd', 'tec'];
const relOf = (trait, fam) => (TUNING.gridMatch?.call?.rel?.[trait] ?? GRID_MATCH.call.rel[trait])?.[TR.indexOf(DEF_BOOK[fam])] ?? 'E';
// (the call table's word on a play of this trait against this family: +1 it beats it, -1 it is beaten, 0 neither)
export const edgeOf = (trait, fam) => { const r = relOf(trait, fam); return r === 'L' ? 1 : r === 'C' ? -1 : 0; };

// (the kind of play's own record at this down and distance: the mean over the practice reps and today's snaps; null with none)
export const kindAt = (ob, tob, key) => { const [m = 0, n = 0] = ob?.[key] || [], [s2 = 0, n2 = 0] = tob?.[key] || []; return n + n2 ? (m * n + s2) / (n + n2) : null; };
// (a rep's worth, as practice scores one: made what the down needed (1 or 0) and a twentieth of its yards)
export const worthOf = (yds, down, togo) => ((yds ?? 0) >= (down === 1 ? 0.4 * togo : down === 2 ? 0.6 * togo : togo) ? 1 : 0) + Math.max(-0.5, Math.min(1.25, (yds ?? 0) / 20));
export const PRIOR_REPS = 3, PRIOR_EDGE = 0.25, PRIOR_FILM = 4; // (how many reps the call table's word counts for; how far it moves a worth; how many snaps the situation's own say counts for)

// ---- GK-46 the kind of play the situation wants, in order (both staffs read it the same way): the coordinator's own
// order of preference, a rule of thumb like going for it or the field goal, not a chance; the call is the first kind
// that is not beaten by what the defence is expected to call, and that has not been out-done today by one below it ----
export const KINDS = ['run', 'draw', 'pa', 'quick', 'deep', 'screen'];
export const kindOf = (p) => (p.o === 'pa' ? 'pa' : p.o === 'screen' ? 'screen' : p.o === 'in' || p.o === 'out' ? (p.passLook ? 'draw' : 'run') : p.o);
export function intent(S) {
  const toGoal = 100 - (S.yl ?? 25), d = S.down ?? 1, g = S.togo ?? 10;
  if (toGoal <= 5 || (S.yl ?? 25) <= 10) return ['run', 'pa', 'quick']; // (the goal line, either end)
  if (d === 1) return g <= 10 ? ['run', 'pa', 'quick'] : ['quick', 'run', 'pa'];
  if (d === 2) return g <= 3 ? ['run', 'pa', 'quick'] : g <= 7 ? ['run', 'quick', 'pa'] : ['quick', 'deep', 'draw'];
  return g <= 2 ? ['run', 'quick'] : g <= 6 ? ['quick', 'deep'] : ['deep', 'quick', 'draw']; // (third and fourth: past the sticks; PC-1 the screen is an outside run's)
}
// (the families of play (OS) a kind is)
export const KIND_OS = { run: ['in', 'out'], draw: ['in'], pa: ['pa'], quick: ['quick'], deep: ['deep'], screen: ['screen'] };

// ---- CI-1 … CI-3 (docs/GRIDIRON-CALLING-PROPOSAL.md): a call is worth what it nets ----
// CI-1 what a snap nets, read off the field's levels: 0 a turnover, 1 a loss, 2 an incremental gain (short of the line
// to gain), 3 a chunk (the line to gain or past it), 4 a shot (to where the deepest man played at the snap, or past it)
export const LEVELS = ['to', 'loss', 'inc', 'chunk', 'shot'];
export const levelOf = (o) => (o.to ? 0 : (o.yds ?? 0) < 0 ? 1 : o.deep != null && o.yds >= Math.max(o.togo ?? 10, o.deep) ? 4 : o.yds >= (o.togo ?? 10) ? 3 : 2);
// CI-2 a play's record: its snaps, and for each level [snaps, yards, seconds the play ran, snaps the clock ran on after]
// (a flat array: [n, then the five levels' four each]); an older record (a mean and its reps) is no record
export const isNet = (x) => Array.isArray(x) && x.length === 21;
export function addNet(M, key, o) { let x = M[key]; if (!isNet(x)) x = M[key] = Array(21).fill(0); const b = 1 + 4 * levelOf(o); x[0]++; x[b]++; x[b + 1] += o.yds ?? 0; x[b + 2] += o.secs ?? 0; x[b + 3] += o.runs ? 1 : 0; }
export const sumNets = (...xs) => { const L = xs.filter(isNet); if (!L.length) return null; const o = Array(21).fill(0); for (const x of L) for (let i = 0; i < 21; i++) o[i] += x[i]; return o; };
export const roundNet = (x) => x.map((v, i) => (i % 4 === 2 || i % 4 === 3 ? Math.round(v * 10) / 10 : v)); /* (to keep: the yards and seconds to a tenth) */
// CI-3 the win chance of the game as it stands, for the side with the ball (S: down, togo, yl, m its lead, secs left
// in the game, home +1 or −1), and after a snap that netted yds (to: the ball lost) and took secs off the clock
export const wpNow = (S) => wpOf(S.m ?? 0, epOf(S.down, S.togo, S.yl), S.secs ?? 1800, S.home ?? 0);
export function wpAfter(S, yds, to, secs) {
  const s1 = Math.max(0, (S.secs ?? 1800) - secs), yl1 = S.yl + yds, H = S.home ?? 0, m = S.m ?? 0, them = (lead, yl) => 1 - wpOf(-lead, epOf(1, 10, Math.max(1, Math.min(99, yl))), s1, -H);
  if (to) return them(m, 100 - yl1); // (theirs where it was lost)
  if (yl1 >= 100) return them(m + 7, KO_YL); // (a touchdown and its try, then their ball off the kickoff)
  if (yl1 <= 0) return them(m - 2, KO_YL + 10); // (a safety, then the free kick)
  if (yds >= S.togo) return wpOf(m, epOf(1, Math.min(10, 100 - yl1), yl1), s1, H);
  if (S.down >= 4) return them(m, 100 - yl1); // (on downs)
  return wpOf(m, epOf(S.down + 1, S.togo - yds, yl1), s1, H);
}
// (what making the down is worth here, against not: the scale the men's fit, the week's grade and the call table's word
// are read on when there is no record to say)
export const downSwing = (S) => { const d = 5 + 0.5 * (S.runoff ?? 30); return wpAfter(S, S.togo, false, d) - wpAfter(S, 0, false, d); };
// a record's worth from the game as it stands: each level's snaps at their mean yards and seconds (and the time the
// clock takes between snaps, S.runoff, on the share it ran on after), over the prior (a worth with no reps) for
// PRIOR_REPS; → { mean, sd } of the win chance it adds (sd: its snaps' spread, the record's own)
export function netWorth(x, S, prior) {
  const w0 = wpNow(S); let n = 0, s = 0, s2 = 0;
  if (isNet(x)) for (let l = 0; l < 5; l++) { const b = 1 + 4 * l, c = x[b]; if (!c) continue; const v = wpAfter(S, x[b + 1] / c, l === 0, x[b + 2] / c + (x[b + 3] / c) * (S.runoff ?? 30)) - w0; n += c; s += c * v; s2 += c * v * v; }
  return { mean: (s + prior * PRIOR_REPS) / (n + PRIOR_REPS), sd: n ? Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) * (n / (n + PRIOR_REPS)) : 0 };
}

// ---- 1. what they will call ----
// film: { [cls]: { [thing]: times } } (theirs, from the tape); today: the same from this game; prior: { [thing]: weight }
// → { [thing]: share } over the things the prior allows
export function expected(film, today, prior, cls) {
  const F = film?.[cls] || {}, D = today?.[cls] || {}, keys = Object.keys(prior).filter((k) => prior[k] > 0), P = {};
  const pTot = keys.reduce((a, k) => a + prior[k], 0) || 1; let tot = 0;
  for (const k of keys) { P[k] = (F[k] || 0) + 2 * (D[k] || 0) + PRIOR_FILM * (prior[k] / pTot); tot += P[k]; } // (today's own snaps count double: this staff, this game)
  for (const k of keys) P[k] /= tot || 1; return P;
}
// (the defence's families, by what the down says: each family's share of the down's weight on its trait; man and the
// blitz share technique's; a family the situation rules out (defFits) gets none)
export function famPrior(says, allowed) { const n = { pow: 0, agi: 0, spd: 0, tec: 0 }; for (const f of allowed) n[DEF_BOOK[f]]++; const o = {}; for (const f of FAMS) o[f] = allowed.includes(f) ? says[DEF_BOOK[f]] / (n[DEF_BOOK[f]] || 1) : 0; return o; }

// ---- 2. what our call is worth against each ----
// vs: { [key]: [mean worth, reps] } (the week's practice against them), today: { [key]: [sum, reps] } (this game);
// prior: the worth with no reps (the call table's word on top of the plays' own mean)
export function worth(vs, today, key, prior) { const [m = 0, n = 0] = vs?.[key] || [], [s2 = 0, n2 = 0] = today?.[key] || []; return (m * n + s2 + prior * PRIOR_REPS) / (n + n2 + PRIOR_REPS); }

// ---- 3. the sheet: the best four, one called ----
// cands: [[thing, value, group]] → the four best, each its own group key, best first
export function bestFour(cands) { const seen = new Set(), top = []; for (const c of cands.slice().sort((a, b) => b[1] - a[1])) { if (seen.has(c[2])) continue; seen.add(c[2]); top.push(c); if (top.length >= 4) break; } return top; }

// ---- the tally a game keeps of itself, for both staffs: what each side has called in each kind of situation, and how
// its calls did against what it met (the offence: concept against family; the defence: cover against play family) ----
// (the down and the distance band an outcome belongs to: a run's worth on 1st and 10 says little of 3rd and 9)
export const dbOf = (down, togo) => `${Math.min(3, down ?? 1)}${(togo ?? 10) <= 3 ? 's' : (togo ?? 10) <= 7 ? 'm' : 'l'}`;
export const newToday = () => ({ off: [{}, {}], def: [{}, {}], ovs: [{}, {}], dvs: [{}, {}], obs: [{}, {}], pers: [{}, {}], ocs: [{}, {}], dcs: [{}, {}] });
export function noteSnap(td, k, cls, p, dcall, yds, down, togo, net = {}) {
  if (!p || !dcall) return; const dk = 1 - k, o = p.o, fam = dcall.call, db = dbOf(down, togo), out = { yds: yds ?? 0, togo, to: !!net.to, deep: net.deep, secs: net.secs ?? 0, runs: !!net.runs }, add = (M, key) => addNet(M, key, out); /* (CI-2 what it netted, by level) */
  ((td.off[k][cls] ||= {})[o] = (td.off[k][cls][o] || 0) + 1); ((td.pers[k][`${cls}|${p.pers}`] ||= {})[o] = (td.pers[k][`${cls}|${p.pers}`][o] || 0) + 1);
  ((td.def[dk][cls] ||= {})[fam] = (td.def[dk][cls][fam] || 0) + 1);
  add(td.ovs[k], `${p.concept || p.sim}|${fam}|${db}`); add(td.dvs[dk], `${dcall.cover || fam}|${o}|${db}`); add(td.obs[k], `${o}|${db}`); add(td.obs[dk], `${o}|${db}`); /* (the defence's are the offence's outcomes too: its worth is what they take off it) */
  // GK-42b the call itself today, whatever the down and whatever it met: the concept's own snaps (the offence), the
  // cover's own (the defence)
  add(td.ocs[k], p.concept || p.sim); add(td.dcs[dk], dcall.cover || fam);
}
// GK-42b a call's worth with today in it: the practice reps against this family at this down and distance (vs), the
// game's own snaps of it against this family here (today), and every snap of it today on any down against anything
// (own: the call itself, called and seen to work or not), each of today's counting double (this staff, this game, as
// GK-40's today), over the prior
export function worthToday(vs, today, key, own, prior) { const [m = 0, n = 0] = vs?.[key] || [], [s2 = 0, n2 = 0] = today?.[key] || [], [s3 = 0, n3 = 0] = own || []; return (m * n + s2 + s3 + prior * PRIOR_REPS) / (n + n2 + n3 + PRIOR_REPS); } /* (GK-46 a snap today is one snap: one play over what was expected is one play) */
