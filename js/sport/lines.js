// The Book's lines, made up (docs/BOOK.md, BK-11): every price on a two-sided game, worked out from the game's price
// alone with a few numbers per sport, not by playing the game hundreds of times. The numbers were read once off the
// games as they play (a match's margin, how often a win comes in normal time or by a finish, how many threes, home
// runs, strikeouts, takedowns and goals a side gets); the Book trusts them, and the margin on top covers the rest.
// Pure, no drawing, no simulation: a board is priced in a moment.
//
// The model: the first side's margin is about normal, centred on `lean × z(p)` (z: how many standard deviations a
// chance p sits from even) with spread `sd`; a count (threes, home runs …) is Poisson about its mean, a side's mean
// leaning with its chance.
import { CLUBS } from '../content/clubs.js';
import { TEAMS } from '../content/teams.js';
import { HOOPS } from '../content/hoopteams.js';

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
// in normal time. counts: a side's mean of each stat at even and how it leans with the side's chance (per 0.1).
export const LINES = {
  packing: { lean: 7.5, sd: 11, finish: 0.5, finishLean: 0.5, rounds: [0.4, 0.33, 0.27], counts: { takedowns: [2.3, 0.18] } },
  globall: { lean: 1.45, sd: 1.65, reg: 0.76, counts: { goals: [1.4, 0.17], striker: [0.48, 0.03] } },
  kickball: { lean: 2.9, sd: 4, tail: [3.15, 4], counts: { homers: [1.0, 0.06], strikeouts: [5.8, 0.6], slugger: [0.3, 0.01], roller: [3.9, 0.35] } },
  dribblehoops: { lean: 12, sd: 11, counts: { threes: [8.6, 0.7], shooter: [5.6, 0.4] } },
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
export function marketChances(sport, p, markets, by = () => 1) {
  const L = LINES[sport], { mu, sd } = marginOf(sport, p), win = [p, 1 - p];
  return [0, 1].map((i) => {
    const m = i ? -mu : mu, out = {};
    for (const k of markets) {
      if (k === 'win') out[k] = win[i];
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

// ---------- props (BK-12): how many of a stat, over or under a line ----------
// T2, the game's and each side's: Prize Packing's takedowns (the match's: a packer's own are T3), Globall's goals, Kickball's home runs and strikeouts,
// DribbleHoops' threes. T3, a player's: a packer's takedowns, a striker's goals (the number 9), a slugger's home runs
// (the hardest kicker) and the roller's strikeouts, a shooter's threes (the best from three).
// who: the game's sides ({ clubs } / { teams } / { names }). → [{ id, tier, stat, side (null: the game), player, mean,
// line, over (the chance of more than the line) }]
// the half-point line nearest even for a count of mean λ (at least 0.5)
const half = (lambda) => { let best = 0.5; for (let x = 0.5; x < lambda * 3 + 2; x += 1) if (Math.abs(over(lambda, x) - 0.5) < Math.abs(over(lambda, best) - 0.5)) best = x; return best; };
const meanOf = (sport, key, p) => { const [m, k] = LINES[sport].counts[key]; return Math.max(0.05, m + k * (p - 0.5) * 10); };
export function propsOf(sport, p, who = {}) {
  const win = [p, 1 - p], out = [], add = (o) => { const line = o.line ?? half(o.mean); out.push({ ...o, line, over: over(o.mean, line) }); };
  const team = (stat, key) => { const m = win.map((q) => meanOf(sport, key, q)); add({ id: `${stat}`, tier: 2, stat, side: null, mean: m[0] + m[1] }); for (const i of [0, 1]) add({ id: `${stat}${i}`, tier: 2, stat, side: i, mean: m[i] }); };
  if (sport === 'packing') { const m = win.map((q) => meanOf(sport, 'takedowns', q)); add({ id: 'takedowns', tier: 2, stat: 'takedowns', side: null, mean: m[0] + m[1] }); for (const i of [0, 1]) add({ id: `td${i}`, tier: 3, stat: 'takedowns', side: i, player: who.names?.[i] ?? null, mean: meanOf(sport, 'takedowns', win[i]) }); }
  if (sport === 'globall') { team('goals', 'goals'); for (const i of [0, 1]) { const sq = CLUBS[who.clubs?.[i] ?? i]?.squad || [], nine = sq.find((x) => x.num === 9) || sq.at(-2); add({ id: `nine${i}`, tier: 3, stat: 'goals', side: i, player: nine?.name ?? null, mean: meanOf(sport, 'striker', win[i]) }); } }
  if (sport === 'kickball') {
    team('homers', 'homers'); team('strikeouts', 'strikeouts');
    for (const i of [0, 1]) { const sq = TEAMS[(who.teams?.[i] ?? i) % TEAMS.length]?.squad || [], big = sq.filter((x) => x.pos !== 'R').sort((a, b) => b.pow - a.pow)[0], rl = sq.find((x) => x.pos === 'R');
      add({ id: `slug${i}`, tier: 3, stat: 'homers', side: i, player: big?.name ?? null, mean: meanOf(sport, 'slugger', win[i]) });
      add({ id: `roll${i}`, tier: 3, stat: 'strikeouts', side: i, player: rl?.name ?? null, mean: meanOf(sport, 'roller', win[i]) }); }
  }
  if (sport === 'dribblehoops') { team('threes', 'threes'); for (const i of [0, 1]) { const sq = HOOPS[(who.teams?.[i] ?? i) % HOOPS.length]?.squad || [], sh = sq.slice(0, 5).sort((a, b) => b.three - a.three)[0]; add({ id: `shoot${i}`, tier: 3, stat: 'threes', side: i, player: sh?.name ?? null, mean: meanOf(sport, 'shooter', win[i]) }); } }
  return out;
}
// The count a prop is settled by, off a finished game's stats sheet (sport/stats.js: rows, and players by name)
export function propCount(sport, prop, sheet, match) {
  const row = (label) => sheet?.rows?.find((r) => r[0] === label), two = (label, f = Number) => { const r = row(label); return r ? [f(r[1]), f(r[2])] : [0, 0]; };
  const pl = (side, name) => sheet?.players?.[side]?.find((x) => x.name === name)?.line || {};
  const sum = (v) => (prop.side == null ? v[0] + v[1] : v[prop.side]);
  if (prop.tier === 3) {
    const L = pl(prop.side, prop.player);
    if (sport === 'packing') return two('Takedowns')[prop.side];
    if (sport === 'globall') return L.goals ?? 0;
    if (sport === 'kickball') return prop.stat === 'homers' ? L.hr ?? 0 : L.k ?? 0;
    if (sport === 'dribblehoops') return L.tpm ?? 0;
  }
  if (sport === 'packing') return sum(two('Takedowns'));
  if (sport === 'globall') return sum(match.score);
  if (sport === 'kickball') return sum(prop.stat === 'homers' ? two('Home runs') : two('Strikeouts'));
  if (sport === 'dribblehoops') return sum(two('Threes', (s) => Number(String(s).split('-')[0])));
  return 0;
}
