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
import { CLUBS } from '../content/clubs.js';
import { TEAMS } from '../content/teams.js';
import { HOOPS } from '../content/hoopteams.js';

const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '—');
const by = (n, f) => { const out = [0, 0]; for (const x of n) { const k = f(x); if (k === 0 || k === 1) out[k]++; } return out; };

// ---------- Globall (ST-4, MV-4) ----------
export function globallStats(m, clubs) {
  const run = m.ev ? m : GL.simulate(m.seed, m.s, m.formations), E = run.ev, sq = (t) => CLUBS[clubs?.[t] ?? t]?.squad || [];
  const P = [0, 1].map(() => new Map()), pl = (t, w) => { const k = P[t]; if (!k.has(w)) k.set(w, { goals: 0, assists: 0, shots: 0, on: 0, tackles: 0, saves: 0, key: 0 }); return k.get(w); };
  const poss = [0, 0], shots = [0, 0], on = [0, 0], corners = [0, 0], fouls = [0, 0], cards = [0, 0], saves = [0, 0];
  let lastPass = null;
  for (const e of E) {
    const t0 = e.s0?.team; if (t0 === 0 || t0 === 1) poss[t0] += Math.max(0, (e.c1 ?? 0) - (e.c0 ?? 0));
    if ((e.act === 'pass' || e.act === 'back') && e.res === 'pass' && e.s1) lastPass = { team: e.s0.team, who: e.s0.who, to: e.s1.who };
    if (e.act === 'shot' && e.ph < 4) {
      const t = e.team, p = pl(t, e.who); shots[t]++; p.shots++;
      if (['goal', 'caught', 'parried'].includes(e.res)) { on[t]++; p.on++; }
      if (e.res === 'goal') { p.goals++; if (lastPass && lastPass.team === t && lastPass.to === e.who && lastPass.who !== e.who) { pl(t, lastPass.who).assists++; } }
      if (e.res === 'caught' || e.res === 'parried') { saves[1 - t]++; pl(1 - t, 0).saves++; }
      if (lastPass && lastPass.team === t && lastPass.to === e.who) pl(t, lastPass.who).key++;
      lastPass = null;
    }
    if (e.act === 'penalty' && e.res === 'goal') pl(e.team ?? t0, e.who ?? e.s0?.who).goals++;
    if (e.act === 'corner' && (t0 === 0 || t0 === 1)) corners[t0]++;
    if (e.act === 'foul' || e.act === 'card') { if (e.team === 0 || e.team === 1) fouls[e.team]++; }
    if (e.card && (e.team === 0 || e.team === 1)) cards[e.team]++;
    if (e.act === 'face' && (e.res === 'tackled' || e.res === 'poked' || e.res === 'intercept') && (t0 === 0 || t0 === 1) && e.s0?.mk >= 0) pl(1 - t0, e.s0.mk).tackles++; // (won by the carrier's marker)
  }
  const tot = poss[0] + poss[1] || 1;
  const rows = [['Score', ...run.score], ['Shots', ...shots], ['On target', ...on], ['Possession', pct(poss[0], tot), pct(poss[1], tot)], ['Corners', ...corners], ['Fouls', ...fouls], ['Cards', ...cards], ['Saves', ...saves]];
  if (run.pens) rows.push(['Penalties', ...run.pens]);
  // the player of the match: goals first, then what made them
  let best = null;
  for (const t of [0, 1]) for (const [w, p] of P[t]) { const score = p.goals * 10 + p.assists * 6 + p.on * 1.5 + p.key + p.tackles * 0.6 + p.saves * 2.5 + (t === run.winner ? 3 : 0); if (!best || score > best.score) best = { t, w, p, score }; }
  const mvp = best && { side: best.t, name: sq(best.t)[best.w]?.name || `#${best.w + 1}`, sub: CLUBS[clubs?.[best.t] ?? best.t]?.name, line: best.w === 0 && best.p.saves ? [['Saves', best.p.saves], ['Clean sheet', run.score[1 - best.t] === 0 ? 'yes' : 'no']] : [['Goals', best.p.goals], ['Assists', best.p.assists], ['Shots', best.p.shots], ['Key passes', best.p.key], ['Tackles', best.p.tackles]],
    notes: best.p.goals >= 3 ? ['Hat trick'] : best.p.goals === 2 ? ['A brace'] : [] };
  const players = [0, 1].map((t) => [...P[t]].map(([w, p]) => ({ name: sq(t)[w]?.name || `#${w + 1}`, num: sq(t)[w]?.num, line: { goals: p.goals, assists: p.assists, shots: p.shots, tackles: p.tackles, saves: p.saves } })));
  return { rows, mvp, players };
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
  return { rows, mvp, lines: run.lines, players };
}

// ---------- DribbleHoops (ST-2, MV-2) ----------
export function hoopsStats(m) {
  const run = m.ev ? m : DH.simulate(m.seed, m.s, m.teams, true), E = run.ev, teams = m.teams || [0, 1];
  const P = [0, 1].map((t) => (run.players?.[t] || []).map((x) => ({ pts: x.pts || 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0 })));
  const fg = [[0, 0], [0, 0]], three = [[0, 0], [0, 0]], ft = [[0, 0], [0, 0]], reb = [0, 0], stl = [0, 0], tov = [0, 0], from3 = [0, 0];
  let lastPass = null, lead = 0, changes = 0, big = [0, 0];
  const at = (t, w) => P[t]?.[w] || (P[t][w] = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0 });
  for (const e of E) {
    const t = e.off;
    if (e.act === 'pass' && e.res === 'ok') lastPass = { t, who: e.who, to: e.to };
    if (e.act === 'shot' && (t === 0 || t === 1) && e.res !== 'foul') {
      const made = e.res === 'make' || e.res === 'and1', p = at(t, e.who); fg[t][1]++; p.fga++; if (made) { fg[t][0]++; p.fgm++; }
      if (e.kind === 'three') { three[t][1]++; if (made) { three[t][0]++; from3[t] += 3; p.tpm++; } }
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
  const players = [0, 1].map((t) => P[t].map((p, w) => (p ? { name: sqd(t)[w]?.name || `#${w + 1}`, num: sqd(t)[w]?.num, line: { pts: p.pts, reb: p.reb, ast: p.ast, stl: p.stl, tpm: p.tpm } } : null)).filter(Boolean));
  return { rows, mvp, players };
}

// ---------- Prize Packing (ST-3, MV-3) ----------
export function packingStats(m, names = ['', '']) {
  const X = m.ex || [], td = by(X.filter((x) => x.res === 'takedown'), (x) => x.att), holds = by(X.filter((x) => x.res === 'hold' || x.res === 'on'), (x) => x.att);
  const esc = by(X.filter((x) => x.res === 'escape'), (x) => 1 - x.att), blocks = by(X.filter((x) => x.res === 'block'), (x) => 1 - x.att), grips = by(X.filter((x) => x.depth >= 1), (x) => x.att);
  const how = typeof m.end === 'string' ? m.end : m.end?.kind || m.end?.how || (m.end ? 'finish' : 'points'), w = m.winner;
  const rows = [['Score', ...(m.score || [0, 0])], ['Takedowns', ...td], ['Locks and grabs', ...grips], ['Holds put on', ...holds], ['Escapes', ...esc], ['Blocks', ...blocks]];
  const moves = X.filter((x) => x.att === w && x.pts > 0).length, last = X[X.length - 1];
  const mvp = { side: w, name: names[w] || '', sub: 'Prize Packing', line: [['Takedowns', td[w]], ['Successful moves', moves], ['Escapes', esc[w]], [m.end ? 'Finished in round' : 'Margin', m.end ? (last?.r ?? 0) + 1 : Math.abs((m.score?.[0] ?? 0) - (m.score?.[1] ?? 0))]], notes: [m.end ? `Won by ${how === 'sub' ? 'submission' : how === 'pin' ? 'pin' : 'finish'}` : 'Won on points'] };
  const players = [0, 1].map((i) => [{ name: names[i] || '', line: { takedowns: td[i], escapes: esc[i], holds: holds[i] } }]);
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
    if (sport === 'packing') return packingStats(match, who.names);
  } catch { return null; }
  return null;
}

// ---------- the season (ST-7) ----------
// Every player's numbers over every game played since (yours on the Book's TV and the league's), added up by team and
// player, kept in this browser across runs like the records. A pure fold: the store is the caller's.
// season: { [sport]: { [team]: { [player]: { gp, num, ...the line's numbers summed } } } }
export function addSeason(season, sport, teams, sheet) {
  if (!sheet?.players) return season;
  const S = (season[sport] ||= {});
  sheet.players.forEach((list, t) => { const T = (S[teams[t]] ||= {});
    for (const p of list) { const x = (T[p.name] ||= { gp: 0 }); x.gp++; if (p.num != null) x.num = p.num; for (const [k, v] of Object.entries(p.line)) x[k] = (x[k] || 0) + v; } });
  return season;
}
// how much a player's season stands out, by sport (the key players: the best of a side)
const WORTH = { globall: (x) => x.goals * 3 + x.assists * 2 + x.tackles * 0.3 + x.saves * 0.8, kickball: (x) => x.h * 2 + x.hr * 4 + x.rbi * 2 + x.k * 1.5 + x.outs * 0.2 - x.r, dribblehoops: (x) => x.pts + x.reb * 1.2 + x.ast * 1.5 + x.stl * 2 };
// a team's key players this season, best first: [{ name, num, gp, line, say }] (say: the line the desk reads)
export function keyPlayers(season, sport, team, n = 2) {
  const T = season?.[sport]?.[team]; if (!T) return [];
  const per = (x, k) => (x.gp ? x[k] / x.gp : 0);
  return Object.entries(T).map(([name, x]) => ({ name, num: x.num, gp: x.gp, line: x, worth: (WORTH[sport]?.(x) || 0) / Math.max(1, x.gp) })).sort((a, b) => b.worth - a.worth).slice(0, n)
    .map((p) => ({ ...p, say: sport === 'globall' ? `${p.line.goals || 0} goals, ${p.line.assists || 0} assists in ${p.gp}` : sport === 'kickball' ? (p.line.outs > p.line.ab ? `${p.line.k || 0} strikeouts, ERA ${p.line.outs ? ((p.line.r * 27) / p.line.outs).toFixed(2) : '0.00'}` : `${p.line.h || 0}-${p.line.ab || 0}, ${p.line.hr || 0} HR, ${p.line.rbi || 0} RBI`)
      : `${per(p.line, 'pts').toFixed(1)} pts, ${per(p.line, 'reb').toFixed(1)} reb, ${per(p.line, 'ast').toFixed(1)} ast` }));
}
