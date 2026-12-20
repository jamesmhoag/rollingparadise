// GL-1 … GL-3, GL-5 Grid Iron's year (docs/GRIDIRON.md Stage 33): every off-season each man is a year older (the body
// grows to its prime and falls away after it, a big man's later, a back's sooner; technique and discipline keep growing,
// the mood steadies), the old and the slowed retire, contracts run out (re-signed if his team keeps him, else a free
// agent), the draft (the worst record first, each team for its biggest gap), free agency fills the rest to 53, and the
// practice squad is made up again. Season 0 is the league as it is written (content/gridteams.js); each season after is
// made from the one before from the league's own seed and the browser's own last season (GL-6: its table sets the draft;
// its rosters are kept in the save, gridsave.js, and the next season starts from them). applySeason puts a season's men on the teams everything else reads (GRID).

import { GRID, SQUAD, BENCH, PRACTICE_SQUAD, GROUP, shapeOf, KEYS, skillsOf, elusiveOf, qbLegs, makeMan, TIERS, PEAK, OLDEST, youthOf } from '../content/gridteams.js';
import { ANIMALS } from '../content/packers.js';
import { RNG } from '../util.js';
import * as SAVE from './gridsave.js';
import { TUNING } from '../content/tuning.js';
import { placeOf } from '../content/conferences.js';
import { trialOf, thing } from './gridsim.js';

const OL = ['LT', 'LG', 'C', 'RG', 'RT'];
const posKey = (pos) => (OL.includes(pos) ? 'OL' : pos); // (a lineman is a lineman: the depth chart puts him at a spot)
// GT-8 the 53 by position (the squad's 24 and the bench's 29), and the practice squad's 16
export const QUOTA = {}; for (const pos of [...SQUAD, ...BENCH.map((g, j) => (j < 6 ? { QB: 'QB', RB: 'RB', WR: 'WR', OL: 'OL', DL: 'DT', DB: 'CB' }[g] : g))]) QUOTA[posKey(pos)] = (QUOTA[posKey(pos)] || 0) + 1;
// GL-2 the body's prime and the age a position retires by
// (PEAK, OLDEST: content/gridteams.js)
const BODY = ['spd', 'agi', 'str', 'stam'], CRAFT = ['tec', 'disc', 'acc', 'aim', 'hands', 'blk', 'rush', 'cov', 'tkl'], LATE = ['arm', 'leg'];
const clamp = (v) => Math.max(0.05, Math.min(0.99, v)), r2 = (v) => Math.round(v * 100) / 100;
// how good he is at what his position does (GT-1's numbers through his skills: avg of the four)
const a4 = (x) => (x ? (x.pow + x.agi + x.spd + x.tec) / 4 : 0.4);
export function valueOf(p) {
  const g = GROUP(p.pos), s = p.sk || {};
  if (p.pos === 'LS') return 0.5 * a4(s.blocking) + 0.5 * (p.acc ?? 0.5);
  return g === 'qb' ? a4(s.passing) : g === 'rb' ? (p.pos === 'FB' ? 0.6 * a4(s.blocking) + 0.4 * a4(s.carrying) : a4(s.carrying)) : g === 'wr' ? (a4(s.running) + a4(s.catching)) / 2 : g === 'te' ? (a4(s.catching) + a4(s.blocking)) / 2 : g === 'ol' ? a4(s.blocking)
    : g === 'k' ? a4(s.kicking) : (a4(s.defending) + a4(s.tackling)) / 2;
}
// GL-2 a year older: the body toward its prime and away after it (faster the further past), the craft still growing
function older(p, rng) {
  const g = GROUP(p.pos), peak = PEAK[g] + (p.pos === 'NT' || OL.includes(p.pos) ? 1 : 0); p.age += 1; p.exp += 1;
  const past = p.age - peak, d = past < 0 ? 0.018 * Math.min(1, -past / 4) : past <= 2 ? 0 : -0.012 * (past - 2) * (1 + 0.25 * (past - 2));
  for (const k of BODY) p[k] = r2(clamp(p[k] + d * (k === 'stam' ? 1.3 : 1) + (rng.next() - 0.5) * 0.012)); // (and he tires sooner)
  for (const k of LATE) p[k] = r2(clamp(p[k] + (past < 4 ? 0.006 : -0.01 * (past - 3))));
  for (const k of CRAFT) p[k] = r2(clamp(p[k] + (p.age < 33 ? 0.012 : 0.002) * (k === 'disc' ? 0.8 : 1)));
  p.steady = r2(Math.min(1, (p.steady ?? 0) + 0.08)); // (his mood steadies: the late game and a flag move him less)
  p.sk = skillsOf(p, p.salt ?? 0); p.el = elusiveOf(p, p.salt ?? 0);
}
const retires = (p) => { const g = GROUP(p.pos); return p.age >= OLDEST[g] || p.exp >= 16 || (p.age >= PEAK[g] + 5 && valueOf(p) < 0.42); };
// a young man from the draft or the street (f: how good, about a starter's 0.9)
const PRE = ['Ash', 'Blue', 'Cash', 'Dell', 'Ezra', 'Finn', 'Gage', 'Holt', 'Iver', 'Jude', 'Knox', 'Lane', 'Mack', 'Nash', 'Otis', 'Pike', 'Quin', 'Reid', 'Sly', 'Tate', 'Ugo', 'Vic', 'Wade', 'Yale'], SUF = ['ly', 'den', 'ford', 'win', 'ham', 'ridge', 'wood', 'more', 'ston', 'gate', 'field', 'brook'];
let SERIAL = 0;
function youngMan(pos, f, rng, season, age = 21 + rng.int(2)) {
  const S = shapeOf(pos), ser = SERIAL++, salt = 5000 + season * 997 + (ser % 100000), p = { id: `y${season}.${ser}`, name: (PRE[rng.int(PRE.length)] + SUF[rng.int(SUF.length)]).slice(0, 10), num: 0, animal: ANIMALS[rng.int(ANIMALS.length)], pos, age, exp: 0, yrs: 4, salt, steady: 0 };
  Object.assign(p, makeMan(pos, f, rng), { pos }); youthOf(p); p.sk = skillsOf(p, salt); p.el = elusiveOf(p, salt); return p; // (PR-1 the same maker as the league's own men: f his level at his prime, grown into)
}
// season 0: the league as written (its men copied, so the teams can be given another season's and back)
let BASE = null;
const copy = (p, k, i) => ({ ...p, sk: p.sk, salt: p.salt ?? k * 37 + i, steady: p.steady ?? 0, id: p.id ?? `b${k}.${i}` }); // (OS-11 his own id: the league as written's men by team and place)
const baseOf = () => (BASE ||= GRID.map((t, k) => ({ squad: t.squad.map((p, i) => copy(p, k, i)), bench: t.bench.map((p, i) => copy(p, k, 100 + i)), ps: (t.ps || []).map((p, i) => copy(p, k, 200 + i)) })));
const SEASONS = new Map();
// GL-5 the rosters of a season: [{ squad, bench, ps }] in the league's order
// GL-6 from the browser's save where it has them (the men as they were made here); else made from last season's (as this
// browser had them, or as they are made) and last season's table (the draft's order), and kept
export function rostersFor(n) {
  let R = SEASONS.get(Math.max(0, n)); if (R) return R; if (n <= 0) { R = SAVE.savedRosters(0); if (!R) return baseOf(); SEASONS.set(0, R); return R; } // (season 0 as written, or as the save has it once anyone has been signed)
  R = SAVE.savedRosters(n); if (!R) { R = offseason(rostersFor(n - 1), n, SAVE.tableOf(n - 1)); SAVE.saveRosters(n, R); SAVE.saveCamp(n, null); }
  SEASONS.set(n, R); if (SEASONS.size > 6) SEASONS.delete(SEASONS.keys().next().value); return R;
}
export const forgetRosters = () => SEASONS.clear(); // (the save cleared: the tests)
const DRAFTS = new Map(); export const draftOf = (n) => DRAFTS.get(n) || null; // (PD-2 each off-season's pick trades, for a read-out)
// PI-3 PI-4 injured reserve and the street: a man out irWeeks games or more goes on injured reserve (his contract kept,
// his place on the 53 open) and his team signs a free agent off the street at his position: of three, the one who
// tests best (his speed, strength and agility: what a staff sees of a man it has never had, PD-3), signed for the year
SAVE.onInjured((n, ti, who, weeks) => {
  if (weeks < (TUNING.gridiron.irWeeks ?? 4)) return;
  const R = rostersFor(n), team = R[ti], all = [...team.squad, ...team.bench], p = all[who]; if (!p || p.ir) return; p.ir = n;
  const rng = new RNG((n * 7919 + ti * 131 + who * 17 + team.bench.length * 7) >>> 0), pos = p.pos;
  const tests = (x) => (x.spd + x.str + x.agi) / 3, P = SAVE.poolOf(n), at = (P || []).filter((x) => posKey(x.pos) === posKey(pos)).sort((a, b) => valueOf(b) - valueOf(a)); // (OS-7 the season's free agents first: the best left at his position)
  let fa; if (at.length) { fa = at[0]; P.splice(P.indexOf(fa), 1); SAVE.savePool(n, P); fa.pos = pos; fa.sk = skillsOf(fa, fa.salt ?? 0); }
  else { const street = [0, 1, 2].map(() => youngMan(pos, TIERS.depth - 0.03 + 0.1 * rng.next(), rng, n, 24 + rng.int(6))); fa = street.sort((a, b) => tests(b) - tests(a))[0]; fa.id = `s${n}.${ti}.${who}.${team.bench.length}`; }
  const names = new Set(all.map((x) => x.name)); while (names.has(fa.name)) fa.name = fa.name.slice(0, 8) + (1 + rng.int(9));
  fa.yrs = 1; fa.pay = TUNING.gridiron.payMin ?? 0.8; fa.exp = Math.max(fa.exp || 0, 1, fa.age - 22); fa.signed = n; fa.bench = posKey(pos); fa.num = 0; for (let x = 1; x <= 99; x++) if (!all.some((y) => y.num === x)) { fa.num = x; break; }
  team.bench.push(fa); SAVE.saveRosters(n, R); if (n === ON) { const t = GRID[ti]; t.squad = team.squad; t.bench = team.bench; t.ps = team.ps; delete t._depth; } // (the teams everything reads: this season's)
});
// one off-season, from last season's rosters to this one's (GL-1 … GL-3)
// GL-6 the draft's order: the worst record last season first (then the fewest points against the most), else (no table
// kept) the weakest roster first. teams: [[men]]; table: tableOf(). → [team index]
const strength = (men) => men.reduce((a, p) => a + valueOf(p), 0) / Math.max(1, men.length);
export function draftOrder(teams, table = null) { const rec = (k) => { const x = table?.[k], g = x ? x.w + x.l + (x.t || 0) : 0; return g ? [(x.w + (x.t || 0) / 2) / g, x.pf - x.pa] : [0.5, 0]; }; // (a tie half a win, GR-19a)
  return teams.map((men, k) => [k, ...rec(k), strength(men)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).map(([k]) => k); }
function offseasonOld(prev, n, table = null) {
  SERIAL = 0; const rng = new RNG((n * 0x9e3779b1) >>> 0), teams = prev.map((t) => [...t.squad, ...t.bench].map((p) => ({ ...p }))), pool = [], released = [];
  // a year older; the old and the slowed retire
  teams.forEach((men, k) => { for (const p of men) older(p, rng); teams[k] = men.filter((p) => !retires(p)); });
  // contracts: a year off; run out, he is kept if he is still in his team's best at his position for the room it has
  // (and not about to go), re-signed for a few years by his age; else a free agent
  teams.forEach((men, k) => { const keep = []; const byPos = {}; for (const p of men) (byPos[posKey(p.pos)] ||= []).push(p);
    for (const [pos, list] of Object.entries(byPos)) { list.sort((a, b) => valueOf(b) - valueOf(a));
      list.forEach((p, i) => { p.yrs -= 1; if (p.yrs > 0) return keep.push(p); if (i < (QUOTA[pos] || 1) && p.age < OLDEST[GROUP(p.pos)] - 1) { p.yrs = p.age < 27 ? 3 + rng.int(3) : p.age < 31 ? 2 + rng.int(2) : 1; keep.push(p); } else pool.push(p); }); }
    teams[k] = keep; });
  // PD-1 the draft class: the league's own spread of men (PR-3's tiers in the league's mix: three stars, twenty-one
  // starters, six role players, twenty-three depth men and sixteen of the practice squad's kind a team), more of them
  // than seven rounds take (the rest go to the street), each position by its share of a roster; young men (21 or 22)
  // made at their level and grown into it (PR-1)
  const MIX = { star: 3, starter: 21, role: 6, depth: 23, ps: 16 }, mixN = Object.values(MIX).reduce((a, b) => a + b, 0), CLASS = 24 * 10;
  const tiers = rng.shuffle(Object.entries(MIX).flatMap(([t, c]) => Array(Math.round((c / mixN) * CLASS)).fill(t)));
  const qN = Object.values(QUOTA).reduce((a, b) => a + b, 0), slots = rng.shuffle(Object.entries(QUOTA).flatMap(([pos, c]) => Array(Math.max(1, Math.round((c / qN) * CLASS))).fill(pos)));
  const lvl = (t) => (t === 'star' ? TIERS.star : t === 'starter' ? TIERS.starter : t === 'role' ? TIERS.role : t === 'depth' ? TIERS.depth - 0.03 + 0.1 * rng.next() : t === 'ps' ? TIERS.ps - 0.05 + 0.1 * rng.next() : TIERS.ps - 0.12 + 0.08 * rng.next());
  const draft = tiers.map((t, i) => { const pos0 = slots[i % slots.length], p = youngMan(pos0 === 'OL' ? OL[i % 5] : pos0, lvl(t), rng, n); p.tier = t; return p; });
  // PD-3 what a team sees of a young man: his tape (what he did in college: how good he is at his trade, give or take a
  // season's luck and the men he played) and his tests (speed, strength and agility, measured); never his numbers. Each
  // team's board its own (its scouts see a little differently)
  const shapeTests = (pos) => { const S = shapeOf(pos); return (S.spd + S.str + S.agi) / 3; };
  for (const p of draft) { p.tape = valueOf(p) + (rng.next() - 0.5) * 0.12; p.tests = (p.spd + p.str + p.agi) / 3 + (rng.next() - 0.5) * 0.02; }
  const board = (k, p) => p.tape + 0.5 * (p.tests - shapeTests(p.pos)) + (((k * 2654435761 + (p.salt ?? 0) * 40503) >>> 0) % 1000 / 1000 - 0.5) * 0.04;
  const order = draftOrder(teams, table);
  const need = (men, pos) => (QUOTA[pos] || 0) - men.filter((p) => posKey(p.pos) === pos).length + 0.25 * men.filter((p) => posKey(p.pos) === pos && p.age >= PEAK[GROUP(p.pos === 'OL' ? 'LT' : p.pos)] + 4).length;
  const gapOf = (k) => { const g = Object.keys(QUOTA).map((pos) => [pos, need(teams[k], pos)]).sort((a, b) => b[1] - a[1])[0]; return g[1] > 0 ? g : null; };
  const trades = [];
  for (let round = 0; round < 7; round++) { const ro = order.slice();
    // PD-2 a pick traded: a team with no gap moves down, the next team after it with one moves up to its place
    for (let i = 0; i < ro.length; i++) if (!gapOf(ro[i])) { const j = ro.findIndex((k2, x) => x > i && gapOf(k2)); if (j > i) { trades.push({ round: round + 1, down: ro[i], up: ro[j] }); [ro[i], ro[j]] = [ro[j], ro[i]]; } }
    ro.forEach((k, slot) => {
      const men = teams[k], gap = gapOf(k), mine = (p) => board(k, p), cands = draft.filter((p) => !gap || posKey(p.pos) === gap[0]).sort((a, b) => mine(b) - mine(a)), pick = cands[0] || draft.slice().sort((a, b) => mine(b) - mine(a))[0]; if (!pick) return;
      draft.splice(draft.indexOf(pick), 1); pick.drafted = { season: n, round: round + 1, pick: round * 24 + slot + 1 }; delete pick.tape; delete pick.tests; men.push(pick); }); }
  for (const p of draft) { delete p.tape; delete p.tests; }
  DRAFTS.set(n, { trades });
  pool.push(...draft);
  // free agency: every gap filled from the free agents, the best first (a street free agent if nobody is left)
  pool.sort((a, b) => valueOf(b) - valueOf(a));
  teams.forEach((men, k) => { for (const pos of Object.keys(QUOTA)) { let short = QUOTA[pos] - men.filter((p) => posKey(p.pos) === pos).length;
    while (short-- > 0) { const i = pool.findIndex((p) => posKey(p.pos) === pos); const p = i >= 0 ? pool.splice(i, 1)[0] : youngMan(pos === 'OL' ? 'LG' : pos, 0.72, rng, n, 23 + rng.int(4)); p.yrs = 1 + rng.int(3); men.push(p); } }
    // (more than the room at a position: the worst go)
    for (const pos of Object.keys(QUOTA)) { const at = men.filter((p) => posKey(p.pos) === pos).sort((a, b) => valueOf(b) - valueOf(a)); for (const p of at.slice(QUOTA[pos])) { men.splice(men.indexOf(p), 1); released.push(p); } } });
  // each team seated: the squad's places best first (the line's best two at the tackles, the centre next), the bench by
  // its places, the practice squad from the young men left
  const street = [...released, ...pool].filter((p) => p.age <= 25).sort((a, b) => valueOf(b) - valueOf(a));
  return teams.map((men, k) => seat(men, k, street, rng, n));
}
const COMPAT = { DE: ['OLB', 'DT'], DT: ['NT', 'DE'], NT: ['DT', 'DE'], OLB: ['MLB', 'DE'], MLB: ['OLB'], CB: ['FS', 'SS'], FS: ['SS', 'CB'], SS: ['FS', 'CB'], RB: ['FB', 'WR'], FB: ['RB', 'TE'], WR: ['TE', 'RB'], TE: ['FB', 'WR'], K: ['P'], P: ['K'], QB: ['RB', 'WR'] };
function seat(men, k, street, rng, n, all90 = false) {
  const left = men.slice().sort((a, b) => valueOf(b) - valueOf(a)), take = (pos) => { const want = pos === 'OL' ? (x) => posKey(x.pos) === 'OL' : pos === 'DL' ? (x) => ['DT', 'DE', 'NT'].includes(x.pos) : pos === 'DB' ? (x) => ['CB', 'FS', 'SS'].includes(x.pos) : (x) => x.pos === pos;
    const i = left.findIndex(want); return i >= 0 ? left.splice(i, 1)[0] : null; };
  const olOrder = ['LT', 'RT', 'C', 'LG', 'RG'], ol = {}; for (const pos of olOrder) { const p = take('OL'); if (p) { p.pos = pos; ol[pos] = p; } }
  // (OS-4 a roster of no fixed counts: a place with nobody of its own position takes the nearest kind of man, and a bench
  // place the best man left; a man is made up only when there is nobody at all)
  const near = (pos) => { for (const q of [pos, ...(COMPAT[pos] || [])]) { const p = take(q); if (p) return p; } return null; };
  const squad = SQUAD.map((pos) => (OL.includes(pos) ? ol[pos] : near(pos)) || youngMan(pos, 0.7, rng, n, 24));
  const bench = BENCH.map((g) => { const p = take(g) || (all90 ? null : left.shift()); if (p && g === 'OL' && OL.includes(p.pos)) p.pos = 'LG'; return p || (all90 ? null : youngMan(g === 'OL' ? 'LG' : g === 'DL' ? 'DT' : g === 'DB' ? 'CB' : g, 0.7, rng, n, 24)); }).filter(Boolean);
  if (all90) bench.push(...left.splice(0));
  const ps = all90 ? [] : PRACTICE_SQUAD.map((g) => { const i = street.findIndex((p) => (g === 'OL' ? posKey(p.pos) === 'OL' : p.pos === g)); const p = i >= 0 ? street.splice(i, 1)[0] : youngMan(g === 'OL' ? 'LG' : g, 0.74, rng, n); p.ps = true; p.yrs = 1; return p; });
  // numbers: each keeps his own; a new man the first free in his position's range
  const used = new Set(), all = [...squad, ...bench, ...ps], NR = { QB: [1, 19], RB: [20, 49], FB: [30, 49], WR: [10, 19], TE: [80, 89], OL: [60, 79], DE: [90, 99], DT: [90, 99], NT: [90, 99], OLB: [40, 59], MLB: [40, 59], CB: [20, 39], FS: [20, 49], SS: [20, 49], K: [1, 19], P: [1, 19], LS: [40, 69] };
  for (const p of all) if (p.num && !used.has(p.num)) used.add(p.num); else p.num = 0;
  for (const p of all) if (!p.num) { const [a, b] = NR[posKey(p.pos)] || [1, 99]; for (let x = a; x <= 99; x++) if (!used.has(x) && (x <= b || x > 89)) { p.num = x; used.add(x); break; } }
  const names = new Set(); for (const p of all) { let nm = p.name, t = 1; while (names.has(nm)) nm = `${p.name.slice(0, 8)}${++t}`; p.name = nm; names.add(nm); }
  for (const p of [...squad, ...bench]) delete p.ps;
  for (const p of all) { p.sk = skillsOf(p, p.salt ?? 0); p.el = elusiveOf(p, p.salt ?? 0); } // (his forty from his numbers as he is seated: his number is part of his own spread)
  return { squad, bench, ps };
}
// GL-5 the season's men on the league's teams (everything reads GRID); → whether anything changed
let ON = 0;
// ---------- OS-1 … OS-12 the off-season as a market (docs/GRIDIRON-OFFSEASON-PROPOSAL.md) ----------
// Each team reads how the winners won last season (its division's winner, the conference's at confW), names its wants,
// and every board (what its staff sees of a man: his film, his growth, his season) weighs a man by his own worth with a
// bonus for what it wants. Re-signings, the veterans' market, trades, the draft (a class that leans to what the league
// wants) and the undrafted take each team to 90 for camp; the cutdown keeps 53 by the board, what camp showed and the
// roster's balance; what is left of the free agents mostly retires. Every step is written down (offseasonLog).
const OT = () => TUNING.gridiron;
const MEAS = { ypa: (s) => s.own.pyd / Math.max(1, s.own.att), ypc: (s) => s.own.ryd / Math.max(1, s.own.car), third: (s) => s.own.third / Math.max(1, s.own.thirdAtt), protect: (s) => -s.vs.sacks / s.g, ball: (s) => -s.own.to / s.g,
  dypa: (s) => -s.vs.pyd / Math.max(1, s.vs.att), dypc: (s) => -s.vs.ryd / Math.max(1, s.vs.car), d3rd: (s) => -s.vs.third / Math.max(1, s.vs.thirdAtt), rush: (s) => (s.own.sacks + 0.3 * s.own.prs) / s.g, take: (s) => s.vs.to / s.g };
// (OS-2 which places make each: by the position the man would play)
const MAP = { ypa: { QB: 1, WR: 0.7, TE: 0.4, OL: 0.4 }, ypc: { RB: 1, OL: 0.8, FB: 0.5, TE: 0.3 }, third: { QB: 0.5, WR: 0.4, TE: 0.2, RB: 0.2, OL: 0.2 }, protect: { OL: 1, QB: 0.3, TE: 0.2, RB: 0.1 }, ball: { QB: 0.6, RB: 0.5, WR: 0.2 },
  dypa: { CB: 1, FS: 0.8, SS: 0.6, OLB: 0.2 }, dypc: { DT: 1, NT: 1, MLB: 0.8, DE: 0.5, OLB: 0.4, SS: 0.4 }, d3rd: { CB: 0.5, DE: 0.4, FS: 0.3, OLB: 0.3 }, rush: { DE: 1, OLB: 0.8, DT: 0.5, NT: 0.2 }, take: { CB: 0.6, FS: 0.6, SS: 0.5, MLB: 0.3, OLB: 0.2 } };
// (… and the skills that make it at that place: a pass rusher's rushing, a run stopper's tackling, a back's carrying)
const skillFor = (m, p) => { const g = GROUP(p.pos); if (m === 'dypc') return ['tackling']; if (['dypa', 'd3rd', 'rush', 'take'].includes(m)) return ['defending'];
  return g === 'qb' ? ['passing'] : p.pos === 'FB' ? ['blocking'] : g === 'rb' ? ['carrying'] : g === 'wr' ? ['running', 'catching'] : g === 'te' ? (m === 'ypa' || m === 'third' ? ['catching'] : ['blocking']) : ['blocking']; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const corr = (x, y) => { const mx = mean(x), my = mean(y); let sxy = 0, sx = 0, sy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sx && sy ? sxy / Math.sqrt(sx * sy) : 0; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const hash01 = (a, b) => ((((a * 2654435761) ^ (b * 40503)) >>> 0) % 10007) / 10007;
const peakOf = (p) => PEAK[GROUP(p.pos)] + (p.pos === 'NT' || OL.includes(p.pos) ? 1 : 0);
// OS-1 the read of season n: each team's wants ({ measure: weight }, + more of it, − less), from its gaps to the winners
// on the measures that went with winning in its conference; null where the season's numbers were not kept
export function readSeason(n, S = SAVE.seasonStats(n), table = SAVE.tableOf(n)) {
  const N = GRID.length; if (!S || !table || [...Array(N).keys()].some((k) => !S[k]?.g || !table[k])) return null;
  const ids = [...Array(N).keys()], wp = (k) => { const x = table[k], g = x.w + x.l + (x.t || 0); return g ? (x.w + (x.t || 0) / 2) / g : 0.5; }, diff = (k) => table[k].pf - table[k].pa;
  const z = {}; for (const m of Object.keys(MEAS)) { const v = ids.map((k) => MEAS[m](S[k])), mu = mean(v), sd = Math.sqrt(mean(v.map((x) => (x - mu) ** 2))); z[m] = v.map((x) => (sd > 1e-9 ? (x - mu) / sd : 0)); }
  const pl = ids.map((k) => placeOf('gridiron', k, N)), divWin = (c, d) => ids.filter((k) => pl[k].conf === c && pl[k].div === d).sort((a, b) => wp(b) - wp(a) || diff(b) - diff(a))[0];
  return ids.map((k) => { const { conf, div } = pl[k], cf = ids.filter((j) => pl[j].conf === conf), dw = divWin(conf, div), others = [...new Set(cf.map((j) => pl[j].div))].filter((d) => d !== div).map((d) => divWin(conf, d)), cw = OT().confW ?? 0.5, wants = {}, imp = {};
    for (const m of Object.keys(MEAS)) { imp[m] = Math.max(0, corr(cf.map((j) => z[m][j]), cf.map(wp))); const ref = (z[m][dw] + cw * mean(others.map((j) => z[m][j]))) / (1 + cw), gap = ref - z[m][k];
      const w = gap > 0 ? imp[m] * gap : wp(k) < 0.5 ? imp[m] * gap * 0.5 : 0; if (Math.abs(w) > 0.01) wants[m] = r3(Math.max(-1, Math.min(1.5, w))); } // (the losing way: strong at it and lost, it counts for less)
    return { team: k, wp: r3(wp(k)), divWinner: dw, confWinners: others, wants, imp: Object.fromEntries(Object.entries(imp).map(([m, v]) => [m, r3(v)])), z: Object.fromEntries(Object.keys(MEAS).map((m) => [m, r3(z[m][k])])) }; });
}
const a4m = (x) => (x ? (x.pow + x.agi + x.spd + x.tec) / 4 : 0.4);
// OS-2 OS-3 how much a team wants a man: its wants through his place and his skill at what it wants (−1 … 1)
const wantOf = (W, p) => { if (!W) return 0; const at = posKey(p.pos), v0 = Math.max(0.3, valueOf(p)); let w = 0;
  for (const [m, x] of Object.entries(W)) { const c = MAP[m][at]; if (!c) continue; const sk = skillFor(m, p), fit = sk.reduce((a, k) => a + a4m(p.sk?.[k]), 0) / sk.length / v0; w += x * c * fit; } return Math.max(-1, Math.min(1, w)); };
// OS-2 what a staff sees of a man: a young man's tape and tests (PD-3), another team's man from his film, its own a
// little better; his growth to his prime (or his fall past it); his season against his position's
const shapeTests = (pos) => { const S = shapeOf(pos); return (S.spd + S.str + S.agi) / 3; };
// OS-13 the front offices: each team's in three skills (scouting, planning, dealing), PAST as a man's, drawn for the
// team and moved a little each season (orgDrift). Their off-season decisions are rolls through the matchup (gridmatch:
// scout, plan, deal, terms), the same mechanism as a man's on the field; a team that lost tries harder (tryHarder)
const TR4 = ['pow', 'agi', 'spd', 'tec'], ORG_SK = ['scouting', 'planning', 'dealing'], cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function orgOf(k, n) {
  const r = new RNG(((k + 1) * 0x5bd1e995) >>> 0), o = {};
  for (const sk of ORG_SK) { const base = 0.45 + 0.3 * r.next(); o[sk] = Object.fromEntries(TR4.map((m) => [m, base + (r.next() - 0.5) * 0.16])); }
  for (let i = 1; i <= n; i++) { const d = new RNG((((k + 1) * 0x9e3779b1) ^ (i * 0x85ebca6b)) >>> 0); for (const sk of ORG_SK) for (const m of TR4) o[sk][m] = cl(o[sk][m] + (d.next() - 0.5) * 2 * (OT().orgDrift ?? 0.03), 0.3, 0.9); }
  return { org: k, sk: o };
}
const seedOf = (...xs) => xs.reduce((h, x) => Math.imul(h ^ (((x ?? 0) | 0) + 0x9e3779b9), 0x85ebca6b) >>> 0, 0x2545f491);
const orgRoll = (ctx, kind, k, B, seed) => trialOf(new RNG(seed), TUNING.gridiron, kind, ctx.orgs[k], B, null, null, ctx.na[k], B?.org != null ? ctx.na[B.org] : 1).res;
// OS-2 OS-13 what a staff sees of a man: its office's read of him (won: close to what he is; escaped: as its film has
// it; countered: a misread, either way) from his worth as a young man's tape and tests show it, or as he plays; his
// growth to his prime (or his fall past it); his season against his position's
function seenBy(k, p, ctx) {
  const M = (ctx.seen[k] ||= new Map()); if (M.has(p)) return M.get(p);
  const T = OT(), rookie = p.tape != null, own = p.team === k, seed = seedOf(k, p.salt, p.age, ctx.n, rookie ? 1 : 2), res = orgRoll(ctx, 'scout', k, thing('reading', rookie ? 0.6 : own ? 0.35 : 0.5), seed);
  const r = new RNG(seed ^ 0x51ed27), e = r.next() * 2 - 1, base = rookie ? 0.06 : (T.tapeVet ?? 0.04) * (own ? 0.5 : 1), err = res === 'win' ? 0.25 * base * e : res === 'rev' ? Math.sign(e || 1) * (1 + r.next()) * base : base * e;
  const pk = peakOf(p), grow = 0.015 * Math.min(3, Math.max(0, pk - p.age)) - 0.015 * Math.max(0, p.age - pk - 2);
  const v = (rookie ? p.tape + 0.5 * (p.tests - shapeTests(p.pos)) : valueOf(p)) + err + (T.upside ?? 1) * grow + (T.prodW ?? 0.02) * (ctx.prod.get(p) ?? 0);
  M.set(p, v); return v;
}
// OS-14 pay: a man asks by his share of the league's men at his place (to payCurve), up to what the place's share of
// winning is worth (its weight through the measures, OS-2, a man; the kickers least), more where the league wants
const SHARE = (() => { const sh = {}, cnt = {}; for (const pos of SQUAD) cnt[posKey(pos)] = (cnt[posKey(pos)] || 0) + 1; for (const pos of Object.keys(QUOTA)) { let w = 0; for (const m of Object.keys(MAP)) w += MAP[m][pos] || 0; sh[pos] = w / (cnt[pos] || 1); } const mx = Math.max(...Object.values(sh)); for (const pos of Object.keys(sh)) sh[pos] = Math.max(0.2, sh[pos] / mx); return sh; })();
function askOf(p, ctx) { const T = OT(), pos = posKey(p.pos), L = ctx.dist[pos] || [], v = valueOf(p), min = T.payMin ?? 0.8; let lo = 0, hi = L.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (L[mid] < v) lo = mid + 1; else hi = mid; }
  const q = L.length ? lo / L.length : 0.5; return r3(Math.max(min, (min + ((T.payTop ?? 30) * SHARE[pos] - min) * Math.pow(q, T.payCurve ?? 3)) * (1 + (T.payLean ?? 0.5) * (ctx.lw?.[pos] || 0)) * (p.age > 31 ? 0.85 : 1))); }
// (the terms: the office against his asking, a better man's harder: won, under it; countered, over it)
const termsOf = (ctx, k, p) => { const a = askOf(p, ctx), res = orgRoll(ctx, 'terms', k, thing('dealing', 0.4 + 0.3 * Math.min(1, a / ((OT().payTop ?? 30) * 0.5))), seedOf(k, p.salt, p.age, ctx.n, 3)); return r3(a * (res === 'win' ? 0.9 : res === 'rev' ? 1.15 : 1)); };
// (what a team owes for its 53: its men under a real contract, and the least for each place it has not filled)
const PMIN = () => OT().payMin ?? 0.8, real = (p) => (p.pay ?? PMIN()) > PMIN() * 1.5;
const owed = (men) => { const R = men.filter(real); return R.reduce((a, p) => a + p.pay, 0) + PMIN() * Math.max(0, 53 - R.length); };
const fits = (ctx, men, pay) => owed(men) + pay - (pay > PMIN() * 1.5 ? PMIN() : 0) <= ctx.cap + 1e-9;
const rookiePay = (pick) => r3(PMIN() + ((OT().rookieTop ?? 8) - PMIN()) * Math.max(0, 1 - (pick - 1) / 64) ** 2);
const boardOf = (k, p, ctx) => seenBy(k, p, ctx) * (1 + (OT().chase ?? 0.08) * wantOf(ctx.wants?.[k], p));
// OS-4 balance: the usual number at a place (the 53's and, at camp, the 90's), each man past it worth less
const typical = (pos, size) => Math.max(1, Math.round((QUOTA[pos] || 1) * size / 53));
const dimOf = (c, typ) => (c < typ ? 1 : Math.pow(OT().balance ?? 0.9, c - typ + 1));
const countAt = (men, pos) => men.reduce((a, p) => a + (posKey(p.pos) === pos ? 1 : 0), 0);
// (a man's worth against his place's: the ratings are not alike across places (a kicker's run higher than a lineman's), so
// each against the league's men at his place last season)
const scoreOf = (k, p, men, ctx, size, extra = 0) => ((boardOf(k, p, ctx) + extra) / (ctx.norm?.[posKey(p.pos)] || 0.65)) * dimOf(countAt(men, posKey(p.pos)), typical(posKey(p.pos), size));
// (the places a roster must cover: the squad's, a second passer, the long snapper)
const MUST = (() => { const o = {}; for (const pos of SQUAD) o[posKey(pos)] = (o[posKey(pos)] || 0) + 1; o.QB += 1; o.OL += 2; o.LS = 1; return o; })(); // (the squad's places, a second passer, two linemen behind the five, the long snapper)
const rec = (p, k, extra = {}) => ({ id: p.id, name: p.name, pos: p.pos, age: p.age, team: k, v: r3(valueOf(p)), ...extra });
// OS-16 the league as written's range at each place (lowest and highest worth among its men)
let RANGE = null; const rangeOf = () => { if (RANGE) return RANGE; RANGE = {}; for (const t of baseOf()) for (const p of [...t.squad, ...t.bench, ...t.ps]) { const k = posKey(p.pos), v = valueOf(p), x = (RANGE[k] ||= [v, v]); x[0] = Math.min(x[0], v); x[1] = Math.max(x[1], v); } return RANGE; };
const LOG = new Map(); export const offseasonLog = (n) => LOG.get(n) || null;
const PHASE = new Map();
// OS-1 … OS-8 to camp: → { R (each team's 90, seated: squad and a long bench), pool, street, ctx, log }
function campPhase(prev, n, table) {
  SERIAL = 0; const T = OT(), rng = new RNG((n * 0x9e3779b1) >>> 0), N = prev.length, log = { season: n, reads: null, plans: [], orgs: [], cap: 0, payroll: [], lean: {}, classMix: {}, retired: [], expired: [], resigned: [], signed: [], trades: [], picks: [], udfa: [], cut: [], ps: [], poolEnd: {}, poolRetired: [], boards: {} };
  const teams = prev.map((t, k) => [...t.squad, ...t.bench].map((p) => { const q = { ...p, team: k }; delete q.ir; delete q.signed; return q; }));
  // (OS-2 last season's lines, by the men as they were: each against his position's)
  const prodRaw = new Map(), PR = SAVE.seasonProd(n - 1);
  if (PR) prev.forEach((t, k) => [...t.squad, ...t.bench].forEach((p, w) => { const x = PR[k]?.[w]; if (!x?.g) return; const g = GROUP(p.pos), per = g === 'qb' ? x.pyd + 20 * x.td : ['rb', 'wr', 'te'].includes(g) ? x.ryd + x.cyd + 20 * x.td : ['dl', 'lb', 'db'].includes(g) ? x.tkl + 4 * x.sk + 5 * x.pick + 2 * x.pd + x.tfl : null; if (per != null) prodRaw.set(teams[k][w], [g, per / x.g]); }));
  const prod = new Map(), byG = {}; for (const [p, [g, v]] of prodRaw) (byG[g] ||= []).push([p, v]);
  for (const L of Object.values(byG)) { const mu = mean(L.map((x) => x[1])), sd = Math.sqrt(mean(L.map((x) => (x[1] - mu) ** 2))) || 1; for (const [p, v] of L) prod.set(p, Math.max(-2, Math.min(2, (v - mu) / sd))); }
  const norm = {}; for (const [pos, L] of Object.entries(teams.flat().reduce((o, p) => { (o[posKey(p.pos)] ||= []).push(valueOf(p)); return o; }, {}))) norm[pos] = mean(L);
  const wpOf = (k) => { const x = table?.[k]; const g = x ? x.w + x.l + (x.t || 0) : 0; return g ? (x.w + (x.t || 0) / 2) / g : 0.5; };
  const orgs = prev.map((_, k) => orgOf(k, n)), na = prev.map((_, k) => 1 + (T.tryHarder ?? 0.1) * Math.max(0, 0.5 - wpOf(k)) * 2);
  const dist = {}; for (const p of teams.flat()) (dist[posKey(p.pos)] ||= []).push(valueOf(p)); for (const L of Object.values(dist)) L.sort((a, b) => a - b);
  const ctx = { n, wants: null, prod, norm, orgs, na, dist, seen: [], lw: {}, cap: 0 };
  log.orgs = orgs.map((o, k) => ({ team: k, ...Object.fromEntries(ORG_SK.map((sk) => [sk, r3(mean(TR4.map((m) => o.sk[sk][m])))])), tryHarder: r3(na[k]) }));
  // OS-15 the plan: every team re-reads the season (OS-1), but planning takes time: its office against how far the
  // league has turned from its plan (won: the new read; escaped: halfway; countered: last year's plan again)
  const reads = readSeason(n - 1), raw = reads ? reads.map((r) => r.wants) : null, old = SAVE.planOf(n - 1); log.reads = reads;
  ctx.wants = prev.map((_, k) => { if (!raw) return old?.[k] ?? null; if (!old?.[k]) return raw[k]; const ms = [...new Set([...Object.keys(raw[k]), ...Object.keys(old[k])])], turn = ms.reduce((a, m) => a + Math.abs((raw[k][m] || 0) - (old[k][m] || 0)), 0);
    const res = orgRoll(ctx, 'plan', k, thing('reading', cl(0.3 + 0.15 * turn, 0.3, 0.85)), seedOf(k, n, 7)), plan = res === 'win' ? raw[k] : res === 'rev' ? old[k] : Object.fromEntries(ms.map((m) => [m, r3(((raw[k][m] || 0) + (old[k][m] || 0)) / 2)]).filter(([, v]) => Math.abs(v) > 0.01));
    log.plans.push({ team: k, turn: r3(turn), res, plan }); return plan; });
  if (ctx.wants.some(Boolean)) SAVE.savePlan(n, ctx.wants); else ctx.wants = null;
  // (OS-6a OS-14 what the league wants, a place: its teams' plans through the places)
  const lw = {}; for (const pos of Object.keys(QUOTA)) { lw[pos] = ctx.wants ? r3(Math.max(0, Math.min(1, mean(ctx.wants.map((W) => { let w = 0; for (const [m, x] of Object.entries(W || {})) w += x * (MAP[m][pos] || 0); return Math.max(0, w); }))))) : 0; }
  ctx.lw = lw; log.lean = lw;
  // OS-14 every man's pay (the league as written's, and anyone without: his asking); the cap, the average team's asking
  for (const p of teams.flat()) if (p.pay == null) p.pay = askOf(p, ctx);
  ctx.cap = T.cap > 0 ? T.cap : r3(mean(teams.map((men) => men.slice().sort((a, b) => valueOf(b) - valueOf(a)).slice(0, 53).reduce((a, p) => a + askOf(p, ctx), 0)))); log.cap = ctx.cap;
  // a year older; the old and the slowed retire (GL-2)
  teams.forEach((men, k) => { for (const p of men) older(p, rng); teams[k] = men.filter((p) => { if (!retires(p)) return true; log.retired.push(rec(p, k)); return false; }); });
  // OS-7 last season's free agents still about: a year older, and the old of them retire
  const pool = []; for (const p of SAVE.poolOf(n - 1) || []) { const q = { ...p, team: -1 }; older(q, rng); if (retires(q)) log.retired.push(rec(q, -1)); else pool.push(q); }
  // contracts: a year off; a man whose contract runs out is kept if his team's board has him among its usual number at
  // his place (and he is not about to go), else he is a free agent
  teams.forEach((men, k) => { const byPos = {}; for (const p of men) (byPos[posKey(p.pos)] ||= []).push(p); const keep = [];
    for (const [pos, list] of Object.entries(byPos)) { list.sort((a, b) => boardOf(k, b, ctx) - boardOf(k, a, ctx));
      list.forEach((p, i) => { p.yrs -= 1; if (p.yrs > 0) return keep.push(p); const pay = termsOf(ctx, k, p), want = i < (QUOTA[pos] || 1) && p.age < OLDEST[GROUP(p.pos)] - 1;
        if (want && fits(ctx, [...keep, ...men.filter((x) => x.yrs > 0 && !keep.includes(x))], pay)) { p.pay = pay; p.yrs = p.age < 27 ? 3 + rng.int(3) : p.age < 31 ? 2 + rng.int(2) : 1; keep.push(p); log.resigned.push(rec(p, k, { pay })); }
        else { log.expired.push(rec(p, k, { why: want ? 'cap' : 'board', ask: pay })); p.team = -1; pool.push(p); } }); }
    teams[k] = keep; });
  const order = draftOrder(teams, table), size = T.campN ?? 90, first = size - 20;
  // OS-7 the veterans' market: in turns by the draft's order, each team the free agent its board scores best, to 70
  const sign = (k, p, pay, why) => { pool.splice(pool.indexOf(p), 1); p.team = k; p.pay = pay; p.yrs = p.age < 29 ? 1 + rng.int(3) : 1 + rng.int(2); teams[k].push(p); log.signed.push(rec(p, k, { why, pay })); };
  for (let more = true; more;) { more = false; for (const k of order) { if (teams[k].length >= first || !pool.length) continue; let best = null, bs = -1, bp = 0; for (const p of pool) { const sc = scoreOf(k, p, teams[k], ctx, size); if (sc <= bs) continue; const pay = termsOf(ctx, k, p); if (!fits(ctx, teams[k], pay)) continue; bs = sc; best = p; bp = pay; } if (best) { sign(k, best, bp, 'market'); more = true; } } }
  // OS-8 trades: a man for a man, each side better by its own board (its wants and its balance), one a team
  trade(teams, ctx, log, size);
  // OS-6 the draft class: the league's own spread of men, more of them where the league wants (its teams' wants through
  // the places), and those a little better (the fudge: young men grow into the roles that pay)
  const MIX = { star: 3, starter: 21, role: 6, depth: 23, ps: 16 }, mixN = Object.values(MIX).reduce((a, b) => a + b, 0), CLASS = N * (T.classPer ?? 40), TOP = N * 10;
  // (OS-16 the talent coming in as Stage 33's class had it: its 10 a team in the league's spread; the rest of the class
  // camp bodies, below a practice squad's, so a larger class adds bodies to camp, not talent to the league)
  const tiers = rng.shuffle([...Object.keys(MIX).flatMap((t) => Array(Math.round((MIX[t] / mixN) * TOP)).fill(t)), ...Array(Math.max(0, CLASS - TOP)).fill('body')]);
  const wsum = Object.entries(QUOTA).map(([pos, c]) => [pos, c * (1 + (T.draftLean ?? 0.5) * lw[pos])]), wtot = wsum.reduce((a, [, w]) => a + w, 0);
  const slots = rng.shuffle(wsum.flatMap(([pos, w]) => Array(Math.max(1, Math.round((w / wtot) * CLASS))).fill(pos)));
  const lvl = (t) => (t === 'star' ? TIERS.star : t === 'starter' ? TIERS.starter : t === 'role' ? TIERS.role : t === 'depth' ? TIERS.depth - 0.03 + 0.1 * rng.next() : TIERS.ps - 0.05 + 0.1 * rng.next());
  // OS-16 … within the league's own range at each place (the league as written's: no class better than the best there
  // has been, nor worse than the worst), the lift too
  const RG = rangeOf(), within = (pos, f) => { let p = youngMan(pos, f, rng, n), v = valueOf(p); const [lo, hi] = RG[posKey(pos)] || [0, 1]; for (let t = 0; t < 4 && (v > hi || v < lo); t++) { f *= (v > hi ? hi - 0.005 : lo + 0.005) / v; p = youngMan(pos, f, rng, n); v = valueOf(p); } return p; };
  const draft = tiers.map((t, i) => { const pos0 = slots[i % slots.length], p = within(pos0 === 'OL' ? OL[i % 5] : pos0, lvl(t) + (T.draftLift ?? 0.03) * (lw[pos0] || 0)); p.tier = t; p.team = -1; log.classMix[pos0] = (log.classMix[pos0] || 0) + 1; return p; });
  for (const p of draft) { p.tape = valueOf(p) + (rng.next() - 0.5) * 0.06; p.tests = (p.spd + p.str + p.agi) / 3 + (rng.next() - 0.5) * 0.02; }
  // (OS-11 each team's board as the draft opens: its top twenty)
  order.forEach((k) => { log.boards[k] = draft.slice().sort((a, b) => boardOf(k, b, ctx) - boardOf(k, a, ctx)).slice(0, 20).map((p) => rec(p, k, { board: r3(boardOf(k, p, ctx)), want: r3(wantOf(ctx.wants?.[k], p)) })); });
  // seven rounds, each team its own picks, the man its board scores best with the roster it has
  for (let round = 0; round < 7; round++) order.forEach((k, slot) => { let best = null, bs = -1; for (const p of draft) { const sc = scoreOf(k, p, teams[k], ctx, size); if (sc > bs) { bs = sc; best = p; } } if (!best) return;
    draft.splice(draft.indexOf(best), 1); best.drafted = { season: n, round: round + 1, pick: round * N + slot + 1 }; best.team = k; best.pay = rookiePay(round * N + slot + 1); best.yrs = 4; teams[k].push(best); log.picks.push(rec(best, k, { round: round + 1, pick: round * N + slot + 1, want: r3(wantOf(ctx.wants?.[k], best)) })); });
  // the undrafted and the rest of the market to 90, in turns
  const cands = [...draft, ...pool];
  for (let more = true; more;) { more = false; for (const k of order) { if (teams[k].length >= size || !cands.length) continue; const short = Object.keys(MUST).find((pos) => countAt(teams[k], pos) < MUST[pos] && cands.some((p) => posKey(p.pos) === pos)); let best = null, bs = -1; for (const p of cands) { if (short && posKey(p.pos) !== short) continue; const sc = scoreOf(k, p, teams[k], ctx, size); if (sc > bs) { bs = sc; best = p; } } if (!best) continue;
    cands.splice(cands.indexOf(best), 1); if (pool.includes(best)) pool.splice(pool.indexOf(best), 1); best.team = k; best.yrs = best.tape != null ? 2 + rng.int(2) : 1; best.pay = PMIN(); teams[k].push(best); log.udfa.push(rec(best, k, { rookie: best.tape != null })); more = true; } }
  const street = cands.filter((p) => !pool.includes(p)); // (the young men nobody took)
  const R = teams.map((men, k) => seat(men, k, [], rng, n, true));
  return { R, pool, street, ctx, log, order };
}
// OS-8 one pass of trades: each team offers its men at places it has more than it needs and does not want; a swap goes
// through when both sides score what they get above what they give (each its own board and balance) by tradeEdge
function trade(teams, ctx, log, size) {
  const T = OT(), max = T.tradeMax ?? 12, edge = T.tradeEdge ?? 0.01, done = new Set();
  const offers = (k) => teams[k].filter((p) => countAt(teams[k], posKey(p.pos)) > typical(posKey(p.pos), 53) && wantOf(ctx.wants?.[k], p) <= 0).sort((a, b) => valueOf(b) - valueOf(a)).slice(0, 4);
  const gain = (k, give, get) => { const men = teams[k].filter((x) => x !== give); return scoreOf(k, get, men, ctx, size) - scoreOf(k, give, men, ctx, size); };
  const payOk = (k, give, get) => (get.pay ?? PMIN()) <= (give.pay ?? PMIN()) || owed(teams[k].filter((x) => x !== give).concat(get)) <= ctx.cap;
  // (OS-13 a team takes a swap to the other that it gains from; the other's office may give a little (won), take only a
  // fair one (escaped) or turn it down (countered))
  const all = []; for (let a = 0; a < teams.length; a++) for (let b = 0; b < teams.length; b++) if (a !== b) for (const x of offers(a)) for (const y of offers(b)) { if (posKey(x.pos) === posKey(y.pos)) continue; const ga = gain(a, x, y), gb = gain(b, y, x); if (ga > edge && gb > -edge && payOk(a, x, y) && payOk(b, y, x)) all.push([ga + Math.min(0, gb), a, b, x, y, ga, gb]); }
  all.sort((p, q) => q[0] - p[0]);
  for (const [, a, b, x, y, ga, gb] of all) { if (log.trades.length >= max) break; if (done.has(a) || done.has(b)) continue;
    const res = orgRoll(ctx, 'deal', a, ctx.orgs[b], seedOf(a, b, x.salt, y.salt, ctx.n)); if (res === 'rev' || (res !== 'win' && gb <= edge)) continue; done.add(a); done.add(b);
    teams[a].splice(teams[a].indexOf(x), 1, y); teams[b].splice(teams[b].indexOf(y), 1, x); x.team = b; y.team = a; log.trades.push({ a, b, res, gave: rec(x, a), got: rec(y, b), gainA: r3(ga), gainB: r3(gb) }); }
}
// OS-5 OS-7 the cutdown: each team keeps 53 (the places it must cover first, then its board with what camp showed and
// the roster's balance); the young men let go make the practice squads; the free agents left mostly retire
function cutPhase(n, ph, campSig = null) {
  const T = OT(), rng = new RNG((n * 0x85ebca6b + 17) >>> 0), { R, pool, ctx, log } = ph, released = [], kept = [];
  R.forEach((t, k) => { const men = [...t.squad, ...t.bench], ev = new Map(men.map((p, i) => [p, campSig ? (T.campW ?? 0.4) * (campSig(k, i, p) || 0) : 0])), keep = [], left = men.slice();
    const pick = (p) => { left.splice(left.indexOf(p), 1); keep.push(p); };
    // OS-14 the cap: a man is kept only if what he is paid fits with the least for every place still to fill (when
    // none fits, the cheapest); a man under contract let go is a release
    const paid = () => keep.reduce((a, p) => a + (p.pay ?? PMIN()), 0), can = (p) => paid() + (p.pay ?? PMIN()) + PMIN() * Math.max(0, 53 - keep.length - 1) <= ctx.cap + 1e-9, cheapest = (L) => L.slice().sort((a, b) => (a.pay ?? 0) - (b.pay ?? 0))[0];
    for (const [pos, c] of Object.entries(MUST)) for (let j = countAt(keep, pos); j < c; j++) { const at = left.filter((p) => posKey(p.pos) === pos); if (!at.length) break; const ok = at.filter(can).sort((a, b) => boardOf(k, b, ctx) + ev.get(b) - boardOf(k, a, ctx) - ev.get(a)); pick(ok[0] || cheapest(at)); }
    while (keep.length < 53 && left.length) { let best = null, bs = -Infinity; for (const p of left) { if (!can(p)) continue; const sc = scoreOf(k, p, keep, ctx, 53, ev.get(p)); if (sc > bs) { bs = sc; best = p; } } pick(best || cheapest(left)); }
    log.payroll[k] = r3(paid());
    for (const p of left) { log.cut.push(rec(p, k, { rookie: p.drafted?.season === n || p.tape != null, pay: p.pay ?? null, release: real(p) })); p.team = -1; released.push(p); }
    kept.push(keep); });
  for (const p of [...released, ...ph.street]) { delete p.tape; delete p.tests; }
  for (const men of kept) for (const p of men) { delete p.tape; delete p.tests; }
  // the practice squads from the young men let go and those nobody took (seat: by its places, the best first)
  const street = [...released, ...ph.street].filter((p) => p.age <= 25).sort((a, b) => valueOf(b) - valueOf(a));
  const out = kept.map((men, k) => { const r = seat(men, k, street, rng, n); for (const p of r.ps) { p.team = k; p.pay = r3(PMIN() / 2); p.yrs = 1; log.ps.push(rec(p, k)); } return r; });
  // OS-7 the free agents left: by their worth at each place, the best poolPer mostly stay; the rest mostly retire
  const onPs = new Set(out.flatMap((r) => r.ps)), fa = [...pool, ...released, ...ph.street].filter((p) => !onPs.has(p)), byPos = {}; for (const p of fa) (byPos[posKey(p.pos)] ||= []).push(p);
  const left = []; for (const [pos, L] of Object.entries(byPos)) { L.sort((a, b) => valueOf(b) - valueOf(a)); L.forEach((p, r) => { const stay = r < (T.poolPer ?? 10) ? 0.92 - 0.04 * Math.max(0, p.age - 31) : 0.01; if (rng.next() < stay) { p.team = -1; p.yrs = 1; p.pay = PMIN(); left.push(p); } else log.poolRetired.push(rec(p, -1, { rank: r })); }); }
  for (const p of left) log.poolEnd[posKey(p.pos)] = (log.poolEnd[posKey(p.pos)] || 0) + 1;
  for (const r of out) for (const p of [...r.squad, ...r.bench, ...r.ps]) delete p.team;
  for (const p of left) delete p.team;
  return { rosters: out, pool: left };
}
// the off-season of season n from last season's rosters: Stage 33's, or the market's (OS) without camp (the browser:
// the cutdown by the board alone)
function offseason(prev, n, table = null) {
  if (!(OT().market ?? 1)) { const R = offseasonOld(prev, n, table); return R; }
  const ph = PHASE.get(n) || campPhase(prev, n, table); PHASE.delete(n); const { rosters, pool } = cutPhase(n, ph); SAVE.savePool(n, pool); LOG.set(n, ph.log); return rosters;
}
// OS-5 the league server's off-season: the 90 at camp on the teams (camp is played with them), then the cutdown with
// what the staffs saw there (campSig(team, roster index, man) → how he did at camp against his position's, about −0.3 … 0.3)
export function campFor(n) {
  if (!(OT().market ?? 1) || n <= 0 || SAVE.savedRosters(n)) return false; baseOf();
  let ph = PHASE.get(n); if (!ph) { ph = campPhase(rostersFor(n - 1), n, SAVE.tableOf(n - 1)); PHASE.set(n, ph); }
  GRID.forEach((t, k) => { t.squad = ph.R[k].squad; t.bench = ph.R[k].bench; t.ps = []; delete t._depth; }); ON = n; return true;
}
// → for each team, its camp roster index → its index on the 53 (for the staff's record of what it saw)
export function cutdown(n, campSig) {
  const ph = PHASE.get(n); if (!ph) return null; PHASE.delete(n);
  const before = ph.R.map((t) => [...t.squad, ...t.bench]), { rosters, pool } = cutPhase(n, ph, campSig);
  SAVE.savePool(n, pool); LOG.set(n, ph.log);
  const maps = rosters.map((t, k) => { const now = [...t.squad, ...t.bench], m = new Map(); before[k].forEach((p, i) => { const j = now.indexOf(p); if (j >= 0) m.set(i, j); }); return m; });
  SAVE.saveRosters(n, rosters); SEASONS.set(n, SAVE.savedRosters(n)); // (as the save has them: what every later read gets)
  const R = SEASONS.get(n); GRID.forEach((t, k) => { t.squad = R[k].squad; t.bench = R[k].bench; t.ps = R[k].ps; delete t._depth; }); ON = n;
  return maps;
}

export function applySeason(n) {
  if (n === ON) return false; baseOf(); const R = rostersFor(Math.max(0, n));
  GRID.forEach((t, k) => { t.squad = R[k].squad; t.bench = R[k].bench; t.ps = R[k].ps; delete t._depth; });
  ON = n; return true;
}
export const seasonOn = () => ON;
