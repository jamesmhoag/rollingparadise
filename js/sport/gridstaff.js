// GK-34 each team's own book (docs/GRIDIRON.md Stage 33): no more than 600 plays a side (GK-48: enough that a game crossing out what it has run still has untouched plays of every kind) out of the league's book
// (content/gridbook.js), covering every situation the index knows (content/gridplaybook.js sitIndex), chosen for the
// team's own men. A play is in a team's book by a tag (its code on the play's `books`), so nothing else has to keep
// track: the staff's sheet takes the situation's plays from the index and keeps those tagged with its code.
//
// How a staff chooses: every play is scored for its own roster (the men its formation needs, the carrier carrying, the
// passer passing and the men he throws to running and catching, the line blocking; a defensive call by the men its
// package needs and what its pressure and coverage ask of them), leaning the team's own way (how much it runs, how
// often it blitzes); then each situation is filled with its best few, and the rest of the room with the best plays
// left, no concept or front taking over the book. GL-4: what the team has learnt in practice (camp, the preseason, the
// week's practice: sport/gridpractice.js) comes in as each play's grade for this team, over the scores.

import { GRID } from '../content/gridteams.js';
import { playbook, sitIndex, SIT_KEYS, defFits, indexBy } from '../content/gridplaybook.js';
import { defenceBook, FORMATIONS, PACKAGES } from '../content/gridbook.js';
import { seasonOn } from './gridyear.js';
import { CAMP0 } from '../content/gridcamp.js';
import { archive } from '../archive.js';
import { TUNING } from '../content/tuning.js';
import { outOf } from './gridsave.js';

export const BOOK_MAX = 600, DEF_MAX = 300, PER_SIT = 3, CONCEPT_CAP = 32, FRONT_CAP = 40;
const avg4 = (x) => (x ? (x.pow + x.agi + x.spd + x.tec) / 4 : 0.5);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 10000) / 10000; };
// a team's men at each role, best first (the whole roster: the depth chart is who is best, GT-9)
const VAL = {
  rb: (p) => avg4(p.sk?.carrying), fb: (p) => 0.6 * avg4(p.sk?.blocking) + 0.4 * avg4(p.sk?.carrying), wr: (p) => (avg4(p.sk?.running) + avg4(p.sk?.catching)) / 2,
  te: (p) => 0.5 * avg4(p.sk?.catching) + 0.5 * avg4(p.sk?.blocking), ol: (p) => avg4(p.sk?.blocking), qb: (p) => avg4(p.sk?.passing),
  rush: (p) => avg4(p.sk?.defending), cover: (p) => avg4(p.sk?.defending), tackle: (p) => avg4(p.sk?.tackling),
};
const POS_OF = { rb: ['RB', 'FB'], fb: ['FB', 'RB'], wr: ['WR'], te: ['TE'], ol: ['LT', 'LG', 'C', 'RG', 'RT'], qb: ['QB'] };
function depthOf(t) {
  if (t._depth) return t._depth; const R = [...t.squad, ...t.bench], d = {};
  for (const [role, poss] of Object.entries(POS_OF)) d[role] = R.filter((p) => poss.includes(p.pos)).map((p) => VAL[role](p)).sort((a, b) => b - a);
  for (const pos of ['DE', 'DT', 'NT', 'OLB', 'MLB', 'CB', 'FS', 'SS']) d[pos] = R.filter((p) => p.pos === pos).map((p) => (['CB', 'FS', 'SS'].includes(pos) ? VAL.cover(p) : 0.5 * VAL.rush(p) + 0.5 * VAL.tackle(p))).sort((a, b) => b - a);
  return (t._depth = d);
}
const nth = (arr, n) => arr?.[n] ?? (arr?.length ? arr[arr.length - 1] * 0.8 : 0.3); // (short of men at a role: the next best is a step down)
// how well a team's men fit an offensive play (0 … 1 or so)
export function offFit(t, p) {
  const D = depthOf(t), dz = p.design; if (!dz) return 0.5;
  const roles = FORMATIONS[p.formation]?.roles || {}, n = {}; let men = 0, c = 0;
  for (const r of Object.values(roles)) { men += nth(D[r], n[r] = (n[r] ?? -1) + 1); c++; }
  men /= Math.max(1, c);
  const ol = D.ol.slice(0, 5).reduce((a, x) => a + x, 0) / 5, qb = t.squad.find((x) => x.pos === 'QB'), legs = { runner: 0.9, mobile: 0.7, pocket: 0.35 }[qb?.legs] ?? 0.35;
  // (GK-38 the passer's own runs: his legs (the sneak is every staff's: gridbook's every))
  const key = dz.kind === 'run' ? dz.run?.carrier === 0 ? 0.6 * legs + 0.4 * ol : 0.6 * nth(D[roles[dz.run?.carrier ?? 1] || 'rb'], 0) + 0.4 * ol : 0.45 * nth(D.qb, 0) + 0.55 * men;
  const lean = dz.kind === 'run' ? t.run : 1 - t.run;
  return 0.45 * key + 0.35 * men + 0.2 * lean + 0.06 * (hash(`${t.code}:${p.id}`) - 0.5);
}
// how well a team's men fit a defensive call
export function defFit(t, d) {
  const D = depthOf(t), pl = PACKAGES[d.pkg]?.places || [], n = {}; let men = 0;
  for (const pos of pl) men += nth(D[pos], n[pos] = (n[pos] ?? -1) + 1); men /= Math.max(1, pl.length);
  const press = d.rushers >= 5 ? t.blitz : 1 - t.blitz, man = d.call === 'man' || d.call === 'box' ? 0.5 * nth(D.CB, 0) + 0.5 * nth(D.CB, 1) : 0.5;
  return 0.5 * men + 0.25 * press + 0.15 * man + 0.06 * (hash(`${t.code}:${d.id}`) - 0.5);
}
// the defence's own situation tags (its family fits the situation: GK-14's defFits)
let DSIT = null;
export function defSit() {
  return (DSIT ||= indexBy(defenceBook(), (d, S) => defFits(d.call, S)));
}
// GK-34 a team's book: { off: Set of ids, def: Set of ids }, for the season on (gridyear.js), by its men's fit and what
// practice has taught it (GL-4: each play's grade for this team, from camp and the preseason: gridpractice.js). A book
// fixed by the preseason's small targeted change, or kept from an earlier session (the browser keeps them: GL-5), is
// the book as it was left.
const BOOKS = new Map(), GRADES = new Map(), FIXED = new Map(), PLANS = new Map(), STORE = 'rollingparadise.grid.books.v1';
const store = archive; // (history: IndexedDB in a page, js/archive.js)
const kept = () => { try { return JSON.parse(store()?.getItem(STORE) || 'null') || {}; } catch { return {}; } };
const ver = (ti) => `${seasonOn()}:${ti}:${GRADES.get(`${seasonOn()}:${ti}`)?.v ?? 0}`;
export function teamBook(ti, grade = null) {
  if (PIN && !grade && PIN.books[ti]) return PIN.books[ti]; // (GL-7 a game played again: its own staff)
  const t = GRID[ti % GRID.length], fixed = FIXED.get(`${seasonOn()}:${ti}`) || fromStore(ti) || fromCamp(ti); if (fixed && !grade) return fixed;
  const key = ver(ti); let b = BOOKS.get(key); if (b && !grade) return b; const G = grade || GRADES.get(`${seasonOn()}:${ti}`) || null;
  const I = sitIndex(), off = choose(SIT_KEYS.map((k) => I.get(k).filter((p) => p.gen)), (p) => offFit(t, p) + (G?.off?.[p.id] ?? 0), (p) => p.concept, CONCEPT_CAP);
  const DS = defSit(), def = choose(SIT_KEYS.map((k) => DS.get(k)), (d) => defFit(t, d) + (G?.def?.[d.id] ?? 0), (d) => d.front, FRONT_CAP, packCover(t), DEF_MAX); /* (the defence crosses a call out only when it gave up a big play: it keeps its 300) */
  b = { off, def }; if (!grade) { BOOKS.set(key, b); if (BOOKS.size > 200) BOOKS.delete(BOOKS.keys().next().value); tagged = false; }
  return b;
}
// GL-4 what practice hands the staff: a play's grade for the team (camp, the preseason), the book fixed after the
// preseason's change, the week's plan against the next opponent (a liking for each of its plays against them)
export const gradesOf = (ti) => GRADES.get(`${seasonOn()}:${ti}`) || null;
export function setGrades(ti, g) { const k = `${seasonOn()}:${ti}`, v = (GRADES.get(k)?.v ?? 0) + 1; GRADES.set(k, { ...g, v }); }
export function setBook(ti, b, keep = true) {
  FIXED.set(`${seasonOn()}:${ti}`, b); tagged = false;
  if (keep && store()) { const all = kept(); if (all.season !== seasonOn()) { all.season = seasonOn(); all.books = {}; } (all.books ||= {})[ti] = { off: [...b.off], def: [...b.def] }; try { store().setItem(STORE, JSON.stringify(all)); } catch { /* storage full or off */ } } }
// (season 0's practised books, the same on every browser: content/gridcamp.js, if the book is the one they were made for)
function fromCamp(ti) { if (seasonOn() !== 0 || UNFIXED.has(ti)) return null; const c = CAMP0, O = playbook().filter((p) => p.gen), D = defenceBook(); if (!c?.books?.[ti] || c.off !== O.length || c.def !== D.length) return null;
  const ids = (str, list) => new Set(str.split(' ').filter(Boolean).map((x) => list[parseInt(x, 36)]?.id).filter(Boolean)); const b = { off: ids(c.books[ti].off, O), def: ids(c.books[ti].def, D) }; FIXED.set(`0:${ti}`, b); return b; }
const UNFIXED = new Set();
// (a camp run again: the book it makes, not the one it had)
export function unfix(ti) { FIXED.delete(`${seasonOn()}:${ti}`); UNFIXED.add(ti); }
function fromStore(ti) { const all = kept(); if (all.season !== seasonOn() || !all.books?.[ti]) return null; const b = { off: new Set(all.books[ti].off), def: new Set(all.books[ti].def) }; FIXED.set(`${seasonOn()}:${ti}`, b); return b; }
export const setPlan = (ti, opp, plan) => { PLANS.set(`${seasonOn()}:${ti}:${opp}`, plan); if (PLANS.size > 400) PLANS.delete(PLANS.keys().next().value); };
export const planOf = (ti, opp) => (PIN && PIN.teams.includes(ti) ? PIN.plans[`${ti}:${opp}`] || null : PLANS.get(`${seasonOn()}:${ti}:${opp}`) || null);
// GK-37 what practice and the film teach a staff about its own plays: where a play loses ground (a loss of yards, a sack,
// a pick) at a high rate it is kept for the situations it does work in (bad: { play id: [situation classes] }); and a
// play that keeps losing ground against any defence is reworked (tweak: { play id: { k: its routes' depth, times,
// dd: the passer's drop, steps more or fewer } }), the timing changed until its routes work. → { bad, tweak, v }
const LEARN = new Map();
export const sitClass = (S) => `${Math.min(3, S.down ?? 1)}:${(S.togo ?? 10) <= 3 ? 's' : (S.togo ?? 10) <= 7 ? 'm' : 'l'}:${(S.yl ?? 25) >= 80 ? 'r' : (S.yl ?? 25) <= 20 ? 'o' : 'f'}`;
export const learnOf = (ti) => (PIN && PIN.teams.includes(ti) ? PIN.learn?.[ti] || null : LEARN.get(`${seasonOn()}:${ti}`) || null);
export function setLearn(ti, L) { const k = `${seasonOn()}:${ti}`, was = LEARN.get(k) || { bad: {}, tweak: {}, worst: {}, v: 0 }; LEARN.set(k, { bad: L.bad ?? was.bad, tweak: { ...was.tweak, ...(L.tweak || {}) }, worst: L.worst ?? was.worst, reps: L.reps ?? was.reps, v: was.v + 1 }); } // (worst: the plays losing ground over all, to be reworked)
// GL-7 the staff a game is played with (the season, the two books, each side's plan against the other), kept with it so
// it can be played again as it was (gridsave.js); withPin(pin, f) plays f with that staff and puts today's back
// PD-4 what a staff has seen of its men: every roll each was in at practice, by the skill he used ([rolls, score]: +1
// his win, −1 his being countered, 0 an escape, as his side saw it), never his numbers. Before any (a man just in), what
// the staff had of him (PR-3's tier as last year's depth chart or the draft's grade had it: a starter above a backup)
const SEEN = new Map(), SEEN_SKILLS = ['carrying', 'catching', 'running', 'blocking', 'defending', 'tackling'];
const seenOf = (ti) => { const k = `${seasonOn()}:${ti}`; let M = SEEN.get(k); if (!M) { M = new Map(); SEEN.set(k, M); if (SEEN.size > 200) SEEN.delete(SEEN.keys().next().value); } return M; };
// PU-1 what a place does on a design's play: the skills it uses and the need they are kept under (a carrier's run, a
// receiver's route, a pass set, a run block by its job). The defence's need is the run or the pass (vsRun, vsPass)
export function placeNeed(dz, slot) {
  const j = dz?.jobs?.[slot]; if (!j) return null;
  if (j.job === 'carry') return { sk: ['carrying'], need: `carry:${dz.run?.type ?? 'dive'}` };
  if (j.job === 'route' || j.job === 'check') return { sk: ['running', 'catching'], need: `route:${j.route ?? 'check'}` };
  if (j.job === 'pro') return { sk: ['blocking'], need: 'pass' };
  return { sk: ['blocking'], need: `${dz.kind === 'run' ? 'run' : 'pass'}:${j.job}` };
}
// PU-1 kept too by what the man's place needed on that play (need: his run, his route, a pass set or a run block; a
// defender's run or pass): the staff knows how he does at each thing, not only at his trade
export function sawRoll(ti, idx, skill, v, need = null) { if (idx == null || idx < 0 || !SEEN_SKILLS.includes(skill)) return; const M = seenOf(ti); let o = M.get(idx); if (!o) M.set(idx, (o = {})); for (const key of need ? [skill, `${skill}|${need}`] : [skill]) { const x = (o[key] ||= [0, 0]); x[0]++; x[1] += v; } }
const priorOf = (p) => ({ star: 0.12, starter: 0.08, role: 0.03, depth: 0, ps: -0.04 })[p?.tier] ?? (p?.drafted ? 0.02 : 0);
// (his worth in a skill; with a need, in what that need asks of it: his rolls at it, and his trade's worth standing for
// seenK more of them, so a few reps at a thing move it a little and many move it a lot)
export function estOf(ti, idx, skill, need = null) {
  if (PIN && PIN.teams.includes(ti) && PIN.seen?.[ti]) { const S = PIN.seen[ti][idx]; return (need ? S?.[`${skill}|${need}`] : null) ?? S?.[skill] ?? 0; }
  const t = GRID[ti % GRID.length], p = [...t.squad, ...t.bench][idx], o = seenOf(ti).get(idx), x = o?.[skill], y = need ? o?.[`${skill}|${need}`] : null, K = TUNING.gridiron.seenK ?? 30;
  const base = x ? x[1] / (x[0] + K) : 0, v = y ? (y[1] + K * base) / (y[0] + K) : base;
  return Math.round((priorOf(p) + v) * 1000) / 1000;
}
// (the pin's copy: each man's seen worth in each skill, as the staff had it the day of the game)
const seenSnap = (ti) => { const t = GRID[ti % GRID.length], n = t.squad.length + t.bench.length, M = seenOf(ti), o = {}; for (let i = 0; i < n; i++) { o[i] = {}; for (const sk of SEEN_SKILLS) o[i][sk] = estOf(ti, i, sk); for (const key of Object.keys(M.get(i) || {})) { const j = key.indexOf('|'); if (j < 0) continue; const v = estOf(ti, i, key.slice(0, j), key.slice(j + 1)); if (v !== o[i][key.slice(0, j)]) o[i][key] = v; } } return o; }; // (a need's worth only where it differs from his trade's)
export const forgetSeen = () => SEEN.clear();
// OS-5 what camp showed of a man in a skill, nothing of what the staff thought of him before: his rolls' worth, shrunk by
// seenK (0 where he had none); and the record carried to his place on the 53 after the cutdown (map: camp index → 53's)
export function seenRaw(ti, idx, skill) { const x = seenOf(ti).get(idx)?.[skill]; return x ? x[1] / (x[0] + (TUNING.gridiron.seenK ?? 30)) : null; }
export function remapSeen(ti, map) { const M = seenOf(ti), N2 = new Map(); for (const [i, o] of M) if (map.has(i)) N2.set(map.get(i), o); M.clear(); for (const [i, o] of N2) M.set(i, o); }
let PIN = null;
export const staffPin = (teams) => ({ season: seasonOn(), teams: teams.slice(), books: Object.fromEntries(teams.map((ti) => [ti, teamBook(ti)])), plans: Object.fromEntries(teams.map((ti, k) => [`${ti}:${teams[1 - k]}`, planOf(ti, teams[1 - k])])), learn: Object.fromEntries(teams.map((ti) => [ti, learnOf(ti)])), seen: Object.fromEntries(teams.map((ti) => [ti, seenSnap(ti)])), out: Object.fromEntries(teams.map((ti) => [ti, [...outNow(ti)]])), rn: Object.fromEntries(teams.map((ti) => [ti, rosterN(ti)])) });
// (PI-4 how many men a team had that day: a man signed since is not in a game played again)
export const rosterN = (ti) => (PIN && PIN.teams.includes(ti) && PIN.rn?.[ti] ? PIN.rn[ti] : GRID[ti % GRID.length].squad.length + GRID[ti % GRID.length].bench.length);
// PI-2 who a team has out hurt for a game (a game played again: as it was)
export const outNow = (ti) => (PIN && PIN.teams.includes(ti) ? new Set(PIN.out?.[ti] || []) : outOf(seasonOn(), ti));
export function withPin(pin, f) { const was = PIN; PIN = pin; try { return f(); } finally { PIN = was; } }
export function resetStaff() { BOOKS.clear(); tagged = false; }
let tagged = false;
// (the books' tags on the plays, made when something asks for them: the search, GK-29)
export function tagAll() { if (tagged) return; for (let ti = 0; ti < GRID.length; ti++) teamBook(ti); tagBooks(); tagged = true; }
// (every package the roster can field gets a few calls, so the defence has an answer to every personnel group)
const packCover = (t) => (score, book, all) => { for (const pk of Object.keys(PACKAGES)) { const xs = all.filter((d) => d.pkg === pk).sort((a, b) => score(b) - score(a)); for (const d of xs.slice(0, 6)) if (book.size < BOOK_MAX) book.add(d.id); } };
// fill each situation with its best few, then the rest of the room with the best left, no group (a concept, a front)
// over its cap
function choose(bySit, score, groupOf, cap, first = null, max = BOOK_MAX) {
  const book = new Set(), n = {}, sc = new Map(), S = (p) => { let v = sc.get(p.id); if (v == null) { v = score(p); sc.set(p.id, v); } return v; };
  const all = [...new Set(bySit.flat())];
  if (first) first(S, book, all);
  for (const p of all) if (book.has(p.id)) n[groupOf(p)] = (n[groupOf(p)] || 0) + 1;
  const add = (p) => { if (book.has(p.id) || book.size >= max || (n[groupOf(p)] || 0) >= cap) return false; book.add(p.id); n[groupOf(p)] = (n[groupOf(p)] || 0) + 1; return true; };
  for (const list of bySit) { if (!list.length) continue; let have = list.filter((p) => book.has(p.id)).length; for (const p of list.slice().sort((a, b) => S(b) - S(a))) { if (have >= PER_SIT) break; if (add(p)) have++; } }
  for (const p of all.slice().sort((a, b) => S(b) - S(a))) { if (book.size >= max) break; add(p); }
  return book;
}
// the tag on each play: the codes of the teams whose books it is in (for the search, GK-29, and for a look at one)
function tagBooks() {
  const byId = new Map([...playbook(), ...defenceBook()].map((p) => [p.id, p]));
  for (const p of byId.values()) p.books = [];
  GRID.forEach((t, ti) => { const b = teamBook(ti); for (const id of [...b.off, ...b.def]) { const p = byId.get(id); if (p && !p.books.includes(t.code)) p.books.push(t.code); } });
}
