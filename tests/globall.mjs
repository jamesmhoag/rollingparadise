// Globall on the Sports Book's TV (docs/GLOBALL.md): the pitch and the teams, the rules, the bets and the broadcast's
// order. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as G from '../js/sport/globall.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import { screen, TV_W, TV_H, SAFE_X, SAFE_Y } from '../js/ui/pix.js';
import { globallChannel, globallStudio, cutTo, RUN_IN, F as POSES, movement, SPEEDS, BOX_OUT, restartShape, flown, SPR, RUN_FRAMES, SPRINT_FRAMES, introLines } from '../js/ui/channels/globall.js';
import { rig, athlete, BUILDS } from '../js/ui/athlete.js';
import { momentsOf } from '../js/sport/highlights.js';
import { head3, HEADS3 } from '../js/ui/heads3d.js';
import { mix } from '../js/ui/pix.js';
import { BENCH, CLUBS, KIT_PATTERNS } from '../js/content/clubs.js';
import { ANIMALS } from '../js/content/packers.js';
import * as FLAG from '../js/ui/flag.js';
import { FLAG_PALM } from '../js/content/flagpalm.js';
import { SEASON0 } from '../js/content/season0.js';
import { statsOf } from '../js/sport/stats.js';
import { t } from '../js/text.js';
import { frameOf, sameFrame, tellsSomething } from './frames.mjs';
import { liveGame } from '../js/ui/channels/index.js';
import { memStore } from './fixtures.mjs';
import * as CAL from '../js/content/calendar.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
// the small seeds many checks below share, each played once (a match takes about a second to play since Stage 11's engine;
// matches are never changed by the checks, and no check here plays them under other rules)
const PLAYED = new Map(), sim = (seed, ...more) => (more.length ? G.simulate(seed, ...more) : PLAYED.get(seed) ?? PLAYED.set(seed, G.simulate(seed)).get(seed));
// (TS-12 short matches: the rules are the same in every minute of a match, so the checks play six-minute halves and
// three-minute periods of extra time, a tenth of a match's work; a match's length is its tuning, checked as such below)
const T = TUNING.globall, FULL = { half: T.half, extra: T.extra }; Object.assign(T, { half: 6, extra: 3 }); const keep = { ...T };
const withRules = (o, f) => { Object.assign(T, o); try { return f(); } finally { Object.assign(T, keep); } };
const named = (k) => !t(k).startsWith(k.split('.')[0] + '.');

// GL-0: Xoccer is Globall, with its bets on the board
ok(D.SPORTS.some((s) => s.id === 'globall' && s.name === 'Globall') && !D.SPORTS.some((s) => /xoccer/i.test(s.id + s.name)), 'GL-0 Xoccer is renamed Globall');
ok(R.tvGame('globall') && R.marketsOf('globall').join() === 'win,reg,by2,draw,spread' && ['reg', 'by2', 'draw'].every((m) => named(`floor.col.${m}`) && named(`run.market.${m}`)), 'GL-0 Globall plays on the TV, with its three bets named, and the spread (docs/BOOK.md BK-10)');

// GF-2, GR-12: from a side four targets, from the centre all six
ok(G.ANGLES.length === 5 && G.targetsFrom(0.3).length === 4 && G.targetsFrom(0.7).length === 4 && G.targetsFrom(0.5).length === 6, 'GR-12 four targets from left or right, six from the centre');
ok([0.05, 0.95].every((y) => G.targetsFrom(y).join() === 'farPost,farCorner'), 'GR-12 from far out wide, only the far post and the far corner');
ok(G.missChance(10, false, 0.05) > G.missChance(10, false, 0.5), 'GR-10 a tight angle misses more');
ok(G.SIDE_TARGETS.every((x) => /Post|Corner/.test(x)) && G.TARGETS.includes('high') && G.TARGETS.includes('legs'), 'GR-12 the side targets are the posts and corners');

// GP-1: everyone holds their position's range, moving up with the ball and back without it
for (let i = 0; i < 11; i++) {
  const [lo, hi] = G.RANGE[G.FORMATION[i]];
  for (let bx = 0; bx <= 100; bx += 10) for (const att of [true, false]) { const [x, y] = G.homeOf(i, bx, 0.5, att); ok(x >= lo && x <= hi && y > 0 && y < 1, `GP-1 player ${i} stays in range (ball at ${bx})`); }
  if (i) ok(G.homeOf(i, 80, 0.5, true)[0] >= G.homeOf(i, 20, 0.5, false)[0], `GP-1 player ${i} moves up with the ball`);
}
ok(G.FORMATION.join() === 'gk,df,df,df,df,mf,mf,mf,mf,fw,fw', 'GP-1 the plain shape is a 4-4-2: a goalkeeper, four defenders, four midfielders, two forwards');
// GP-6: formations: ten outfield players in three units, each side's drawn for the match from its seed
for (const id of G.FORMATIONS) { const L = G.lineup(id), n = id.split('-').map(Number);
  ok(L.roles.length === 11 && L.roles[0] === 'gk' && L.df.length === n[0] && L.mf.length === n[1] && L.fw.length === n[2] && n[0] + n[1] + n[2] === 10 && n.every((x) => x >= 2 && x <= 5), `GP-6 ${id}: a goalkeeper and ten in three units, at least two in each`);
  ok(L.home.every(([x, y], i) => x >= G.RANGE[L.roles[i]][0] && x <= G.RANGE[L.roles[i]][1] && y > 0 && y < 1) && new Set(L.home.map((h) => h.join())).size === 11, `GP-6 ${id}: everyone has a place of their own in their range`);
  for (let i = 0; i < 11; i++) for (let bx = 0; bx <= 100; bx += 20) { const [lo, hi] = G.RANGE[L.roles[i]], [x] = G.homeOf(i, bx, 0.3, bx > 50, L); ok(x >= lo && x <= hi, `GP-6 ${id}: player ${i} stays in range`); } }
ok(CLUBS.every((c) => G.FORMATIONS.includes(c.formation)) && new Set(CLUBS.map((c) => c.formation)).size === G.FORMATIONS.length, 'GP-6 every club has a formation of its own, and every formation a club');
ok(G.formationsOf([{ club: 2 }, { club: 7 }]).join() === `${CLUBS[2].formation},${CLUBS[7].formation}` && G.formationsOf([{ p: 0.5 }, { p: 0.5 }]) === null && G.simulate(9, [0, 0], ['5-2-3', '4-2-4']).formations.join() === '5-2-3,4-2-4', 'GP-6 a match between clubs is played in their formations');
{ const ms = Array.from({ length: 60 }, (_, k) => ({ formations: G.drawnFormations(500 + k * 11) })), seen = new Set(ms.flatMap((m) => m.formations)); // (the draw itself: simulate() takes it, checked just below)
  ok(G.simulate(511).formations.join() === G.drawnFormations(511).join(), 'GP-6 a match with no clubs named plays the formations drawn from its seed');
  ok(ms.every((m) => m.formations.length === 2 && m.formations.every((f) => G.FORMATIONS.includes(f))) && seen.size >= 5 && ms.some((m) => m.formations[0] !== m.formations[1]), `GP-6 with no clubs named, each side's formation is drawn from the seed (${[...seen].join(' ')})`);
  ok(G.simulate(733).formations.join() === G.simulate(733).formations.join(), 'GP-6 the same seed, the same formations'); }
// GP-7: nobody moves as one: within a line each player follows the ball by their own measure and reacts at their own moment
{ const L = G.lineups({ seed: 4242, formations: ['4-4-2', '4-4-2'] })[0], moved = L.df.map((i) => G.homeOf(i, 70, 0.5, true, L)[0] - G.homeOf(i, 30, 0.5, true, L)[0]);
  ok(new Set(moved.map((x) => x.toFixed(2))).size === moved.length && Math.max(...moved) - Math.min(...moved) > 0.5, `GP-7 a line's players move up by different amounts (${moved.map((x) => x.toFixed(1)).join(' ')})`);
  ok(new Set(L.trait.slice(1).map((tr) => tr.lag.toFixed(3))).size >= 9 && L.trait.slice(1).every((tr) => tr.lag >= 0 && tr.lag <= 0.6 && tr.roam > 0), 'GP-7 each player has their own reaction time and wander'); }

// GC-1, GC-2: the clubs
ok(CLUBS.length === 64 && CLUBS.filter((c) => c.league === 0).length === 16 && [1, 2, 3].every((k) => CLUBS.filter((c) => c.league === k).length === 16) && new Set(CLUBS.map((c) => c.name)).size === 64 && new Set(CLUBS.map((c) => c.code)).size === 64, 'GC-1, GC-5 sixty-four clubs in four leagues of sixteen, each its own name and code');
for (const c of CLUBS) {
  const xi = c.squad.slice(0, 11), bench = c.squad.slice(11), [nd, nm] = c.formation.split('-').map(Number), placeOf = (i) => (i === 0 ? 'GK' : i <= nd ? 'DF' : i <= nd + nm ? 'MF' : 'FW');
  ok(xi.length === 11 && c.squad.every((p) => p.name.length <= 10 && ANIMALS.includes(p.animal)) && new Set(c.squad.map((p) => p.num)).size === c.squad.length && new Set(c.squad.map((p) => p.name)).size === c.squad.length && xi.every((p, i) => p.pos === placeOf(i)), `GC-1 ${c.name}: a squad of eleven, numbered, each an animal, each in his place`);
  ok(bench.map((p) => p.pos).join() === BENCH.join(), `GL-1 ${c.name}: a bench of five (a goalkeeper, a defender, two midfielders, a forward)`);
  ok(new Set(c.squad.map((p) => p.animal)).size >= 4, `GC-2 ${c.name}'s squad mixes the animals`);
  ok(['light', 'dark'].includes(c.kit.shirt) && KIT_PATTERNS.includes(c.kit.pattern) && c.code.length === 3 && [c.w, c.l, c.gf, c.ga].every(Number.isInteger) && Math.abs(c.form) <= 2, `GC-1 ${c.name}: a kit, a code, a record and form`);
}

// Stage 11 (10 December): the faceoff table and its tastes (GR-1 … GR-14, GR-25, GR-26, GR-28 … GR-44) are the
// matchup engine's now (tests/globall-engine.mjs: GE-1 … GE-25). What still holds of the rules is checked here.
const sims = Array.from({ length: 12 }, (_, k) => G.simulate(1000 + k * 37));
const plays = sims.flatMap((m) => m.ev);
const roleOf = (m, team, who) => G.lineups(m)[team].roles[who];
// GR-27: offside is a free kick to the defence, and nobody is offside in his own half
{ const offs = plays.filter((e) => e.res === 'offside'); ok(offs.length > 0, 'GR-27 some passes are offside');
  ok(sims.every((m) => m.ev.every((e, i) => e.res !== 'offside' || ['free', 'whistle'].includes(m.ev[i + 1]?.act))), 'GR-27 an offside is a free kick to the defence');
  ok(!plays.some((e) => e.res === 'offside' && e.tx != null && e.tx <= 50), 'GR-27 nobody is offside in their own half'); }
ok(plays.filter((e) => e.act === 'shot' && e.s0).every((e) => e.s0.who !== 0), 'GP-3 the goalkeeper never shoots in play');
{ let k = sims.length; const more = [...sims]; while (k < 80 && !more.some((m) => m.ev.some((e) => e.act === 'punt' || e.act === 'roll'))) more.push(G.simulate(1000 + k++ * 37)); // (until a match has one)
  ok(more.every((m) => m.ev.filter((e) => e.act === 'roll').every((e) => e.res !== 'pass' || roleOf(m, e.s1.team, e.s1.who) === 'df')) && more.some((m) => m.ev.some((e) => e.act === 'punt' || e.act === 'roll')), 'GR-18 a caught ball is punted or rolled to a defender'); }
// GR-35: a player sent off takes no further part
{ let offClean = true, sentOff = 0;
  for (const m of sims) { const off = [new Set(), new Set()];
    for (const e of m.ev) { for (const st of [e.s0, e.s1]) if (st && (off[st.team].has(st.who) || off[1 - st.team].has(st.mk))) offClean = false; if (e.act === 'card' && e.card !== 'yellow') { off[e.team].add(e.by); sentOff++; } }
    if (m.off.some((o, t) => o.length !== off[t].size)) offClean = false; }
  ok(offClean, `GR-35 a player sent off takes no further part (${sentOff} sent off in ${sims.length} matches)`); }
// GR-39, GR-41: a foul is a free kick where it happened, a penalty in the box
{ const fouls = sims.flatMap((m) => m.ev.map((e, i) => [e, m.ev[i + 1]]).filter(([e]) => e.act === 'foul' || e.act === 'card'));
  ok(fouls.length > 0 && fouls.every(([, nx]) => !nx || ['free', 'fk', 'fkcross', 'penalty', 'whistle', 'pass', 'back', 'loose', 'out'].includes(nx.act)), `GR-39 every foul a restart (${(fouls.length / sims.length).toFixed(1)} a match)`);
  ok(plays.some((e) => e.act === 'penalty'), 'GR-41 a foul in the box is a penalty'); }
// GR-43: every restart has its taker and its time to set up; the goal kick is the goalkeeper's
{ const Rk = ['goalkick', 'throwin', 'corner', 'fk', 'fkcross', 'penalty', 'hold'];
  ok(plays.filter((e) => Rk.includes(e.act)).every((e) => e.set > 0 && e.c1 - e.c0 >= e.set - 1e-6) && plays.filter((e) => e.act === 'goalkick').every((e) => e.s0.who === 0), 'GR-43 every restart is set up first; a goal kick is the goalkeeper\'s'); }

// GR-19: kick-offs, alternating each half, to the side scored on after a goal
for (const m of sims.slice(0, 40)) {
  const ko = m.ev.filter((e) => e.act === 'kickoff'), first = ko.filter((e, i) => i === 0 || m.ev[m.ev.indexOf(e) - 1].act === 'whistle');
  ok(first.every((e) => e.s0.team === (e.ph % 2 === 0 ? m.first : 1 - m.first)), 'GR-19 the halves alternate who kicks off');
  m.ev.forEach((e, i) => { if (e.act === 'shot' && e.res === 'goal') { const next = m.ev.slice(i + 1).find((x) => x.act === 'kickoff' || x.act === 'whistle'); if (next?.act === 'kickoff') ok(next.s0.team === 1 - e.team, 'GR-19 after a goal the side scored on kicks off'); } });
}
// GR-20, GR-21, GR-22: halves with stoppage, extra time when level, then penalties
for (const m of sims) {
  ok(m.stop.every((n) => Number.isInteger(n) && n >= T.stopMin && n <= T.stopMax), 'GR-20 stoppage time in whole minutes');
  const ends = m.ev.filter((e) => e.act === 'whistle');
  ok(ends.every((e) => e.c0 >= G.phaseLen(e.ph) + m.stop[e.ph] * 60), 'GR-20 a half runs its time and its stoppage');
  ok((m.reg[0] !== m.reg[1]) === (ends.length === 2), 'GR-21 extra time only when level at full time');
  ok(!m.pens === (m.score[0] !== m.score[1]) && (m.end === 'pens') === !!m.pens, 'GR-22 penalties only when still level');
}
ok(Math.abs(G.phaseLen(2) - G.phaseLen(0) / 2) < 1e-9 && FULL.extra * 2 === FULL.half, 'GR-21 a period of extra time is half a half');
// GR-22, GR-23, GR-24: the shootout (a match of the seeds' line that went to one)
let SHOOTOUT = null;
{ let pens = null; for (let k = 1; k < 80 && !pens; k++) { const m = G.simulate(4000 + k * 13); if (m.end === 'pens') pens = m; } SHOOTOUT = pens;
  ok(pens && pens.kicks, 'GR-22 a match level after extra time goes to penalties');
  const k = pens.kicks, n = [k[0].length, k[1].length], g = pens.pens;
  ok(n.every((x) => x >= 3) && g[0] !== g[1] && (n[0] <= 5 && n[1] <= 5 ? true : n[0] === n[1]), 'GR-22 five each, then one each until one leads');
  const kicks = pens.ev.filter((e) => e.act === 'pen');
  { const Lk = G.lineups(pens)[kicks[0].team], order = G.penOrder(Lk), mine = kicks.filter((e) => e.team === kicks[0].team).map((e) => e.who);
    ok(mine.every((w, n) => w === order[n % 11]) && Lk.roles[order[0]] === 'fw', 'GR-24 the forwards first'); }
  ok(G.PEN_ORDER[10] === 0 && G.PEN_ORDER.slice(6, 10).every((i) => G.FORMATION[i] === 'df'), 'GR-24 the defenders, then the goalkeeper eleventh');
  ok(pens.winner === (g[0] > g[1] ? 0 : 1), 'GR-22 the shootout decides it'); }
// GR-23 (on the engine: the pen matchup): every penalty ends as a goal, a save or a miss, and both a goal and a save
// happen. How often each happens is the tuning's, printed by npm run report:globall, not held to a band here.
{ const all = plays.concat(SHOOTOUT?.ev ?? []).filter((e) => e.act === 'penalty' || e.act === 'pen');
  ok(all.length > 0 && all.every((e) => ['goal', 'saved', 'miss'].includes(e.res)) && all.some((e) => e.res === 'goal') && all.some((e) => e.res !== 'goal'), `GR-23 penalties end in a goal, a save or a miss (${[...new Set(all.map((e) => e.res))].join(', ')} in ${all.length})`); }

// GS-1: the same seed plays the same match
ok(JSON.stringify(G.simulate(777)) === JSON.stringify(G.simulate(777)), 'GS-1 the same seed plays the same match');
// GS-7 how matches score (goals a match, how many level at full time) is the tuning's: npm run report:globall prints it
// (docs/VARIETY.md: averages are reported, not held to a band)
// GS-2, GS-3: the ladder; the bet drawn from its odds and the match played to agree
{ const run = R.newRun('hustler', 'standard', 31); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 1e7;
  const ev = R.bookEvent(run, 'globall'); run.fs.book.events.push(ev);
  ok(ev.field.length === 2 && ev.field[0].name !== ev.field[1].name && ev.field.every((x) => CLUBS[x.club]?.name === x.name), 'GC-3 two different clubs');
  for (const x of ev.field) {
    ok(!x.mk.win.off, 'GS-3 the plain win always stands');
    const on = ['win', 'reg', 'by2'].filter((m) => !x.mk[m].off).map((m) => x.mk[m].pay);
    ok(on.every((p, i) => i === 0 || p >= on[i - 1]), 'GS-2 each bet up the ladder pays more');
    ok(['reg', 'by2'].every((m) => x.mk[m].off || x.mk[m].pay > 1), 'GS-3 nothing up the ladder at even money or less');
  }
  ok(R.placeBet(run, ev.key, 0, run.fs.book.min, 'win') && ev.match && ev.match.kind === 'globall' && !ev.match.ev, 'GS-3 a bet scripts the match (kept without its plays)');
  ok(G.replay(ev.match).winner === ev.match.winner, 'GS-1 the kept match plays again from its seed');
  // GP-6: each club plays its own formation, kept with the match; the club's form (a number) is kept beside it, not over it
  ok(ev.match.formations.join() === ev.field.map((x) => CLUBS[x.club].formation).join() && ev.match.forms.every((f) => typeof f === 'number'), `GP-6 the match is played in the two clubs' formations (${ev.match.formations.join(' v ')})`);
  { const live = liveGame(ev, { name: 'Globall' }), scr2 = screen(TV_W, TV_H); let threw = null; try { for (const k of [0, 0.25, 0.5, 0.75, 0.999]) live.draw(scr2, live.total * k); } /* (crash-only: its start, along it and its end) */ catch (x) { threw = x.message; }
    ok(!threw, `GP-6 the Book's own match draws start to finish in its clubs' formations${threw ? ` (${threw})` : ''}`); }
  ok(ev.match.records.every((r, i) => r.join() === R.clubRecord(ev.field[i].name).join()), 'GC-3 the records as they stood when the bet went on');
  const before = run.purse, ticket = R.finishAndCheck(run, ev.key);
  ok(ticket && ev.done && ev.winner === ev.match.winner && run.purse === before + ticket.pay && R.finishAndCheck(run, ev.key) === null, 'TV-10 watched to the end and checked it settles once, with the TV\'s winner'); }
// (GS-3's sampling against the old game's strengths is gone: the match is played at even, as its players make it, GE-1)
// GS-4, BW-2, BW-6: the odds lean to this season's form and record; at a new season's start, before a game is played,
// to the record from before it; after a league day or two, the club with the better form this season is priced above
// the one with the worse
{ const mem = new Map(), was = globalThis.localStorage; globalThis.localStorage = memStore(mem);
  const hot = CLUBS.find((c) => c.form === 2), cold = CLUBS.find((c) => c.form === -2);
  ok(R.globallPrice(hot.name, cold.name) > R.globallPrice(cold.name, hot.name), 'GS-4 BW-6 a new season, nothing played yet: the price leans on the record and form from before it');
  // (two clubs level before it; this season one wins twice, the other loses twice: the results put in, no matches played)
  const [a, b] = CLUBS.filter((c) => c.form === 0).slice(0, 2).map((c) => c.name), even = R.globallPrice(a, b) - R.globallPrice(b, a);
  R.clubResult([a, 'x1'], [2, 0], 0); R.clubResult([a, 'x2'], [1, 0], 0); R.clubResult([b, 'x3'], [0, 1], 1); R.clubResult([b, 'x4'], [0, 2], 1);
  const up = R.clubStats(a), down = R.clubStats(b);
  ok(up.form > down.form && R.globallPrice(a, b) - R.globallPrice(b, a) > even, `GS-4 the odds lean to the club in form this season (${a} ${up.form} against ${b} ${down.form})`);
  globalThis.localStorage = was; }
ok(T.trueOdds === 1 && R.globallChance(0.7) === 0.7, 'GS-4 by default a side wins as often as priced (docs/BOOK.md BK-1)');
// GC-3, GC-4: a settled match counts for both clubs, and the league plays too
{ const mem = new Map(), inSeason = 1 + CAL.phaseOf('globall', 1).next; globalThis.localStorage = memStore(mem, { firstDay: inSeason }); // (a day of Globall's season: its league plays)
  const run = R.newRun('hustler', 'standard', 52); run.phase = 'floor'; R.enterFloor(run, 2); run.purse = 1e7;
  const ev = R.bookEvent(run, 'globall'); run.fs.book.events.push(ev);
  const before = ev.field.map((x) => R.clubStats(x.name)); R.placeBet(run, ev.key, 1, run.fs.book.min); R.settleWatched(run, ev.key);
  const after = ev.field.map((x) => R.clubStats(x.name)), w = ev.winner;
  ok(after[w].w === before[w].w + 1 && after[1 - w].l === before[1 - w].l + 1, 'GC-3 the winner gains a win, the loser a loss');
  ok(after[0].gf - before[0].gf === ev.match.score[0] && after[1].gf - before[1].gf === ev.match.score[1], 'GC-3 the goals count');
  // (GC-4 since the season's calendar (SL-1) the league plays by the day's games: the early ones as the day begins, the
  // rest on the Book's slates, played when a floor is left if nobody bet them)
  // (the day the floor was on: its games nobody bet on, played as the floor is left, closeSlate; the Book's own games are other checks')
  { const day = run.day ?? 0, sl = R.dayGames(day).filter((g) => !g.early && g.sport === 'globall'), names = sl.flatMap((g) => g.pair), b4 = names.map((n) => R.clubStats(n));
    R.closeSlate({ fs: { day, book: { events: [] } } }); const af = names.map((n) => R.clubStats(n));
    ok(sl.length > 0 && names.every((n, i) => af[i].w + af[i].l + af[i].d === b4[i].w + b4[i].l + b4[i].d + 1), 'GC-4 the rest of the league played too: the slate\'s games nobody bet on, as the floor is left'); }
  delete globalThis.localStorage; }

// GB: the broadcast's order
{ const m = G.script(16, [{ p: 0.5 }, { p: 0.5 }]), bc = G.broadcast(m), kinds = bc.beats.map((b) => b.kind);
  const pre = kinds.slice(1, kinds.indexOf('kickoff') + 1), L = G.lineups(m), order = (t) => ['formation', ...G.introOrder(L[t]).map(() => 'player')];
  ok(kinds[0] === 'ad' && pre.join() === ['pre', 'tunnel', 'lineup', 'anthem', 'anthem', ...order(1), ...order(0), 'walk', 'kickoff'].join(), 'GB-10, GB-38, GB-39 commercials, the clubs introduced, out of the tunnel, out to a line, the anthems, each side introduced, out to their places, the kick-off');
  const an = bc.beats.filter((b) => b.kind === 'anthem'), intro = bc.beats.filter((b) => b.scene === 'intro');
  ok(an.map((b) => b.team).join() === '1,0' && intro[0].team === 1 && intro.at(-1).team === 0, 'GB-38, GB-39 the visitors first: their anthem, then their introductions');
  ok([0, 1].every((t) => { const ps = intro.filter((b) => b.team === t && b.kind === 'player').map((b) => L[t].roles[b.who]); return ps.join() === [...ps].sort((a, z) => ['fw', 'mf', 'df', 'gk'].indexOf(a) - ['fw', 'mf', 'df', 'gk'].indexOf(z)).join() && ps.length === 11 && ps.at(-1) === 'gk'; }), 'GB-39 each side\'s eleven one by one, forwards back to the goalkeeper');
  ok(bc.beats.filter((b) => b.kind === 'kickoff').every((b) => b.scene === 'kickoff'), 'GB-5 every kick-off in its own closer view');
  const ads = bc.beats.filter((b) => b.kind === 'ad'), all = ads.flatMap((b) => b.ads);
  ok(ads.every((b) => b.ads.length === 3) && new Set(all).size === all.length, 'GB-14 three ads a break, none repeated');
  const want = 2 + (m.end !== 'reg' ? 1 : 0) + (m.pens ? 1 : 0); ok(ads.length === want, `GB-14 a break before, at half time, before extra time and before penalties (${ads.length} of ${want})`);
  bc.beats.forEach((b, i) => { if (b.kind !== 'shot') return; const next = bc.beats[i + 1];
    const after = bc.beats.slice(i + 1, i + 9).filter((x) => x.kind !== 'slowmo'), cel = after[1]; // (the slowed replay: GB-36)
    if (b.e.res === 'goal') {
      ok(next.kind === 'goalreact' && next.scene === 'pitch' && !next.replay && next.net && next.cheer === b.e.team && Math.abs(next.dur - G.REACT_SECS) < 1e-6, 'GB-21 a goal: the reaction first, still on the stadium camera');
      ok(cel.kind === 'celebrate' && cel.scene === 'close' && !cel.replay && G.CELEBRATIONS.includes(cel.close), 'GB-3 a goal: then the cut in to the scorers celebrating, live');
      ok(after[2].kind === 'strike' && after[2].close === 'strike' && after[2].replay && ['shot', 'header', 'tap', 'traffic', 'dive', 'volley', 'redirect', 'bicycle'].includes(after[2].how) && after[2].how === G.strikeOf(b.e, 100 - b.e.s0.x, after[2].fed) && after[2].who === b.e.who, 'GB-22 a goal: then the strike again, close up, marked Replay');
      ok(after[3].kind === 'netcam' && after[3].scene === 'net' && after[3].replay && after[3].side === b.side, 'GB-19 a goal: the replay cuts to the view from behind the net');
      ok(Math.abs(after[2].dur - G.strikeSecs(100 - b.e.s0.x)) < 1e-6, 'GB-22 the nearer the goal it was struck, the sooner the replay cuts to the net');
      ok(after.some((x) => x.close === 'gutted' && x.team === 1 - b.e.team) && after.some((x) => x.kind === 'walkback' && x.scene === 'pitch') && !after.some((x) => x.scene === 'desk' && x.t < b.t + 60), 'GB-3, GB-12, A-3 a goal: the side scored on, then live as they walk back for the kickoff, never the studio desk mid-match');
    }
    if (b.e.res === 'miss') ok(next.kind === 'netcam' && next.replay && typeof next.bonk === 'boolean' && cel.scene === 'close' && cel.team === b.e.team, 'GB-19, GB-3 a miss: again from behind the net, then the shooter\'s frustration');
  });
  ok(bc.beats.filter((b) => b.kind === 'punt').every((b) => b.scene === 'close'), 'GB-4 a punt is a close-up');
  // GB-19: which post a shot goes for follows the angle it is struck from
  ok(G.postSide('highPost', 0.3, 1) === 0 && G.postSide('lowPost', 0.7, 0) === 1 && G.postSide('lowCorner', 0.3, 0) === 1 && G.postSide('highCorner', 0.7, 1) === 0, 'GB-19 from an angle: a post shot at the near post, a corner shot at the far corner');
  ok(G.postSide('farPost', 0.05, 0) === 1 && G.postSide('farCorner', 0.95, 1) === 0 && [0, 1].every((f) => G.postSide('highPost', 0.5, f) === f && G.postSide('legs', 0.3, f) === f), 'GB-19 from far out wide the far side; from the centre either post');
  ok(G.strikeSecs(3) < G.strikeSecs(20) && G.strikeOf({ header: true }, 4) === 'header' && G.strikeOf({}, 5) === 'tap' && G.strikeOf({ open: true }, 14) === 'tap' && G.strikeOf({}, 18) === 'shot', 'GB-22 a header, a tap-in from close in or into an open goal, or a shot');
  if (m.pens) ok(bc.beats.filter((b) => b.kind === 'pen').length === m.ev.filter((e) => e.act === 'pen').length && bc.beats.filter((b) => b.kind === 'pen').every((b) => b.scene === 'pens'), 'GB-6 every penalty in the shootout view');
  ok(kinds.at(-2) === 'final' && kinds.at(-1) === 'stats' && bc.beats.at(-1).title && bc.finale === bc.beats.at(-2).t, 'GB-15 the end: the winners, then the announcers with the result and the match\'s numbers');
  ok(bc.cast.desk.every((a) => ANIMALS.includes(a)) && ANIMALS.includes(bc.cast.ref), 'GB-12 the referee and announcers are animals');
  // GB-16, GB-17: the calls under the bar all have words
  for (const b of bc.beats) if (b.call) ok(named(b.call.key), `GB-17 the call ${b.call.key} has words`);
  // the channel draws every beat (TV-6's six tones are a Lab check: looked at, not read off pixels, docs/TESTING.md TS-11)
  const ch = globallChannel(bc, { clubs: [0, 1], records: [[1, 2], [3, 4]], forms: [0, 1] }), scr = screen(TV_W, TV_H);
  let threw = null; const one = new Set(); for (const b of bc.beats) { const k = `${b.kind}:${b.scene}:${b.close ?? ''}`; if (one.has(k)) continue; one.add(k); try { ch.draw(scr, b.t + b.dur / 2); } catch (e) { threw ||= `${b.kind}: ${e.message}`; } } // (crash-only: one beat of each kind)
  ok(!threw, `GB every kind of beat of a match draws${threw ? ` (${threw})` : ''}`); }
// GB-29 … GB-34: restarts set up, the corner from behind the taker, the ball, the numbers, the breaks, home and away
{ const m = sim(4), bc = G.broadcast(m), B = bc.beats, L = G.lineups(m);
  const setups = B.filter((b) => b.kind === 'setup'), kinds = new Set(setups.map((b) => b.set)); for (const sd of [5, 6, 7]) if (!kinds.has('hold')) for (const b of G.broadcast(sim(sd)).beats) if (b.kind === 'setup') kinds.add(b.set); // (a goalkeeper's catch held is rarer: from the next matches)
  ok(['goalkick', 'throw', 'free', 'corner', 'hold'].every((k) => kinds.has(k)) && setups.every((b, i) => b.dur > 0.3 && (b.call || /Replay$/.test(B[B.indexOf(b) - 1]?.kind))), `GB-29 every restart is set up on the stadium camera first (${[...kinds].join(' ')})`);
  ok(B.every((b, i) => b.kind !== 'setup' || /Replay$/.test(B[i + 1]?.kind) || b.set === 'hold' || b.e.act === 'fk' || b.set === 'pen' || b.set === 'corner' || (B[i + 1].kind === 'restart' ? B[i + 2] : B[i + 1]).from === b.set), 'GR-29 the kick starts from the restart\'s shape (after its close-up, BC-31)');
  // the shapes: who stands where for each kind of restart, by side, in the taker's frame
  const inBox = (team, ph, p, att) => { const R = G.attacksRight(team, ph), x = R ? p[0] : 100 - p[0], y = R ? p[1] : 1 - p[1], fx = att ? x : 100 - x; return fx > 83.5 && y > 0.205 && y < 0.795; };
  for (const ph of [0, 1]) for (const team of [0, 1]) {
    const R = G.attacksRight(team, ph), at = (x, y) => (R ? [x, y] : [100 - x, 1 - y]), D = 1 - team, of = (sh, side, i) => sh[side * 11 + i];
    const gk = restartShape('goalkick', at(5.5, 0.5), team, 0, ph, L);
    ok([...Array(11).keys()].every((i) => !inBox(team, ph, of(gk, D, i), false) || i === 0) && L[team].df.every((i) => { const p = of(gk, team, i), x = R ? p[0] : 100 - p[0]; return x >= 18.9; }), `GB-29 a goal kick: the box cleared, the defenders out wide of it (${ph}, ${team})`);
    const pen = restartShape('pen', at(89, 0.5), team, 9, ph, L), spot = at(89, 0.5), far = (p) => Math.hypot(p[0] - spot[0], (p[1] - spot[1]) * 60);
    ok(pen.every((p, n) => (n === team * 11 + 9 || n === D * 11) || (!inBox(team, ph, p, true) && far(p) >= 9)), `GB-29 a penalty: the kicker and the goalkeeper, everyone else out of the box (${ph}, ${team})`);
    const fk = restartShape('wall', at(76, 0.45), team, 6, ph, L, 4), ball = at(76, 0.45), dist = (p) => Math.hypot(p[0] - ball[0], (p[1] - ball[1]) * 60);
    ok(fk.wall.length === 4 && fk.wall.every((n) => Math.abs(dist(fk[n]) - 9.2) < 2.6 && n >= D * 11 && n < D * 11 + 11) && [...Array(10).keys()].every((j) => dist(of(fk, D, j + 1)) >= 9 - 1e-6), `GB-29 a free kick near the box: a wall of four ten yards off, nobody nearer (${ph}, ${team})`);
    const co = restartShape('corner', at(99, 0.02), team, 10, ph, L);
    ok([...Array(11).keys()].filter((i) => inBox(team, ph, of(co, team, i), true)).length >= 4, `GB-29 a corner: the box filled (${ph}, ${team})`);
  }
  // GB-30: a corner from behind the taker, then back to the stadium camera with the ball on its way from the flag
  const ck = B.map((b, i) => [b, B[i + 1]]).filter(([b]) => b.kind === 'cornerkick');
  ok(ck.length > 0 && ck.every(([b, nx]) => b.scene === 'close' && b.close === 'corner' && nx.kind === 'corner' && nx.from === 'corner' && nx.scene === 'pitch' && Math.abs(nx.t - b.t - b.dur) < 1e-6), 'GB-30 a corner: close up from behind the taker, then the stadium camera as the ball goes in');
  // GB-31: the ball along the grass slows as it goes; in the air it keeps its pace, rising and falling
  const g = [0, 0.25, 0.5, 0.75, 1].map((u) => flown([0, 0.5, 40, 0.5, 0], u)[0]), a = [0, 0.25, 0.5, 0.75, 1].map((u) => flown([0, 0.5, 40, 0.5, 8], u));
  ok(g[1] - g[0] > g[2] - g[1] && g[2] - g[1] > g[3] - g[2] && g[3] - g[2] > g[4] - g[3] && g[4] === 40, 'GB-31 along the grass the ball slows as it goes, and gets there');
  ok(Math.abs(a[1][0] - 10) < 1e-9 && Math.abs(a[2][0] - 20) < 1e-9 && a[2][2] === 8 && a[1][2] === a[3][2] && a[4][2] === 0, 'GB-31 in the air it keeps its pace across the ground, and only rises and falls');
  ok(!!SPR.trap, 'GB-31 a man stopped on the ball has his foot on it');
  // GB-32: the numbers, with the announcers: at half time, before extra time and penalties, and at the end
  const st = B.filter((b) => b.kind === 'stats'), at = (k) => B.findIndex((b) => b.kind === k);
  ok(st.length >= 2 && st[0].title === 'ht' && B[B.indexOf(st[0]) - 1].kind === 'whistle' && st.at(-1) === B.at(-1) && B.at(-2).kind === 'final', 'GB-32 the numbers at half time and at the end, after the winners celebrate');
  const ft = st.at(-1).stats; ok(ft[0].goals === m.score[0] && ft[1].goals === m.score[1] && ft[0].poss + ft[1].poss === 100 && ft.every((x) => x.shots >= x.onTarget && x.passes >= x.passesMade && x.onTarget >= x.goals), 'GB-32 the numbers add up: goals, shots, on target, passes, possession');
  { const et = SHOOTOUT, eb = G.broadcast(et).beats, titles = eb.filter((b) => b.kind === 'stats').map((b) => b.title);
    ok(titles.join() === 'ht,reg,aet,pens', `GB-32 numbers at half time, before extra time, before the penalties, at the end (${titles.join()})`);
    // GB-33: back from each break, the match's goals so far (or its chances), then the score
    const backs = eb.map((b, i) => [b, i]).filter(([b], n, all) => b.kind === 'ad' && n > 0).map(([, i]) => i);
    ok(backs.length === 3 && backs.every((i) => { let j = i + 1; while (eb[j].kind === 'recap') j++; return eb[j].kind === 'update' && (j > i + 1) === (G.recapOf(eb.slice(0, i)).length > 0) && eb[j + 1].scene !== 'ad'; }), 'GB-33 back from each break: this match\'s chances so far again (when it has had any), then the score');
    ok(eb.filter((b) => b.kind === 'recap').every((b) => b.from < b.t && eb.some((x) => (x.kind === 'shot' || x.kind === 'spot') && x.t >= b.from && x.t < b.from + b.dur)), 'GB-33 the recap is of this match\'s own chances'); }
  { const gm = sim(5), gb = G.broadcast(gm).beats, half = gb.findIndex((b) => b.kind === 'update'), before = gb.slice(0, half).filter((b) => b.kind === 'shot' && b.e.res === 'goal' || b.kind === 'spotRes' && b.e.res === 'goal').length, shown = gb.slice(0, half).filter((b) => b.kind === 'recap').length;
    ok(before === 0 || shown === Math.min(G.RECAP_MAX, before), `GB-33 the goals so far are all shown again (${shown} of ${before})`); }
  // GB-34: home and away: the first club's crowd cheers its side's steals and chances, jeers the visitors'
  const steals = B.filter((b) => b.e?.act === 'face' && ['tackled', 'poked'].includes(b.e.res) && b.scene === 'pitch');
  ok(steals.length > 0 && steals.every((b) => b.cheer === 1 - b.e.s0.team), 'GB-34 the crowd is up for a steal (the home end cheering, or jeering the visitors\')');
  // (GB-16, the match display top left and LIVE top right, is a Lab check: where things sit in the picture is looked at)
  ok(['0', '1', '2', '3'].every((p) => named(`tv.gl.period.${p}`)), 'GB-16 each period has its name by the clock'); }
// GB-24, GB-27, GB-28, TV-24 (GB-18): the stadium camera draws the sim's tracks, so the checks read the tracks (the
// data), and the drawing at a few moments of a few plays of each kind against them (TS-12: no match drawn frame by frame)
{ let seed = 1, m = null; for (; seed < 400; seed++) { m = sim(seed); if (m.off.some((o) => o.length)) break; }
  const bc = G.broadcast(m), B = bc.beats, mo = movement(bc), W = 60;
  const un = (Q) => (ArrayBuffer.isView(Q) ? Array.from({ length: 22 }, (_, k) => [Q[2 * k] / 300, Q[2 * k + 1] / 30000]) : [...Q[0], ...Q[1]]);
  const seqOf = (e) => [[e.c0, e.pos0], ...(e.trk || []), [e.c1, e.pos]];
  const simAt = (e, c) => { const seq = seqOf(e), at = Math.min(e.c1, Math.max(e.c0, c)); let k = 1; while (k < seq.length - 1 && seq[k][0] < at) k++; const [t0, P0] = seq[k - 1], [t1, P1] = seq[k], u = t1 > t0 ? Math.min(1, Math.max(0, (at - t0) / (t1 - t0))) : 1, a = un(P0), z = un(P1); return a.map((q, j) => [q[0] + (z[j][0] - q[0]) * u, q[1] + (z[j][1] - q[1]) * u]); };
  // GB-24 nobody runs faster than a flat-out sprint: between any two steps of any play's track, a slide tackle included
  let steps = 0, fast = 0, top = 0;
  for (const e of m.ev) { if (!e.pos || !e.pos0) continue; const seq = seqOf(e);
    for (let k = 1; k < seq.length; k++) { const dt = seq[k][0] - seq[k - 1][0]; if (dt < 0.05) continue; const a = un(seq[k - 1][1]), z = un(seq[k][1]);
      for (let j = 0; j < 22; j++) { steps++; const v = Math.hypot(z[j][0] - a[j][0], (z[j][1] - a[j][1]) * W) / dt; top = Math.max(top, v); if (v > SPEEDS.sprint * 1.05) fast++; } } }
  ok(steps > 1000 && fast === 0, `GB-24 nobody runs faster than a flat-out sprint, a slide tackle included (${fast} of ${steps} steps over it; ${top.toFixed(1)} m/s at the most)`);
  // TV-24 every play on the pitch is on the screen as long as it took in the match
  const onPitch = B.filter((b) => b.scene === 'pitch' && b.e && b.clock && b.clock[1] > b.clock[0]);
  ok(onPitch.length > 50 && onPitch.every((b) => Math.abs(b.dur - (b.clock[1] - b.clock[0])) < 1e-6), `TV-24 GB-18 every play on the pitch is on the screen as long as it took in the match (${onPitch.length} plays)`);
  // TV-24 drawn where the sim had him: the first three plays of every kind, at their start, middle and end; the ball
  // carried on from one play to the next, and never faster than a struck ball between two frames
  const pick = [], perKind = new Map(); B.forEach((b, i) => { if (b.scene !== 'pitch' || !b.e?.pos || !b.e.pos0 || !b.clock || !(b.clock[1] > b.clock[0])) return; const n = perKind.get(b.kind) ?? 0; if (n < 3) { perKind.set(b.kind, n + 1); pick.push(i); } });
  let worst = 0, ballJumps = 0, ballFast = 0, frames = 0;
  for (const i of pick) { const b = B[i];
    for (const k of [0, 0.5, 1]) { const f = mo.at(i, k, b.t + k * b.dur), S = simAt(b.e, b.clock[0] + k * (b.clock[1] - b.clock[0])); for (const p of f.ps) { const q = S[p.team * 11 + p.i]; worst = Math.max(worst, Math.hypot(p.x - q[0], (p.y - q[1]) * W)); } }
    const pb = B[i - 1]; if (pb?.scene === 'pitch' && pb.ball && b.ball && Math.abs(pb.t + pb.dur - b.t) < 1e-6) { const a = mo.at(i - 1, 1, b.t).ball, z = mo.at(i, 0, b.t).ball; if (Math.hypot(a[0] - z[0], (a[1] - z[1]) * W) > 1) ballJumps++; }
    if (b.ball) { const N = Math.max(1, Math.ceil(b.dur * SPEEDS.fps)); let q = mo.at(i, 0, b.t).ball; for (let f = 1; f <= N; f++) { const z = mo.at(i, f / N, b.t + (f / N) * b.dur).ball; frames++; if (Math.hypot(z[0] - q[0], (z[1] - q[1]) * W) / (b.dur / N) > 45) ballFast++; q = z; } } }
  ok(worst < 0.5, `TV-24 everyone is drawn where the sim had him (${pick.length} plays of ${perKind.size} kinds: ${worst.toFixed(2)} m at the most)`);
  ok(ballJumps === 0 && ballFast === 0 && frames > 100, `TV-24 the ball never jumps from one play to the next (${ballJumps}) nor goes faster than a struck ball (${ballFast} of ${frames} frames over 45 m/s)`);
  // GB-27 a slide tackle (the sim's lunge): one line, slowing, from where he went in to past where the ball was; the
  // slide drawn while the sim has him in it, and only then
  const lunges = m.ev.filter((e) => e.lunge && e.pos && e.s0?.mk >= 0); let turned = 0, short = 0, quick = 0, drawnOff = 0;
  for (const e of lunges) { const [l0, T, bx, by, n] = e.lunge, at = (c) => simAt(e, c)[n], ball = [bx, by]; // (where the ball was as he went in: the sim says)
    const a = at(l0), z = at(l0 + T), dx = z[0] - a[0], dy = (z[1] - a[1]) * W, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; let prev = a, v0 = Infinity;
    for (let q = 1; q <= 6; q++) { const p = at(l0 + (T * q) / 6), d = (p[0] - prev[0]) * ux + (p[1] - prev[1]) * W * uy; if (d < -0.05) turned++; const v = d / (T / 6); if (v > v0 + 0.5) quick++; v0 = v; prev = p; }
    if ((z[0] - ball[0]) * ux + (z[1] - ball[1]) * W * uy < -0.5) short++; }
  for (const i of B.map((b, i) => i).filter((i) => B[i].scene === 'pitch' && B[i].e?.lunge && B[i].clock).slice(0, 5)) { const b = B[i], [l0, T] = b.e.lunge;
    for (let k = 0; k <= 1; k += 0.1) { const c = b.clock[0] + k * (b.clock[1] - b.clock[0]), f = mo.at(i, k, b.t + k * b.dur), tk = f.ps.find((p) => p.team * 11 + p.i === b.e.lunge[4]); if (tk?.key === 'slide' && (c < l0 - 0.1 || c > l0 + T + 0.55)) drawnOff++; } }
  ok(lunges.length > 0 && !turned && !short && !quick && !drawnOff, `GB-27 a slide tackle goes one way, slowing, on past where the ball was, drawn only while he is in it (${lunges.length}: ${turned} turned, ${short} short, ${quick} speeding up, ${drawnOff} drawn out of it)`);
  // GB-28 a player sent off is gone from the pitch: in the plays after his card
  const sentAt = B.findIndex((b) => b.e?.act === 'card' && b.e.card !== 'yellow'), sent = sentAt >= 0 ? B[sentAt].e : null;
  const after = B.map((b, i) => i).filter((i) => i > sentAt && B[i].scene === 'pitch' && B[i].ball && B[i].e).slice(0, 8);
  ok(sent && after.length && after.every((i) => !mo.at(i, 0.5, B[i].t + B[i].dur / 2).ps.some((p) => p.team === sent.team && p.i === sent.by)), 'GB-28 a player sent off is gone from the pitch'); }
// (GB-25 where marks land, and GB-26 the ball ahead of a dribbler and shielded from his marker, are how the play looks:
// Lab checks, docs/TESTING.md; how often a mark lands ahead, beside or behind is the sim's, npm run report:globall)
// GB-18: how long a match runs on screen is what the show comes to, not a requirement (docs/SPORTS-TV.md): not checked
// GB-9: before a bet, the studio show: goals from around the league, the desk, commercials
// every close-up, celebration and view draws right through, start to end (a pose a celebration reaches only in its last
// second stopped the set there: the arms-back sprint's turn to the stand), over enough matches to see every kind
{ const scr = screen(TV_W, TV_H), seen = new Set(); let threw = null;
  // (crash-only: each kind of close-up drawn at its first frame, its middle and its last, until every kind has been seen)
  const want = ['naruto', 'gutted', 'strike', 'punt', 'net', 'kickoff', 'final', 'stats'], drawn = new Set();
  for (let seed = 1; seed <= 14 && !threw && !want.every((k) => seen.has(k)); seed++) { const bc = G.broadcast(sim(seed * 131)), kindOf = (b) => b.close || b.scene;
    if (!bc.beats.some((b) => b.scene !== 'pitch' && b.scene !== 'ad' && !drawn.has(`${kindOf(b)}:${b.kind}`))) continue; // (nothing new in it: not drawn)
    const ch = globallChannel(bc, { clubs: [seed % CLUBS.length, (seed + 1) % CLUBS.length] });
    for (const b of bc.beats) { if (b.scene === 'pitch' || b.scene === 'ad') continue; const kind = b.close || b.scene; seen.add(kind); if (drawn.has(`${kind}:${b.kind}`)) continue; drawn.add(`${kind}:${b.kind}`);
      for (const s of [b.t, b.t + b.dur / 2, b.t + b.dur - 1 / 24]) { if (threw) break; try { ch.draw(scr, s); } catch (e) { threw = `${b.close || b.scene} at ${(s - b.t).toFixed(2)}s of ${b.dur.toFixed(2)}: ${e.message}`; } } } }
  ok(!threw, `GB-3 every close-up draws from its first frame to its last${threw ? ` (${threw})` : ''}`);
  ok(['naruto', 'gutted', 'strike', 'punt', 'net', 'kickoff', 'final', 'stats'].every((k) => seen.has(k)), `GB-3 the close-ups were all seen (${[...seen].join(' ')})`); }
// GB-19, GB-22: every kind of strike, and the net view of every kind of shot (in, off the woodwork, past it, with the
// goalkeeper's play or into an open goal), draws from its first frame to its last
{ // (a match with a goal, its strike seen again, and a miss: the first of these seeds that has them all)
  const has = (b2) => b2.beats.some((b) => b.kind === 'strike') && b2.beats.some((b) => b.kind === 'netcam' && b.e.res === 'goal') && b2.beats.some((b) => b.kind === 'netcam' && b.e.res === 'miss');
  let bc = null; for (const sd of [131, 3, 5, 7, 9, 11, 17, 23, 29, 41]) { const b2 = G.broadcast(sim(sd)); if (has(b2)) { bc = b2; break; } }
  ok(!!bc, 'GB-19, GB-22 a match with a goal and a miss to draw them from (none in ten seeds)');
  const scr = screen(TV_W, TV_H), ch = bc && globallChannel(bc, { clubs: [2, 5] }); let threw = null;
  const run = (b, o, e = {}) => { const keep = { ...b }, was = { ...b.e }; Object.assign(b, o); Object.assign(b.e, e); try { for (const s of [b.t, b.t + b.dur / 2, b.t + b.dur - 1e-3]) ch.draw(scr, s); } catch (x) { threw ||= `${JSON.stringify(o)} ${JSON.stringify(e)}: ${x.message}`; } Object.assign(b, keep); Object.assign(b.e, was); };
  if (bc) { const st = bc.beats.find((b) => b.kind === 'strike'), net = bc.beats.find((b) => b.kind === 'netcam' && b.e.res === 'goal'), miss = bc.beats.find((b) => b.kind === 'netcam' && b.e.res === 'miss');
  for (const how of ['shot', 'header', 'tap']) for (const fed of [null, 'pass', 'corner']) run(st, { how, fed });
  for (const target of G.TARGETS) for (const dive of [...G.TARGETS, null]) for (const side of [0, 1]) if (dive !== target) run(net, { side }, { target, dive, open: dive === null });
  for (const target of ['wide', 'over']) for (const bonk of [true, false]) for (const side of [0, 1]) run(miss, { bonk, side }, { target });
  ok(st && net && miss && !threw, `GB-19, GB-22 every strike and every net view draws${threw ? ` (${threw})` : ''}`); } }
// GB-9: a studio show keeps the seconds of each match it replays, not the match; a clip cut out plays as it did in the whole
// (a moment is drawn from its beat's data and the plays at most RUN_IN before it (motion(): everyone where the sim has
// him, TV-24; the run-in for the ball and a man down), so a cut that keeps those beats as they were draws the clip as the
// match did: checked on the data the picture is drawn from, not by drawing both)
{ const bc = G.broadcast(G.script(977, [{ p: 0.5 }, { p: 0.5 }])), cs = G.highlights(bc).slice(0, 2), cut = cutTo(bc, cs), B = bc.beats;
  const idx = (sec) => B.findLastIndex((x) => x.t <= sec + 1e-9), kept = new Set(cut.beats);
  const whole = cs.length > 0 && cs.every((c) => { for (let i = Math.max(0, idx(c.t0) - RUN_IN); i <= idx(c.t1); i++) if (!kept.has(B[i])) return false; return true; });
  ok(whole && cut.beats.every((b) => B.includes(b)), `GB-9 a highlight cut from its match keeps its plays and the ${RUN_IN} before each, as they were: it draws as the match did (${cs.length} clips)`);
  ok(cut.beats.length < bc.beats.length / 4 && !cut.match.ev, `GB-9 the studio keeps only the beats its clips play (${cut.beats.length} of ${bc.beats.length})`);
(await import('../js/ui/channels/labgame.js')).labDay(['globall'], 3); // (today's games for the studio show to cut from: SIM, js/today.js; its own sport's, three, TS-12)
  const st = globallStudio(99); let held = 0; for (const g of new Set(st.segs.filter((x) => x.kind === 'hl').map((x) => x.ch))) held++; ok(held > 0, 'GB-9 the studio show has its highlights'); }
{ const st = globallStudio(99), kinds = st.segs.map((g) => g.kind);
  ok(kinds.includes('hl') && kinds.includes('talk') && kinds.includes('ad') && st.total === Infinity && st.cast.every((a) => ANIMALS.includes(a)), 'GB-9 the studio show: highlights, the desk, a break');
  ok([0, 1, 2, 3].every((n) => named(`tv.gl.studio.${n}`)), 'GB-9 the desk\'s lines have words');
  const scr = screen(TV_W, TV_H); for (const g of st.segs.slice(0, 8)) st.draw(scr, g.t + 0.5); }
// TV-12: the athlete. Every pose, and the frame halfway between each pose and the next, on both builds: the bones keep
// their length, no limb is stretched past straight or folded further than a joint goes, a knee is on the front of its
// leg, and a body stood, knelt or sat is on the ground
{ const names = Object.keys(POSES), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let bones = true, joints = true, knees = true, grounded = true, n = 0;
  for (const B of Object.values(BUILDS)) for (let i = 0; i < names.length; i++) for (const pose of [POSES[names[i]], mix(POSES[names[i]], POSES[names[(i + 1) % names.length]], 0.5)]) {
    const sk = rig(pose, 'side', B); n++;
    for (const g of sk.legs) { const t = dist(g.root, g.knee), s = dist(g.knee, g.ankle), reach = dist(g.root, g.ankle);
      if (Math.abs(t - B.thigh) > 1e-6 || Math.abs(s - B.shin) > 1e-6) bones = false;
      if (reach > B.thigh + B.shin || reach < Math.abs(B.thigh - B.shin)) joints = false;
      const v = [g.ankle[0] - g.root[0], g.ankle[1] - g.root[1]], k = [g.knee[0] - (g.root[0] + g.ankle[0]) / 2, g.knee[1] - (g.root[1] + g.ankle[1]) / 2]; if (k[0] * -v[1] + k[1] * v[0] < -0.3) knees = false; }
    for (const g of sk.arms) { if (Math.abs(dist(g.root, g.elbow) - B.upper) > 1e-6 || Math.abs(dist(g.elbow, g.wrist) - B.fore) > 1e-6) bones = false; if (dist(g.root, g.wrist) > B.upper + B.fore) joints = false; }
    if (Math.max(...pose.map((p) => p[1])) > -1.2) { const low = Math.min(sk.pelvis[1] - B.glute - 0.3, ...sk.legs.flatMap((g) => [g.knee[1] - B.kneeR, g.ankle[1] - B.ankle])); if (low < -0.5) grounded = false; }
  }
  ok(bones, `TV-12 every bone keeps its length through ${n} poses and the frames between them`);
  ok(joints, 'TV-12 no limb is stretched past straight');
  ok(knees, 'TV-12 a knee is on the front of its leg: it never bends the wrong way');
  ok(grounded, 'TV-12 a body on the ground is on it, not through it');
  // drawn from every side, and each animal's head in the round; a head has its two sides
  const scr = screen(TV_W, TV_H), look = { skin: 4, sleeve: 0, suit: 0, thigh: 3, legs: 0, shoes: 3 }; let drew = true, sizes = [];
  for (const [i, animal] of ANIMALS.entries()) for (const yaw of [0, 0.8, Math.PI / 2, 2.4, Math.PI, -Math.PI / 2]) { scr.fill(1); try { athlete(scr, POSES.r1, look, { x: 80, y: 100, z: 2.9, yaw, pitch: i % 2 ? 0.3 : 0, head3: head3(animal), pat: 'stripes', accent: 1, build: Object.values(BUILDS)[i % 2] }); } catch { drew = false; }
  }
  ok(drew && ANIMALS.every((a) => HEADS3[a]?.length >= 3), 'TV-12 the athlete draws from every side, with each of the twelve heads in the round'); // (drawn without throwing; how it looks is the Lab's)
  } // (TV-12 square on broader than side on: a Lab check, how the picture looks, docs/TESTING.md TS-11)
// GB-23: a goal in the studio show is seen from another camera in the ground (its own shot, by the frame's notes), drawn right through;
// the live match keeps the stadium camera
{ const scr = screen(TV_W, TV_H), scr2 = screen(TV_W, TV_H); let threw = null, differ = 0, shots = 0;
  for (const seed of [977]) { const bc = G.broadcast(G.script(seed, [{ p: 0.5 }, { p: 0.5 }])), live = globallChannel(bc, { clubs: [0, 3] }), hl = globallChannel(bc, { clubs: [0, 3] }, { replay: true });
    for (const c of G.highlights(bc)) { shots++; for (const s of [c.t0, (c.t0 + c.t1) / 2, c.t1 - 0.05]) { if (threw) break; try { hl.draw(scr, s); live.draw(scr2, s); } catch (e) { threw = e.message; } }
      const own = frameOf(hl, c.t0 + 0.1), main = frameOf(live, c.t0 + 0.1); if (tellsSomething(own) && !sameFrame(own, main)) differ++; /* (another camera: everything somewhere else in the frame) */ } }
  ok(shots > 0 && !threw && differ === shots, `GB-23 every highlight draws from its own camera, not the main stand's${threw ? ` (${threw})` : ''}`); }
// GB-3: the run in the close-ups is a whole stride, every pose of each step there (contact, down, passing, up, then
// the other foot): eight frames, no two the same, and no joint jumping far from one frame to the next
for (const [what, fr] of [['run', RUN_FRAMES], ['sprint', SPRINT_FRAMES]]) {
  const step = Math.max(...fr.map((f, i) => Math.max(...POSES[f].map((p, j) => Math.hypot(p[0] - POSES[fr[(i + 1) % fr.length]][j][0], p[1] - POSES[fr[(i + 1) % fr.length]][j][1]))))), kinds = new Set(fr.map((f) => POSES[f].join()));
  const air = fr.some((f) => Math.max(...[8, 10].map((j) => POSES[f][j][1])) < -1); // (a frame with both feet off the grass)
  ok(fr.length === 8 && kinds.size === 8 && step <= 9 && air, `GB-3 the ${what} is a stride of eight frames, both feet off the grass in the up (largest step ${step.toFixed(1)})`); }
// GB-35, GB-37: replays of more than goals (a save, the dive; a block; a booking's foul, the slide or the poke), over
// live play: the match goes on under them (the broadcast's beats run as if there were none, and a small live picture
// shows it in the corner). None cuts in straight after what it shows: a foul's is shown as its own free kick or penalty
// is set up; the rest wait for a calm moment (a goal kick, throw-in or free kick in play being set up, the goalkeeper
// holding it, or the ball moved about between the boxes), and every one is off before anything that matters
{ let saves = 0, saveRp = 0, cards = 0, cardRp = 0, placed = 0, all = 0, gap = 0, clash = 0, inset = 0, threw = null;
  const carded = []; for (let sd = 1; sd < 80 && carded.length < 4; sd++) if (sim(sd).ev.some((e) => e.act === 'card')) carded.push(sd); // (matches with a booking in them)
  for (const seed of [1, ...carded]) { const m = sim(seed), bc = G.broadcast(m), B = bc.beats, O = bc.overlays, ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H), scr2 = screen(TV_W, TV_H);
    const plain = globallChannel(bc, { clubs: [0, 1] }, { replay: true, cams: false }), end = (b) => b.t + b.dur;
    B.forEach((b) => {
      if (b.kind === 'shot' && (b.e.res === 'caught' || b.e.res === 'parried')) { saves++; if (O.some((o) => o.kind === 'save' && o.e === b.e)) saveRp++; }
      if (b.kind === 'card' && b.e) { cards++; if (O.some((o) => o.kind === 'foul' && o.e === b.e && o.who === b.e.by && o.on === b.e.s0.who) || !B.some((x) => x.ph === b.ph && x.t > b.t && G.calmBeat(x) && x.clock[0] >= b.e.c1 + T.replayGap)) cardRp++; } // (or none was in time: a booking in the last moments of a half)
    });
    O.forEach((o, n) => {
      all++; const under = B.filter((b) => b.t < o.t1 - 1e-9 && end(b) > o.t0 + 1e-9), src = B.filter((b) => b.e === o.e).at(-1);
      const own = o.kind === 'foul' && under.length >= 1 && under.length <= 2 && under.every((b) => b.kind === 'setup' || b.kind === 'restart') && under.some((b) => b.e.cause === m.ev.indexOf(o.e)); // (over its set-up, and the restart's close-up after it: G1, BC-31)
      if (own || under.every(G.calmBeat)) placed++;
      if (o.t0 >= end(src) + 0.5 && (own || under[0].clock[0] >= o.e.c1 + T.replayGap - 1e-6)) gap++;
      if (n && O[n - 1].t1 > o.t0 + 1e-9) clash++;
      if (seed === 1) for (const k of [0.1, 0.5, 0.9]) { try { ch.draw(scr, o.t0 + o.dur * k); } catch (e) { threw = e.message; } } // (crash-only, one match's)
      // (the live picture in the corner is the match, under the replay)
      inset++; // (the replay is placed over live play, as the overlay's data says; how the inset looks is a Lab check)
    }); }
  ok(saves > 0 && saveRp >= saves * 0.6, `GB-35 a save is shown again close up, the dive (${saveRp} of ${saves}; the rest found no calm moment in time)`);
  ok(cards > 0 && cardRp === cards && !threw, `GB-35 every booking's foul is shown again close up (${cardRp} of ${cards})${threw ? ` ${threw}` : ''}`);
  ok(all > 0 && placed === all && gap === all && !clash && inset === all, `GB-37 every replay plays over live play in a calm moment or its own restart's set-up, never straight after, one at a time (${placed} placed, ${gap} after a gap, ${clash} overlapping, of ${all})`); }
// GB-46, GB-47, BC-31: the close-ups are cameras on the game going on: the match's clock runs through every beat of it,
// no close-up is a beat of its own after a faceoff, the players carried on through every cut (nobody where the last
// play did not leave them when the picture comes back), and a close-up is drawn from a camera in the ground
{ let stopped = 0, duels = 0, jumps = 0, worst = 0, closes = 0, drawn = 0, threw = null;
  for (const seed of [2]) { const m = sim(seed), bc = G.broadcast(m), B = bc.beats, mo = movement(bc), ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H);
    B.forEach((b, i) => {
      if (b.e && b.ph < 4 && b.scene !== 'pens' && !(b.clock[1] > b.clock[0])) stopped++;
      if (b.kind === 'duel') duels++;
      const nx = B[i + 1]; if (b.live || b.scene === 'pitch') if (nx && (nx.live || nx.scene === 'pitch') && nx.ph === b.ph && b.ball && nx.ball && b.e && nx.e && Math.abs(b.t + b.dur - nx.t) < 1e-6) {
        const a = mo.at(i, 1, nx.t), z = mo.at(i + 1, 0, nx.t); for (const p of a.ps) { const q = z.ps.find((x) => x.team === p.team && x.i === p.i); if (!q) continue; const d = Math.hypot((p.x - q.x) * 1.05, (p.y - q.y) * 68); worst = Math.max(worst, d); if (d > 3) jumps++; } }
      if (b.live && b.scene === 'close' && closes < 40 && b.close !== 'tunnel' && b.close !== 'anthem') { closes++; scr.notes = []; try { ch.draw(scr, b.t + b.dur * 0.5); } catch (e) { threw = e.message; } const shots = scr.notes.filter((n) => n.kind === 'shot').map((n) => n.name); if ((!shots[0].startsWith('close:') && shots[0] !== 'net') || shots.includes('field')) drawn++; scr.notes = null; }
    }); }
  ok(!stopped, `GB-47, BC-31 the match's clock runs through every beat of it: no camera stops it (${stopped} stopped)`);
  ok(!duels, 'GB-46 a faceoff seen close is a camera on it as it happens, not a beat after it');
  ok(!jumps, `GB-46, BC-31 everyone is carried on through every cut: nobody moved between one picture and the next (${worst.toFixed(2)} m at most)`);
  ok(closes > 10 && drawn === closes && !threw, `GB-46 the close-ups draw as cameras on the game (${closes})${threw ? ` ${threw}` : ''}`); }
// GB-9, HL-2: the highlights have more than goals: bookings, free kicks at a wall and corners, each opening on the pitch
{ const kinds = new Set(), mk = new Set(); let onPitch = true;
  for (const seed of [1, 4, 5, 7]) { const bc = G.broadcast(sim(seed)), at = (sec) => bc.beats.findLast((b) => b.t <= sec + 1e-9);
    for (const c of G.highlights(bc)) { kinds.add(c.kind); if (at(c.t0 + 0.05).scene !== 'pitch') onPitch = false; }
    for (const m of momentsOf('globall', bc)) mk.add(m.kind); }
  ok(['goal', 'card', 'freekick', 'corner'].every((k) => kinds.has(k)) && onPitch, `GB-9 the studio's clips: goals, bookings, free kicks and corners, each opening on the pitch (${[...kinds].join(' ')})`);
  ok(['card', 'freekick', 'corner'].every((k) => mk.has(k) && named(`tv.hl.kind.globall.${k}`)), 'HL-2 bookings, free kicks and corners are moments of a match'); }
// GR-18: a punt's scramble starts where it came down, not back at the goalkeeper
ok(sims.every((m) => m.ev.every((e, i) => e.act !== 'punt' || e.boot === undefined || !m.ev[i + 1] || m.ev[i + 1].act !== 'loose' || Math.abs(m.ev[i + 1].s0.x - e.tx) < 1e-9)), 'GR-18 a punt lands, and the scramble for it starts there');
// GB-19: a goal crosses the line between the posts (never in through the side netting); a miss wide goes past the post
// and away, clear of the net
{ let goals = 0, inside = 0, wides = 0, clear = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const b of G.broadcast(sim(seed)).beats) {
    if (b.kind !== 'shot') continue; const [x0, y0, x1, y1] = b.ball, g = x1 > 50 ? 100 : 0, at = y0 + ((y1 - y0) * (g - x0)) / (x1 - x0);
    if (b.e.res === 'goal') { goals++; if (at > 0.444 && at < 0.556 && y1 > 0.44 && y1 < 0.56) inside++; }
    if (b.e.res === 'miss' && b.e.target === 'wide') { wides++; if ((at < 0.444 || at > 0.556) && (y1 < 0.444 || y1 > 0.556) && Math.abs(x1 - g) > 2) clear++; } }
  ok(goals > 0 && inside === goals, `GB-19 every goal goes in between the posts (${inside} of ${goals})`);
  ok(wides > 0 && clear === wides, `GB-19 every miss wide goes past the post and clear of the net (${clear} of ${wides})`); }
// GB-2: a goalkeeper stood is set, arms out wide (never the outfield stand, which reads as hands on head)
ok(SPR.set && SPR.set[2].startsWith('s') && SPR.set[2].endsWith('s'), 'GB-2 a goalkeeper stood is set, arms out wide');
// GB-36: a goal again, slowed: cued a moment before the shot in the play it came from, held, then slowly, marked Slow mo
{ const bc = G.broadcast(sim(4)), B = bc.beats, sl = B.filter((b) => b.kind === 'slowmo'), goals = B.filter((b) => b.kind === 'shot' && b.e.res === 'goal');
  ok(sl.length === goals.length && sl.every((b) => b.replay && b.hold > 0 && b.speed < 0.6 && goals.some((g) => b.from < g.t && b.from >= g.t - G.SLOW.before - 1e-6) && ((x) => x.scene === 'pitch' || x.live)(B.findLast((x) => x.t <= b.from + 1e-9))), `GB-36 every goal again, slowed, from a moment before the shot (${sl.length} of ${goals.length})`);
  // (looked at once the station's stinger has gone by, BR-2)
  // (held on its cue: the moment of the match it shows is b.from for its first b.hold seconds, then on at b.speed)
  const shown = (b, k) => b.from + Math.max(0, k * b.dur - b.hold) * b.speed, b0 = sl[0], ch = globallChannel(bc, { clubs: [0, 1] });
  ok(sl.length > 0 && shown(b0, 0.45 / b0.dur) === b0.from && shown(b0, (b0.hold * 0.95) / b0.dur) === b0.from && shown(b0, 1) > b0.from, 'GB-36 the slowed replay holds on its cue before it moves (the moment it shows, held, then on)');
  // HL-3: the post-game close-ups frame on the ball and the feet round it
  const sh = B.find((b) => b.kind === 'run'), f = ch.focus(sh.t + sh.dur / 2); ok(f && f[0] >= 0 && f[0] <= TV_W && f[1] > 20 && f[1] < 110, 'HL-3 the close-ups know where the ball is on the picture'); }
// GL-1: everyone tires (the busy and the midfield most), and tired players come off at a stoppage in the second half or
// extra time for a bench player of their place (or the next), never more than the side may make, nor at a penalty; the
// minutes add up: eleven on the pitch the whole match, a substitute's from when he came on
{ let ok1 = true, ok2 = true, ok3 = true, subs = 0, tiredLast = 0, n = 0;
  // (legs go by the minute: in these short matches they go as fast as over a whole one, so a match tires its men as a whole one does)
  const k = FULL.half / T.half, tired = { tireRate: T.tireRate * k, tireWork: T.tireWork * k, ...(T.sprintTire ? { sprintTire: T.sprintTire * k } : {}) };
  for (let seed = 1; seed <= 10; seed++) {
    const m = withRules(tired, () => G.simulate(seed, [0, 0], ['4-4-2', '3-5-2'])), L = G.lineups(m), used = [0, 0], wins = [0, 0];
    for (const e of m.ev) for (const c of e.changes || []) {
      wins[c.team]++; if (e.ph < 1 || e.act === 'penalty' || e.act === 'pen') ok1 = false;
      for (const g of c.subs) { if (g.move) continue; used[c.team]++; subs++; const role = L[c.team].roles[g.slot], benchRole = G.BENCH_ROLES[g.on - 11]; if (g.on < 11 || role === 'gk' || ![role, ...({ fw: ['mf'], mf: ['fw', 'df'], df: ['mf'] }[role])].includes(benchRole)) ok2 = false; }
    }
    const et = m.end !== 'reg' ? 1 : 0; if (used.some((u) => u > T.subs + et) || wins.some((w) => w > T.subWindows + et)) ok1 = false;
    const sh = statsOf('globall', m, { clubs: [0, 10] }), expect = (G.phaseLen(0) * 2 + (m.end !== 'reg' ? G.phaseLen(2) * 2 : 0)) / 60;
    for (const t of [0, 1]) { const mins = sh.players[t].reduce((a, p) => a + p.line.min, 0), red = m.off[t].length; if (!red && Math.abs(mins - 11 * expect) > 11) ok3 = false; }
    n++; tiredLast += m.legs.flat().filter((v) => v < 0.75).length;
  }
  ok(subs > 0 && ok1, `GL-1 tired players come off in the second half and extra time, within the side's subs and stoppages (${(subs / n / 2).toFixed(1)} a side a match)`);
  ok(ok2, 'GL-1 a substitute comes on for a man of his own place (or the next place up or back), never for the goalkeeper');
  ok(ok3, 'GL-1 the minutes add up: eleven men the whole match, a substitute\'s from when he came on');
  ok(tiredLast > 0, `GL-1 by the end, players are tiring (${(tiredLast / n).toFixed(1)} a match below three quarters)`); }
// GL-1: fresher legs win more faceoffs and tired legs miss more: the same match played with fatigue off and on differs
{ const was = { ...T }; Object.assign(T, { tireRate: 0, tireWork: 0 }); const a = G.simulate(77); Object.assign(T, was); const b = G.simulate(77);
  ok(a.ev.every((e) => !(e.changes || []).some((c) => !c.pulled)) && b.ev.some((e) => e.changes), 'GL-1 nobody comes off without tiring (a goalkeeper pulled for an attacker late on is not a tired man)'); }
// GL-1: on the broadcast, a change: the board up close by the touchline, then the swap; the names from then on are the substitute's
{ let seen = false, named = true; const m = sim(3), bc = G.broadcast(m), ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H);
  bc.beats.forEach((b, i) => { if (b.kind !== 'sub') return; seen = true; if (b.scene !== 'close' || bc.beats[i + 1].kind !== 'subRun') named = false;
    const after = bc.beats.slice(i + 2).find((x) => x.on); for (const g of b.subs) if (!b.pulled && after.on[b.team][g.slot] !== g.on) named = false; }); // (a goalkeeper pulled: the board shows him off and the forward on, GL-2; who takes which place is the change's own)
  ok(seen && named, 'GL-1 a substitution on the screen: the board, the swap, and the substitute in his place after'); }
// GL-2: all out: a goal down in the last minutes, a side may take its goalkeeper off for a forward; a defender goes in
// goal, the forward takes his place, and the board shows the keeper off and the forward on
{ let seen = 0, right = true, board = true;
  for (let seed = 1; seed <= 200 && seen < 2; seed++) {
    const m = sim(seed), L = G.lineups(m), i = m.ev.findIndex((e) => e.changes?.some((c) => c.pulled)); if (i < 0) continue; seen++;
    const e = m.ev[i], c = e.changes.find((x) => x.pulled), was = m.ev[i - 1].score, on = G.onField(m.ev, i + 1)[c.team];
    if (e.ph % 2 === 0 || was[1 - c.team] - was[c.team] !== 1 || e.c0 < G.phaseLen(e.ph) - T.pullMins * 60) right = false;
    if (L[c.team].roles[c.subs[1].slot] !== 'df' || on[0] !== c.subs[1].off || on[c.subs[1].slot] < 11 || !['fw', 'mf'].includes(G.BENCH_ROLES[on[c.subs[1].slot] - 11])) right = false;
    const sh = statsOf('globall', m, { clubs: [0, 1] }), q = CLUBS[c.team].squad, inGoal = sh.players[c.team].find((p) => p.name === q[c.subs[1].off].name);
    if (!inGoal || inGoal.line.sub) right = false;
    const bc = G.broadcast(m), b = bc.beats.find((x) => x.kind === 'sub' && x.pulled); if (!b || b.subs.length !== 1 || b.subs[0].off !== 0 || b.call.key !== 'tv.gl.call.allOut') board = false;
  }
  ok(seen > 0 && right, `GL-2 a goal down late, the goalkeeper off for a forward, a defender in goal (${seen} seen)`);
  ok(board, 'GL-2 the board: the keeper off, the forward on, all out'); }
// GB-38: the league's flag carries no words, only the emblem: the field, the dark sun half risen from its foot, the white
// palm (the title sign's) up through it; the cloth moves and the emblem with it, never the same twice
{ const parts = new Set(FLAG.EMBLEM), { w, h } = FLAG.CLOTH, at = (x, y) => FLAG.EMBLEM[y * w + x];
  ok(parts.size === 3 && at(Math.floor(w / 2) + 6, h - 1) !== 0 && at(1, 0) === 0 && FLAG_PALM.length > 30 && FLAG.EMBLEM.some((c) => c === 2), 'GB-38 the flag: a field, a sun half risen from its foot, the palm through it; no words');
  const cloth = (tt) => JSON.stringify([0.1, 0.5, 0.9].flatMap((u) => [0.2, 0.8].map((v) => FLAG.clothAt(u, v, tt, 96, 60)))), shots = [0, 1.3, 2.6, 3.9, 5.2, 6.5, 7.8, 9.1].map(cloth);
  ok(new Set(shots).size === shots.length, 'GB-38 the flag moves and never repeats: the cloth is somewhere else at every moment');
  const wd = [0, 10, 20, 30, 40].map((tt) => FLAG.windAt(tt).gust); ok(Math.max(...wd) - Math.min(...wd) > 0.1, 'GB-38 the wind rises and falls on its own, not a loop'); }
// GB-39: the season before the House is real: every club played 22, its goals are its players' goals, its record is its
// matches'; the introductions read a player's own numbers
{ let agree = true;
  // (the clubs the House's first league had; the leagues added since (Stage 13) have no season before the House, and
  // under BW-2 a record starts again every season, so theirs start at nothing)
  for (const c of CLUBS) { if (!SEASON0.clubs[c.name]) { if (c.w || c.l || c.gf || c.ga) agree = false; continue; }
    const P = SEASON0.players[c.name], r = SEASON0.clubs[c.name], goals = Object.values(P).reduce((a, x) => a + (x.goals || 0), 0), gk = P[c.squad[0].name];
    if (r.w + r.l !== 22 || c.w !== r.w || c.gf !== r.gf || goals !== r.gf || gk.gp !== 22 || gk.gc !== r.ga) agree = false; }
  ok(agree, 'GB-39 the season before the House: 22 matches a club that played it, its goals its players\' goals, its goals against its keeper\'s; a club that did not starts at nothing');
  const x = SEASON0.players[CLUBS[1].name][CLUBS[1].squad[9].name], lines = introLines('fw', x);
  ok(lines[2][1] === x.goals && lines[0][1].startsWith(String(x.gp)) && lines[1][1] === x.min, 'GB-39 a forward introduced with his apps, minutes and goals first');
  const m = G.script(16, [{ p: 0.5, club: 0 }, { p: 0.5, club: 1 }]), bc = G.broadcast(m), ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H); let drew = true;
  for (const b of bc.beats) if (['tunnel', 'anthem', 'formation', 'player', 'lineup'].includes(b.kind)) for (const k of [0.2, 0.8]) { try { ch.draw(scr, b.t + b.dur * k); } catch (e) { drew = e.message; } }
  ok(drew === true, `GB-38, GB-39 the walk-out, the anthems and the introductions draw${drew === true ? '' : ` (${drew})`}`); }

// GS-6: every number is in the tuner, with a hover
for (const k of Object.keys(T)) ok(named(`tuner.globall.${k}`) && named(`help.tuner.globall.${k}`), `GS-6 ${k} is in the tuner with a hover`);

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, Globall: the pitch, the clubs, the rules, the bets and the broadcast');
