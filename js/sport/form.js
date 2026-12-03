// What the Book and the broadcast know of a side's and a player's history (docs/BOOK.md, BK-14): a line per game for
// each, started from the league played at even (content/playerbase.js, tools/player-base.mjs) and leaned by this
// season's games as they are played (ST-7's season store, handed in: this file is pure). Positions, and the league's
// average at each, for the comparisons on the bet's hover and the broadcast's player cards.
import { PLAYER_BASE } from '../content/playerbase.js';
import { CLUBS } from '../content/clubs.js';
import { TEAMS } from '../content/teams.js';
import { HOOPS } from '../content/hoopteams.js';

// a season's games count for as much as PRIOR games of the history: a player's line moves with them, not at once
export const PRIOR = 6;
const LIST = { globall: CLUBS, kickball: TEAMS, dribblehoops: HOOPS };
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
  return '';
}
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
  return blend(B, tn ? season?.[sport]?.[tn]?.[name] : season?.[sport]?.packers?.[name]);
}
// A side's line per game (its players' summed)
export function teamLine(sport, team, season = null) {
  const B = PLAYER_BASE[sport]?.[team]?.team || {}, tn = teamOf(sport, team)?.name, S = tn ? season?.[sport]?.[tn] : null;
  if (!S) return blend(B, null);
  const sum = { gp: 0 }; for (const x of Object.values(S)) { sum.gp = Math.max(sum.gp, x.gp || 0); for (const [k, v] of Object.entries(x)) if (k !== 'gp' && k !== 'num') sum[k] = (sum[k] || 0) + v; }
  return blend(B, sum);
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
  const out = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v / Math.max(1, n)])); AVG.set(ck, out); return out;
}
// The stats each sport's props and comparisons use, how each is named (run.prop.stat.<sport>.<key>), and whether more
// of it is good for whoever has it (a strikeout kicking is not)
export const STATS = {
  globall: { goals: 1, shots: 1, assists: 1, saves: 1, tackles: 1 },
  kickball: { h: 1, hr: 1, rbi: 1, so: -1, k: 1 },
  dribblehoops: { pts: 1, tpm: 1, reb: 1, ast: 1, stl: 1 },
  packing: { takedowns: 1, escapes: 1 },
};
// the stats shown for a position (the comparisons)
export const SHOWN = {
  globall: { GK: ['saves'], DF: ['tackles', 'goals'], MF: ['assists', 'tackles', 'goals'], FW: ['goals', 'shots', 'assists'] },
  kickball: { K: ['h', 'hr', 'rbi', 'so'], R: ['k', 'outs', 'r'] },
  dribblehoops: { G: ['pts', 'tpm', 'ast', 'stl'], F: ['pts', 'reb', 'tpm'], C: ['pts', 'reb'] },
  packing: { P: ['takedowns', 'escapes', 'holds'] },
};
