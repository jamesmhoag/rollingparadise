// The box score (docs/BOOKIE.md, PO-6 … PO-9): what the post-game show's cards say about a finished game, read
// off the game as it was played (its broadcast: the match and its beats) so every number is the game's own.
//
//   line:    the score by period, each side a row: Globall's halves (and extra time), Kickball's innings (with runs,
//            hits and errors), DribbleHoops' and Grid Iron's quarters (and overtime), Prize Packing's rounds
//   scoring: every score in order, the period and the clock it came at, the side, the player who made it (their squad
//            index and name), what it was, and the score after it. For DribbleHoops, whose baskets come by the hundred,
//            each quarter's leading scorer for each side instead (scoring.byQuarter), and the game's flow (the margin
//            through it) for its chart.
//   players: each side's players' lines in the sport's own columns, the ones who did something, best first
//
// Pure: no picture, no store.
import * as GL from './globall.js';
import * as KB from './kickball.js';
import * as DH from './dribblehoops.js';
import * as GI from './gridiron.js';
import { CLUBS } from '../content/clubs.js';
import { K_AT } from '../content/gridteams.js';
import { statsOf } from './stats.js';
import { glLineups } from './highlights.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// the columns of a side's players, by sport: [key in the line, label]
export const COLS = {
  globall: [['goals', 'G'], ['assists', 'A'], ['shots', 'SH'], ['on', 'ON'], ['tackles', 'TK'], ['saves', 'SV']],
  kickball: [['ab', 'AB'], ['h', 'H'], ['hr', 'HR'], ['rbi', 'RBI'], ['bb', 'BB'], ['so', 'SO']],
  dribblehoops: [['pts', 'PTS'], ['reb', 'REB'], ['ast', 'AST'], ['stl', 'STL'], ['fg', 'FG'], ['tp', '3P']],
  gridiron: [['pass', 'PASS'], ['rush', 'RUSH'], ['recv', 'REC'], ['def', 'DEF'], ['kick', 'KICK']],
  packing: [['takedowns', 'TD'], ['escapes', 'ESC'], ['holds', 'HOLD']],
};

// A finished game's box score. bc: its broadcast ({ match, beats }); who: { clubs | teams, names }
export function boxOf(sport, bc, who = {}) {
  const m = bc?.match; if (!m) return null;
  try {
    if (sport === 'globall') return globallBox(bc, who);
    if (sport === 'kickball') return kickballBox(bc, who);
    if (sport === 'dribblehoops') return hoopsBox(bc, who);
    if (sport === 'gridiron') return gridBox(bc, who);
    if (sport === 'packing') return packingBox(bc, who);
  } catch { return null; }
  return null;
}

// the players' rows: { name, num, idx (squad index), cells: { key: value } }, the ones with anything, by worth
const rowsOf = (players, cols, worth) => players.map((p) => ({ ...p, cells: Object.fromEntries(cols.map(([k]) => [k, p.cells?.[k] ?? p.line?.[k] ?? 0])) }))
  .filter((p) => cols.some(([k]) => { const v = p.cells[k]; return typeof v === 'string' ? v && v !== '0-0' && v !== '-' : v; })).sort((a, c) => worth(c) - worth(a));

// a side's players from the stats sheet: (p, t) → a row for rowsOf
const teamPlayers = (sport, m, who, row, worth) => { const sheet = statsOf(sport, m, who); return { sheet, players: [0, 1].map((t) => rowsOf((sheet?.players?.[t] || []).map((p) => row(p, t)), COLS[sport], worth)) }; };
// a quarters game's frame: its match, sides, periods and the score by period (a period not played a nought)
const quarters = (bc, who) => { const m = bc.match, periods = m.periods || 4; return { m, teams: m.teams || who.teams || [0, 1], periods, line: (m.lines || [[], []]).map((r) => [...Array(periods).keys()].map((q) => r[q] ?? 0)) }; };

// ---------- Globall ----------
function globallBox(bc, who) {
  const m = bc.match, clubs = who.clubs || [0, 1], LU = glLineups(m), sq = (t) => CLUBS[clubs[t] % CLUBS.length]?.squad || [], ph = (p) => ['1ST', '2ND', 'ET1', 'ET2'][p] || 'PENS';
  const periods = m.end && m.end !== 'reg' ? 4 : 2, line = [[], []]; for (let p = 0; p < periods; p++) for (const t of [0, 1]) line[t][p] = 0;
  const scoring = [], score = [0, 0];
  for (const e of m.ev || []) {
    const goal = (e.act === 'shot' && e.res === 'goal' && e.ph < 4) || (e.act === 'penalty' && e.res === 'goal' && e.ph < 4); if (!goal) continue;
    const t = e.team ?? e.s0?.team, slot = e.who ?? e.s0?.who, idx = LU.get(e)?.[t]?.[slot] ?? slot; score[t]++; line[t][e.ph] = (line[t][e.ph] || 0) + 1;
    const minute = Math.min(Math.floor((GL.phaseBase(e.ph) + (e.c1 ?? e.c0 ?? 0)) / 60) + 1, Math.round((GL.phaseBase(e.ph) + GL.phaseLen(e.ph)) / 60));
    scoring.push({ per: ph(e.ph), clock: `${minute}'`, side: t, idx, name: sq(t)[idx]?.name || '', what: e.act === 'penalty' ? 'pen' : e.header ? 'header' : 'goal', score: score.slice() });
  }
  const cols = COLS.globall, { players } = teamPlayers('globall', m, { clubs }, (p, t) => ({ name: p.name, num: p.num, idx: sq(t).findIndex((x) => x.name === p.name), line: p.line }), (p) => p.cells.goals * 10 + p.cells.assists * 6 + p.cells.on * 1.5 + p.cells.saves + p.cells.tackles * 0.4);
  return { sport: 'globall', heads: [...Array(periods).keys()].map(ph), line, total: m.score.slice(), extra: m.pens ? { heads: ['PENS'], vals: m.pens.map((x) => [x]) } : null, scoring, players, cols };
}

// ---------- Kickball ----------
function kickballBox(bc, who) {
  const m = bc.match, teams = m.teams || who.teams || [0, 1], innings = Math.max(9, m.innings || 9), E = m.ev || [];
  const line = [[], []]; for (let i = 0; i < innings; i++) for (const t of [0, 1]) line[t][i] = 0;
  const scoring = [];
  for (let i = 0; i < E.length; i++) {
    const e = E[i]; if (e.act !== 'roll') continue; const after = e.after?.score || E.slice(i + 1).find((x) => x.score)?.score || m.score, t = e.kt, runs = after[t] - e.score[t]; if (runs <= 0) continue;
    line[t][e.inn - 1] = (line[t][e.inn - 1] || 0) + runs;
    const res = e.play?.res ?? e.res;
    scoring.push({ per: `${e.half ? 'B' : 'T'}${e.inn}`, clock: `${e.outs} OUT`, side: t, idx: e.who, name: KB.playerOf(teams[t], e.who)?.name || '', what: res === 'dinger' ? (runs >= 4 ? 'slam' : 'dinger') : e.play?.sac ? 'sac' : e.res === 'ball' ? 'walk' : 'hit', runs, score: after.slice() });
  }
  // (the home side does not kick in the last of the ninth when it is ahead: an X there)
  const last = m.innings || 9; if (m.score[1] > m.score[0] && !E.some((e) => e.act === 'roll' && e.inn === last && e.half === 1)) line[1][last - 1] = 'X';
  const cols = COLS.kickball, { sheet, players } = teamPlayers('kickball', m, { teams }, (p) => ({ name: p.name, num: p.num, line: p.line }), (p) => p.cells.h * 3 + p.cells.hr * 6 + p.cells.rbi * 3 + p.cells.bb);
  const hits = sheet?.rows?.find((r) => r[0] === 'Hits')?.slice(1) || [0, 0], errs = sheet?.rows?.find((r) => r[0] === 'Errors')?.slice(1) || [0, 0];
  return { sport: 'kickball', heads: [...Array(innings).keys()].map((i) => String(i + 1)), line, total: m.score.slice(), extra: { heads: ['H', 'E'], vals: [[hits[0], errs[0]], [hits[1], errs[1]]] }, scoring, players, cols };
}

// ---------- DribbleHoops ----------
function hoopsBox(bc, who) {
  const { m, teams, periods, line } = quarters(bc, who), E = m.ev || [];
  const per = (q) => (q <= 4 ? `Q${q}` : q === 5 ? 'OT' : `OT${q - 4}`);
  // each quarter's points by player, each side; the flow: the margin after every score
  const by = new Map(), flow = []; let total = 0; const len = DH.periodSecs ? (q) => DH.periodSecs(q) : () => 900;
  for (let q = 1; q < periods + 1; q++) total += len(q);
  let before = 0; const start = []; for (let q = 1; q <= periods; q++) { start[q] = before; before += len(q); }
  let prev = [0, 0];
  for (const e of E) {
    const pts = e.act === 'shot' && (e.res === 'make' || e.res === 'and1') ? e.pts : e.act === 'ft' && e.made ? 1 : 0;
    if (pts) { const t = e.act === 'ft' ? e.team : e.off, idx = e.act === 'ft' ? (e.on?.[t]?.[e.who] ?? e.who) : (e.on?.[t]?.[e.who] ?? e.who), k = `${e.q}:${t}:${idx}`; by.set(k, (by.get(k) || 0) + pts); }
    if (e.score && (e.score[0] !== prev[0] || e.score[1] !== prev[1])) { flow.push({ q: e.q, at: (start[e.q] + Math.min(len(e.q), e.t ?? 0)) / total, d: e.score[1] - e.score[0], score: e.score.slice() }); prev = e.score; }
  }
  const byQuarter = [...Array(periods).keys()].map((i) => { const q = i + 1; return { per: per(q), sides: [0, 1].map((t) => { let best = null; for (const [k, v] of by) { const [qq, tt, idx] = k.split(':').map(Number); if (qq === q && tt === t && (!best || v > best.pts)) best = { idx, pts: v }; } return best ? { ...best, name: DH.playerOf(teams[t], best.idx)?.name || '' } : null; }), score: line.map((r) => r.slice(0, q).reduce((a, b) => a + b, 0)) }; });
  const cols = COLS.dribblehoops, { players } = teamPlayers('dribblehoops', m, { teams }, (p, t) => ({ name: p.name, num: p.num, idx: (DH.playerOf ? HOOPS_IDX(teams[t], p.name) : -1), cells: { pts: p.line.pts, reb: p.line.reb, ast: p.line.ast, stl: p.line.stl, fg: `${p.line.fgm}-${p.line.fga}`, tp: `${p.line.tpm}-${p.line.tpa}` } }), (p) => p.cells.pts + p.cells.reb + p.cells.ast);
  return { sport: 'dribblehoops', heads: [...Array(periods).keys()].map((i) => per(i + 1)), line, total: m.score.slice(), scoring: [], byQuarter, flow, players, cols };
}
const HOOPS_IDX = (team, name) => { for (let i = 0; i < 10; i++) if (DH.playerOf(team, i)?.name === name) return i; return -1; };

// ---------- Grid Iron ----------
function gridBox(bc, who) {
  const { m, teams, periods, line } = quarters(bc, who), B = bc.beats || [], per = (q) => (q <= 4 ? `Q${q}` : 'OT');
  const scoring = [], seen = new Set(); let prev = [0, 0];
  for (const b of B) {
    const e = b.e; if (!e || b.kind !== e.act || b.rp || seen.has(e) || !e.score) continue; seen.add(e);
    const s = e.score; if (s[0] === prev[0] && s[1] === prev[1]) continue;
    const t = s[0] > prev[0] ? 0 : 1, pts = s[t] - prev[t], d = 1 - e.off, lu = b.lu || [], at = (k, place) => (place == null || place < 0 ? -1 : lu[k]?.[place] ?? place);
    let idx = -1, what = 'score', n = 0, extra = '';
    if (e.act === 'fg') { idx = at(e.off, K_AT); what = e.kind === 'pat' ? 'pat' : 'fg'; n = e.dist; }
    else if (e.safety || pts === 2 && !e.td && !e.try) { idx = at(d, e.tk); what = 'safety'; }
    else if (e.try) { idx = at(e.off, e.car ?? e.runner); what = 'two'; }
    else if (e.td) { const pick = e.pick6, side = pick ? d : e.act === 'kick' ? e.rec : e.act === 'punt' ? d : e.off; idx = pick ? at(d, e.picked) : at(side, e.car ?? e.runner ?? e.who); /* (a kick's returner: who) */ what = pick ? 'pick6' : e.act === 'kick' || e.act === 'punt' ? 'return' : e.kind === 'pass' ? 'tdpass' : 'tdrun'; n = e.yds ?? 0;
      if (e.kind === 'pass' && !pick) { const qb = GI.playerOf(teams[side], at(side, 0)); extra = qb?.name || ''; } }
    if (what === 'pat') { const last = scoring.at(-1); if (last && last.side === t) { last.pat = true; last.score = s.slice(); prev = s.slice(); continue; } }
    scoring.push({ per: per(e.q), clock: mmss(Math.max(0, (GI.quarterSecs ? GI.quarterSecs(e.q) : 900) - (e.t ?? 0))), side: t, idx, name: idx >= 0 ? GI.playerOf(teams[t], idx)?.name || '' : '', what, n, from: extra, score: s.slice() });
    prev = s.slice();
  }
  const sheet = statsOf('gridiron', m, { teams }), cols = COLS.gridiron;
  const cell = (l) => ({ pass: l.att ? `${l.cmp || 0}/${l.att} ${l.pyd || 0}` : '', rush: l.car ? `${l.car}/${l.ryd || 0}` : '', recv: l.rec ? `${l.rec}/${l.cyd || 0}` : '', def: l.tkl || l.sk || l.pick ? `${l.tkl || 0}T${l.sk ? ` ${l.sk}S` : ''}${l.pick ? ` ${l.pick}I` : ''}` : '', kick: l.fga ? `${l.fgm || 0}/${l.fga}` : '', td: (l.ptd || 0) + (l.rtd || 0) + (l.ctd || 0) });
  const worth = (l) => (l.pyd || 0) / 25 + (l.ryd || 0) / 10 + (l.cyd || 0) / 10 + ((l.ptd || 0) + (l.rtd || 0) + (l.ctd || 0)) * 6 + (l.tkl || 0) * 0.5 + (l.sk || 0) * 3 + (l.pick || 0) * 4 + (l.fgm || 0) * 2;
  const players = [0, 1].map((t) => (sheet?.players?.[t] || []).map((p) => ({ name: p.name, num: p.num, line: p.line, cells: cell(p.line), w: worth(p.line) })) /* (WN-6 the man's whole line, for the box score's boards) */.filter((p) => cols.some(([k]) => p.cells[k])).sort((a, c) => c.w - a.w));
  return { sport: 'gridiron', heads: [...Array(periods).keys()].map((i) => per(i + 1)), line, total: m.score.slice(), scoring, players, cols };
}

// ---------- Prize Packing ----------
function packingBox(bc, who) {
  // (from the broadcast's own score as it went up, beat by beat: who scored, in which round, by what)
  const m = bc.match, B = bc.beats || [], rounds = Math.max(1, ...B.map((b) => (b.r ?? 0) + 1)), line = [[], []];
  for (let r = 0; r < rounds; r++) for (const t of [0, 1]) line[t][r] = 0;
  const scoring = []; let prev = [0, 0];
  for (const b of B) { const s = b.score; if (!s || (s[0] === prev[0] && s[1] === prev[1])) continue; for (const t of [0, 1]) if (s[t] > prev[t]) { line[t][b.r ?? 0] += s[t] - prev[t]; scoring.push({ per: `R${(b.r ?? 0) + 1}`, clock: '', side: t, idx: -1, name: who.names?.[t] || '', what: b.ref || b.kind, n: s[t] - prev[t], score: s.slice() }); } prev = s.slice(); }
  const X = m.ex || [], cols = COLS.packing, count = (t, k) => X.filter((x) => x.att === t && (k === 'takedowns' ? x.res === 'takedown' : k === 'escapes' ? x.res === 'escape' : x.res === 'hold' || x.res === 'on')).length;
  const players = [0, 1].map((t) => [{ name: who.names?.[t] || '', cells: Object.fromEntries(cols.map(([k]) => [k, count(t, k)])) }]);
  return { sport: 'packing', heads: [...Array(rounds).keys()].map((r) => `R${r + 1}`), line, total: (B.at(-1)?.score || m.score).slice(), scoring, players, cols };
}
