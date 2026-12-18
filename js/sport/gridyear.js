// GL-1 … GL-3, GL-5 Grid Iron's year (docs/GRIDIRON.md Stage 33): every off-season each man is a year older (the body
// grows to its prime and falls away after it, a big man's later, a back's sooner; technique and discipline keep growing,
// the mood steadies), the old and the slowed retire, contracts run out (re-signed if his team keeps him, else a free
// agent), the draft (the worst record first, each team for its biggest gap), free agency fills the rest to 53, and the
// practice squad is made up again. Season 0 is the league as it is written (content/gridteams.js); each season after is
// made from the one before from the league's own seed and the browser's own last season (GL-6: its table sets the draft;
// its rosters are kept in the save, gridsave.js, and the next season starts from them). applySeason puts a season's men on the teams everything else reads (GRID).

import { GRID, SQUAD, BENCH, PRACTICE_SQUAD, GROUP, shapeOf, KEYS, skillsOf, elusiveOf, qbLegs, makeMan, TIERS } from '../content/gridteams.js';
import { ANIMALS } from '../content/packers.js';
import { RNG } from '../util.js';
import * as SAVE from './gridsave.js';

const OL = ['LT', 'LG', 'C', 'RG', 'RT'];
const posKey = (pos) => (OL.includes(pos) ? 'OL' : pos); // (a lineman is a lineman: the depth chart puts him at a spot)
// GT-8 the 53 by position (the squad's 24 and the bench's 29), and the practice squad's 16
export const QUOTA = {}; for (const pos of [...SQUAD, ...BENCH.map((g, j) => (j < 6 ? { QB: 'QB', RB: 'RB', WR: 'WR', OL: 'OL', DL: 'DT', DB: 'CB' }[g] : g))]) QUOTA[posKey(pos)] = (QUOTA[posKey(pos)] || 0) + 1;
// GL-2 the body's prime and the age a position retires by
const PEAK = { qb: 29, rb: 25, wr: 26, te: 27, ol: 28, dl: 27, lb: 27, db: 26, k: 30 }, OLDEST = { qb: 39, rb: 32, wr: 34, te: 34, ol: 36, dl: 35, lb: 34, db: 34, k: 41 };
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
  Object.assign(p, makeMan(pos, f, rng), { pos }); p.sk = skillsOf(p, salt); p.el = elusiveOf(p, salt); return p; // (PR-1 the same maker as the league's own men)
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
  if (n <= 0) return baseOf(); let R = SEASONS.get(n); if (R) return R;
  R = SAVE.savedRosters(n); if (!R) { R = offseason(rostersFor(n - 1), n, SAVE.tableOf(n - 1)); SAVE.saveRosters(n, R); }
  SEASONS.set(n, R); if (SEASONS.size > 6) SEASONS.delete(SEASONS.keys().next().value); return R;
}
export const forgetRosters = () => SEASONS.clear(); // (the save cleared: the tests)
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
  // the draft: seven rounds, in draftOrder (the worst record first), each team for its biggest gap (by how short it is at a position
  // and how old the men there are), the best young man there; the rest go to the street
  const draft = []; for (const pos of Object.keys(QUOTA)) { const n2 = Math.ceil(QUOTA[pos] * 24 * 0.18) + 2; for (let i = 0; i < n2; i++) draft.push(youngMan(pos === 'OL' ? OL[i % 5] : pos, 0.78 + 0.2 * Math.pow(rng.next(), 2), rng, n)); }
  const order = draftOrder(teams, table);
  const need = (men, pos) => (QUOTA[pos] || 0) - men.filter((p) => posKey(p.pos) === pos).length + 0.25 * men.filter((p) => posKey(p.pos) === pos && p.age >= PEAK[GROUP(p.pos === 'OL' ? 'LT' : p.pos)] + 4).length;
  for (let round = 0; round < 7; round++) for (const k of order) {
    const men = teams[k], gaps = Object.keys(QUOTA).map((pos) => [pos, need(men, pos)]).sort((a, b) => b[1] - a[1]), want = gaps[0][1] > 0 ? gaps[0][0] : null;
    const cands = draft.filter((p) => !want || posKey(p.pos) === want).sort((a, b) => valueOf(b) - valueOf(a)), pick = cands[0] || draft.sort((a, b) => valueOf(b) - valueOf(a))[0]; if (!pick) continue;
    draft.splice(draft.indexOf(pick), 1); pick.drafted = { season: n, round: round + 1 }; men.push(pick); }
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
