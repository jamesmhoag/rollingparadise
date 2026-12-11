// What the Book and the broadcast know of a side's and a player's history (docs/BOOK.md, BK-14): a line per game for
// each, started from the league played at even (content/playerbase.js, tools/player-base.mjs) and leaned by this
// season's games as they are played (ST-7's season store, handed in: this file is pure). Positions, and the league's
// average at each, for the comparisons on the bet's hover and the broadcast's player cards.
import { PLAYER_BASE } from '../content/playerbase.js';
import { CLUBS } from '../content/clubs.js';
import { TEAMS } from '../content/teams.js';
import { HOOPS } from '../content/hoopteams.js';
import { GRID } from '../content/gridteams.js';

// a season's games count for as much as PRIOR games of the history: a player's line moves with them, not at once
export const PRIOR = 6;
const LIST = { globall: CLUBS, kickball: TEAMS, dribblehoops: HOOPS, gridiron: GRID };
export const teamOf = (sport, i) => (LIST[sport] ? LIST[sport][i % LIST[sport].length] : null);
export const squadOf = (sport, i) => { const tm = teamOf(sport, i); return tm ? [...(tm.squad || []), ...(tm.pen || [])] : []; };

// a player's position, as the comparisons group them: Globall's keeper, defenders, midfield and forwards (by place in
// the squad), Kickball's kickers and roller, DribbleHoops' guards, forwards and centres, a packer
export function posOf(sport, team, name) {
  if (sport === 'packing') return 'P';
  const sq = teamOf(sport, team)?.squad || [], k = sq.findIndex((x) => x.name === name), pl = sq[k];
  if (sport === 'globall') return pl?.pos ?? (k <= 0 ? 'GK' : k <= 4 ? 'DF' : k <= 8 ? 'MF' : 'FW'); // (each player's own place in his club's formation; the bench's own)
  if (sport === 'kickball') return pl?.pos === 'R' || k < 0 ? 'R' : 'K';
  if (sport === 'dribblehoops') return /G$/.test(pl?.pos || '') ? 'G' : pl?.pos === 'C' ? 'C' : 'F';
  if (sport === 'gridiron') return GRID_POS[pl?.pos] || 'OL'; // (Grid Iron's: passer, runner, catchers, the lines, backers and the backs, the kicker)
  return '';
}
const GRID_POS = { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'WR', DE: 'DL', DT: 'DL', OLB: 'LB', MLB: 'LB', CB: 'DB', FS: 'DB', SS: 'DB', K: 'K', P: 'P' };
// blend: the history's line per game and the season's totals over its games
const blend = (base = {}, seas = null) => {
  const gp = seas?.gp || 0, out = {};
  for (const k of new Set([...Object.keys(base), ...Object.keys(seas || {})])) { if (k === 'gp' || k === 'num') continue; out[k] = ((base[k] || 0) * PRIOR + (seas?.[k] || 0)) / (PRIOR + gp); }
  return { ...out, gp, base: base.gp || 0 };
};
// A player's line per game: { stat: per game, gp (this season's games) }. season: ST-7's store; team: the side's index
// (its name in the season store: teamName)
export function playerLine(sport, team, name, season = null) {
  const B = PLAYER_BASE[sport]?.[sport === 'packing' ? 0 : team]?.players?.[name], tn = sport === 'packing' ? null : teamOf(sport, team)?.name;
  return derive(sport, blend(B, tn ? season?.[sport]?.[tn]?.[name] : season?.[sport]?.packers?.[name]));
}
// A side's line per game (its players' summed)
export function teamLine(sport, team, season = null) {
  const B = PLAYER_BASE[sport]?.[team]?.team || {}, tn = teamOf(sport, team)?.name, S = tn ? season?.[sport]?.[tn] : null;
  if (!S) return derive(sport, blend(B, null));
  const sum = { gp: 0 }; for (const x of Object.values(S)) { sum.gp = Math.max(sum.gp, x.gp || 0); for (const [k, v] of Object.entries(x)) if (k !== 'gp' && k !== 'num') sum[k] = (sum[k] || 0) + v; }
  return derive(sport, blend(B, sum));
}
// BK-14a the season as fans read it: totals and games played, not rates (this season's own; before a side has played,
// last season's: the line's base, its averages times its games). → { gp, tot: { stat: total }, last }
// Grid Iron's touchdowns as the sheet counts them: rushing, receiving and returns (a passer's are his receivers')
// Kickball's rates as a box score gives them, each a version of its totals (a game's line or a season's sums alike):
// average, on-base, a roller's innings (outs over three) and runs a nine innings (ERA)
export const derive = (sport, o) => {
  if (sport === 'gridiron') o.td = (o.rtd || 0) + (o.ctd || 0) + (o.dtd || 0);
  if (sport === 'kickball') { const ab = o.ab || 0, bb = o.bb || 0; o.avg = ab ? (o.h || 0) / ab : 0; o.obp = ab + bb ? ((o.h || 0) + bb) / (ab + bb) : 0; o.ip = (o.outs || 0) / 3; o.era = o.outs ? ((o.r || 0) * 27) / o.outs : 0; }
  return o;
};
// the rates (not summed, not times games: worked out again from the totals) and which of them fewer is better
export const RATES = { kickball: new Set(['avg', 'obp', 'era']) };
export const LOWER = new Set(['era']);
// a number as baseball prints it, or null for a plain count: an average .312 (1.000 at best), ERA 3.18, innings 45.2
// (whole innings and the outs over: .1 one, .2 two)
export const avgStr = (v) => (v >= 1 ? v.toFixed(3) : v.toFixed(3).replace(/^0/, ''));
export const ipStr = (v) => { const o = Math.round(v * 3); return `${Math.floor(o / 3)}.${o % 3}`; };
export function statStr(sport, k, v) {
  if (sport !== 'kickball' || typeof v !== 'number') return null;
  return k === 'avg' || k === 'obp' || k === 'slg' ? avgStr(v) : k === 'era' ? v.toFixed(2) : k === 'ip' ? ipStr(v) : null;
}
export const weightOf = (sport, k) => STATS[sport]?.[k] ?? (LOWER.has(k) ? -1 : 1);
// (the totals before this season: the base's averages times its games)
const baseTotals = (sport, B, gp) => { const tot = {}; for (const [k, v] of Object.entries(B)) if (k !== 'gp' && k !== 'num') tot[k] = Math.round(v * gp); return { gp, tot: derive(sport, tot), last: true }; };
export function playerSeason(sport, team, name, season = null) {
  const B = PLAYER_BASE[sport]?.[sport === 'packing' ? 0 : team]?.players?.[name] || {}, tn = sport === 'packing' ? null : teamOf(sport, team)?.name, S = tn ? season?.[sport]?.[tn]?.[name] : season?.[sport]?.packers?.[name];
  if (S?.gp) { const tot = {}; for (const [k, v] of Object.entries(S)) if (k !== 'gp' && k !== 'num') tot[k] = v; return { gp: S.gp, tot: derive(sport, tot), last: false }; }
  return baseTotals(sport, B, B.gp || 0);
}
export function teamSeason(sport, team, season = null) {
  const tn = teamOf(sport, team)?.name, S = tn ? season?.[sport]?.[tn] : null, B = PLAYER_BASE[sport]?.[team]?.team || {};
  if (S && Object.values(S).some((x) => x.gp)) { const tot = {}; let gp = 0; for (const x of Object.values(S)) { gp = Math.max(gp, x.gp || 0); for (const [k, v] of Object.entries(x)) if (k !== 'gp' && k !== 'num') tot[k] = (tot[k] || 0) + v; } return { gp, tot: derive(sport, tot), last: false }; }
  const P = PLAYER_BASE[sport]?.[team]?.players || {}; return baseTotals(sport, B, B.gp || Math.max(0, ...Object.values(P).map((x) => x.gp || 0)));
}
// The league's average line at a position (its regulars: who played in most of their side's games)
const AVG = new Map();
export function leagueAvg(sport, pos) {
  const ck = `${sport}:${pos}`; if (AVG.has(ck)) return AVG.get(ck);
  const sum = {}; let n = 0;
  for (const [ti, T] of Object.entries(PLAYER_BASE[sport] || {})) for (const [name, x] of Object.entries(T.players || {})) {
    if (posOf(sport, Number(ti), name) !== pos || (T.gp && x.gp < T.gp * 0.5)) continue; n++;
    for (const [k, v] of Object.entries(x)) if (k !== 'gp') sum[k] = (sum[k] || 0) + v;
  }
  const out = derive(sport, Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v / Math.max(1, n)]))); AVG.set(ck, out); return out; // (the rates the league's own: its hits over its kicks)
}
// The stats each sport's props and comparisons use, how each is named (run.prop.stat.<sport>.<key>), and whether more
// of it is good for whoever has it (a strikeout kicking is not)
export const STATS = {
  globall: { goals: 1, shots: 1, assists: 1, saves: 1, tackles: 1 },
  kickball: { h: 1, hr: 1, rbi: 1, so: -1, k: 1 },
  dribblehoops: { pts: 1, tpm: 1, reb: 1, ast: 1, stl: 1 },
  packing: { takedowns: 1, escapes: 1 },
  gridiron: { pyd: 1, ptd: 1, int: -1, ryd: 1, rtd: 1, rec: 1, cyd: 1, ctd: 1, tkl: 1, sk: 1, pick: 1, fgm: 1 },
};
// the stats shown for a position (the comparisons)
export const SHOWN = {
  globall: { GK: ['saves'], DF: ['tackles', 'goals'], MF: ['assists', 'tackles', 'goals'], FW: ['goals', 'shots', 'assists'] },
  kickball: { K: ['avg', 'h', 'hr', 'rbi', 'so'], R: ['era', 'k', 'ip'] }, // (a kicker's average and hits, a roller's ERA, strikeouts and innings: KB-60)
  dribblehoops: { G: ['pts', 'tpm', 'ast', 'stl'], F: ['pts', 'reb', 'tpm'], C: ['pts', 'reb'] },
  packing: { P: ['takedowns', 'escapes', 'holds', 'counters', 'outs'] },
  gridiron: { QB: ['pyd', 'ptd', 'int'], RB: ['ryd', 'rtd', 'rec'], WR: ['rec', 'cyd', 'ctd'], DL: ['tkl', 'sk'], LB: ['tkl', 'sk', 'pick'], DB: ['tkl', 'pick'], K: ['fgm'], OL: [], P: [] },
};
