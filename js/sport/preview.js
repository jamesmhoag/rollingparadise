// The pregame's numbers (docs/BOOKIE.md, PG-8 … PG-10): what the desk says about two sides before they play, read
// off the league as it stands (each side's line a game: content/playerbase.js's history leaned by this season, the
// records' points for and against), so every superlative and every rank is the league's own.
//
//   stats:    each side's numbers a game that matter in the sport, side by side, each with the side's rank of the
//             league's twelve (1st is best: the most goals, the fewest conceded)
//   supers:   each side's superlatives: its numbers in the league's top three (or bottom), the best first
//   matchups: the key players by position: for each position the sport keeps (SHOWN), each side's best player there by
//             their line against the league's average at it, with their rank among the league's regulars there
//
// Pure: the season store is handed in.
import { teamOf, squadOf, teamLine, playerLine, leagueAvg, posOf, SHOWN, STATS } from './form.js';

// a side's numbers a game, by sport: [key, +1 more is better | -1 fewer is better, where from: the line, or the record]
export const TEAM_STATS = {
  globall: [['gf', 1, 'rec'], ['ga', -1, 'rec'], ['shots', 1], ['on', 1], ['tackles', 1], ['saves', 1], ['cs', 1]],
  kickball: [['gf', 1, 'rec'], ['ga', -1, 'rec'], ['h', 1], ['hr', 1], ['k', 1], ['so', -1]],
  dribblehoops: [['gf', 1, 'rec'], ['ga', -1, 'rec'], ['reb', 1], ['ast', 1], ['stl', 1], ['tpm', 1]],
  gridiron: [['gf', 1, 'rec'], ['ga', -1, 'rec'], ['pyd', 1], ['ryd', 1], ['sk', 1], ['pick', 1], ['int', -1]],
};
// the order positions are shown in, and which of them are worth a matchup
export const POSITIONS = { globall: ['FW', 'MF', 'DF', 'GK'], kickball: ['K', 'R'], dribblehoops: ['G', 'F', 'C'], gridiron: ['QB', 'RB', 'WR', 'DL', 'LB', 'DB'] };
const N = 12;

// a side's line a game, with its points for and against a game from its record
export function sideLine(sport, team, season = null) {
  const tm = teamOf(sport, team) || {}, gp = (tm.w || 0) + (tm.l || 0) + (tm.d || 0), L = teamLine(sport, team, season);
  return { ...L, gf: gp ? (tm.gf || 0) / gp : 0, ga: gp ? (tm.ga || 0) / gp : 0 };
}
const RANKS = new Map();
// every side's numbers, and where each of the two stands: rank (1 best) of the league's N
function ranksOf(sport, season) {
  const ck = `${sport}:${season ? JSON.stringify(Object.keys(season?.[sport] || {}).length) : 0}`; if (RANKS.has(ck) && !season) return RANKS.get(ck);
  const lines = [...Array(N).keys()].map((i) => sideLine(sport, i, season)), out = {};
  for (const [k, dir] of TEAM_STATS[sport] || []) { const order = lines.map((l, i) => [l[k] || 0, i]).sort((a, b) => (b[0] - a[0]) * dir); out[k] = new Map(order.map(([, i], r) => [i, r + 1])); }
  const res = { lines, ranks: out }; if (!season) RANKS.set(ck, res); return res;
}
// a player's worth at their position: their shown numbers against the league's average there, summed (a number a
// strikeout kicking counts against)
function worthAt(sport, pos, line, avg) { return (SHOWN[sport]?.[pos] || []).reduce((s, k) => s + (STATS[sport]?.[k] ?? 1) * ((line[k] || 0) / Math.max(0.05, avg[k] || 0.05)), 0); }
const BOARD = new Map();
// every regular in the league at a position, best first: [{ team, name, worth }]
function boardOf(sport, pos, season) {
  const ck = `${sport}:${pos}`; if (BOARD.has(ck) && !season) return BOARD.get(ck);
  const avg = leagueAvg(sport, pos), out = [];
  for (let i = 0; i < N; i++) for (const p of squadOf(sport, i)) { if (posOf(sport, i, p.name) !== pos) continue; const l = playerLine(sport, i, p.name, season); if ((l.base || 0) + (l.gp || 0) < 2) continue; out.push({ team: i, name: p.name, worth: worthAt(sport, pos, l, avg) }); }
  out.sort((a, b) => b.worth - a.worth); if (!season) BOARD.set(ck, out); return out;
}

// the sports whose broadcasts count a season in totals (a quarterback's yards, a side's sacks), not a game's average
export const TOTALS = new Set(['gridiron']);
// PG-11 a season's numbers as a football broadcast gives them: counts as whole numbers, this season's own once it has
// games (the season store's sums, ST-7), else last season's (its line a game over a full season); points for and
// against stay a game (points a game, as every scoring table has them)
export const SEASON_GAMES = 17, PER_GAME = new Set(['gf', 'ga']);
const seasonOf = (sport, i, season) => season?.[sport]?.[teamOf(sport, i % N)?.name] || null;
const seasonGP = (sport, i, season) => { const S = seasonOf(sport, i, season); return S ? Math.max(0, ...Object.values(S).map((x) => x.gp || 0)) : 0; };
export function previewOf(sport, teams, season = null) {
  if (!TEAM_STATS[sport] || teams?.length !== 2) return null;
  const { lines, ranks } = ranksOf(sport, season), tot = TOTALS.has(sport), live = tot && teams.every((i) => seasonGP(sport, i, season) > 0);
  const teamVal = (i, k) => { const per = lines[i % N][k] || 0; if (!tot || PER_GAME.has(k)) return Math.round(per * 10) / 10; if (live) return Object.values(seasonOf(sport, i, season)).reduce((a, x) => a + (x[k] || 0), 0); return Math.round(per * SEASON_GAMES); };
  const playerVal = (tm, name, k, per) => { if (!tot) return per; if (live) return seasonOf(sport, tm, season)?.[name]?.[k] ?? 0; return Math.round(per * SEASON_GAMES); };
  const stats = TEAM_STATS[sport].map(([k, dir]) => ({ key: k, dir, per: teams.map((i) => teamVal(i, k)), rank: teams.map((i) => ranks[k].get(i % N)) }));
  // (superlatives: a top three, or a bottom one, by how high; the side's best two)
  const supers = [0, 1].flatMap((s) => stats.map((x) => ({ side: s, key: x.key, dir: x.dir, v: x.per[s], rank: x.rank[s], worst: x.rank[s] === N })).filter((x) => x.rank <= 3 || x.worst).sort((a, b) => a.rank - b.rank).slice(0, 2));
  // (the matchups: each position's best player on each side, the positions where the two are best between them first)
  const matchups = (POSITIONS[sport] || []).map((pos) => {
    const board = boardOf(sport, pos, season), avg = leagueAvg(sport, pos), keys = SHOWN[sport]?.[pos] || [];
    const sides = teams.map((tm) => { const mine = board.filter((x) => x.team === tm % N); const best = mine[0]; if (!best) return null;
      const sq = squadOf(sport, tm), idx = sq.findIndex((p) => p.name === best.name), p = sq[idx] || {}, l = playerLine(sport, tm, best.name, season);
      // (each of his numbers with his rank in it among the regulars at his position: a strikeout kicked, a pick thrown, the fewer the better)
      const rk = (k) => { const dir = (STATS[sport]?.[k] ?? 1) < 0 ? -1 : 1, mine = l[k] || 0; return 1 + board.filter((x) => (playerLine(sport, x.team, x.name, season)[k] || 0) * dir > mine * dir).length; };
      return { name: best.name, idx, num: p.num, animal: p.animal, pos, worth: best.worth, rank: board.indexOf(best) + 1, of: board.length, stats: keys.map((k) => [k, playerVal(tm, best.name, k, l[k] || 0), tot ? Math.round((avg[k] || 0) * (live ? seasonGP(sport, tm, season) : SEASON_GAMES)) : avg[k] || 0, rk(k)]) }; });
    return sides.every(Boolean) && keys.length ? { pos, sides } : null;
  }).filter(Boolean).sort((a, b) => Math.min(a.sides[0].rank, a.sides[1].rank) - Math.min(b.sides[0].rank, b.sides[1].rank));
  return { sport, teams, stats, supers, matchups, totals: tot ? (live ? 'season' : 'last') : null };
}
