// The Book's lines, made up (docs/BOOK.md, BK-11): every price on a two-sided game, worked out from the game's price
// alone with a few numbers per sport, not by playing the game hundreds of times. The numbers were read once off the
// games as they play (a match's margin, how often a win comes in normal time or by a finish, how many threes, home
// runs, strikeouts, takedowns and goals a side gets); the Book trusts them, and the margin on top covers the rest.
// Pure, no drawing, no simulation: a board is priced in a moment.
//
// The model: the first side's margin is about normal, centred on `lean × z(p)` (z: how many standard deviations a
// chance p sits from even) with spread `sd`; a count (threes, home runs …) is Poisson about its mean, a side's mean
// leaning with its chance.
import * as F from './form.js';

// ---------- a little probability ----------
const erf = (x) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
export const Phi = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
// the inverse: how many standard deviations a chance p sits from even
export function zOf(p) { const q = Math.min(1 - 1e-6, Math.max(1e-6, p)); let lo = -6, hi = 6; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Phi(m) < q) lo = m; else hi = m; } return (lo + hi) / 2; }
// a Poisson count with mean λ: the chance of more than x (x a half-point line)
export function over(lambda, x) { let k = 0, term = Math.exp(-lambda), cdf = 0; const top = Math.floor(x); while (k <= top) { cdf += term; k++; term *= lambda / k; } return Math.max(0, Math.min(1, 1 - cdf)); }

// ---------- each sport's numbers (read off its games, 1 December 2026: tools/calibrate-book.mjs's runs) ----------
// lean, sd: the margin (points, goals, runs); finish: the share of Prize Packing's wins that come by a pin or a
// submission at even, and how it leans; rounds: a finish's round, 1st … 3rd; reg: the share of Globall's wins that come
// in normal time. (The props' counts are the sides' and players' own: sport/form.js.)
export const LINES = {
  packing: { lean: 7.5, sd: 11, finish: 0.5, finishLean: 0.5, rounds: [0.4, 0.33, 0.27] },
  globall: { lean: 1.45, sd: 1.65, reg: 0.76 },
  kickball: { lean: 3.29, sd: 3.73, tail: [3.05, 3.16] }, // (read again 8 December, later: the read as an edge, the count's walks, fielding by where it is)
  dribblehoops: { lean: 12, sd: 11 },
  gridiron: { lean: 12, sd: 14 },
};

// Kickball's games never end level, so its margins are modelled from the winner's side instead: a side wins by n or more
// win × T(n), T falling away from its mean winning margin c (tail: [c at even, how c leans with the side's chance])
const tailOf = (L, w, n) => { const c = L.tail[0] + L.tail[1] * (w - 0.5); return n <= 1 ? 1 : Math.exp(-Math.pow((n - 1) / Math.max(0.6, c - 0.5), 1.2)); };
// the first side's margin, as the model has it: { mu, sd }
export const marginOf = (sport, p) => { const L = LINES[sport]; return { mu: L.lean * zOf(p), sd: L.sd }; };
// the chance the first side's margin is at least n (whole points), and at most −n
const atLeast = (mu, sd, n) => 1 - Phi((n - 0.5 - mu) / sd);

// Each side's chance of landing each of a sport's bets, from the first side's chance p: [{ market: chance }, { … }].
// by(market) → the margin a margin bet needs (run.js marketN)
export function marketChances(sport, p, markets, by = () => 1, opt = {}) {
  const L = LINES[sport], { mu, sd } = marginOf(sport, p), win = [p, 1 - p];
  // (GC-8 a league match that can be drawn: each side's win is its margin of one or more, the draw the rest)
  const w90 = [atLeast(mu, sd, 1), atLeast(-mu, sd, 1)], draw = Math.max(0, 1 - w90[0] - w90[1]);
  return [0, 1].map((i) => {
    const m = i ? -mu : mu, out = {};
    for (const k of markets) {
      if (k === 'win') out[k] = opt.league ? w90[i] : win[i];
      else if (k === 'draw') out[k] = draw;
      else if (k === 'reg') out[k] = win[i] * L.reg;
      else if (k === 'finish' || /^r\d$/.test(k)) { const f = Math.min(0.9, Math.max(0.15, L.finish + L.finishLean * (win[i] - 0.5))); out[k] = k === 'finish' ? win[i] * f : win[i] * f * L.rounds[Number(k.slice(1)) - 1]; }
      else out[k] = L.tail ? win[i] * tailOf(L, win[i], by(k)) : Math.min(win[i], atLeast(m, sd, by(k))); // (to win by n or more: never likelier than to win)
    }
    return out;
  });
}

// The spread (BK-10): the half-point line nearest the model's margin, so the two sides are about even; the first side's
// line (− when it is the favourite) and each side's chance of covering. → { line, cover: [a, b] }
export function spreadOf(sport, p) {
  const L = LINES[sport];
  if (L.tail) { // (the favourite gives the half-point line that leaves its cover nearest even)
    const f = p >= 0.5 ? 0 : 1, w = f ? 1 - p : p; let best = 0.5, c = w;
    for (let x = 0.5; x < 20; x += 1) { const cv = w * tailOf(L, w, x + 0.5); if (Math.abs(cv - 0.5) < Math.abs(c - 0.5)) { best = x; c = cv; } }
    return f ? { line: best, cover: [1 - c, c] } : { line: -best, cover: [c, 1 - c] };
  }
  const { mu, sd } = marginOf(sport, p), line = -(Math.sign(mu || 1) * (Math.floor(Math.abs(mu)) + 0.5)), c0 = 1 - Phi((-line - mu) / sd);
  return { line, cover: [c0, 1 - c0] };
}

// ---------- props (BK-12, BK-14): how many of a stat, over or under a line ----------
// Made from the sides' and players' history and season (sport/form.js), a few to a game and different game to game:
// T2, the game's and each side's counts (its headline stat for the game, then a few of each side's: goals and shots,
// hits, home runs and strikeouts kicking, threes, points and rebounds, takedowns and escapes); T3, a few players of each
// side, picked from what each is known for (a striker's goals, a keeper's saves, a slugger's home runs, a kicker's hits
// or how often they strike out, a roller's strikeouts, a shooter's threes, a big's rebounds, a packer's takedowns). Each
// line is the half-point under a count the player or side reaches about two times in five: "3 or more hits", "2 or more
// strikeouts". o: { seed (the game's: which props), season (ST-7's store) }.
// → [{ id, tier, stat, side (null: the game), player, mean, n (the count the over needs), line, over (its chance) }]
// how a stat leans with the side's chance of winning (per unit of chance from even), and how wide it spreads (1: Poisson)
const LEAN = { goals: 0.8, shots: 0.7, assists: 0.6, saves: -0.6, tackles: 0.15, h: 0.5, hr: 0.6, rbi: 0.7, so: -0.5, k: 0.4, pts: 0.35, tpm: 0.45, reb: 0.25, ast: 0.35, stl: 0.3, takedowns: 0.6, escapes: -0.3, holds: 0.5,
  pyd: 0.25, ptd: 0.45, int: -0.4, ryd: 0.45, rtd: 0.55, rec: 0.15, cyd: 0.25, ctd: 0.45, tkl: -0.15, sk: 0.3, pick: 0.35, fgm: 0.2, td: 0.5 };
// (Grid Iron's yards come in lumps far wider than a count: a run of 40, a pass of 60)
const SPREAD = { pts: 2.6, reb: 1.4, ast: 1.4, tackles: 1.3, shots: 1.3, stl: 1.1, pyd: 20, ryd: 13, cyd: 15, rec: 1.3, tkl: 1.4, td: 1.2 };
// the chance a count of mean λ comes to n or more (a Poisson, or wider: a normal, where a stat comes in lumps)
export function atLeastN(stat, lambda, n) { const w = SPREAD[stat]; if (!w || lambda < 4) return over(lambda, n - 0.5); return 1 - Phi((n - 0.5 - lambda) / Math.sqrt(lambda * w)); }
const leanOf = (stat, q) => Math.max(0.3, 1 + (LEAN[stat] ?? 0) * (q - 0.5) * 2);
// the count to set the line at: the over comes in between OVER_LO and OVER_HI of the time, nearest OVER_AT (a little
// long: a prop is a bet on something happening), else nearest even
export const OVER_LO = 0.28, OVER_HI = 0.62, OVER_AT = 0.42;
function lineFor(stat, mean) {
  let best = 1, d = Infinity;
  for (let n = 1; n <= Math.max(3, Math.ceil(mean * 2.5) + 2); n++) { const o = atLeastN(stat, mean, n), dd = o >= OVER_LO && o <= OVER_HI ? Math.abs(o - OVER_AT) : 1 + Math.abs(o - 0.5); if (dd < d) { d = dd; best = n; } }
  return { n: best, line: best - 0.5, over: atLeastN(stat, mean, best) };
}
// what a sport's side is known for (T2), and its players' (T3), with the least a player must average for it to be a prop
const SIDE = { globall: ['goals', 'shots'], kickball: ['h', 'hr', 'so'], dribblehoops: ['tpm', 'pts', 'reb'], packing: [], gridiron: ['td', 'ryd', 'pyd', 'sk', 'pick'] };
const HEAD = { globall: 'goals', kickball: 'hr', dribblehoops: 'tpm', packing: 'takedowns', gridiron: 'td' };
const MIN = { goals: 0.22, shots: 1.6, assists: 0.25, saves: 2, tackles: 99, h: 1.3, hr: 0.25, rbi: 0.6, so: 0.55, k: 3, pts: 7, tpm: 1, reb: 4.5, ast: 3, stl: 1.5, takedowns: 0.5, escapes: 0.8, holds: 0.5, counters: 0.5, outs: 0.35,
  pyd: 140, ptd: 0.9, int: 0.6, ryd: 40, rtd: 0.4, rec: 2.5, cyd: 35, ctd: 0.35, tkl: 4, sk: 0.5, pick: 0.3, fgm: 0.9 };
// a stat counted as the sum of others (Grid Iron's touchdowns: run in and caught; a pass thrown for one is the catch's)
const PARTS = { td: ['rtd', 'ctd'] };
const statOf = (line, st) => (PARTS[st] ? PARTS[st].reduce((n, k) => n + (line?.[k] || 0), 0) : line?.[st] || 0);
// how many props the board shows (BK-21): three of the game's, three of the players' (BK-18: two of each three come true)
export const SHOWN_GAME = 3, SHOWN_PLAYERS = 3;
const rng = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
// → the pool to show them from: [{ id, tier, group ('game', 'pl'), stat, side, player, mean, n, line, over }],
// each group in the order the House would pick them. pickProps() takes the shown ones; the Book picks them by how
// the game went instead (run.js, BK-18).
export function propsOf(sport, p, who = {}, o = {}) {
  if (!HEAD[sport]) return [];
  const win = [p, 1 - p], out = [], R = rng((o.seed ?? 1) * 2654435761 + 97), ids = who.clubs || who.teams || [0, 1], season = o.season || null;
  // (a count nobody can set a fair line on, where even the best line is too long or too short both ways, is not a prop)
  const add = (x) => { const L = lineFor(x.stat, x.mean); if (L.over < 0.27 || L.over > 0.7) return false; /* (with the margin on, both sides stay on the ladder) */ out.push({ ...x, ...L }); return true; };
  // T2: the game's headline count, then the sides' (the two sides' turn about, so the first few have both in them)
  const tl = (i) => (sport === 'packing' ? F.playerLine('packing', 0, who.names?.[i], season) : F.teamLine(sport, ids[i], season));
  const sideMean = (i, st) => statOf(tl(i), st) * leanOf(st, win[i]) || 0;
  const head = HEAD[sport];
  add({ id: head, tier: 2, group: 'game', stat: head, side: null, player: null, mean: sideMean(0, head) + sideMean(1, head) });
  if (sport === 'packing') for (const st of ['escapes', 'holds', 'counters', 'outs']) add({ id: st, tier: 2, group: 'game', stat: st, side: null, player: null, mean: sideMean(0, st) + sideMean(1, st) });
  const sc = [[], []]; for (const i of [0, 1]) { for (const st of SIDE[sport]) if (sideMean(i, st) > 0.3) sc[i].push({ i, st, r: R() + (st === head ? 0.25 : 0) }); sc[i].sort((a, b) => b.r - a.r); }
  const first = R() < 0.5 ? 0 : 1;
  for (let k = 0; k < Math.max(sc[0].length, sc[1].length); k++) for (const i of [first, 1 - first]) { const c = sc[i][k]; if (c) add({ id: `${c.st}${c.i}`, tier: 2, group: 'game', stat: c.st, side: c.i, player: null, mean: sideMean(c.i, c.st) }); }
  // T3: each side's players, each for what they are known for, the more they stand out the likelier picked (a player
  // once and a stat once a side first, then the rest); the two sides' turn about
  const per = [[], []];
  for (const i of [0, 1]) {
    const list = [];
    if (sport === 'packing') { const nm = who.names?.[i]; if (nm) for (const st of ['takedowns', 'escapes', 'holds', 'counters']) { const m = F.playerLine('packing', 0, nm, season)[st] * leanOf(st, win[i]); if (m >= MIN[st]) list.push({ name: nm, st, m, w: 1 + R() }); } }
    else for (const pl of F.squadOf(sport, ids[i])) {
      const L = F.playerLine(sport, ids[i], pl.name, season); if (!L.base && !L.gp) continue;
      const avg = F.leagueAvg(sport, F.posOf(sport, ids[i], pl.name));
      for (const st of Object.keys(F.STATS[sport])) { const m = (L[st] || 0) * leanOf(st, win[i]); if (m < MIN[st]) continue; list.push({ name: pl.name, st, m, w: (m / Math.max(0.05, avg[st] || m)) * (0.6 + R()) }); }
    }
    list.sort((a, b) => b.w - a.w); const used = new Set(), stats = new Set(), took = new Set(); let k = 0;
    for (const pass of [0, 1, 2]) for (const c of list) { if (k >= 10) break; const ck = `${c.name}:${c.st}`; if (took.has(ck) || (pass < 2 && used.has(c.name)) || (!pass && stats.has(c.st))) continue;
      const L = lineFor(c.st, c.m); if (L.over < 0.27 || L.over > 0.7) continue; per[i].push({ id: `p${i}${k}`, tier: 3, group: 'pl', stat: c.st, side: i, player: c.name, mean: c.m, ...L }); took.add(ck); used.add(c.name); stats.add(c.st); k++; }
  }
  const lead = R() < 0.5 ? 0 : 1;
  for (let k = 0; k < Math.max(per[0].length, per[1].length); k++) for (const i of [lead, 1 - lead]) if (per[i][k]) out.push(per[i][k]);
  return out;
}
// The props shown from a pool, the House's own way (no game played yet): the first of each group, a player once
export function pickProps(pool) {
  const out = [];
  for (const g of ['game', 'pl']) { const want = g === 'game' ? SHOWN_GAME : SHOWN_PLAYERS, used = new Set(); let n = 0;
    for (const x of pool) { if (x.group !== g || n >= want || (x.player && used.has(x.player) && pool.some((y) => y.group === g && !out.includes(y) && y.player && !used.has(y.player)))) continue; out.push(x); if (x.player) used.add(x.player); n++; } }
  return out;
}
// the chance of the over at a line (n: the count it needs), for a prop whose line the Book moves (BK-18)
export const overAt = (stat, mean, n) => atLeastN(stat, mean, n);
// The count a prop is settled by, off a finished game's stats sheet (sport/stats.js: each side's players, by name)
export function propCount(sport, prop, sheet, match) {
  const side = (i) => sheet?.players?.[i] || [];
  if (prop.tier === 3) return statOf(side(prop.side).find((x) => x.name === prop.player)?.line, prop.stat);
  if (sport === 'globall' && prop.stat === 'goals' && match?.score) return prop.side == null ? match.score[0] + match.score[1] : match.score[prop.side];
  const sum = (list) => list.reduce((n, x) => n + statOf(x.line, prop.stat), 0);
  return prop.side == null ? sum(side(0)) + sum(side(1)) : sum(side(prop.side));
}
