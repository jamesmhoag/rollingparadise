// Globall on the matchup engine (docs/GLOBALL.md Stage 11, GE-1 … GE-25; GC-8): the players' PAST, the bodies that
// get them about, the sim's record of where everyone is, the positions' ways on the ball, and a match like football.
import * as G from '../js/sport/globall.js';
import { simulate, paceOf, accelSecs, turnKeeps, PLANS, PLAN_OF } from '../js/sport/glsim.js';
import { GL_SKILLS, glPlayer, effOf, anonSquad } from '../js/content/glskills.js';
import { GL_MATCH } from '../js/content/glmatch.js';
import { TUNING } from '../js/content/tuning.js';
import { readFileSync } from 'node:fs';
const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('ok ' + msg); };

// GE-1 PAST in every skill, no two alike
{ const sq = anonSquad('4-4-2', 7), all = sq.every((p) => GL_SKILLS.every((k) => ['pow', 'agi', 'spd', 'tec'].every((m) => p.sk[k][m] > 0 && p.sk[k][m] < 1)));
  const same = new Set(sq.map((p) => JSON.stringify(p.sk))).size === sq.length, gk = sq[0], fw = sq[10];
  ok(all && same && sq.length === 16, `GE-1 every player has power, agility, speed and technique in each of the ${GL_SKILLS.length} skills, no two alike`);
  ok(gk.sk.keeping.tec > fw.sk.keeping.tec + 0.2 && fw.sk.shooting.tec > gk.sk.shooting.tec, 'GE-1 a goalkeeper keeps, a forward shoots: each position trains its own'); }
// GE-2 … GE-5 the body
{ const a = { pow: 0.5, agi: 0.5, spd: 0.9, tec: 0.5 }, b = { ...a, spd: 0.3 }, strong = { ...a, pow: 0.9 }, weak = { ...a, pow: 0.2 }, nimble = { ...a, agi: 0.9 }, stiff = { ...a, agi: 0.2 };
  ok(paceOf(a) > paceOf(b) + 1.5 && paceOf(a, 0.4) < paceOf(a), 'GE-2 speed is the top pace (and tired legs lower it, GE-6)');
  ok(accelSecs(strong) < accelSecs(weak) - 0.8, 'GE-3 power is the acceleration: up to pace sooner');
  ok(turnKeeps(nimble, -1) > turnKeeps(stiff, -1) + 0.5 && turnKeeps(stiff, 1) === 1, 'GE-4 agility keeps the pace through a turn (a sharp turn nearly stops a stiff man; none, nobody slows)');
  const s = { pow: 0.6, agi: 0.6, spd: 0.6, tec: 0.9 }, t = { ...s, tec: 0.2 };
  ok(effOf(s).spd > effOf(t).spd + 0.2 && effOf(s).tec === 0.9, 'GE-5 technique is the base under the rest: the same speed counts for more with it'); }
// the matches (a sample)
const N = 12, ms = Array.from({ length: N }, (_, k) => simulate(900 + k * 53));
// GE-7, GE-23 the record: everyone's place on every play, and nobody faster than a body goes
{ let plays = 0, bad = 0, worst = 0, onPitch = true;
  for (const m of ms) for (let n = 1; n < m.ev.length; n++) {
    const e = m.ev[n], p = m.ev[n - 1]; if (!e.pos || !p.pos || e.ph !== p.ph || ['kickoff', 'whistle'].includes(e.act) || e.c1 - p.c1 < 0.5) continue;
    plays++; const dt = e.c1 - p.c1;
    for (const t of [0, 1]) for (let i = 0; i < 11; i++) { const [x, y] = e.pos[t][i], [x0, y0] = p.pos[t][i]; if (x < 0 || x > 100 || y < 0 || y > 1) onPitch = false;
      const v = Math.hypot(x - x0, (y - y0) * 60) / dt; worst = Math.max(worst, v); if (v > (TUNING.globall.vMin + TUNING.globall.vSpan) * 1.15 + 1.5) bad++; }
  }
  ok(plays > 5000 && onPitch, `GE-23 every play records where all twenty-two are, on the pitch (${plays} plays)`);
  ok(bad <= plays * 0.002, `GE-7 nobody moves faster than a body can between plays (${bad} over, fastest ${worst.toFixed(1)} m/s; restarts walked)`); }
// GE-13 a defender never plays it back
{ let back = 0, df = 0;
  for (const m of ms) { const L = G.lineups(m);
    for (const e of m.ev) { if (!['pass', 'back', 'face'].includes(e.act) || e.res !== 'pass' || !e.s0 || !e.s1 || e.s0.team !== e.s1.team || e.c === 'press' || e.c === 'juke') continue;
      if (L[e.s0.team].roles[e.s0.who] !== 'df' || e.s0.who === e.s1.who) continue; df++; if (e.s1.x < e.s0.x - 4) back++; } }
  ok(df > 200 && back <= df * 0.03, `GE-13 defenders pass it on, never back (${back} of ${df} passes went more than four metres back: the receiver's own run)`); }
// GE-10, GE-12 under a mark: kept, taken on, passed; a double; the duel's outcomes all happen
{ const res = {}; for (const m of ms) for (const e of m.ev) if (e.act === 'face') res[e.res] = (res[e.res] || 0) + 1;
  ok(['chased', 'dodged', 'tackled', 'poked', 'pass'].every((k) => res[k] > 0), `GE-10, GE-12 a marked man keeps it, beats his man, is tackled, is poked, plays it on (${Object.entries(res).map(([k, v]) => `${k} ${v}`).join(', ')})`); }
// GE-16 shots taken where they are on; GE-24 goalkeepers catch, parry and are beaten
{ const sh = {}; let far = 0, n = 0; for (const m of ms) for (const e of m.ev) if (e.act === 'shot') { sh[e.res] = (sh[e.res] || 0) + 1; n++; if (Math.hypot(100 - e.s0.x, (e.s0.y - 0.5) * 60) > 30) far++; }
  ok(['goal', 'caught', 'parried', 'miss', 'blocked'].every((k) => sh[k] > 0) && far < n * 0.2, `GE-16, GE-24 shots scored, caught, parried, missed and blocked; few from further than 30 m (${far} of ${n})`); }
// GE-22 no chances: the engine decides nothing by a percentage
{ const src = readFileSync(new URL('../js/sport/glsim.js', import.meta.url), 'utf8');
  ok(!/rng\.chance\(|chance\(/.test(src), 'GE-22 the engine has no chance in it: reads, matchups and races decide');
  ok(Object.values(GL_MATCH).every((tb) => ['pow', 'agi', 'spd', 'tec'].every((m) => tb.plays[m] && tb.counters[m])) && TUNING.glMatch === GL_MATCH, 'GE-22 every matchup a table of four plays and four counters, in the tuner'); }
// GE-20 the plans
ok(Object.keys(G.FORMATIONS.reduce((o, f) => ((o[PLAN_OF[f]] = 1), o), {})).length >= 5 && Object.values(PLANS).every((p) => ['line', 'compact', 'press', 'risk', 'long', 'wide'].every((k) => typeof p[k] === 'number')), 'GE-20 each formation plays its own plan, and a plan is its line, shape, press and passing');
// GE-25 like football (the report prints the numbers; these are broad bounds)
{ const sum = { goals: 0, shots: 0, onT: 0, passes: 0, made: 0, fouls: 0, corners: 0 };
  for (const m of ms) { sum.goals += m.reg[0] + m.reg[1]; for (const s of G.statsOf(m.ev)) { sum.shots += s.shots; sum.onT += s.onTarget; sum.passes += s.passes; sum.made += s.passesMade; sum.fouls += s.fouls; sum.corners += s.corners; } }
  const per = (k) => sum[k] / N;
  ok(per('goals') > 1.6 && per('goals') < 4 && per('shots') > 14 && per('shots') < 34 && per('passes') > 500 && per('passes') < 1300 && sum.made / sum.passes > 0.65 && sum.made / sum.passes < 0.92 && per('fouls') > 10 && per('fouls') < 36 && per('corners') > 4,
    `GE-25 a match like football: ${per('goals').toFixed(1)} goals, ${per('shots').toFixed(1)} shots (${per('onT').toFixed(1)} on target), ${per('passes').toFixed(0)} passes (${((sum.made / sum.passes) * 100).toFixed(0)}% found), ${per('fouls').toFixed(1)} fouls, ${per('corners').toFixed(1)} corners`); }
// GS-1 the same seed, the same match; GC-8 a league match can be drawn (no extra time, no penalties)
ok(JSON.stringify(simulate(4321)) === JSON.stringify(simulate(4321)), 'GS-1 the same seed plays the same match');
{ const lg = Array.from({ length: 10 }, (_, k) => simulate(700 + k, [0, 0], null, { league: true })), draws = lg.filter((m) => m.end === 'draw');
  ok(lg.every((m) => !m.pens && m.ev.every((e) => e.ph < 2)) && draws.every((m) => m.winner === -1 && m.score[0] === m.score[1]), `GC-8 a league match ends at ninety minutes, drawn or not (${draws.length} of 10 drawn)`); }
// SL-10 the year: every league's offseason staggered, never more than two off in a week (over three years of days)
{ const CAL = await import('../js/content/calendar.js'); let worst = 0; for (let d = 0; d < CAL.YEAR_WEEKS * 5 * 3; d++) worst = Math.max(worst, CAL.TEAM_SPORTS.filter((sp) => CAL.phaseOf(sp, d).phase === 'off').length);
  ok(worst <= 2 && CAL.TEAM_SPORTS.every((sp) => CAL.yearOf(sp) === CAL.YEAR_WEEKS * 5) && CAL.SEASONS.globall.weeks === 30 && CAL.SEASONS.globall.post === 3 && CAL.SEASONS.globall.off > 0, `SL-10 the offseasons staggered: at most ${worst} leagues off in any week, one year for all`); }
// GC-5 … GC-10 a season of the four leagues and the cup, played out (short halves, so it plays in a minute)
{ const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const keepHalf = TUNING.globall.half; TUNING.globall.half = 3;
  try {
    const R = await import('../js/run.js'), CAL = await import('../js/content/calendar.js'), { CLUBS, leagueClubs } = await import('../js/content/clubs.js'), S0 = CAL.seasonStart('globall', 1), reg = CAL.SEASONS.globall.weeks * 5;
    ok(CLUBS.length === 64 && [0, 1, 2, 3].every((k) => leagueClubs(k).length === 16) && new Set(CLUBS.map((c) => c.code)).size === 64 && CLUBS.every((c) => c.squad.length === 16 && c.squad.every((p) => p.sk && p.eff)), 'GC-5 four leagues of sixteen clubs, each a squad and a bench with their PAST');
    { const meet = {}, home = {}, wk = {}; for (let d = S0; d < S0 + reg; d++) for (const [a, b] of R.gamesToday('globall', d)) { const k = [a, b].sort().join('|'); meet[k] = (meet[k] || 0) + 1; home[a] = (home[a] || 0) + 1; for (const n of [a, b]) { const w = `${n}:${CAL.weekOf(d - S0)}`; wk[w] = (wk[w] || 0) + 1; } }
      ok(Object.keys(meet).length === 120 && Object.values(meet).every((n) => n === 2) && Object.values(home).every((n) => n === 15) && Object.values(wk).every((n) => n === 1), 'GC-6 thirty matches a club, every other club twice (home and away), one a week'); }
    R.catchUp('globall', S0 + reg + 16);
    const tab = R.seasonTable('globall', 1), c = R.cupOf('globall');
    ok(tab.every((x) => x.w + x.d + x.l === 30 && x.pts === 3 * x.w + x.d) && tab.every((x, i) => i === 0 || x.pts < tab[i - 1].pts || (x.pts === tab[i - 1].pts && x.gf - x.ga <= tab[i - 1].gf - tab[i - 1].ga)) && tab.some((x) => x.d > 0), 'GC-7, GC-8 the table: three points a win, one a draw, then goal difference');
    ok(c && c.rounds.map((r) => r.ties.length).join() === '4,2,1' && c.rounds.every((r) => r.ties.every((x) => x.winner && [x.a, x.b].includes(x.winner))) && c.champion && c.leagues.every((l, k) => l.every((n) => leagueClubs(k).some((x) => x.name === n))), `GC-9 the cup: each league's top two, quarter-finals, semi-finals and a final, every tie won (${c?.champion})`);
    R.catchUp('globall', S0 + CAL.yearOf('globall') + 2); const A = R.annals('globall');
    ok(A.length === 1 && A[0].champion === tab[0].name && A[0].cup?.winner === c.champion && A[0].abroad.length === 3 && A[0].abroad.every((x) => x.champion), 'GC-9, GC-10 the season into the annals: each league\'s champion and the cup\'s winner; then the offseason and the next season');
    ok(CAL.phaseOf('globall', S0 + reg + 15).phase === 'off' && R.gamesToday('globall', S0 + reg + 15).length === 0, 'GC-10 the offseason after the cup: no matches');
    const run = R.newRun('hustler', 'standard', 7); run.day = S0 + 40; run.phase = 'floor'; R.enterFloor(run, 1); const ev = run.fs?.book?.events?.find((e) => e.sport === 'globall');
    ok(!ev || (ev.field[0].mk.draw && !ev.field[0].mk.draw.off && ev.field[0].mk.reg.off && Math.abs(ev.field[0].mk.win.real + ev.field[1].mk.win.real + ev.field[0].mk.draw.real - 1) < 1e-6), 'GC-8 a league match on the Book: home, draw or away, the three chances adding up');
  } finally { TUNING.globall.half = keepHalf; delete globalThis.localStorage; } }
if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
