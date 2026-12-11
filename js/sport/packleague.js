// Prize Packing's league (LG-1 … LG-6): only tournaments. A season is a run of tournaments (TUNING.packing.tournaments),
// then an offseason with no bouts. Every tournament is the same in each weight class: its twelve packers wrestle a
// round robin for seeding (eleven rounds, everyone once), the four with the worst records are out, and the best eight
// go into a double-elimination ladder (lose twice and you are out; the winners' side's champion has to be beaten twice
// in the grand final). Pure logic: which bouts are on at a stage, given the results so far (run.js keeps them and
// plays them).
//
// The league's clock is the stage: each floor of each run's day is one (STAGES_PER_DAY), so a run that goes floor by
// floor watches a tournament move on, and the days between runs are wrestled without you.
import { PACKERS, CLASSES, classOf } from '../content/packers.js';

export const RR_ROUNDS = 11, BRACKET_STAGES = 7, STAGES = RR_ROUNDS + BRACKET_STAGES, STAGES_PER_DAY = 5, SEEDED = 8;
// the stage a floor of a day is
export const stageAt = (day, floor) => Math.max(0, (day | 0) * STAGES_PER_DAY + Math.min(STAGES_PER_DAY, Math.max(1, floor | 0)) - 1);
// where the league is at a stage → { season, tourney (of the season, from 0), at (the stage of the tournament), kind:
// 'rr' (round robin, round `at`), 'bracket' (stage at − RR_ROUNDS) or 'off', start (the tournament's first stage), id }
export function phaseAt(stage, T = {}) {
  const n = Math.max(1, T.tournaments ?? 4), off = Math.max(0, T.offStages ?? 10), year = n * STAGES + off, s = Math.max(0, stage), season = Math.floor(s / year), pos = s % year;
  if (pos >= n * STAGES) return { season, tourney: -1, at: pos - n * STAGES, kind: 'off', start: null, id: null, left: year - pos };
  const tourney = Math.floor(pos / STAGES), at = pos % STAGES;
  return { season, tourney, at, kind: at < RR_ROUNDS ? 'rr' : 'bracket', start: s - at, id: `${season}:${tourney}` };
}
// a class's twelve, in a fixed order (the roster's)
export const classPackers = (cls) => PACKERS.filter((p) => classOf(p) === cls).map((p) => p.name);
// round robin round r (0 … 10) of twelve by the circle method: the first stays, the rest turn → [[i, j] …], six pairs
export function rrPairs(r, n = 12) {
  const rest = [...Array(n - 1).keys()].map((i) => i + 1), rot = rest.map((_, i) => rest[(i + r) % (n - 1)]), ring = [0, ...rot];
  return [...Array(n / 2).keys()].map((i) => (i % 2 === r % 2 ? [ring[i], ring[n - 1 - i]] : [ring[n - 1 - i], ring[i]]));
}
// the double-elimination ladder: each match by the stage it is on and where its two come from ('s3': the third seed;
// 'W:id' / 'L:id': that match's winner or loser)
export const BRACKET = [
  [['W1a', 's1', 's8'], ['W1b', 's4', 's5'], ['W1c', 's2', 's7'], ['W1d', 's3', 's6']],
  [['W2a', 'W:W1a', 'W:W1b'], ['W2b', 'W:W1c', 'W:W1d'], ['L1a', 'L:W1a', 'L:W1b'], ['L1b', 'L:W1c', 'L:W1d']],
  [['WF', 'W:W2a', 'W:W2b'], ['L2a', 'W:L1a', 'L:W2b'], ['L2b', 'W:L1b', 'L:W2a']], // (crossed over, so nobody meets the one who just beat them)
  [['L3', 'W:L2a', 'W:L2b']],
  [['LF', 'W:L3', 'L:WF']],
  [['GF', 'W:WF', 'W:LF']],
  [['GF2', 'W:GF', 'L:GF']], // (only if the losers' side won the first: the winners' side's champion has lost once)
];
// LG-5 bonus points, folkstyle's team points for a win by how it was won: a fall (pin or submission) or a
// disqualification 6, a technical fall 5, a major decision 4, a decision (in sudden victory or on criteria too) 3
export const BONUS = { pin: 6, sub: 6, dq: 6, tech: 5, major: 4, decision: 3, sv: 3, criteria: 3 };
// a class's round robin standings from its results ([{ a, b, w, end, sc: [a's points, b's] }]) → [{ name, w, l, bp
// (bonus points), pd (points for less against) }], best first: wins, then bonus points, then points for less against,
// then the head to head among those level, then the roster's order
export function standings(cls, results) {
  const names = classPackers(cls), row = Object.fromEntries(names.map((n) => [n, { name: n, w: 0, l: 0, bp: 0, pd: 0 }]));
  for (const r of results) { const W = row[r.w], L = row[r.w === r.a ? r.b : r.a]; if (!W || !L) continue; W.w++; L.l++; W.bp += BONUS[r.end] ?? 3;
    if (r.sc) { const d = r.w === r.a ? r.sc[0] - r.sc[1] : r.sc[1] - r.sc[0]; W.pd += d; L.pd -= d; } }
  const h2h = (a, b) => { const g = results.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)); return g ? (g.w === a ? -1 : 1) : 0; };
  return names.map((n) => row[n]).sort((a, b) => b.w - a.w || b.bp - a.bp || b.pd - a.pd || h2h(a.name, b.name) || names.indexOf(a.name) - names.indexOf(b.name));
}
// The bouts on at a stage, in each class, given the tournament's results so far (res: { [stage]: { [cls]: [{ id, a, b,
// w }] } }) → { [cls]: [{ id, a, b }] } (empty in the offseason and on a grand final's spare day)
export function boutsAt(stage, res, T = {}) {
  const ph = phaseAt(stage, T), out = {};
  for (const c of CLASSES) {
    out[c.id] = [];
    if (ph.kind === 'rr') { const names = classPackers(c.id); out[c.id] = rrPairs(ph.at).map(([i, j], k) => ({ id: `rr${ph.at}.${k}`, a: names[i], b: names[j] })); continue; }
    if (ph.kind !== 'bracket') continue;
    const done = []; for (let s = ph.start; s < stage; s++) done.push(...(res?.[s]?.[c.id] || []));
    const seeds = standings(c.id, done.filter((r) => r.id.startsWith('rr'))).slice(0, SEEDED).map((x) => x.name);
    const by = Object.fromEntries(done.map((r) => [r.id, r])), who = (src) => { if (src[0] === 's') return seeds[+src.slice(1) - 1]; const [k, id] = src.split(':'), m = by[id]; if (!m) return null; return k === 'W' ? m.w : m.w === m.a ? m.b : m.a; };
    for (const [id, x, y] of BRACKET[ph.at - RR_ROUNDS] || []) {
      if (id === 'GF2' && (!by.GF || by.GF.w === by.GF.a)) continue; // (the winners' side won the grand final: no second)
      const a = who(x), b = who(y); if (a && b) out[c.id].push({ id, a, b });
    }
  }
  return out;
}
// a tournament's champion in a class, once it is decided (null before)
export function championOf(cls, results) {
  const by = Object.fromEntries(results.map((r) => [r.id, r]));
  if (by.GF2) return by.GF2.w;
  return by.GF && by.GF.w === by.GF.a ? by.GF.w : null;
}
// how a stage is named on the board (text key and its values)
export function stageName(stage, T = {}) {
  const ph = phaseAt(stage, T);
  if (ph.kind === 'off') return { key: 'packing.lg.off', n: ph.left };
  if (ph.kind === 'rr') return { key: 'packing.lg.rr', n: ph.at + 1, of: RR_ROUNDS, t: ph.tourney + 1 };
  return { key: `packing.lg.br.${ph.at - RR_ROUNDS}`, t: ph.tourney + 1 };
}
