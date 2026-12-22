// The post-match stats sheet and the player of the game, for every sport on the Sports Book's TV (docs/BOOKIE.md,
// ST-1 … ST-6, MV-1 … MV-7). Pure logic, no drawing. Every number is counted off the game as its seed played it: the
// same events the broadcast and the highlights are read from. Nothing is drawn for a stats sheet.
//
// statsOf(sport, match, who) → { rows: [[label, a, b]] (team games, one column a side) or [[label, value]] (a race or a
// bout's notes), mvp: { side, name, sub (team, animal or car), line: [[label, value]], notes: [string] } }
// who: the game's sides as the Book keeps them ({ teams } / { clubs } / names), for the players' names.
import * as GL from './globall.js';
import * as KB from './kickball.js';
import * as DH from './dribblehoops.js';
import * as GI from './gridiron.js';
import { CLUBS } from '../content/clubs.js';
import { TEAMS } from '../content/teams.js';
import { HOOPS } from '../content/hoopteams.js';
import { GRID } from '../content/gridteams.js';

const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '—');
// A line score as a broadcast prints it (box): the column heads (the periods, then the totals) and each side's row of
// cells, every cell filled (a period without a score is 0; a home half not needed is X). covers: the sheet's rows it
// already says (the card leaves those off). sparse: a side's scores by period, with null for none.
const pad = (xs, n) => Array.from({ length: n }, (_, i) => xs?.[i] ?? 0);
const periodHead = (n, reg) => Array.from({ length: n }, (_, i) => (i < reg ? String(i + 1) : n - reg > 1 ? `O${i - reg + 1}` : 'OT'));
export function boxOf(lines, periods, reg, totals, covers) {
  const n = Math.max(reg, periods || 0, lines?.[0]?.length || 0, lines?.[1]?.length || 0);
  return { heads: [...periodHead(n, reg), ...totals.heads], rows: [0, 1].map((t) => [...pad(lines?.[t], n), ...totals.rows[t]]), periods: n, covers };
}
// a game played in four quarters (and overtimes): its line score by quarter, then T
const quarters = (run) => boxOf(run.lines, run.periods, 4, { heads: ['T'], rows: [[run.score[0]], [run.score[1]]] }, ['Points']);
const by = (n, f) => { const out = [0, 0]; for (const x of n) { const k = f(x); if (k === 0 || k === 1) out[k]++; } return out; };

// ---------- Globall (ST-4, MV-4) ----------
// Each player's line is his (the squad's, bench and all: a substitute's own, from when he came on, GL-1): min (minutes
// played, stoppage time not counted), start or sub, goals, assists, shots, on (on target), key (passes into a shot),
// tackles (won), ints (passes cut out), blocks (shots blocked), clears (clearances), saves, cs (a clean sheet: the
// goalkeeper's side kept the other out), gc (goals conceded, a goalkeeper's), pt / pg (penalties taken, scored), ps
// (penalties saved), pc (penalties given away), fouls, yc, rc (yellow and red cards).
const GL_LINE = ['min', 'start', 'sub', 'goals', 'assists', 'shots', 'on', 'key', 'tackles', 'ints', 'blocks', 'clears', 'saves', 'cs', 'gc', 'pt', 'pg', 'ps', 'pc', 'fouls', 'yc', 'rc'];
export function globallStats(m, clubs) {
  const run = m.ev ? m : GL.replay(m), E = run.ev, sq = (t) => CLUBS[clubs?.[t] ?? t]?.squad || [];
  const P = [0, 1].map(() => new Map()), pl = (t, w) => { const k = P[t]; if (!k.has(w)) k.set(w, Object.fromEntries(GL_LINE.map((x) => [x, 0]))); return k.get(w); };
  const cur = [0, 1].map(() => Array.from({ length: 11 }, (_, i) => i)), from = [0, 1].map(() => Array(11).fill(0)), gone = [new Set(), new Set()];
  const at = (t, slot) => pl(t, cur[t][slot]); // (whoever is in that place now)
  for (const t of [0, 1]) for (let i = 0; i < 11; i++) at(t, i).start = 1;
  const len = (ph) => GL.phaseLen(ph), played = (t, slot, c, ph) => { if (gone[t].has(slot)) return; at(t, slot).min += Math.max(0, Math.min(c, len(ph)) - from[t][slot]) / 60; };
  const poss = [0, 0], shots = [0, 0], on = [0, 0], corners = [0, 0], fouls = [0, 0], cards = [0, 0], saves = [0, 0];
  let lastPass = null;
  for (const e of E) {
    const t0 = e.s0?.team; if (t0 === 0 || t0 === 1) poss[t0] += Math.max(0, (e.c1 ?? 0) - (e.c0 ?? 0));
    if (e.act === 'whistle') { for (const t of [0, 1]) for (let i = 0; i < 11; i++) { played(t, i, e.c0, e.ph); from[t][i] = 0; } continue; }
    for (const c of e.changes || []) for (const g of c.subs) { played(c.team, g.slot, e.c0, e.ph); cur[c.team][g.slot] = g.on; from[c.team][g.slot] = Math.min(e.c0, len(e.ph)); if (g.on >= 11) at(c.team, g.slot).sub = 1; } // (GL-2: a defender moved into goal is no substitute) // (GL-1: before the restart is taken)
    if ((e.act === 'pass' || e.act === 'back') && e.res === 'pass' && e.s1) lastPass = { team: e.s0.team, who: cur[e.s0.team][e.s0.who], to: e.s1.who };
    if ((e.act === 'pass' || e.act === 'back') && e.res === 'intercept' && e.by != null && (t0 === 0 || t0 === 1)) at(1 - t0, e.by).ints++;
    if (e.act === 'clear' && (t0 === 0 || t0 === 1)) at(t0, e.s0.who).clears++;
    if (e.act === 'shot' && e.ph < 4) {
      const t = e.team, p = at(t, e.who); shots[t]++; p.shots++;
      if (['goal', 'caught', 'parried'].includes(e.res)) { on[t]++; p.on++; }
      if (e.res === 'goal') { p.goals++; if (lastPass && lastPass.team === t && lastPass.to === e.who && lastPass.who !== cur[t][e.who]) pl(t, lastPass.who).assists++; }
      if (e.res === 'caught' || e.res === 'parried') { saves[1 - t]++; at(1 - t, 0).saves++; }
      if (e.res === 'blocked' && e.by != null) at(1 - t, e.by).blocks++;
      if (lastPass && lastPass.team === t && lastPass.to === e.who) pl(t, lastPass.who).key++;
      lastPass = null;
    }
    if (e.act === 'penalty') {
      const t = e.team ?? t0, p = at(t, e.who ?? e.s0?.who); p.pt++; if (e.res === 'goal') { p.goals++; p.pg++; } if (e.res === 'saved') at(1 - t, 0).ps++;
      const c = e.cause != null ? E[e.cause] : null; if (c && c.by != null) at(c.team, c.by).pc++;
    }
    if (e.act === 'corner' && (t0 === 0 || t0 === 1)) corners[t0]++;
    if (e.act === 'foul' || e.act === 'card') { if (e.team === 0 || e.team === 1) { fouls[e.team]++; if (e.by != null) at(e.team, e.by).fouls++; } }
    if (e.card && (e.team === 0 || e.team === 1)) {
      cards[e.team]++; const p = at(e.team, e.by);
      if (e.card !== 'red') p.yc++; if (e.card !== 'yellow') { p.rc++; played(e.team, e.by, e.c1, e.ph); gone[e.team].add(e.by); }
    }
    if (e.act === 'face' && (e.res === 'tackled' || e.res === 'poked' || e.res === 'intercept') && (t0 === 0 || t0 === 1) && e.s0?.mk >= 0) at(1 - t0, e.s0.mk).tackles++; // (won by the carrier's marker)
  }
  for (const t of [0, 1]) { const k = pl(t, 0); k.gc = run.score[1 - t]; k.cs = run.score[1 - t] === 0 ? 1 : 0; for (const p of P[t].values()) p.min = Math.round(p.min); }
  const tot = poss[0] + poss[1] || 1;
  // (the line score: goals by half, extra time's halves, the shootout)
  const atEnd = []; for (const e of E) if (e.score && e.ph < 4) atEnd[e.ph] = e.score; const halves = Math.max(2, atEnd.length);
  const glLines = [0, 1].map((t) => Array.from({ length: halves }, (_, ph) => { let k = ph; while (k >= 0 && !atEnd[k]) k--; let j = ph - 1; while (j >= 0 && !atEnd[j]) j--; return Math.max(0, (k >= 0 ? atEnd[k][t] : 0) - (j >= 0 ? atEnd[j][t] : 0)); }));
  // (the goals by half add up to the score, to the last: anything the events leave out goes to the half it ended in)
  for (const t of [0, 1]) { const sum = glLines[t].reduce((a2, b2) => a2 + b2, 0), all = run.score[t]; if (sum !== all) glLines[t][halves - 1] += all - sum; } // (the shootout is not in the score)
  const glHeads = Array.from({ length: halves }, (_, i) => (i < 2 ? String(i + 1) : `E${i - 1}`));
  const box = { heads: [...glHeads, ...(run.pens ? ['P'] : []), 'T'], rows: [0, 1].map((t) => [...glLines[t], ...(run.pens ? [run.pens[t]] : []), run.score[t]]), periods: halves, covers: ['Score', 'Penalties'] };
  const rows = [['Score', ...run.score], ['Shots', ...shots], ['On target', ...on], ['Possession', pct(poss[0], tot), pct(poss[1], tot)], ['Corners', ...corners], ['Fouls', ...fouls], ['Cards', ...cards], ['Saves', ...saves]];
  if (run.pens) rows.push(['Penalties', ...run.pens]);
  // the player of the match: goals first, then what made them
  let best = null;
  for (const t of [0, 1]) for (const [w, p] of P[t]) { const score = p.goals * 10 + p.assists * 6 + p.on * 1.5 + p.key + p.tackles * 0.6 + p.saves * 2.5 + (t === run.winner ? 3 : 0); if (!best || score > best.score) best = { t, w, p, score }; }
  const mvp = best && { side: best.t, name: sq(best.t)[best.w]?.name || `#${best.w + 1}`, sub: CLUBS[clubs?.[best.t] ?? best.t]?.name, line: best.w === 0 && best.p.saves ? [['Saves', best.p.saves], ['Clean sheet', run.score[1 - best.t] === 0 ? 'yes' : 'no']] : [['Goals', best.p.goals], ['Assists', best.p.assists], ['Shots', best.p.shots], ['Key passes', best.p.key], ['Tackles', best.p.tackles]],
    notes: best.p.goals >= 3 ? ['Hat trick'] : best.p.goals === 2 ? ['A brace'] : [] };
  const players = [0, 1].map((t) => [...P[t]].map(([w, p]) => ({ name: sq(t)[w]?.name || `#${w + 1}`, num: sq(t)[w]?.num, line: p })));
  return { rows, mvp, players, box };
}

// ---------- Kickball (ST-1, MV-1) ----------
export function kickballStats(m) {
  const run = m.ev ? m : KB.simulate(m.seed, m.s, m.teams), E = run.ev, teams = m.teams || [0, 1];
  const hits = [0, 0], hr = [0, 0], k = [0, 0], bb = [0, 0], err = [0, 0];
  const kick = [0, 1].map(() => new Map()), roll = [0, 1].map(() => new Map());
  const kp = (t, w) => { const x = kick[t]; if (!x.has(w)) x.set(w, { ab: 0, h: 0, hr: 0, rbi: 0, bb: 0, k: 0 }); return x.get(w); };
  const rp = (t, w) => { const x = roll[t]; if (!x.has(w)) x.set(w, { outs: 0, pitches: 0, k: 0, bb: 0, h: 0, r: 0 }); return x.get(w); };
  for (let i = 0; i < E.length; i++) {
    const e = E[i]; if (e.act !== 'roll') continue;
    const kt = e.kt, ft = 1 - kt, next = e.after || E.slice(i + 1).find((x) => x.score) || run, runs = (next.score?.[kt] ?? run.score[kt]) - e.score[kt];
    const K = kp(kt, e.who), Rl = rp(ft, e.rl); Rl.pitches++;
    const res = e.play?.res ?? e.res, strike3 = e.st === 2 && (res === 'miss' || res === 'called'), walk = e.b === 3 && res === 'ball';
    if (strike3) { k[ft]++; K.k++; K.ab++; Rl.k++; }
    else if (walk) { bb[kt]++; K.bb++; Rl.bb++; }
    else if (res === 'dinger' || (res === 'hit' && (next.on || []).includes(e.who))) { hits[kt]++; K.h++; K.ab++; Rl.h++; if (res === 'dinger') { hr[kt]++; K.hr++; } } // (a ball in play is a hit when its kicker is on base after it)
    else if (res === 'caught' || res === 'hit') K.ab++;
    if (e.play?.err) err[ft]++;
    if (runs > 0) { K.rbi += runs; Rl.r += runs; }
    const outsAfter = e.after ? e.after.outs : next.inn === e.inn && next.half === e.half ? next.outs ?? e.outs : 3; Rl.outs += Math.max(0, Math.min(3, outsAfter) - e.outs);
  }
  const inn = (r) => `${Math.floor(r.outs / 3)}.${r.outs % 3}`, era = (r) => (r.outs ? ((r.r * 27) / r.outs).toFixed(2) : '—');
  const rows = [['Runs', ...run.score], ['Hits', ...hits], ['Home runs', ...hr], ['Walks', ...bb], ['Strikeouts', ...k], ['Errors', ...err], ['Innings', run.innings, run.innings]];
  const name = (t, id) => KB.playerOf(teams[t], id)?.name || `#${id + 1}`;
  // the player of the game: a roller who went long and kept them quiet, or the kicker who did the damage
  let best = null;
  for (const t of [0, 1]) {
    for (const [w, p] of kick[t]) { const s = p.h * 3 + p.hr * 6 + p.rbi * 3 + p.bb + (t === run.winner ? 2 : 0); if (!best || s > best.s) best = { s, t, kind: 'kick', w, p }; }
    for (const [w, p] of roll[t]) { const s = p.k * 2 + p.outs * 0.7 - p.r * 3 - p.h - p.bb + (t === run.winner ? 4 : 0); if (!best || s > best.s) best = { s, t, kind: 'roll', w, p }; }
  }
  const mvp = best && { side: best.t, name: name(best.t, best.w), sub: TEAMS[teams[best.t] % TEAMS.length]?.name,
    line: best.kind === 'roll' ? [['Innings', inn(best.p)], ['Pitches', best.p.pitches], ['Strikeouts', best.p.k], ['Walks', best.p.bb], ['Hits', best.p.h], ['ERA', era(best.p)]] : [['Hits', `${best.p.h}-${best.p.ab}`], ['RBI', best.p.rbi], ['Home runs', best.p.hr], ['Walks', best.p.bb]],
    notes: [...(best.kind === 'roll' && best.p.h === 0 && best.p.outs >= 27 ? ['No-hitter'] : []), ...(best.kind === 'kick' && best.p.hr >= 2 ? ['Multi-homer game'] : [])] };
  const players = [0, 1].map((t) => { const out = new Map(), at = (w) => { const pl = KB.playerOf(teams[t], w); const k = pl?.name || `#${w + 1}`; if (!out.has(k)) out.set(k, { name: k, num: pl?.num, line: { ab: 0, h: 0, hr: 0, rbi: 0, bb: 0, so: 0, outs: 0, k: 0, r: 0 } }); return out.get(k).line; }; // (so: struck out kicking; k: strikeouts rolled)
    for (const [w, p] of kick[t]) { const L = at(w); L.ab += p.ab; L.h += p.h; L.hr += p.hr; L.rbi += p.rbi; L.bb += p.bb; L.so += p.k; }
    for (const [w, p] of roll[t]) { const L = at(w); L.outs += p.outs; L.k += p.k; L.r += p.r; }
    return [...out.values()]; });
  // (the line score: runs by inning, then R H E; the home side's last half an X when it was not needed)
  const box = boxOf(run.lines, run.innings, 9, { heads: ['R', 'H', 'E'], rows: [0, 1].map((t) => [run.score[t], hits[t], err[t]]) }, ['Runs', 'Hits', 'Errors', 'Innings']);
  if (run.winner === 1 && (run.lines?.[1]?.length ?? 0) < box.periods && run.score[1] > run.score[0]) box.rows[1][box.periods - 1] = 'X';
  return { rows, mvp, lines: run.lines, players, box };
}

// ---------- DribbleHoops (ST-2, MV-2) ----------
export function hoopsStats(m) {
  const run = m.ev ? m : DH.simulate(m.seed, m.s, m.teams, true), E = run.ev, teams = m.teams || [0, 1];
  const P = [0, 1].map((t) => (run.players?.[t] || []).map((x) => ({ pts: x.pts || 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0 })));
  const fg = [[0, 0], [0, 0]], three = [[0, 0], [0, 0]], ft = [[0, 0], [0, 0]], reb = [0, 0], stl = [0, 0], tov = [0, 0], from3 = [0, 0];
  let lastPass = null, lead = 0, changes = 0, big = [0, 0];
  const at = (t, w) => P[t]?.[w] || (P[t][w] = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0 });
  for (const e of E) {
    const t = e.off;
    if (e.act === 'pass' && e.res === 'ok') lastPass = { t, who: e.who, to: e.to };
    if (e.act === 'shot' && (t === 0 || t === 1) && e.res !== 'foul') {
      const made = e.res === 'make' || e.res === 'and1', p = at(t, e.who); fg[t][1]++; p.fga++; if (made) { fg[t][0]++; p.fgm++; }
      if (e.pts === 3) { three[t][1]++; p.tpa++; if (made) { three[t][0]++; from3[t] += 3; p.tpm++; } } // (a deep shot is a three too)
      if (made && lastPass && lastPass.t === t && lastPass.to === e.who) at(t, lastPass.who).ast++;
      if (e.res === 'block' && e.by >= 0) at(1 - t, e.by).blk++;
      lastPass = null;
    }
    if (e.act === 'ft') { const ftt = e.team ?? t; if (ftt === 0 || ftt === 1) { ft[ftt][1]++; if (e.made) ft[ftt][0]++; } }
    if (e.act === 'reb') { const rt = e.team ?? e.off1 ?? t; if (rt === 0 || rt === 1) { reb[rt]++; const w = e.who ?? e.slot; if (w >= 0) at(rt, w).reb++; } }
    if (e.res === 'strip' || e.act === 'steal' || (e.act === 'pass' && e.res === 'cut')) { const d = t === 0 || t === 1 ? 1 - t : -1; if (d >= 0) { stl[d]++; tov[t]++; if (e.by >= 0) at(d, e.by).stl++; } }
    if (e.act === 'to' || e.act === 'viol') { if (t === 0 || t === 1) tov[t]++; }
    if (e.score) { const d = e.score[0] - e.score[1], s = Math.sign(d); if (s && lead && s !== lead) changes++; if (s) lead = s; if (d > big[0]) big[0] = d; if (-d > big[1]) big[1] = -d; }
  }
  const f = (x) => `${x[0]}-${x[1]} (${pct(x[0], x[1])})`;
  const rows = [['Points', ...run.score], ['Field goals', f(fg[0]), f(fg[1])], ['Threes', f(three[0]), f(three[1])], ['Points from three', ...from3], ['Free throws', f(ft[0]), f(ft[1])], ['Rebounds', ...reb], ['Steals', ...stl], ['Turnovers', ...tov], ['Biggest lead', ...big], ['Lead changes', changes, changes]];
  let best = null;
  for (const t of [0, 1]) P[t].forEach((p, w) => { if (!p) return; const s = p.pts + p.reb * 1.2 + p.ast * 1.5 + p.stl * 2 + p.blk * 2 + (t === run.winner ? 4 : 0); if (!best || s > best.s) best = { s, t, w, p }; });
  const sqd = (t) => HOOPS[teams[t] % HOOPS.length]?.squad || [];
  const notes = []; if (best) { const tens = ['pts', 'reb', 'ast', 'stl', 'blk'].filter((k) => best.p[k] >= 10).length; if (tens >= 3) notes.push('Triple-double'); else if (tens === 2) notes.push('Double-double'); if (best.p.pts >= 30) notes.push(`${best.p.pts}-point night`); if (best.p.ast >= 10) notes.push(`${best.p.ast} assists`); }
  const mvp = best && { side: best.t, name: sqd(best.t)[best.w]?.name || `#${best.w + 1}`, sub: HOOPS[teams[best.t] % HOOPS.length]?.name, line: [['Points', best.p.pts], ['Rebounds', best.p.reb], ['Assists', best.p.ast], ['Steals', best.p.stl], ['FG', `${best.p.fgm}-${best.p.fga}`]], notes };
  const players = [0, 1].map((t) => P[t].map((p, w) => (p ? { name: sqd(t)[w]?.name || `#${w + 1}`, num: sqd(t)[w]?.num, line: { pts: p.pts, reb: p.reb, ast: p.ast, stl: p.stl, blk: p.blk, tpm: p.tpm, tpa: p.tpa, fgm: p.fgm, fga: p.fga } } : null)).filter(Boolean));
  return { rows, mvp, players, winner: run.winner, box: quarters(run) };
}

// ---------- Grid Iron (docs/GRIDIRON.md GB-12) ----------
// The box score from the game's own counts (its stats and each player's line, kept with the game: no plays needed), and
// the player of the game: the best line, a winner's first.
export function gridStats(m) {
  const run = m.stats && m.players ? m : GI.keptSim(m.seed, m.s, m.teams || [0, 1], true), S = run.stats, teams = m.teams || [0, 1];
  const top = (x) => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`;
  const rows = [['Points', ...run.score], ['Total yards', S[0].yds, S[1].yds], ['Passing', S[0].pass, S[1].pass], ['Rushing', S[0].rush, S[1].rush], ['First downs', S[0].first, S[1].first],
    ['Third downs', `${S[0].third}-${S[0].thirdAtt}`, `${S[1].third}-${S[1].thirdAtt}`], ['Turnovers', S[0].to, S[1].to], ['Sacks', S[0].sacks, S[1].sacks], ['Penalties', `${S[0].pen}-${S[0].penYds}`, `${S[1].pen}-${S[1].penYds}`], ['Possession', top(S[0].top), top(S[1].top)]];
  const sqd = (t) => { const tm = GRID[teams[t] % GRID.length]; return tm ? [...tm.squad, ...(tm.bench || [])] : []; }; // (the squad's 24, then the bench: a man in on a package is a bench man, GI.playerOf)
  let best = null;
  for (const t of [0, 1]) run.players[t].forEach((p, w) => { const v = p.pyd / 25 + p.ptd * 4 - p.int * 2 + p.ryd / 10 + p.rtd * 6 + p.cyd / 10 + p.ctd * 6 + p.tkl * 0.7 + p.sk * 3 + p.pick * 4 + p.ff * 2 + p.fgm * 2 + (t === run.winner ? 3 : 0); if (!best || v > best.v) best = { v, t, w, p }; });
  const line = (p) => (p.att ? [['Passing', `${p.cmp}/${p.att}, ${p.pyd} yds`], ['Touchdowns', p.ptd], ['Interceptions', p.int]] : p.car && p.ryd >= p.cyd ? [['Rushing', `${p.car} for ${p.ryd}`], ['Touchdowns', p.rtd]] : p.rec ? [['Receiving', `${p.rec} for ${p.cyd}`], ['Touchdowns', p.ctd]] : p.fga ? [['Field goals', `${p.fgm}/${p.fga}`]] : [['Tackles', p.tkl], ['Sacks', p.sk], ['Interceptions', p.pick]]);
  const mvp = best && { side: best.t, name: sqd(best.t)[best.w]?.name || '', sub: GRID[teams[best.t] % GRID.length]?.name, line: line(best.p), notes: best.p.pyd >= 300 ? ['300-yard passer'] : best.p.ryd >= 100 ? ['100-yard rusher'] : best.p.cyd >= 100 ? ['100 yards receiving'] : [] };
  // (each player's line keeps only what he did: the season store is folded game by game)
  const players = [0, 1].map((t) => run.players[t].map((p, w) => ({ name: sqd(t)[w]?.name || '', num: sqd(t)[w]?.num, line: Object.fromEntries(Object.entries(p).filter(([, v]) => v)) })).filter((x) => Object.keys(x.line).length));
  return { rows, mvp, players, winner: run.winner, box: quarters(run) };
}

// ---------- Prize Packing (ST-3, MV-3) ----------
export function packingStats(m, names = ['', '']) {
  const X = m.ex || [], td = by(X.filter((x) => x.res === 'takedown'), (x) => x.att), holds = by(X.filter((x) => x.res === 'hold' || x.res === 'on'), (x) => x.att);
  const esc = by(X.filter((x) => x.res === 'escape'), (x) => 1 - x.att), blocks = by(X.filter((x) => x.res === 'block'), (x) => 1 - x.att), grips = by(X.filter((x) => x.depth >= 1), (x) => x.att);
  const how = typeof m.end === 'string' ? m.end : m.end?.kind || m.end?.how || (m.end ? 'finish' : 'points'), w = m.winner;
  const counters = by(X.filter((x) => x.res === 'reverse'), (x) => 1 - x.att), outs = [0, 1].map((i) => X.reduce((n, x) => n + (x.circ || []).filter((c) => c.out === i).length + (x.out === i ? 1 : 0), 0));
  const rows = [['Score', ...(m.score || [0, 0])], ['Takedowns', ...td], ['Counters', ...counters], ['Ring-outs', ...outs], ['Locks and grabs', ...grips], ['Holds put on', ...holds], ['Escapes', ...esc], ['Blocks', ...blocks]];
  const moves = X.filter((x) => x.att === w && x.pts > 0).length, last = X[X.length - 1];
  const mvp = { side: w, name: names[w] || '', sub: 'Prize Packing', line: [['Takedowns', td[w]], ['Successful moves', moves], ['Escapes', esc[w]], [m.end ? 'Finished in round' : 'Margin', m.end ? (last?.r ?? 0) + 1 : Math.abs((m.score?.[0] ?? 0) - (m.score?.[1] ?? 0))]], notes: [m.end ? `Won by ${how === 'sub' ? 'submission' : how === 'pin' ? 'pin' : 'finish'}` : 'Won on points'] };
  const players = [0, 1].map((i) => [{ name: names[i] || '', line: { takedowns: td[i], escapes: esc[i], holds: holds[i], counters: counters[i], outs: outs[i] } }]);
  return { rows, mvp, players };
}

// ---------- the races (ST-5, ST-6, MV-5, MV-6) ----------
// race: a run of the race ({ events, finish }), names: each runner's name by its index. FastCar's leaders lap by lap
// (laps led, lead changes) are read off the order the broadcast keeps; times from the finish.
export function raceStats(sport, race, names, extra = {}) {
  const fin = race.finish || {}, order = fin.official || fin.order || [], times = fin.times || [], w = order[0];
  const leads = extra.leaders || [], led = new Map(); let changes = 0;
  leads.forEach((x, i) => { led.set(x, (led.get(x) || 0) + 1); if (i && x !== leads[i - 1]) changes++; });
  const gap = (i) => (times[order[i]] != null && times[w] != null ? `+${(times[order[i]] - times[w]).toFixed(2)}s` : '');
  const rows = [['Winner', names[w] ?? '—'], ...order.slice(1, 4).map((x, i) => [`${i + 2}${['nd', 'rd', 'th'][Math.min(i, 2)]}`, `${names[x] ?? '—'} ${gap(i + 1)}`.trim()]), ['Lead changes', changes]];
  if (sport === 'fastcar') rows.push(['Laps led by the winner', led.get(w) || 0], ['Cautions', extra.cautions ?? 0], ['Pit stops', extra.stops ?? 0], ['Retirements', extra.out ?? 0]);
  if (sport === 'beast') rows.push(['Winning time', times[w] != null ? `${times[w].toFixed(2)}s` : '—'], ['Margin', extra.margin || '—']);
  const mvp = { side: w, name: names[w] ?? '', sub: extra.sub?.[w] || (sport === 'fastcar' ? 'FastCar' : 'Beast Racing'),
    line: sport === 'fastcar' ? [['Race time', times[w] != null ? `${times[w].toFixed(1)}s` : '—'], ['Laps led', led.get(w) || 0], ['Started', extra.grid?.[w] != null ? `P${extra.grid[w] + 1}` : '—'], ['Fastest lap', extra.fastest?.[w] ? `${extra.fastest[w].toFixed(2)}s` : '—']]
      : [['Time', times[w] != null ? `${times[w].toFixed(2)}s` : '—'], ['Margin', extra.margin || '—'], ['Led', `${led.get(w) || 0} calls`]], notes: (led.get(w) || 0) === leads.length && leads.length ? ['Led all the way'] : [] };
  return { rows, mvp };
}

// the stats of a game the Book played, by sport (null for a sport without a game yet)
export function statsOf(sport, match, who = {}) {
  try {
    if (sport === 'globall') return globallStats(match, who.clubs);
    if (sport === 'kickball') return kickballStats(match);
    if (sport === 'dribblehoops') return hoopsStats(match);
    if (sport === 'gridiron') return gridStats(match);
    if (sport === 'packing') return packingStats(match, who.names);
  } catch { return null; }
  return null;
}

// ---------- the season (ST-7) ----------
// Every player's numbers over every game played since (yours on the Book's TV and the league's), added up by team and
// player, kept in this browser across runs like the records. A pure fold: the store is the caller's.
// season: { [sport]: { [team]: { [player]: { gp, num, ...the line's numbers summed } } } }
const LONGEST = new Set(['lngP', 'lngR', 'lngC', 'fgLng']);
export function addSeason(season, sport, teams, sheet) {
  if (!sheet?.players) return season;
  const S = (season[sport] ||= {});
  sheet.players.forEach((list, t) => { const T = (S[teams[t]] ||= {}), won = sheet.winner == null ? null : sheet.winner === t, opp = teams[1 - t];
    for (const p of list) { const x = (T[p.name] ||= { gp: 0 }); x.gp++; if (p.num != null) x.num = p.num; for (const [k, v] of Object.entries(p.line)) x[k] = LONGEST.has(k) ? Math.max(x[k] || 0, v) : (x[k] || 0) + v; /* (WN-6 a longest is the season's longest, not a sum) */
      // (DB-37: a DribbleHoops player's record, and their numbers against each side they have played)
      if (won != null) { x[won ? 'w' : 'l'] = (x[won ? 'w' : 'l'] || 0) + 1; const v = ((x.vs ||= {})[opp] ||= { gp: 0, w: 0, l: 0 }); v.gp++; v[won ? 'w' : 'l']++; for (const [k, n] of Object.entries(p.line)) v[k] = (v[k] || 0) + n; } } });
  return season;
}
// how much a player's season stands out, by sport (the key players: the best of a side)
const WORTH = { globall: (x) => x.goals * 3 + x.assists * 2 + x.tackles * 0.3 + x.saves * 0.8, kickball: (x) => x.h * 2 + x.hr * 4 + x.rbi * 2 + x.k * 1.5 + x.outs * 0.2 - x.r, dribblehoops: (x) => x.pts + x.reb * 1.2 + x.ast * 1.5 + x.stl * 2, gridiron: (x) => (x.pyd || 0) / 25 + (x.ptd || 0) * 4 + (x.ryd || 0) / 10 + (x.cyd || 0) / 10 + ((x.rtd || 0) + (x.ctd || 0)) * 6 + (x.sk || 0) * 3 + (x.pick || 0) * 4 + (x.tkl || 0) * 0.5 };
// a team's key players this season, best first: [{ name, num, gp, line, say }] (say: the line the desk reads)
export function keyPlayers(season, sport, team, n = 2) {
  const T = season?.[sport]?.[team]; if (!T) return [];
  const per = (x, k) => (x.gp ? x[k] / x.gp : 0);
  return Object.entries(T).map(([name, x]) => ({ name, num: x.num, gp: x.gp, line: x, worth: (WORTH[sport]?.(x) || 0) / Math.max(1, x.gp) })).sort((a, b) => b.worth - a.worth).slice(0, n)
    .map((p) => ({ ...p, say: sport === 'globall' ? `${p.line.goals || 0} goals, ${p.line.assists || 0} assists in ${p.gp}` : sport === 'kickball' ? (p.line.outs > p.line.ab ? `${p.line.k || 0} strikeouts, ERA ${p.line.outs ? ((p.line.r * 27) / p.line.outs).toFixed(2) : '0.00'}` : `${p.line.h || 0}-${p.line.ab || 0}, ${p.line.hr || 0} HR, ${p.line.rbi || 0} RBI`)
      : sport === 'gridiron' ? gridSay(p.line, p.gp) : `${per(p.line, 'pts').toFixed(1)} pts, ${per(p.line, 'reb').toFixed(1)} reb, ${per(p.line, 'ast').toFixed(1)} ast` }));
}
// a Grid Iron player's season in a line, by what he does most
const gridSay = (x, gp) => x.att ? `${x.pyd || 0} passing yards, ${x.ptd || 0} TD in ${gp}` : (x.car || 0) >= (x.rec || 0) && x.car ? `${x.ryd || 0} rushing yards, ${x.rtd || 0} TD in ${gp}` : x.rec ? `${x.cyd || 0} receiving yards, ${x.ctd || 0} TD in ${gp}` : `${x.tkl || 0} tackles, ${x.sk || 0} sacks in ${gp}`;

// ---------- DribbleHoops' introductions (DB-37) ----------
// A player's season for their card when the teams are introduced: what they did before the House started keeping count
// (worked out from their numbers and their team's record then, as the records are), and every game since. Per game:
// FG%, 3P%, PTS, AST, STL, REB, BLK; a number the player hardly has (a centre's threes, a guard's blocks) is left off.
// And how they have done against tonight's side: their record against it, and their points against it.
const hash01 = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
// a player's line before the ledger: per game by their numbers, times the games their team had played then
export function hoopsBase(team, slot) {
  const T = HOOPS[team % HOOPS.length], p = T.squad[slot], gp = T.w + T.l, m = (slot < 5 ? 1 : 0.42) * (0.9 + 0.2 * hash01(team * 31 + slot * 7));
  const fga = m * { PG: 11, SG: 15, SF: 14, PF: 11, C: 12 }[p.pos] * (0.8 + 0.4 * Math.max(p.close, p.mid, p.three)), tpa = Math.min(fga * 0.7, m * 9 * p.three ** 2);
  const sh = tpa / Math.max(1, fga), fgp = 0.34 + 0.2 * p.close * (1 - sh) + 0.12 * p.three * sh + 0.03 * (hash01(team * 13 + slot) - 0.5), tpp = 0.24 + 0.16 * p.three, fta = m * (1.5 + 3 * p.close * (0.5 + p.hops));
  const per = { fga, fgm: fga * fgp, tpa, tpm: tpa * tpp, reb: m * (1.5 + 9 * p.reb), ast: m * (0.8 + 8 * p.pass ** 2), stl: m * (0.3 + 1.4 * p.hands), blk: m * Math.max(0, p.ft - 6.3) * 1.6 * (0.4 + p.hops) };
  per.pts = 2 * (per.fgm - per.tpm) + 3 * per.tpm + fta * p.fts;
  const line = { gp, num: p.num, w: T.w, l: T.l }; for (const [k, v] of Object.entries(per)) line[k] = Math.round(v * gp);
  return line;
}
// … and against one side before the ledger: a few games, won by how the two teams stood then
function hoopsBaseVs(team, slot, opp, base) {
  const A = HOOPS[team % HOOPS.length], B = HOOPS[opp % HOOPS.length], gp = 2 + Math.floor(hash01(team * 97 + opp * 13) * 3), share = 0.5 + (A.w / (A.w + A.l) - B.w / (B.w + B.l)) * 0.8;
  const w = Math.max(0, Math.min(gp, Math.round(gp * share + (hash01(team * 7 + opp * 61) - 0.5)))), f = (gp / Math.max(1, base.gp)) * (0.85 + 0.35 * hash01(team * 5 + slot * 29 + opp * 3));
  return { gp, w, l: gp - w, pts: Math.round(base.pts * f) };
}
const sum = (a, b) => { const out = { ...a }; for (const [k, v] of Object.entries(b || {})) if (typeof v === 'number' && k !== 'num') out[k] = (out[k] || 0) + v; return out; };
// one player's card: { name, num, pos, animal, team, stats: [[label, value]], vs: { code, w, l, ppg } | null }
export function hoopsCard(team, slot, opp, season = {}, names = null) {
  const T = HOOPS[team % HOOPS.length], O = HOOPS[opp % HOOPS.length], p = T.squad[slot], base = hoopsBase(team, slot);
  const led = season?.dribblehoops?.[names?.[0] ?? T.name]?.[p.name], x = sum(base, led), g = Math.max(1, x.gp), per = (k) => (x[k] || 0) / g;
  const stats = [];
  if (per('fga') >= 1) stats.push(['FG%', ((100 * x.fgm) / Math.max(1, x.fga)).toFixed(1)]);
  if (per('tpa') >= 0.6) stats.push(['3P%', ((100 * x.tpm) / Math.max(1, x.tpa)).toFixed(1)]);
  if (per('pts') >= 2) stats.push(['PTS', per('pts').toFixed(1)]);
  if (per('ast') >= 0.8) stats.push(['AST', per('ast').toFixed(1)]);
  if (per('stl') >= 0.4) stats.push(['STL', per('stl').toFixed(1)]);
  if (per('reb') >= 1) stats.push(['REB', per('reb').toFixed(1)]);
  if (per('blk') >= 0.3) stats.push(['BLK', per('blk').toFixed(1)]);
  const v = sum(hoopsBaseVs(team, slot, opp, base), led?.vs?.[names?.[1] ?? O.name]);
  return { name: p.name, num: p.num, pos: p.pos, animal: p.animal, team, stats, vs: v.gp ? { code: O.code, w: v.w, l: v.l, ppg: (v.pts || 0) / v.gp } : null };
}
// both starting fives' cards (teams: [away, home] as indices into HOOPS; names: the sides' names, as the season keeps them)
export const hoopsCards = (teams, season = {}, names = null) => [0, 1].map((s) => [0, 1, 2, 3, 4].map((i) => hoopsCard(teams[s], i, teams[1 - s], season, names ? [names[s], names[1 - s]] : null)));
