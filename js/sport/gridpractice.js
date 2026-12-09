// GL-4 practice (docs/GRIDIRON.md Stage 33): a staff learns its book by playing it, in the game's own engine, its own
// men on both sides of the ball. Each rep is a snap of one of its plays against a defensive call at one of the play's
// situations (its tags, GK-33), worth to the offence what it gained against what the down needed, and the opposite to
// the defence. What a play has been worth over its reps, against the rest, is its grade for this team.
//
// Training camp: many games' worth of reps (TUNING.gridiron.campGames), the team's offence against its own defence, over
// the plays and calls that fit its men best; the book is chosen again with the grades. The preseason: three games'
// worth against three other teams, its book's plays only, and only a small targeted change to the book after it (at
// most a few plays swapped, the worst for the best that came out of it). Through the season: a few games' worth a day
// between games (dayGames), the practice squad running the next opponent's plays from its tape (the plays its book
// favours) against the team, both ways; what comes of it is the week's plan, a liking for each of its plays against them
// that the sheet weighs (GK-26).
//
// All of it runs in the TV's spare time, a few reps a slice (ui/spare.js); none of it is needed before it is done (a
// staff without its grades goes by its men's fit). Run whole by tools/book-camp.mjs.

import { playSnap, MID } from './gridsim.js';
import { GRID } from '../content/gridteams.js';
import { FORMATIONS, PACKAGES, sided, defenceBook } from '../content/gridbook.js';
import { playbook, sitOf } from '../content/gridplaybook.js';
import { teamBook, offFit, defFit, setGrades, gradesOf, setBook, setPlan, BOOK_MAX, unfix } from './gridstaff.js';
import { TUNING } from '../content/tuning.js';
import { RNG } from '../util.js';
import { seasonOn } from './gridyear.js';
import { tapeOf } from './gridsave.js';

export const SNAPS_A_GAME = 65;
const T = () => TUNING.gridiron;
// a team's men for a snap: the passer and the line from the squad, the skill places by the formation's roles and the
// defence's places by its package, each the best healthy man at that position not already on (GT-9)
const ROLE_POS = { rb: ['RB', 'FB'], fb: ['FB', 'RB'], wr: ['WR'], te: ['TE'], ol: ['LG', 'RG', 'C', 'LT', 'RT'] }, DPOS = { DE: ['DE', 'OLB', 'DT'], DT: ['DT', 'NT', 'DE'], NT: ['NT', 'DT'], OLB: ['OLB', 'DE', 'MLB'], MLB: ['MLB', 'OLB'], CB: ['CB', 'FS', 'SS'], FS: ['FS', 'SS', 'CB'], SS: ['SS', 'FS', 'CB'] };
function menFor(t, want, fixed = []) { const R = [...t.squad, ...t.bench], used = new Set(fixed); return want.map((poss) => { for (const pos of poss) { const i = R.findIndex((p, j) => p.pos === pos && !used.has(j)); if (i >= 0) { used.add(i); return R[i]; } } return R[0]; }); }
const offMen = (t, p) => { const roles = FORMATIONS[p.formation]?.roles || { 1: 'rb', 2: 'wr', 3: 'wr', 4: 'wr', 5: 'te' }, sk = menFor(t, [1, 2, 3, 4, 5].map((n) => ROLE_POS[roles[n]] || ['WR']), [0, 6, 7, 8, 9, 10]); return [t.squad[0], ...sk, ...t.squad.slice(6, 11)]; };
const defMen = (t, d) => menFor(t, (PACKAGES[d.pkg]?.places || PACKAGES.base43.places).map((pos) => DPOS[pos] || [pos]));
// one rep: the offence's play against the defence's call at one of the play's situations → what it was worth to the
// offence (a success by the down's need, and the yards)
function rep(rng, to, p, td, d, n) {
  const key = p.sit?.length ? p.sit[n % p.sit.length] : '1:lg:own:norm', S = sitOf(key), dir = n % 2 ? 1 : -1, dz = sided(p.design, dir);
  const r = playSnap({ rng, T: T(), play: 'dive', design: dz, ddesign: d, def: d.call, yl: S.yl, w0: MID + dir * 4, dir, form: dz.form, pers: dz.pers, down: S.down, togo: S.togo, lite: true, off: offMen(to, p), dfn: defMen(td, d), num: () => 1 });
  const yds = r.poss === 1 ? -10 : r.td === 0 ? 25 : Math.max(-8, Math.min(25, r.d)), need = S.down === 1 ? 0.4 * S.togo : S.down === 2 ? 0.6 * S.togo : S.togo;
  return (yds >= need ? 1 : 0) + yds / 20;
}
// a session of reps: offence plays × defence calls, n reps, the offence's team and the defence's; → a step(ms) that does
// as many as the time allows and says when it is done, and the tallies
function session(seed, offTi, offPlays, defTi, defCalls, n) {
  const rng = new RNG(seed >>> 0), to = GRID[offTi], td = GRID[defTi], tally = { off: {}, def: {} }; let i = 0;
  const step = (ms = Infinity) => { const t0 = Date.now(); while (i < n && Date.now() - t0 < ms) { const p = offPlays[i % offPlays.length], d = defCalls[(i * 7 + Math.floor(i / offPlays.length)) % defCalls.length], v = rep(rng, to, p, td, d, i);
      (tally.off[p.id] ||= [0, 0]); tally.off[p.id][0] += v; tally.off[p.id][1]++; (tally.def[d.id] ||= [0, 0]); tally.def[d.id][0] -= v; tally.def[d.id][1]++; i++; } return i >= n; };
  return { step, tally, done: () => i >= n };
}
// tallies → grades (each its worth over the rest's, scaled to sit beside the men's fit; a play with few reps counts for less)
const graded = (tl, k = 0.25) => { const all = Object.values(tl), m = all.reduce((a, [s, c]) => a + s, 0) / Math.max(1, all.reduce((a, [, c]) => a + c, 0)), o = {}; for (const [id, [s, c]] of Object.entries(tl)) o[id] = (s / c - m) * k * Math.min(1, c / 4); return o; };
const merge = (a = {}, b = {}, w = 0.5) => { const o = { ...a }; for (const [id, g] of Object.entries(b)) o[id] = id in o ? o[id] * (1 - w) + g * w : g * w; return o; };
const byId = () => new Map([...playbook(), ...defenceBook()].map((p) => [p.id, p]));
// GL-4 training camp: the plays and calls that fit its men best, its offence against its own defence
export function camp(ti, games = T().campGames ?? 20, seed = 0) {
  const t = GRID[ti], offPlays = playbook().filter((p) => p.gen && p.sit?.length).sort((a, b) => offFit(t, b) - offFit(t, a)).slice(0, Math.round(BOOK_MAX * 1.6));
  const defCalls = defenceBook().slice().sort((a, b) => defFit(t, b) - defFit(t, a)).slice(0, Math.round(BOOK_MAX * 1.2));
  const s = session((seed * 7919 + ti * 131) >>> 0, ti, offPlays, ti, defCalls, Math.round(games * SNAPS_A_GAME));
  return { ...s, finish: () => { unfix(ti); setGrades(ti, { off: graded(s.tally.off), def: graded(s.tally.def), camp: true }); return teamBook(ti); } };
}
// GL-4 the preseason: three games' worth against three other teams, its own book only; then at most a few plays swapped
export function preseason(ti, games = T().preGames ?? 3, seed = 0) {
  const b = teamBook(ti), M = byId(), offPlays = [...b.off].map((id) => M.get(id)).filter((p) => p?.design), defCalls = [...b.def].map((id) => M.get(id)).filter(Boolean), opps = [1, 2, 3].map((j) => (ti + j * 5) % GRID.length);
  const per = Math.round((games * SNAPS_A_GAME) / opps.length), ss = opps.flatMap((o, j) => [session(seed * 31 + ti * 17 + j, ti, offPlays, o, callsOwn(o), per), session(seed * 37 + ti * 19 + j, o, playsOwn(o), ti, defCalls, per)]);
  return { step: (ms = Infinity) => { const t0 = Date.now(); for (const s of ss) { if (s.done()) continue; if (!s.step(ms - (Date.now() - t0))) return false; } return true; }, done: () => ss.every((s) => s.done()),
    finish: () => { const g0 = gradesOf(ti) || {}, offT = {}, defT = {}; ss.forEach((s, j) => { Object.assign(j % 2 ? defT : offT, j % 2 ? s.tally.def : s.tally.off); });
      setGrades(ti, { ...g0, off: merge(g0.off, graded(offT, 0.4), 0.6), def: merge(g0.def, graded(defT, 0.4), 0.6) });
      const want = teamBook(ti, gradesOf(ti)), swap = T().preSwaps ?? 8; setBook(ti, { off: limited(b.off, want.off, swap, gradesOf(ti).off), def: limited(b.def, want.def, swap, gradesOf(ti).def) }); return teamBook(ti); } };
}
// (the targeted change: at most n of the plays the new grades want in, for the n the team grades worst that they want out)
function limited(old, want, n, g = {}) { const ins = [...want].filter((id) => !old.has(id)).sort((a, b) => (g[b] ?? 0) - (g[a] ?? 0)).slice(0, n), outs = [...old].filter((id) => !want.has(id)).sort((a, b) => (g[a] ?? 0) - (g[b] ?? 0)).slice(0, ins.length), o = new Set(old); for (const id of outs) o.delete(id); for (const id of ins) o.add(id); return o; }
// (a preseason game: the other team calls from its own book, its staff's choice; this team sees only how its own plays
// went against what came at it, never the book)
const playsOwn = (ti) => { const M = byId(); return [...teamBook(ti).off].map((id) => M.get(id)).filter((p) => p?.design).sort((a, b) => offFit(GRID[ti], b) - offFit(GRID[ti], a)).slice(0, 80); };
const callsOwn = (ti) => { const M = byId(); return [...teamBook(ti).def].map((id) => M.get(id)).filter(Boolean).sort((a, b) => defFit(GRID[ti], b) - defFit(GRID[ti], a)).slice(0, 60); };
// GL-9 the scout team knows an opponent only from film: what it called in its last games (the save's calls,
// gridsave.js), the plays called most run most. Nobody sees another team's book. With little film there is little to
// scheme against: the week is built off scouting itself first (the team's own calls on film, else its own book: what
// it does, run at it), the opponent's film mixed in by how much of it there is (FILM_FULL snaps for the film alone)
export const FILM_FULL = 150;
const filmOf = (W, M, n, ok) => Object.entries(W).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).flatMap(([id, c]) => (M.get(id) && ok(M.get(id)) ? Array(Math.min(3, c)).fill(M.get(id)) : []));
const snapsIn = (W) => Object.values(W).reduce((a, c) => a + c, 0);
export function scoutTeam(ti, opp, side) {
  const M = byId(), ok = side === 'off' ? (p) => !!p.design?.spots : () => true, n = side === 'off' ? 80 : 60;
  const theirs = filmOf(tapeOf(opp)[side], M, n, ok), share = theirs.length ? Math.min(1, snapsIn(tapeOf(opp)[side]) / FILM_FULL) : 0;
  const self0 = filmOf(tapeOf(ti)[side], M, n, ok), self = self0.length >= 20 ? self0 : side === 'off' ? playsOwn(ti) : callsOwn(ti);
  if (share >= 1) return { list: theirs, share }; if (share <= 0) return { list: self, share };
  const N = Math.max(theirs.length, self.length) * 2, list = []; let a = 0, b = 0; // (the two woven together in their shares)
  for (let i = 0; i < N; i++) { if (Math.floor((i + 1) * share) > Math.floor(i * share)) list.push(theirs[a++ % theirs.length]); else list.push(self[b++ % self.length]); }
  return { list, share };
}
// GL-4 the week's practice against the next opponent: the scout team runs what it knows of them (scoutTeam), both ways;
// → the week's plan (scout: how much of it came from their film)
export function weekPractice(ti, opp, days = 3, games = T().dayGames ?? 3, seed = 0) {
  const n = Math.round((days * games * SNAPS_A_GAME) / 2), M = byId(), b = teamBook(ti), mineO = [...b.off].map((id) => M.get(id)).filter((p) => p?.design), mineD = [...b.def].map((id) => M.get(id)).filter(Boolean);
  const sd = scoutTeam(ti, opp, 'def'), so = scoutTeam(ti, opp, 'off');
  const a = session(seed * 41 + ti * 23 + opp, ti, mineO, opp, sd.list, n), d = session(seed * 43 + ti * 29 + opp, opp, so.list, ti, mineD, n);
  return { step: (ms = Infinity) => { const t0 = Date.now(); return a.step(ms) && d.step(ms - (Date.now() - t0)); }, done: () => a.done() && d.done(), finish: () => { const plan = { off: graded(a.tally.off, 0.3), def: graded(d.tally.def, 0.3), scout: [sd.share, so.share] }; setPlan(ti, opp, plan); return plan; } };
}
// run a practice whole, at once (the tools and the tests)
export const runWhole = (job) => { job.step(Infinity); return job.finish(); };
// GL-4 GL-5 queue a season's practice in the TV's spare time (idle: ui/spare.js idleTask): camp then the preseason for
// every team not already set for the season, and the week's practice for the games coming (pairs of teams)
export function queuePractice(idle, pairs = [], season = seasonOn()) {
  GRID.forEach((t, ti) => { if (gradesOf(ti)?.camp) return; let job = null, phase = 0;
    idle(`grid:camp:${season}:${ti}`, (ms) => { if (!job) job = phase === 0 ? camp(ti, undefined, season) : preseason(ti, undefined, season); if (!job.step(ms)) return false; job.finish(); job = null; return ++phase >= 2; }); });
  for (const [a, b] of pairs) for (const [x, y] of [[a, b], [b, a]]) { let job = null; idle(`grid:week:${season}:${x}:${y}`, (ms) => { job ||= weekPractice(x, y, 3, undefined, season); if (!job.step(ms)) return false; job.finish(); return true; }); }
}
