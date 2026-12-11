// TV-23 SportNet: what the network's pages say about the leagues, read off what this browser keeps of them (the
// calendar, every league game in SportNet's ledger, the kept seasons and their annals, the players' numbers by season,
// the drivers', packers' and beasts' records). No pictures here (ui/channels/sportnet.js draws the pages) and nothing
// played: a game's box score and replays come from playing it again from its seed, which the pages do when asked.
//
// The leagues' history before this browser (the champions, the most valuable players, the dynasties) is written from
// each league's own seed and its sides' records, the same in every browser, so a season's story can name last year's
// champion and the league's legends from the first day; every season played here takes its place from the ledger.
import * as R from './run.js';
import * as D from './data.js';
import * as CAL from './content/calendar.js';
import { HOME_CLUBS } from './content/clubs.js';
import { TEAMS } from './content/teams.js';
import { HOOPS } from './content/hoopteams.js';
import { GRID } from './content/gridteams.js';
import { DRIVERS } from './content/drivers.js';
import { PACKERS, CLASSES } from './content/packers.js';
import { BEASTS } from './content/beasts.js';
import { CIRCUIT } from './sport/track.js';
import { RNG } from './util.js';
import { t } from './text.js';
import { avgStr, ipStr } from './sport/form.js';

// the network's sports, in the order its tabs list them
export const NET_SPORTS = ['gridiron', 'kickball', 'globall', 'dribblehoops', 'fastcar', 'beast', 'packing'];
export const TEAM = new Set(CAL.TEAM_SPORTS);
const LIST = { globall: HOME_CLUBS, kickball: TEAMS, dribblehoops: HOOPS, gridiron: GRID };
export const sportOf = (id) => D.SPORTS.find((s) => s.id === id) || { id, name: id };
export const teamsOf = (sport) => LIST[sport] || [];
export const teamNamed = (sport, name) => teamsOf(sport).find((x) => x.name === name) || null;
export const codeOf = (sport, name) => teamNamed(sport, name)?.code || String(name || '').slice(0, 3).toUpperCase();
const hash = (...xs) => { let h = 2166136261; for (const ch of xs.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const rngOf = (...xs) => new RNG(hash('sportnet', ...xs));
export const today = () => CAL.calendar().day ?? 0;
// the leagues' season for the sports with no calendar of their own (the circuit's: a lap of FastCar's tracks)
export const circuitSeason = () => R.seasonOf(R.circuitRound());

// ---------- where each league is ----------
// → { phase: 'season' | 'post' | 'off', season, week, weeks, next (days to the next season), label }
export function status(sport, day = today()) {
  if (TEAM.has(sport)) { const ph = CAL.phaseOf(sport, day); return { ...ph, label: ph.phase === 'off' ? t('net.st.off', { n: ph.next, season: ph.season + 1 }) : ph.phase === 'post' ? t('net.st.post', { season: ph.season }) : t('net.st.season', { season: ph.season, week: ph.week, weeks: ph.weeks }) }; }
  if (sport === 'fastcar') { const r = R.circuitRound(), n = CIRCUIT.length; return { phase: 'season', season: R.seasonOf(r), week: (r % n) + 1, weeks: n, label: t('net.st.circuit', { season: R.seasonOf(r), round: (r % n) + 1, of: n }) }; }
  return { phase: 'season', season: circuitSeason(), week: 0, weeks: 0, label: t(`net.st.${sport}`, { season: circuitSeason() }) };
}

// ---------- the ledger: every game of a league's season ----------
// a season's games ({ 'day:j': { p, s, w, r } }), the kept league's own store for Kickball where SportNet's misses one
const seasonGames = (sport, n) => { const own = R.keptSeason(sport); return { ...(own?.season === n ? own.games : {}), ...(R.netLedger(sport).seasons[n]?.games || {}) }; };
// the season a table is of: this one, or in the off-season the one just played
export const tableSeason = (sport, day = today()) => CAL.phaseOf(sport, day).season;
// SL-5 the standings: every side's record this season (won, lost, for and against, home and road, the streak, the last
// ten), best first; and each side's place in the playoffs where it stands (seed), the games behind the leader (gb)
export function table(sport, day = today()) {
  if (!TEAM.has(sport)) return [];
  const n = tableSeason(sport, day), own = sport === 'kickball' ? R.seasonTable(sport, n) : null;
  const rows = own && own.some((x) => x.w + x.l) ? own : R.seasonTable(sport, n, { season: n, games: seasonGames(sport, n) });
  const lead = rows.reduce((b, x) => (x.w - x.l > b.w - b.l ? x : b), rows[0] || { w: 0, l: 0 }), cut = playoffTeams(sport);
  return rows.map((x, i) => ({ ...x, code: codeOf(sport, x.name), pct: R.winPct(x), gb: ((lead.w - x.w) + (x.l - lead.l)) / 2, seed: i < cut ? i + 1 : null }));
}
export const playoffTeams = (sport) => CAL.SEASONS[sport]?.playoff?.teams ?? 8;
// the games played so far this season (for "coverage": how much of the season the ledger has)
export const gamesPlayed = (sport, day = today()) => Object.keys(seasonGames(sport, tableSeason(sport, day))).length;
// SL-6 the bracket: Kickball's playoffs as they are played; the other leagues play no playoffs, so theirs is the picture
// if the season ended today (1 v 8, 4 v 5, 2 v 7, 3 v 6), marked projected
export function bracket(sport, day = today()) {
  if (!TEAM.has(sport)) return null;
  const real = sport === 'kickball' ? R.bracketOf(sport) : null;
  if (real && (CAL.phaseOf(sport, day).phase !== 'season')) return { ...real, projected: false, bestOf: CAL.SEASONS[sport].playoff.bestOf };
  const T = table(sport, day), seeds = T.slice(0, playoffTeams(sport)).map((x) => x.name);
  const order = [[0, 7], [3, 4], [1, 6], [2, 5]].filter(([, b]) => b < seeds.length);
  return { seeds, rounds: [{ series: order.map(([a, b]) => ({ hi: seeds[a], lo: seeds[b], wins: [0, 0], winner: null })) }], champion: null, projected: true, bestOf: CAL.SEASONS[sport]?.playoff?.bestOf || [1, 1, 1] };
}

// ---------- the games: the week's schedule and results ----------
// a game's id on the network: 'sport:day:j' (a team game), or an event's 'sport:e:at'
export const gid = (sport, day, j) => `${sport}:${day}:${j}`;
// the games of a day, each with its result if it has been played. live: the Book's events on now (key → event), to
// mark the ones being played on a set → [{ id, sport, day, j, pair, home, result: { s, w } | null, live, r }]
export function gamesOn(sport, day, live = []) {
  if (!TEAM.has(sport)) return [];
  const n = CAL.phaseOf(sport, day).season, kept = seasonGames(sport, n), home = R.leagueOf(sport)?.home ?? 0;
  const out = R.gamesToday(sport, day).map((pair, j) => { const g = kept[`${day}:${j}`], ev = live.find((e) => e.sport === sport && e.slate && e.slate.day === day && e.slate.j === j);
    return { id: gid(sport, day, j), sport, day, j, pair, home, result: g ? { s: g.s, w: g.w } : null, r: g?.r || null, live: ev && !ev.done && ev.bet ? ev : null, ev: ev || null }; });
  // (Book games off the day's schedule: kept under their own number)
  for (const [k, g] of Object.entries(kept)) { const [d, j] = k.split(':').map(Number); if (d === day && j >= 1000) out.push({ id: gid(sport, d, j), sport, day: d, j, pair: g.p, home, result: { s: g.s, w: g.w }, r: g.r, live: null, ev: null }); }
  return out;
}
// the days of the week a day is in (the calendar's five)
export const weekDays = (day = today()) => { const w0 = day - CAL.weekdayOf(day); return Array.from({ length: CAL.WEEK_DAYS }, (_, i) => w0 + i); };
// a game by its id: the schedule's (with its result) or the ledger's
export function gameById(id, live = []) {
  const [sport, d, j] = id.split(':'); if (!TEAM.has(sport)) return null;
  return gamesOn(sport, +d, live).find((g) => g.j === +j) || null;
}
// the latest results of a league, newest first (this season's, then the last)
export function recent(sport, n = 12, day = today()) {
  if (!TEAM.has(sport)) return [];
  const L = R.netLedger(sport), out = [], home = R.leagueOf(sport)?.home ?? 0;
  for (const sn of Object.keys(L.seasons).map(Number).sort((a, b) => b - a)) {
    const games = Object.entries(L.seasons[sn].games).map(([k, g]) => { const [d, j] = k.split(':').map(Number); return { id: gid(sport, d, j), sport, day: d, j, pair: g.p, home, result: { s: g.s, w: g.w }, r: g.r, season: sn }; });
    out.push(...games.filter((g) => g.day <= day).sort((a, b) => b.day - a.day || b.j - a.j));
    if (out.length >= n) break;
  }
  return out.slice(0, n);
}
// the events on the network for a sport with no league table (a race, a card of bouts), newest first
export const eventsOf = (sport) => R.netEvents().filter((e) => e.sport === sport);
// a team's games this season (for its form and the head-to-head)
export function teamGames(sport, name, day = today()) { return recent(sport, 400, day).filter((g) => g.pair.includes(name) && g.season === tableSeason(sport, day)); }

// ---------- the players' numbers: leaders and team stats ----------
// a league's players this season ({ [team]: { [player]: line } }): SportNet's season, or before it has any, every game
// this browser has counted (marked so: since)
export function playersOf(sport, day = today()) {
  const n = tableSeason(sport, day), own = R.netStats(sport, n);
  if (own && Object.keys(own).length) return { teams: own, since: false };
  return { teams: R.season()[sport] || {}, since: true };
}
const per = (a, b) => (b ? a / b : 0);
const pctOf = (a, b) => (b ? (a / b) * 100 : 0);
// the leaders' boards, by sport: [id, sort by, [[column, key or (line) → value, format]], least games]
const F0 = 0, F1 = 1, FP = 'p', FA = 'a', FE = 'e', FI = 'i'; // (how a number is shown: whole, one place, a percentage; baseball's average .312, ERA 3.18, innings 45.2)
const col = (label, v, f = F0) => ({ label, v: typeof v === 'function' ? v : (x) => x[v] || 0, f });
export const LEADERS = {
  gridiron: [
    ['passing', (x) => x.pyd, [col('CMP', 'cmp'), col('ATT', 'att'), col('YDS', 'pyd'), col('TD', 'ptd'), col('INT', 'int'), col('PCT', (x) => pctOf(x.cmp, x.att), FP)]],
    ['rushing', (x) => x.ryd, [col('CAR', 'car'), col('YDS', 'ryd'), col('AVG', (x) => per(x.ryd, x.car), F1), col('TD', 'rtd'), col('YPG', (x) => per(x.ryd, x.gp), F1), col('YCO', (x) => per(x.yco, x.car), F1), col('BT', 'bt')]],
    ['receiving', (x) => x.cyd, [col('REC', 'rec'), col('TGT', 'tgt'), col('YDS', 'cyd'), col('AVG', (x) => per(x.cyd, x.rec), F1), col('TD', 'ctd')]],
    ['defense', (x) => (x.tkl || 0) + 3 * (x.sk || 0) + 4 * (x.pick || 0) + 2 * (x.pd || 0) + 3 * (x.ff || 0), [col('TKL', 'tkl'), col('TFL', 'tfl'), col('SK', 'sk'), col('PRS', 'prs'), col('QBH', 'qbh'), col('INT', 'pick'), col('PD', 'pd'), col('FF', 'ff')]],
    ['kicking', (x) => (x.fgm || 0) * 3 + (x.xp || 0), [col('FGM', 'fgm'), col('FGA', 'fga'), col('PCT', (x) => pctOf(x.fgm, x.fga), FP), col('XP', 'xp'), col('PTS', (x) => (x.fgm || 0) * 3 + (x.xp || 0))]],
  ],
  globall: [
    ['scoring', (x) => (x.goals || 0) * 10 + (x.assists || 0), [col('G', 'goals'), col('A', 'assists'), col('SH', 'shots'), col('ON', 'on'), col('GP', 'gp')]],
    ['playmaking', (x) => (x.assists || 0) * 10 + (x.key || 0), [col('A', 'assists'), col('KEY', 'key'), col('G', 'goals'), col('GP', 'gp')]],
    ['defense', (x) => (x.tackles || 0) + (x.ints || 0) + (x.blocks || 0) + (x.clears || 0), [col('TKL', 'tackles'), col('INT', 'ints'), col('BLK', 'blocks'), col('CLR', 'clears'), col('GP', 'gp')]],
    ['keeping', (x) => (x.saves || 0) + (x.cs || 0) * 5, [col('SV', 'saves'), col('CS', 'cs'), col('GA', 'gc'), col('GP', 'gp')]],
  ],
  kickball: [ // (KB-60 totals, and the rates baseball works out of them, printed as baseball prints them: .312, 3.18, 45.2)
    ['batting', (x) => (x.h || 0) * 10 + (x.rbi || 0), [col('AB', 'ab'), col('H', 'h'), col('BB', 'bb'), col('SO', 'so'), col('AVG', (x) => per(x.h, x.ab), FA), col('OBP', (x) => per((x.h || 0) + (x.bb || 0), (x.ab || 0) + (x.bb || 0)), FA)]],
    ['power', (x) => (x.hr || 0) * 10 + (x.rbi || 0), [col('HR', 'hr'), col('RBI', 'rbi'), col('H', 'h'), col('AB', 'ab'), col('AVG', (x) => per(x.h, x.ab), FA)]],
    ['rolling', (x) => (x.k || 0) * 10 + (x.outs || 0), [col('IP', (x) => (x.outs || 0) / 3, FI), col('K', 'k'), col('R', 'r'), col('ERA', (x) => per((x.r || 0) * 27, x.outs), FE)]],
  ],
  dribblehoops: [
    ['scoring', (x) => per(x.pts, x.gp), [col('PPG', (x) => per(x.pts, x.gp), F1), col('PTS', 'pts'), col('FG%', (x) => pctOf(x.fgm, x.fga), FP), col('GP', 'gp')]],
    ['rebounding', (x) => per(x.reb, x.gp), [col('RPG', (x) => per(x.reb, x.gp), F1), col('REB', 'reb'), col('GP', 'gp')]],
    ['playmaking', (x) => per(x.ast, x.gp), [col('APG', (x) => per(x.ast, x.gp), F1), col('AST', 'ast'), col('GP', 'gp')]],
    ['defense', (x) => per((x.stl || 0) + (x.blk || 0), x.gp), [col('SPG', (x) => per(x.stl, x.gp), F1), col('BPG', (x) => per(x.blk, x.gp), F1), col('STL', 'stl'), col('BLK', 'blk')]],
    ['shooting', (x) => x.tpm, [col('3PM', 'tpm'), col('3PA', 'tpa'), col('3P%', (x) => pctOf(x.tpm, x.tpa), FP), col('GP', 'gp')]],
  ],
};
export const fmt = (v, f) => (f === F1 ? v.toFixed(1) : f === FP ? `${v.toFixed(0)}%` : f === FA ? avgStr(v) : f === FE ? v.toFixed(2) : f === FI ? ipStr(v) : String(Math.round(v)));
const boardHead = (sport, id, cols) => ({ id, title: t(`net.lead.${sport}.${id}`), cols: cols.map((c) => c.label) });
export const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`; };
// each board's leaders (n a board): [{ id, title, cols, rows: [{ name, team, code, num, cells }] }]
export function leaders(sport, n = 10, day = today()) {
  const B = LEADERS[sport]; if (!B) return { boards: [], since: false };
  const { teams, since } = playersOf(sport, day), all = Object.entries(teams).flatMap(([team, P]) => Object.entries(P).map(([name, x]) => ({ name, team, x })));
  return { since, boards: B.map(([id, key, cols]) => ({ ...boardHead(sport, id, cols),
    rows: all.filter((p) => key(p.x) > 0).sort((a, b) => key(b.x) - key(a.x)).slice(0, n).map((p) => ({ name: p.name, team: p.team, code: codeOf(sport, p.team), num: p.x.num, cells: cols.map((c) => fmt(c.v(p.x), c.f)), lead: key(p.x) })) })) };
}
// a game's players, in the leaders' columns: each side's, every board a player has a number on → [[{ board, cols, rows }]]
export function boxBoards(sport, players) {
  const B = LEADERS[sport]; if (!B || !players) return [];
  return players.map((list) => B.map(([id, key, cols]) => ({ ...boardHead(sport, id, cols),
    rows: list.filter((p) => key({ ...p.line, gp: 1 }) > 0).sort((a, b) => key({ ...b.line, gp: 1 }) - key({ ...a.line, gp: 1 })).map((p) => ({ name: p.name, num: p.num, cells: cols.map((c) => fmt(c.v({ ...p.line, gp: 1 }), c.f)) })) })).filter((b) => b.rows.length));
}
// the team stats' groups, by sport: [id, [[column, (team totals, its table row) → value, format, which way is better]]]
const TS = (label, v, f = F0, dir = 1) => ({ label, v, f, dir });
const tot = (k) => (T) => T[k] || 0, pg = (fn) => (T, r) => per(fn(T, r), r.w + r.l);
const pf = (T, r) => r.gf, pa = (T, r) => r.ga;
export const TEAM_STATS = {
  gridiron: [
    ['offense', [TS('PTS', pf), TS('PPG', pg(pf), F1), TS('YDS', (T) => (T.pyd || 0) + (T.ryd || 0)), TS('PASS', tot('pyd')), TS('RUSH', tot('ryd')), TS('TD', (T) => (T.ptd || 0) + (T.rtd || 0)), TS('INT', tot('int'), F0, -1)]],
    ['defense', [TS('PA', pa, F0, -1), TS('PA/G', pg(pa), F1, -1), TS('TKL', tot('tkl')), TS('SK', tot('sk')), TS('INT', tot('pick')), TS('FF', tot('ff')), TS('PD', tot('pd'))]],
    ['special', [TS('FGM', tot('fgm')), TS('FGA', tot('fga')), TS('FG%', (T) => pctOf(T.fgm, T.fga), FP), TS('XP', tot('xp')), TS('KPTS', (T) => (T.fgm || 0) * 3 + (T.xp || 0))]],
  ],
  globall: [
    ['offense', [TS('GF', pf), TS('G/G', pg(pf), F1), TS('SH', tot('shots')), TS('ON', tot('on')), TS('ON%', (T) => pctOf(T.on, T.shots), FP), TS('AST', tot('assists')), TS('KEY', tot('key'))]],
    ['defense', [TS('GA', pa, F0, -1), TS('GA/G', pg(pa), F1, -1), TS('TKL', tot('tackles')), TS('INT', tot('ints')), TS('BLK', tot('blocks')), TS('CLR', tot('clears')), TS('SV', tot('saves'))]],
    ['special', [TS('PKS', tot('pg')), TS('PKA', tot('pt')), TS('FOUL', tot('fouls'), F0, -1), TS('YC', tot('yc'), F0, -1), TS('RC', tot('rc'), F0, -1)]],
  ],
  kickball: [
    ['offense', [TS('R', pf), TS('H', tot('h')), TS('HR', tot('hr')), TS('RBI', tot('rbi')), TS('BB', tot('bb')), TS('AVG', (T) => per(T.h, T.ab), FA), TS('OBP', (T) => per((T.h || 0) + (T.bb || 0), (T.ab || 0) + (T.bb || 0)), FA)]],
    ['defense', [TS('RA', pa, F0, -1), TS('IP', (T) => (T.outs || 0) / 3, FI), TS('K', tot('k')), TS('ERA', (T) => per((T.r || 0) * 27, T.outs), FE, -1)]],
    ['special', [TS('HOME', (T, r) => per(r.hw, r.hw + r.hl), FA), TS('ROAD', (T, r) => per(r.aw, r.aw + r.al), FA), TS('DIFF', (T, r) => r.gf - r.ga), TS('SO', tot('so'), F0, -1)]], // (home and road as a baseball table gives them: .583)
  ],
  dribblehoops: [
    ['offense', [TS('PTS', pf), TS('PPG', pg(pf), F1), TS('FG%', (T) => pctOf(T.fgm, T.fga), FP), TS('3PM', tot('tpm')), TS('3P%', (T) => pctOf(T.tpm, T.tpa), FP), TS('AST', tot('ast'))]],
    ['defense', [TS('PA', pa, F0, -1), TS('PA/G', pg(pa), F1, -1), TS('REB', tot('reb')), TS('STL', tot('stl')), TS('BLK', tot('blk')), TS('DIFF', (T, r) => r.gf - r.ga)]],
    ['special', [TS('RPG', pg(tot('reb')), F1), TS('SPG', pg(tot('stl')), F1), TS('BPG', pg(tot('blk')), F1), TS('APG', pg(tot('ast')), F1)]],
  ],
};
// → { groups: [{ id, title, cols: [{ label, dir }], rows: [{ name, code, vals (numbers), cells (as shown) }] }], since }
export function teamStats(sport, day = today()) {
  const G = TEAM_STATS[sport]; if (!G) return { groups: [], since: false };
  const { teams, since } = playersOf(sport, day), T = table(sport, day);
  const totals = (name) => { const o = {}; for (const x of Object.values(teams[name] || {})) for (const [k, v] of Object.entries(x)) if (typeof v === 'number' && k !== 'num' && k !== 'gp') o[k] = (o[k] || 0) + v; return o; };
  return { since, groups: G.map(([id, cols]) => ({ id, title: t(`net.ts.${sport}.${id}`), cols: cols.map((c) => ({ label: c.label, dir: c.dir })),
    rows: T.map((r) => { const tt = totals(r.name), vals = cols.map((c) => c.v(tt, r)); return { name: r.name, code: r.code, vals, cells: vals.map((v, i) => fmt(v, cols[i].f)) }; }) })) };
}

// ---------- the sports without a table: the drivers', packers' and beasts' standings ----------
// FastCar: the season's points (and the career); Prize Packing: each weight class by record and streak; Beast Racing:
// the beasts by wins. → [{ title, cols, rows: [{ name, cells }] }]
export function rankings(sport) {
  if (sport === 'fastcar') { const sn = circuitSeason(), rows = DRIVERS.map((d) => ({ d, st: R.driverStats(d.name), pts: R.driverCard(d.name, CIRCUIT[0], sn).pts })).sort((a, b) => b.pts - a.pts || b.st.wins - a.st.wins);
    return [{ title: t('net.rank.fastcar', { season: sn }), cols: ['PTS', 'ST', 'W', 'POD', 'FORM'], rows: rows.map((x) => ({ name: x.d.name, cells: [x.pts, x.st.starts, x.st.wins, x.st.podiums, sign(x.st.form)].map(String) })) }]; }
  if (sport === 'packing') return CLASSES.map((c) => ({ title: t('net.rank.packing', { cls: t(`net.cls.${c.id}`) }), cols: ['W', 'L', 'PCT', 'STRK'],
    rows: PACKERS.filter((p) => D.classOf(p) === c.id).map((p) => ({ p, st: R.packerStats(p.name) })).sort((a, b) => per(b.st.w, b.st.w + b.st.l) - per(a.st.w, a.st.w + a.st.l) || b.st.s - a.st.s).map((x) => ({ name: x.p.name, cells: [x.st.w, x.st.l, pctStr(x.st.w, x.st.l), streakOf(x.st.s)].map(String) })) }));
  if (sport === 'beast') { const rows = BEASTS.map((b) => ({ b, st: R.beastStats(b.name) })).sort((a, b) => b.st.season.wins - a.st.season.wins || b.st.wins - a.st.wins).slice(0, 30);
    return [{ title: t('net.rank.beast'), cols: ['ST', '1ST', '2ND', '3RD', 'CAREER'], rows: rows.map((x) => ({ name: x.b.name, cells: [x.st.season.starts, x.st.season.wins, x.st.season.places, x.st.season.shows, `${x.st.wins}-${x.st.starts}`].map(String) })) }]; }
  return [];
}
export const sign = (n) => (n > 0 ? `+${n}` : String(n || 0));
export const streakOf = (s) => (s > 0 ? `+${s}` : s < 0 ? `-${-s}` : '0');
export const pctStr = (w, l, t = 0) => (w + l + t ? ((w + t / 2) / (w + l + t)).toFixed(3).replace(/^0/, '') : '.000'); // (GR-19a a tie half a win)
// a record as the league says it: won-lost, and the ties when there are any (8-5-1)
export const recStr = (w, l, t = 0) => (t ? `${w}-${l}-${t}` : `${w}-${l}`);
export const TIES = new Set(['gridiron']); // (GR-19a the leagues whose games can end level)

// ---------- history: the champions, the most valuable, the legends ----------
// how strong a side is in the league's eyes before this browser (its record as written): a share of its games won
const strength = (x) => per((x.w || 0) + 1, (x.w || 0) + (x.l || 0) + 2);
const pickBy = (rng, list, wt) => { const tot0 = list.reduce((a, x) => a + wt(x), 0); let u = rng.next() * tot0; for (const x of list) { u -= wt(x); if (u <= 0) return x; } return list.at(-1); };
// a side's star: who the league would have named its most valuable (by position)
const STAR_POS = { gridiron: ['QB', 'RB', 'WR', 'DE', 'MLB'], globall: ['FW', 'MF', 'GK'], kickball: ['CF', 'SS', 'R', '1B'], dribblehoops: ['PG', 'SF', 'C', 'SG'] };
const starOf = (sport, team, rng) => { const sq = team.squad || [], pos = STAR_POS[sport] || [], cand = sq.filter((p) => pos.includes(p.pos)); return (cand.length ? cand : sq)[rng.int(Math.max(1, Math.min(3, (cand.length ? cand : sq).length)))] || null; };
export const HISTORY_YEARS = 8;
// a league's champions, newest first: [{ season, champion, runnerUp, mvp: { name, team }, record, real }] — the seasons
// this browser has played (the annals, or the ledger's final table) and, before them, the league's history as written
export function champions(sport, day = today()) {
  if (!TEAM.has(sport)) return raceChampions(sport);
  const ph = CAL.phaseOf(sport, day), done = ph.phase === 'off' ? ph.season : ph.season - 1, list = teamsOf(sport), out = [];
  const annals = Object.fromEntries(R.annals(sport).map((a) => [a.season, a]));
  for (let n = done; n > done - HISTORY_YEARS; n--) {
    const a = annals[n]; if (a?.champion) { out.push({ season: n, champion: a.champion, runnerUp: a.runnerUp, mvp: a.leaders?.hits ? { name: a.leaders.hits.name, team: a.leaders.hits.team } : null, real: true }); continue; }
    const games = seasonGames(sport, n);
    if (Object.keys(games).length >= Math.max(10, (CAL.SEASONS[sport].weeks * CAL.WEEK_DAYS * 0.8) | 0) && sport !== 'kickball') {
      const T = R.seasonTable(sport, n, { season: n, games }); out.push({ season: n, champion: T[0].name, runnerUp: T[1]?.name, record: recStr(T[0].w, T[0].l, T[0].d), mvp: null, real: true }); continue; }
    const rng = rngOf(sport, 'season', n), champ = pickBy(rng, list, (x) => strength(x) ** 3), ru = pickBy(rng, list.filter((x) => x !== champ), (x) => strength(x) ** 2), star = starOf(sport, pickBy(rng, [champ, champ, ru, ...list], (x) => strength(x)), rng);
    out.push({ season: n, champion: champ.name, runnerUp: ru.name, mvp: star ? { name: star.name, team: list.find((x) => x.squad?.includes(star))?.name } : null, real: false });
  }
  return out;
}
// the race sports' champions, by the circuit's seasons: FastCar's drivers' champion, the Paradise Derby's winner, Prize
// Packing's Grand Packer (the best record of the season, all classes)
function raceChampions(sport) {
  const now = circuitSeason(), out = [], pool = sport === 'fastcar' ? DRIVERS : sport === 'beast' ? BEASTS : PACKERS;
  const wt = sport === 'fastcar' ? (x) => (x.wins + 1) ** 2 : sport === 'beast' ? (x) => (x.wins + 1) ** 2 : (x) => strength(x) ** 3;
  for (let n = now - 1; n > now - 1 - HISTORY_YEARS; n--) { const rng = rngOf(sport, 'season', n), c = pickBy(rng, pool, wt), ru = pickBy(rng, pool.filter((x) => x !== c), wt); out.push({ season: n, champion: c.name, runnerUp: ru.name, real: false }); }
  return out;
}
// the titles each side (or athlete) has won in the years kept → [{ name, n, last }], most first
export function dynasties(sport, day = today()) { const m = new Map(); for (const c of champions(sport, day)) { const x = m.get(c.champion) || { name: c.champion, n: 0, last: c.season }; x.n++; x.last = Math.max(x.last, c.season); m.set(c.champion, x); } return [...m.values()].sort((a, b) => b.n - a.n || b.last - a.last); }
// the league's legends: its most valuable players of the years kept, each with how many times and for whom
export function legends(sport, day = today()) { const m = new Map(); for (const c of champions(sport, day)) if (c.mvp?.name) { const k = `${c.mvp.name}|${c.mvp.team}`, x = m.get(k) || { name: c.mvp.name, team: c.mvp.team, n: 0, seasons: [] }; x.n++; x.seasons.push(c.season); m.set(k, x); } return [...m.values()].sort((a, b) => b.n - a.n || b.seasons[0] - a.seasons[0]); }
// the defending champion (the last season's), and whether a side is it
export const defending = (sport, day = today()) => champions(sport, day)[0] || null;

// ---------- the off-season: what each side did with it ----------
// Grid Iron plays its off-season (gridyear.js: a year older, the retired, the draft, free agency): each team's comings
// and goings between its last season's men and its next's. The other leagues keep their squads; their off-season is
// told from last season (its table and its leaders). → [{ team, arrived: [names], left: [names], better: { name, by } }]
export function offseasonMoves(sport, season) {
  if (sport !== 'gridiron') return [];
  let was, now; try { was = R.gridRosters(season - 1); now = R.gridRosters(season); } catch { return []; }
  if (!was || !now) return [];
  return GRID.map((tm, i) => { const a = new Set([...(was[i]?.squad || []), ...(was[i]?.bench || [])].map((p) => p.name)), b = [...(now[i]?.squad || []), ...(now[i]?.bench || [])];
    const arrived = b.filter((p) => !a.has(p.name)).map((p) => `${p.name} (${p.pos})`), left = [...a].filter((n) => !b.some((p) => p.name === n));
    return { team: tm.name, arrived, left }; });
}
