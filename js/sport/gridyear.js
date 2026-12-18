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
  const S = shapeOf(pos), salt = 5000 + season * 997 + (SERIAL++ % 100000), p = { name: (PRE[rng.int(PRE.length)] + SUF[rng.int(SUF.length)]).slice(0, 10), num: 0, animal: ANIMALS[rng.int(ANIMALS.length)], pos, age, exp: 0, yrs: 4, salt, steady: 0 };
  Object.assign(p, makeMan(pos, f, rng), { pos }); youthOf(p); p.sk = skillsOf(p, salt); p.el = elusiveOf(p, salt); return p; // (PR-1 the same maker as the league's own men: f his level at his prime, grown into)
}
// season 0: the league as written (its men copied, so the teams can be given another season's and back)
let BASE = null;
const copy = (p, k, i) => ({ ...p, sk: p.sk, salt: p.salt ?? k * 37 + i, steady: p.steady ?? 0 });
const baseOf = () => (BASE ||= GRID.map((t, k) => ({ squad: t.squad.map((p, i) => copy(p, k, i)), bench: t.bench.map((p, i) => copy(p, k, 100 + i)), ps: (t.ps || []).map((p, i) => copy(p, k, 200 + i)) })));
const SEASONS = new Map();
// GL-5 the rosters of a season: [{ squad, bench, ps }] in the league's order
// GL-6 from the browser's save where it has them (the men as they were made here); else made from last season's (as this
// browser had them, or as they are made) and last season's table (the draft's order), and kept
export function rostersFor(n) {
  let R = SEASONS.get(Math.max(0, n)); if (R) return R; if (n <= 0) { R = SAVE.savedRosters(0); if (!R) return baseOf(); SEASONS.set(0, R); return R; } // (season 0 as written, or as the save has it once anyone has been signed)
  R = SAVE.savedRosters(n); if (!R) { R = offseason(rostersFor(n - 1), n, SAVE.tableOf(n - 1)); SAVE.saveRosters(n, R); }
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
  const tests = (x) => (x.spd + x.str + x.agi) / 3, street = [0, 1, 2].map(() => youngMan(pos, TIERS.depth - 0.03 + 0.1 * rng.next(), rng, n, 24 + rng.int(6)));
  const fa = street.sort((a, b) => tests(b) - tests(a))[0], names = new Set(all.map((x) => x.name)); while (names.has(fa.name)) fa.name = fa.name.slice(0, 8) + (1 + rng.int(9));
  fa.yrs = 1; fa.exp = Math.max(1, fa.age - 22); fa.signed = n; fa.bench = posKey(pos); fa.num = 0; for (let x = 1; x <= 99; x++) if (!all.some((y) => y.num === x)) { fa.num = x; break; }
  team.bench.push(fa); SAVE.saveRosters(n, R); if (n === ON) { const t = GRID[ti]; t.squad = team.squad; t.bench = team.bench; t.ps = team.ps; delete t._depth; } // (the teams everything reads: this season's)
});
// one off-season, from last season's rosters to this one's (GL-1 … GL-3)
// GL-6 the draft's order: the worst record last season first (then the fewest points against the most), else (no table
// kept) the weakest roster first. teams: [[men]]; table: tableOf(). → [team index]
const strength = (men) => men.reduce((a, p) => a + valueOf(p), 0) / Math.max(1, men.length);
export function draftOrder(teams, table = null) { const rec = (k) => { const x = table?.[k], g = x ? x.w + x.l + (x.t || 0) : 0; return g ? [(x.w + (x.t || 0) / 2) / g, x.pf - x.pa] : [0.5, 0]; }; // (a tie half a win, GR-19a)
  return teams.map((men, k) => [k, ...rec(k), strength(men)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).map(([k]) => k); }
function offseason(prev, n, table = null) {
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
  const lvl = (t) => (t === 'star' ? TIERS.star : t === 'starter' ? TIERS.starter : t === 'role' ? TIERS.role : t === 'depth' ? TIERS.depth - 0.03 + 0.1 * rng.next() : TIERS.ps - 0.05 + 0.1 * rng.next());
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
function seat(men, k, street, rng, n) {
  const left = men.slice().sort((a, b) => valueOf(b) - valueOf(a)), take = (pos) => { const want = pos === 'OL' ? (x) => posKey(x.pos) === 'OL' : pos === 'DL' ? (x) => ['DT', 'DE', 'NT'].includes(x.pos) : pos === 'DB' ? (x) => ['CB', 'FS', 'SS'].includes(x.pos) : (x) => x.pos === pos;
    const i = left.findIndex(want); return i >= 0 ? left.splice(i, 1)[0] : null; };
  const olOrder = ['LT', 'RT', 'C', 'LG', 'RG'], ol = {}; for (const pos of olOrder) { const p = take('OL'); if (p) { p.pos = pos; ol[pos] = p; } }
  const squad = SQUAD.map((pos) => (OL.includes(pos) ? ol[pos] : take(pos)) || youngMan(pos, 0.7, rng, n, 24));
  const bench = BENCH.map((g) => { const p = take(g); if (p && g === 'OL') p.pos = 'LG'; return p || youngMan(g === 'OL' ? 'LG' : g === 'DL' ? 'DT' : g === 'DB' ? 'CB' : g, 0.7, rng, n, 24); });
  const ps = PRACTICE_SQUAD.map((g) => { const i = street.findIndex((p) => (g === 'OL' ? posKey(p.pos) === 'OL' : p.pos === g)); const p = i >= 0 ? street.splice(i, 1)[0] : youngMan(g === 'OL' ? 'LG' : g, 0.74, rng, n); p.ps = true; p.yrs = 1; return p; });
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
export function applySeason(n) {
  if (n === ON) return false; baseOf(); const R = rostersFor(Math.max(0, n));
  GRID.forEach((t, k) => { t.squad = R[k].squad; t.bench = R[k].bench; t.ps = R[k].ps; delete t._depth; });
  ON = n; return true;
}
export const seasonOn = () => ON;
