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
import { teamBook, offFit, defFit, setGrades, gradesOf, setBook, setPlan, BOOK_MAX, DEF_MAX, unfix, sitClass, learnOf, setLearn, sawRoll, placeNeed } from './gridstaff.js';
import { TUNING } from '../content/tuning.js';
import { RNG } from '../util.js';
import { seasonOn } from './gridyear.js';
import { tapeOf, snapsOf } from './gridsave.js';
import { addNet, roundNet, isNet } from './gridread.js';

export const SNAPS_A_GAME = 65;
const T = () => TUNING.gridiron;
// a team's men for a snap: the passer and the line from the squad, the skill places by the formation's roles and the
// defence's places by its package, each the best healthy man at that position not already on (GT-9)
const ROLE_POS = { rb: ['RB', 'FB'], fb: ['FB', 'RB'], wr: ['WR'], te: ['TE'], ol: ['LG', 'RG', 'C', 'LT', 'RT'] }, DPOS = { DE: ['DE', 'OLB', 'DT'], DT: ['DT', 'NT', 'DE'], NT: ['NT', 'DT'], OLB: ['OLB', 'DE', 'MLB'], MLB: ['MLB', 'OLB'], CB: ['CB', 'FS', 'SS'], FS: ['FS', 'SS', 'CB'], SS: ['SS', 'FS', 'CB'] };
// PD-4 every man gets his reps: string (0 the first, 1 the second, 2 the third) takes the man that far down at each
// position where there is one, so the staff sees its backups too
function menFor(t, want, fixed = [], string = 0) { const R = [...t.squad, ...t.bench], used = new Set(fixed); return want.map((poss) => { for (const pos of poss) { const at = R.map((p, j) => j).filter((j) => R[j].pos === pos && !used.has(j)); if (at.length) { const i = at[Math.min(string, at.length - 1)]; used.add(i); return R[i]; } } return R[0]; }); }
const offMen = (t, p, string = 0) => { const roles = FORMATIONS[p.formation]?.roles || { 1: 'rb', 2: 'wr', 3: 'wr', 4: 'wr', 5: 'te' }, sk = menFor(t, [1, 2, 3, 4, 5].map((n) => ROLE_POS[roles[n]] || ['WR']), [0, 6, 7, 8, 9, 10], string); return [t.squad[0], ...sk, ...t.squad.slice(6, 11)]; };
const defMen = (t, d, string = 0) => menFor(t, (PACKAGES[d.pkg]?.places || PACKAGES.base43.places).map((pos) => DPOS[pos] || [pos]), [], string);
const stringOf = (n) => (n % 6 < 4 ? 0 : n % 6 === 4 ? 1 : 2); // (PD-4 two reps in three the first string, one in six each the second and the third)
// (OS-5 camp with the 90: a rep in each ten for the fourth and the fifth string too)
const stringDeep = (n) => [0, 0, 0, 0, 0, 1, 1, 2, 3, 4][n % 10];
// one rep: the offence's play against the defence's call at one of the play's situations → what it was worth to the
// offence (a success by the down's need, and the yards)
function rep(rng, to, p, td, d, n, info = null, offTi = -1, defTi = -1) {
  const key = p.sit?.length ? p.sit[n % p.sit.length] : '1:lg:own:norm', S = sitOf(key), dir = n % 2 ? 1 : -1, dz = sided(p.design, dir), tw = p.tweak || learnOf(GRID.indexOf(to))?.tweak?.[p.id] || null;
  const sg = (to.squad.length + to.bench.length > 60 ? stringDeep : stringOf)(n), om = offMen(to, p, sg), dm = defMen(td, d, sg), log = offTi >= 0 ? [] : null;
  const r = playSnap({ rng, T: T(), play: 'dive', design: dz, ddesign: d, def: d.call, yl: S.yl, w0: MID + dir * 4, dir, form: dz.form, pers: dz.pers, down: S.down, togo: S.togo, lite: true, off: om, dfn: dm, num: () => 1, ...(tw ? { tweak: tw, drop: tw.dd } : {}), ...(log ? { log } : {}) });
  if (log) { const RO = [...to.squad, ...to.bench], RD = [...td.squad, ...td.bench], who = (i) => (i < 11 ? [offTi, RO.indexOf(om[i])] : [defTi, RD.indexOf(dm[i - 11])]); // (PD-4 each man's rolls, as his staff saw them)
    const dNeed = dz.kind === 'run' ? 'vsRun' : 'vsPass', needOf = (i) => (i < 11 ? placeNeed(dz, i)?.need ?? null : dNeed); // (PU-1 kept by what his place did on this play)
    for (const x of log) { const vA = x.res === 'win' ? 1 : x.res === 'rev' ? -1 : 0; for (const i of x.a) { const [ti, ix] = who(i); sawRoll(ti, ix, x.ka, vA, needOf(i)); } for (const i of x.b) { const [ti, ix] = who(i); sawRoll(ti, ix, x.kb, -vA, needOf(i)); } } }
  const yds = r.poss === 1 ? -10 : r.td === 0 ? 25 : Math.max(-8, Math.min(25, r.d)), need = S.down === 1 ? 0.4 * S.togo : S.down === 2 ? 0.6 * S.togo : S.togo;
  if (info) { info.cls = sitClass(S); info.lost = yds < 0; const to = r.poss === 1; info.net = { yds: to ? 0 : Math.min(100 - S.yl, r.d), togo: S.togo, to, deep: r.deep, secs: r.tt, runs: !to && r.td !== 0 && r.res !== 'oob' && !(r.thr && r.thr.res !== 'catch' && r.res !== 'sack') }; } // (GK-37 where it was run, and whether it lost ground; CI-2 what it netted, the clock with it)
  return (yds >= need ? 1 : 0) + yds / 20;
}
// a session of reps: offence plays × defence calls, n reps, the offence's team and the defence's; → a step(ms) that does
// as many as the time allows and says when it is done, and the tallies
function session(seed, offTi, offPlays, defTi, defCalls, n) {
  const rng = new RNG(seed >>> 0), to = GRID[offTi], td = GRID[defTi], tally = { off: {}, def: {} }; let i = 0;
  tally.sit = {}; tally.ovs = {}; tally.dvs = {}; tally.obs = {}; // (GK-37 each play's reps by situation class: [reps, losses]; GK-40 the matchups' outcomes)
  const step = (ms = Infinity) => { const t0 = Date.now(); while (i < n && Date.now() - t0 < ms) { const p = offPlays[i % offPlays.length], d = defCalls[(i * 7 + Math.floor(i / offPlays.length)) % defCalls.length], info = {}, v = rep(rng, to, p, td, d, i, info, offTi, defTi), pid = p.tried ?? p.id;
      (tally.off[pid] ||= [0, 0]); tally.off[pid][0] += v; tally.off[pid][1]++; (tally.def[d.id] ||= [0, 0]); tally.def[d.id][0] -= v; tally.def[d.id][1]++;
      const sk = `${pid}|${info.cls}`; (tally.sit[sk] ||= [0, 0]); tally.sit[sk][0]++; if (info.lost) tally.sit[sk][1]++;
      // (GK-40 the matchup's own outcome: the offence's concept against the defence's family, the defence's cover against the play's family)
      const db = `${info.cls.split(':')[0]}${info.cls.split(':')[1]}`, ok2 = `${p.concept || p.sim}|${d.call}|${db}`, dk2 = `${d.cover || d.call}|${p.o}|${db}`, ob2 = `${p.o}|${db}`; for (const [M2, key2] of [[tally.ovs, ok2], [tally.dvs, dk2], [tally.obs, ob2]]) addNet(M2, key2, info.net); i++; } return i >= n; }; /* (CI-2 the matchups' records: what each netted, the defence's the offence's outcomes against it) */
  return { step, tally, done: () => i >= n };
}
// tallies → grades (each its worth over the rest's, scaled to sit beside the men's fit; a play with few reps counts for less)
const graded = (tl, k = 0.25) => { const all = Object.values(tl), m = all.reduce((a, [s, c]) => a + s, 0) / Math.max(1, all.reduce((a, [, c]) => a + c, 0)), o = {}; for (const [id, [s, c]] of Object.entries(tl)) o[id] = (s / c - m) * k * Math.min(1, c / 4); return o; };
const merge = (a = {}, b = {}, w = 0.5) => { const o = { ...a }; for (const [id, g] of Object.entries(b)) o[id] = id in o ? o[id] * (1 - w) + g * w : g * w; return o; };
const byId = () => new Map([...playbook(), ...defenceBook()].map((p) => [p.id, p]));
// GL-4 training camp: the plays and calls that fit its men best, its offence against its own defence
export function camp(ti, games = T().campGames ?? 20, seed = 0) {
  const t = GRID[ti], offPlays = playbook().filter((p) => p.gen && p.sit?.length).sort((a, b) => offFit(t, b) - offFit(t, a)).slice(0, Math.round(BOOK_MAX * 1.6));
  const defCalls = defenceBook().slice().sort((a, b) => defFit(t, b) - defFit(t, a)).slice(0, Math.round(DEF_MAX * 1.2));
  const s = session((seed * 7919 + ti * 131) >>> 0, ti, offPlays, ti, defCalls, Math.round(games * SNAPS_A_GAME));
  return { ...s, finish: () => { unfix(ti); setGrades(ti, { off: graded(s.tally.off), def: graded(s.tally.def), camp: true }); learned(ti, s.tally); return teamBook(ti); } };
}
// GL-4 the preseason: three games' worth against three other teams, its own book only; then at most a few plays swapped
export function preseason(ti, games = T().preGames ?? 3, seed = 0) {
  const b = teamBook(ti), M = byId(), offPlays = [...b.off].map((id) => M.get(id)).filter((p) => p?.design), defCalls = [...b.def].map((id) => M.get(id)).filter(Boolean), opps = [1, 2, 3].map((j) => (ti + j * 5) % GRID.length);
  const per = Math.round((games * SNAPS_A_GAME) / opps.length), ss = opps.flatMap((o, j) => [session(seed * 31 + ti * 17 + j, ti, offPlays, o, callsOwn(o), per), session(seed * 37 + ti * 19 + j, o, playsOwn(o), ti, defCalls, per)]);
  return { step: (ms = Infinity) => { const t0 = Date.now(); for (const s of ss) { if (s.done()) continue; if (!s.step(ms - (Date.now() - t0))) return false; } return true; }, done: () => ss.every((s) => s.done()),
    finish: () => { const g0 = gradesOf(ti) || {}, offT = {}, defT = {}, sitT = {}; ss.forEach((s, j) => { Object.assign(j % 2 ? defT : offT, j % 2 ? s.tally.def : s.tally.off); if (j % 2 === 0) for (const [k2, [n2, l2]] of Object.entries(s.tally.sit)) { (sitT[k2] ||= [0, 0]); sitT[k2][0] += n2; sitT[k2][1] += l2; } }); learned(ti, { off: offT, sit: sitT });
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
// GK-40 the read's tallies as means ({ key: [mean worth, reps] }, two places), and the other side's film by the kind of
// situation: its defence's families ({ cls: { family: times } }), its offence's play families ({ cls: { o: times } }) and
// the same by the personnel it had on ({ 'cls|pers': { o: times } })
const means = (T2) => Object.fromEntries(Object.entries(T2).map(([k, x]) => [k, isNet(x) ? roundNet(x) : [Math.round((x[0] / x[1]) * 100) / 100, x[1]]])); /* (CI-2 a record kept as it is, to a tenth) */
export function filmByCls(ti) { const M = byId(), def = {}, off = {}, offP = {}, inc = (O, k, x) => { (O[k] ||= {})[x] = (O[k][x] || 0) + 1; };
  for (const e of snapsOf(ti)) { const cls = sitClass(e); if (e.mine === 'def') { const d = M.get(e.dcall); if (d?.call) inc(def, cls, d.call); } else { const p = M.get(e.call); if (p?.o) { inc(off, cls, p.o); if (p.pers) inc(offP, `${cls}|${p.pers}`, p.o); } } }
  return { def, off, offP }; }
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
  const worst = learnOf(ti)?.worst || {}, tries = reworksOf(worst, M); // (GK-37 the plays losing ground, reworked and repped too)
  const a = session(seed * 41 + ti * 23 + opp, ti, [...tries, ...mineO], opp, sd.list, n + tries.length), d = session(seed * 43 + ti * 29 + opp, opp, so.list, ti, mineD, n);
  return { step: (ms = Infinity) => { const t0 = Date.now(); return a.step(ms) && d.step(ms - (Date.now() - t0)); }, done: () => a.done() && d.done(), finish: () => { const plan = { off: graded(a.tally.off, 0.3), def: graded(d.tally.def, 0.3), scout: [sd.share, so.share], read: { ov: means(a.tally.ovs), dv: means(d.tally.dvs), ob: means(a.tally.obs), dob: means(d.tally.obs), film: filmByCls(opp) } }; /* (ob: our kinds of play at each down and distance; dob: theirs against us) */ setPlan(ti, opp, plan); learned(ti, a.tally, worst); return plan; } };
}
// GK-37 what the reps teach about the team's own plays (tally.sit: [reps, losses] by play and situation class):
// a play that loses ground in a situation class at LOSS_BAR or more, over LOSS_REPS reps or more, is kept out of that
// class (it still runs where it works); a play losing ground at that rate over all it was run against is reworked: its
// timing tried quicker (routes shorter, a step less in the drop) and longer (routes deeper), each a few reps against the
// same calls, and the best of them kept if it does better than the play as drawn. Tried reps carry p.tried (the play's
// id with the rework: 'id~q', 'id~l'), so they are tallied apart
export const LOSS_BAR = 0.4, LOSS_REPS = 6;
export const REWORKS = { q: { k: 0.72, dd: -1 }, l: { k: 1.25, dd: 0 } };
export function lessons(tally, have = null) {
  const bad = {}, worst = {}, plays = {}; for (const [key, [n, l]] of Object.entries(tally.sit || {})) { const [id, cls] = key.split('|'); if (id.includes('~')) continue; (plays[id] ||= [0, 0]); plays[id][0] += n; plays[id][1] += l; if (n >= LOSS_REPS && l / n >= LOSS_BAR) (bad[id] ||= []).push(cls); }
  for (const id of Object.keys(bad)) worst[id] = plays[id][1] / plays[id][0]; // (losing ground somewhere: reworked, to make it work there too)
  // (a rework tried and better than the play as drawn: kept)
  const tweak = {}; for (const id of Object.keys(have || {})) { const base = tally.off[id], best = Object.keys(REWORKS).map((k) => [k, tally.off[`${id}~${k}`]]).filter(([, t]) => t && t[1] >= 4).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])[0]; if (best && base && best[1][0] / best[1][1] > base[0] / base[1] + 0.05) tweak[id] = REWORKS[best[0]]; }
  return { bad, worst, tweak };
}
// (what a session taught, into the staff's lessons: the situations kept clear of, the plays losing ground (to rework
// next), the reworks that did better)
function learned(ti, tally, worst0 = null) {
  // (the reps add up over the season: camp, the preseason, every week's practice; the lessons come from all of them)
  const was = learnOf(ti)?.reps || { off: {}, sit: {} }, add = (A, B) => { const o = { ...A }; for (const [k, [a, b]] of Object.entries(B || {})) { const c = o[k] || [0, 0]; o[k] = [c[0] + a, c[1] + b]; } return o; };
  const reps = { off: add(was.off, tally.off), sit: add(was.sit, tally.sit) }, L = lessons(reps, worst0 ?? learnOf(ti)?.worst);
  // (a rework taken on: the play's reps start again, so it is judged as it now runs)
  for (const id of Object.keys(L.tweak)) if (!learnOf(ti)?.tweak?.[id]) for (const k of Object.keys(reps.sit)) if (k.startsWith(`${id}|`) || k.startsWith(`${id}~`)) delete reps.sit[k];
  setLearn(ti, { bad: L.bad, tweak: L.tweak, worst: L.worst, reps }); }
// (the reworks of the plays losing ground, as plays to rep: each its own tried id)
const reworksOf = (worst, M) => Object.keys(worst).flatMap((id) => { const p = M.get(id); return p?.design?.kind === 'pass' ? Object.entries(REWORKS).map(([k, tw]) => ({ ...p, tried: `${id}~${k}`, tweak: tw })) : []; });
// run a practice whole, at once (the tools and the tests)
export const runWhole = (job) => { job.step(Infinity); return job.finish(); };
// GL-4 GL-5 queue a season's practice in the TV's spare time (idle: ui/spare.js idleTask): camp then the preseason for
// every team not already set for the season, and the week's practice for the games coming (pairs of teams)
export function queuePractice(idle, pairs = [], season = seasonOn()) {
  GRID.forEach((t, ti) => { if (gradesOf(ti)?.camp) return; let job = null, phase = 0;
    idle(`grid:camp:${season}:${ti}`, (ms) => { if (!job) job = phase === 0 ? camp(ti, undefined, season) : preseason(ti, undefined, season); if (!job.step(ms)) return false; job.finish(); job = null; return ++phase >= 2; }); });
  for (const [a, b] of pairs) for (const [x, y] of [[a, b], [b, a]]) { let job = null; idle(`grid:week:${season}:${x}:${y}`, (ms) => { job ||= weekPractice(x, y, 3, undefined, season); if (!job.step(ms)) return false; job.finish(); return true; }); }
}
