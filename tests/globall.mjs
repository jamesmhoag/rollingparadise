// Globall on the Sports Book's TV (docs/GLOBALL.md): the pitch and the teams, the rules, the bets and the broadcast's
// order. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as G from '../js/sport/globall.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import { screen, TV_W, TV_H, SAFE_X, SAFE_Y } from '../js/ui/pix.js';
import { globallChannel, globallStudio, cutTo, F as POSES, movement, SPEEDS, BOX_OUT, restartShape, flown, SPR, RUN_FRAMES, SPRINT_FRAMES, introLines } from '../js/ui/channels/globall.js';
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
import { liveGame } from '../js/ui/channels/index.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.globall, keep = { ...T };
const withRules = (o, f) => { Object.assign(T, o); try { return f(); } finally { Object.assign(T, keep); } };
const named = (k) => !t(k).startsWith(k.split('.')[0] + '.');

// GL-0: Xoccer is Globall, with its bets on the board
ok(D.SPORTS.some((s) => s.id === 'globall' && s.name === 'Globall') && !D.SPORTS.some((s) => /xoccer/i.test(s.id + s.name)), 'GL-0 Xoccer is renamed Globall');
ok(R.tvGame('globall') && R.marketsOf('globall').join() === 'win,reg,by2,spread' && ['reg', 'by2'].every((m) => named(`floor.col.${m}`) && named(`run.market.${m}`)), 'GL-0 Globall plays on the TV, with its three bets named, and the spread (docs/BOOK.md BK-10)');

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
{ const ms = Array.from({ length: 60 }, (_, k) => G.simulate(500 + k * 11)), seen = new Set(ms.flatMap((m) => m.formations));
  ok(ms.every((m) => m.formations.length === 2 && m.formations.every((f) => G.FORMATIONS.includes(f))) && seen.size >= 5 && ms.some((m) => m.formations[0] !== m.formations[1]), `GP-6 with no clubs named, each side's formation is drawn from the seed (${[...seen].join(' ')})`);
  ok(G.simulate(733).formations.join() === G.simulate(733).formations.join(), 'GP-6 the same seed, the same formations'); }
// GP-7: nobody moves as one: within a line each player follows the ball by their own measure and reacts at their own moment
{ const L = G.lineups({ seed: 4242, formations: ['4-4-2', '4-4-2'] })[0], moved = L.df.map((i) => G.homeOf(i, 70, 0.5, true, L)[0] - G.homeOf(i, 30, 0.5, true, L)[0]);
  ok(new Set(moved.map((x) => x.toFixed(2))).size === moved.length && Math.max(...moved) - Math.min(...moved) > 0.5, `GP-7 a line's players move up by different amounts (${moved.map((x) => x.toFixed(1)).join(' ')})`);
  ok(new Set(L.trait.slice(1).map((tr) => tr.lag.toFixed(3))).size >= 9 && L.trait.slice(1).every((tr) => tr.lag >= 0 && tr.lag <= 0.6 && tr.roam > 0), 'GP-7 each player has their own reaction time and wander'); }

// GC-1, GC-2: the clubs
ok(CLUBS.length === 12 && new Set(CLUBS.map((c) => c.name)).size === 12 && new Set(CLUBS.map((c) => c.code)).size === 12, 'GC-1 twelve clubs, each its own name and code');
for (const c of CLUBS) {
  const xi = c.squad.slice(0, 11), bench = c.squad.slice(11), [nd, nm] = c.formation.split('-').map(Number), placeOf = (i) => (i === 0 ? 'GK' : i <= nd ? 'DF' : i <= nd + nm ? 'MF' : 'FW');
  ok(xi.length === 11 && c.squad.every((p) => p.name.length <= 10 && ANIMALS.includes(p.animal)) && new Set(c.squad.map((p) => p.num)).size === c.squad.length && new Set(c.squad.map((p) => p.name)).size === c.squad.length && xi.every((p, i) => p.pos === placeOf(i)), `GC-1 ${c.name}: a squad of eleven, numbered, each an animal, each in his place`);
  ok(bench.map((p) => p.pos).join() === BENCH.join(), `GL-1 ${c.name}: a bench of five (a goalkeeper, a defender, two midfielders, a forward)`);
  ok(new Set(c.squad.map((p) => p.animal)).size >= 4, `GC-2 ${c.name}'s squad mixes the animals`);
  ok(['light', 'dark'].includes(c.kit.shirt) && KIT_PATTERNS.includes(c.kit.pattern) && c.code.length === 3 && [c.w, c.l, c.gf, c.ga].every(Number.isInteger) && Math.abs(c.form) <= 2, `GC-1 ${c.name}: a kit, a code, a record and form`);
}

// GR-1, GR-2, GR-3: the faceoff, and no shot under a mark
const sims = Array.from({ length: 120 }, (_, k) => G.simulate(1000 + k * 37));
const plays = sims.flatMap((m) => m.ev);
const faces = plays.filter((e) => e.act === 'face');
ok(faces.length > 0 && faces.every((e) => (G.CARRY.includes(e.c) || (e.c === 'clear' && e.res === 'charged' && e.m === 'poke')) && G.MARK.includes(e.m)), 'GR-1 every faceoff is pass, press or juke (or a defender\'s clearance, charged down by a poke) against tackle, chase or poke');
const rolesOf = new Map(sims.map((m) => [m, G.lineups(m)])), roleOf = (m, team, who) => rolesOf.get(m)[team].roles[who];
const RES = { 'press,tackle': 'tackled', 'juke,chase': 'chased', 'pass,poke': 'poked', 'press,chase': 'press', 'press,poke': 'press', 'juke,tackle': 'dodged', 'juke,poke': 'dodged' };
ok(faces.filter((e) => e.c !== 'clear').every((e) => (RES[`${e.c},${e.m}`] ? e.res === RES[`${e.c},${e.m}`] : ['pass', 'intercept', 'offside'].includes(e.res))), 'GR-1 tackle beats press, chase beats juke, poke beats pass; otherwise the move goes through');
ok(faces.filter((e) => e.res === 'press').every((e) => e.s1.mk === e.s0.mk && e.s1.x >= e.s0.x) && faces.filter((e) => e.res === 'dodged').every((e) => e.s1.mk !== e.s0.mk), 'GR-2 a press gains ground and stays marked; a juke shakes the mark (a cover may step across)');
ok(faces.filter((e) => e.res === 'tackled').every((e) => e.s1.team !== e.s0.team && e.s1.who === e.s0.mk && e.s1.x >= Math.min(97, 100 - e.s0.x + 2)), 'GR-1 a tackle goes through the ball and past the carrier: the marker comes out the far side with it');
// GR-4, GR-26: the ball back is picked under a mark, goes to a man behind and is hardly ever cut out; the faceoff's
// pass is to the open man, forward or across
{ const backs = plays.filter((e) => e.act === 'back' || (e.act === 'face' && e.back)), cut = backs.filter((e) => e.res === 'intercept').length / Math.max(1, backs.length);
  ok(backs.length > 0 && backs.filter((e) => e.res === 'pass').every((e) => e.s1.x <= e.s0.x - 3.99 && e.s1.team === e.s0.team && e.s1.who !== e.s0.who) && cut < 0.06, `GR-4 the ball back goes to a man behind and is rarely cut out (${(cut * 100).toFixed(1)}%)`);
  ok(backs.every((e) => e.s0.mk >= 0 || (e.recycle && e.s0.x > 50)), 'GR-4 a carrier plays it back under a mark, or to keep it in the other half');
  ok(sims.every((m) => m.ev.filter((e) => e.act === 'back' && e.res === 'pass').every((e) => { const L = G.lineups(m), sh = G.shape(e.s0.x, e.s0.y, L[e.s0.team], L[1 - e.s0.team]); return Math.abs(sh.att[e.to][0] - e.s1.x) < 1e-9 && Math.abs(sh.att[e.to][1] - e.s1.y) < 1e-9; })), 'GR-4 the ball back goes to where the man behind stands');
  ok(G.backMan(4, 0.5, 2) === null && G.backMan(60, 0.5, 9).x <= 56, 'GR-4 the last man has nobody behind to give it to');
  const marked = backs.filter((e) => !e.recycle), share = marked.length / Math.max(1, faces.length + marked.length); ok(share > 0.01 && share < 0.3, `GR-4 the ball back is one pick among the carrier's, not the usual one (${(share * 100).toFixed(0)}% of marked plays)`);
  ok(faces.filter((e) => e.res === 'pass' && !e.back).every((e) => e.s1.x >= e.s0.x - 2.01), 'GR-26 the faceoff\'s pass is to a man ahead or across');
  const fwd = plays.filter((e) => e.act === 'pass'); ok(fwd.length > 0 && fwd.filter((e) => e.res === 'pass').every((e) => e.s1.x >= e.s0.x - 2.01), 'GR-26 an unmarked pass goes forward or across'); }
// GR-25: players pass to the open man, and an open man is less often marked when it gets there
{ const got = plays.filter((e) => (e.act === 'pass' || e.act === 'face') && e.res === 'pass'), sh = G.shape(50, 0.5);
  let chosen = 0, avg = 0, n = 0;
  for (const [x, y] of [[30, 0.3], [50, 0.5], [60, 0.8], [75, 0.2], [40, 0.6]]) { const sh = G.shape(x, y), man = G.openMan(x, y, 6); if (!man) continue; const cand = [1, 2, 3, 4, 5, 7, 8, 9, 10].filter((i) => sh.att[i][0] >= x - 2); chosen += man.open; avg += cand.reduce((a, i) => a + G.openness(sh, i), 0) / cand.length; n++; }
  ok(n > 0 && chosen / n > avg / n, `GR-25 the pass goes to the open man (${(chosen / n).toFixed(2)} open against ${(avg / n).toFixed(2)} on average)`);
  ok(got.length / sims.length > 60, `GR-25 players pass a lot (${(got.length / sims.length).toFixed(0)} a match)`); }
// GP-5, GR-27: the defence holds its line up, the forwards wait on the brink of it, and a pass to them can be offside
{ const sh = G.shape(55, 0.5); ok([9, 10].every((i) => Math.abs(sh.att[i][0] - (sh.line - 0.8)) < 1e-9 || sh.att[i][0] === G.RANGE.fw[1] || sh.att[i][0] === G.RANGE.fw[0]), 'GP-5 the forwards stand on the brink of the defence');
  const offs = plays.filter((e) => e.res === 'offside'); ok(offs.length > 0, 'GR-27 some passes are offside');
  ok(sims.every((m) => m.ev.every((e, i) => e.res !== 'offside' || ['free', 'whistle'].includes(m.ev[i + 1]?.act))), 'GR-27 an offside is a free kick to the defence'); }
// GR-9: free in the goal box, they hit it
ok(G.shootChance(4, 0.5, 'fw') === 1 && G.shootChance(20, 0.5, 'fw') < 0.2 && G.shootChance(20, 0.5, 'fw') > G.shootChance(28, 0.5, 'fw'), 'GR-9 free in the goal box, a player shoots first time; from outside the box, rarely, and less the further out');
// GR-31: in the penalty box nobody passes: free there, every outfield player shoots; under a mark they press or juke
ok(['df', 'mf', 'fw'].every((r) => [3, 10, 16].every((d) => [0.2, 0.5, 0.8].every((y) => G.shootChance(d, y, r) === 1))) && G.shootChance(10, 0.5, 'gk') === 0 && G.shootChance(10, 0.05, 'fw') < 1, 'GR-31 free in the penalty box, anyone but the goalkeeper always shoots; out wide of it, not always');
{ const boxed = sims.flatMap((m) => m.ev).filter((e) => e.s0 && !e.s0.open && G.inBox(100 - e.s0.x, e.s0.y) && ['run', 'pass', 'back', 'face', 'shot'].includes(e.act));
  ok(boxed.length > 100 && boxed.every((e) => (e.s0.mk < 0 ? e.act === 'shot' : e.act === 'face' && (e.c === 'press' || e.c === 'juke'))), 'GR-31 with the ball in the box: a shot if free, a press or a juke under a mark, never a pass'); }
// GR-13: blocks by the head, the body or a foot, by the target
ok(plays.filter((e) => e.act === 'shot' && e.res === 'blocked' && !e.wallHit).every((e) => e.block === G.BLOCK[e.target]) && ['header', 'body', 'foot'].every((k) => plays.some((e) => e.block === k)), 'GR-13 blocks with the head, the body and a foot');
// GP-4: the defence is drawn toward the ball, within its places
ok(G.homeOf(8, 50, 0.1, false)[1] < G.homeOf(8, 50, 0.1, true)[1], 'GP-4 without the ball, a side is drawn toward it');
ok(plays.filter((e) => e.act === 'shot' && !e.open && e.s0).every((e) => e.s0.mk === -1), 'GR-3 nobody shoots marked');
ok(plays.filter((e) => e.act === 'shot' && e.s0).every((e) => e.s0.who !== 0), 'GP-3 the goalkeeper never shoots in play');
// GR-6: the picks lean to the situation, never always the same
{ const deep = faces.filter((e) => e.s0.x < 35), near = faces.filter((e) => e.s0.x > 70), share = (xs, c) => xs.filter((e) => e.c === c).length / Math.max(1, xs.length);
  ok(share(deep, 'pass') > share(near, 'pass') && share(near, 'juke') > share(deep, 'juke'), 'GR-6 pass more deep, juke more near the box');
  ok(G.CARRY.every((c) => faces.some((e) => e.c === c)) && G.MARK.every((m) => faces.some((e) => e.m === m)), 'GR-6 every move gets picked'); }
// GR-8: unmarked passes can go forward
ok(plays.some((e) => e.act === 'pass' && e.res === 'pass' && e.s1.x > e.s0.x) && plays.some((e) => e.act === 'pass' && e.res === 'intercept'), 'GR-8 unmarked passes go forward, and some are cut out');
// GR-9: shots only near the goal, most from in or by the box
{ const shots = plays.filter((e) => e.act === 'shot' && e.s0), d = shots.map((e) => 100 - e.s0.x);
  ok(d.every((x) => x <= T.shootRange + 0.01) && d.filter((x) => x <= 18).length > d.length * 0.6, 'GR-9 shots come near and in the box'); }
// GR-10, GR-11, GR-13, GR-14, GR-15: the shot
{ const shots = plays.filter((e) => e.act === 'shot');
  ok(shots.filter((e) => e.res === 'miss').length > 0 && sims.every((m) => m.ev.every((e, i) => e.act !== 'shot' || e.res !== 'miss' || (e.back ? m.ev[i + 1]?.act === 'loose' : ['goalkick', 'whistle'].includes(m.ev[i + 1]?.act)))), 'GR-10 a miss is a goal kick (BP-4: unless it comes back off the woodwork, a loose ball)');
  ok(shots.filter((e) => e.res === 'goal' && !e.open && !e.og && !e.standIn).every((e) => e.dive !== e.target) && shots.filter((e) => e.res === 'caught' || e.res === 'parried').every((e) => e.dive === e.target), 'GR-11 the same target is a save, any other a goal (but past a defender stood in goal, GL-2)');
  ok(shots.filter((e) => e.target && !['wide', 'over'].includes(e.target)).every((e) => G.targetsFrom(e.s0?.y ?? 0.5).includes(e.target)), 'GR-12 every shot goes at a target open from where it was taken');
  ok(shots.filter((e) => e.res === 'blocked' && !e.wallHit).every((e) => e.covered.includes(e.target)) && shots.filter((e) => e.res === 'goal' && !e.og).every((e) => !e.covered.includes(e.target)), 'GR-13 a covered target is blocked (but now and then in off the man who blocked it: AG-8)');
  ok(shots.filter((e) => e.covered.length).every((e) => e.covered.length <= T.coverMax && 6 - e.covered.length >= 2), 'GR-12 defenders leave at least two targets');
  ok(shots.some((e) => e.res === 'caught') && shots.some((e) => e.res === 'parried'), 'GR-14 saves are caught or parried'); }
ok(sims.every((m) => m.ev.filter((e) => e.act === 'goalkick').every((e) => e.s0.who === 0 && roleOf(m, e.s1.team, e.s1.who) === 'df' && e.s1.mk === -1 && e.s1.team === e.s0.team)), 'GR-15 a goal kick: the goalkeeper to a defender, unmarked');
ok(plays.filter((e) => e.act === 'corner').every((e) => G.CROSSES.includes(e.cross) && G.CROSSES.includes(e.crowd) && (e.res === 'cleared') === (e.cross === e.crowd)), 'GR-16 a corner read is cleared, read wrong a chance');
ok(plays.some((e) => e.act === 'shot' && e.header), 'GR-16 corners bring headers');
ok(sims.every((m) => m.ev.filter((e) => e.act === 'roll').every((e) => roleOf(m, e.s1.team, e.s1.who) === 'df')) && plays.some((e) => e.act === 'punt'), 'GR-18 a caught ball is punted or rolled to a defender');
// GR-28: a carrier nobody has come to mark takes the ground in front of them; they play it on only to a man clear ahead
{ const free = plays.filter((e) => e.s0 && e.s0.mk < 0 && !e.s0.open && (e.act === 'run' || (e.act === 'pass' && !e.quick && !e.loft && !e.space))), runs = free.filter((e) => e.act === 'run'); // (a lofted ball, a defender's clearance, the man in space: GR-36, GR-37, GR-44)
  ok(runs.length > free.length * 0.4 && runs.every((e) => e.s1.x >= e.s0.x) && runs.filter((e) => e.s1.x > e.s0.x + 1).length > runs.length * 0.9, `GR-28 unmarked, a carrier advances (${((runs.length / free.length) * 100).toFixed(0)}% of unmarked plays are runs)`);
  ok(free.filter((e) => e.act === 'pass' && e.res === 'pass').every((e) => e.s1.x >= e.s0.x + T.throughGain - 1e-9 || e.cross), 'GR-28 an unmarked pass is to a man clear ahead, or a cross'); }
// GR-32: a defender on the ball in their own half moves it on quickly, forward, and it is seldom cut out
{ const q = plays.filter((e) => e.quick), cut = q.filter((e) => e.res === 'intercept').length / Math.max(1, q.length);
  ok(q.length / sims.length > 10 && q.every((e) => e.s0.x < 50 && (e.res !== 'pass' || e.s1.x > e.s0.x + 3)) && cut < 0.12, `GR-32 defenders move it on forward in their own half (${(q.length / sims.length).toFixed(0)} a match, ${(cut * 100).toFixed(0)}% cut out)`);
  ok(sims.every((m) => m.ev.filter((e) => e.quick).every((e) => roleOf(m, e.s0.team, e.s0.who) === 'df')), 'GR-32 the quick ball is a defender\'s');
  ok(!plays.some((e) => e.res === 'offside' && e.tx != null && e.tx <= 50), 'GR-27 nobody is offside in their own half'); }
// GR-33: in the other half, with the defence set, a side keeps it: back down the line (a forward to a midfielder, a
// midfielder to a defender), and out toward the other side
{ const rec = sims.flatMap((m) => m.ev.filter((e) => e.recycle && e.res === 'pass').map((e) => [roleOf(m, e.s0.team, e.s0.who), roleOf(m, e.s1.team, e.s1.who), e]));
  ok(rec.length / sims.length > 4, `GR-33 the ball is kept, back, in the other half (${(rec.length / sims.length).toFixed(1)} a match)`);
  const down = rec.filter(([a, b]) => (a === 'fw' && b !== 'fw') || (a === 'mf' && b === 'df') || a === 'df').length / Math.max(1, rec.length);
  ok(down > 0.75, `GR-33 back down the line (${(down * 100).toFixed(0)}%)`);
  const across = rec.filter(([, , e]) => Math.abs(e.s1.y - e.s0.y) > 0.15).length / Math.max(1, rec.length); ok(across > 0.5, `GR-33 and across, toward the other side (${(across * 100).toFixed(0)}%)`); }
// GR-34: crosses are a risk: few, and a set defence cuts most of them out; a side behind late on crosses more
{ const cr = plays.filter((e) => e.cross && e.act !== 'corner' && e.act !== 'fkcross'), cut = cr.filter((e) => e.res === 'intercept').length / Math.max(1, cr.length);
// (4.5: since G2 ended the carrier-and-mark stalemates that ate minutes of some matches, a match has a little more play in it)
  ok(cr.length / sims.length < 4.5 && cut > 0.3, `GR-34 crosses are few and often cut out (${(cr.length / sims.length).toFixed(1)} a match, ${(cut * 100).toFixed(0)}% cut out)`);
  ok(T.crossLate > T.crossTaste * 4, 'GR-34 a side behind late on crosses far more'); }
// GR-35: the referee: yellow cards for tackles (more) and pokes; a booked player no longer tackles; a second yellow (or a
// straight red) sends the player off, and they take no further part
{ const cardsOf = plays.filter((e) => e.act === 'card');
  ok(cardsOf.length / sims.length > 1 && cardsOf.every((e) => e.m === 'tackle' || e.m === 'poke') && cardsOf.filter((e) => e.m === 'tackle').length > cardsOf.filter((e) => e.m === 'poke').length, `GR-35 yellow cards for tackles, more than pokes (${(cardsOf.length / sims.length).toFixed(1)} a match)`);
  ok(sims.every((m) => m.ev.every((e, i) => (e.act !== 'card' && e.act !== 'foul') || ['free', 'fk', 'fkcross', 'penalty', 'whistle'].includes(m.ev[i + 1]?.act))), 'GR-35 a foul is a free kick to the side fouled (a set piece near the box, a penalty in it)');
  let clean = true, offClean = true, sentOff = 0;
  for (const m of sims) {
    const booked = [new Set(), new Set()], off = [new Set(), new Set()];
    for (const e of m.ev) {
      for (const c of e.changes || []) for (const g of c.subs) booked[c.team].delete(g.slot); // (a substitute is not booked)
      if (e.act === 'face' && booked[1 - e.s0.team].has(e.s0.mk) && e.m === 'tackle') clean = false;
      for (const st of [e.s0, e.s1]) if (st && (off[st.team].has(st.who) || off[1 - st.team].has(st.mk))) offClean = false;
      if (e.act === 'card') { if (e.card === 'yellow') booked[e.team].add(e.by); else { off[e.team].add(e.by); sentOff++; } }
    }
    if (m.off.some((o, t) => o.length !== off[t].size)) offClean = false;
  }
  ok(clean, 'GR-35 a booked player never tackles again');
  ok(sentOff > 0 && offClean, 'GR-35 a player sent off takes no further part'); }
// GR-36: a defender in his own half never runs with it: he moves it on, lofts it, or clears it (the deeper, the keener)
{ const dfRuns = sims.flatMap((m) => m.ev.filter((e) => e.act === 'run' && e.s0.x < 50 && roleOf(m, e.s0.team, e.s0.who) === 'df'));
  const cl = plays.filter((e) => e.act === 'clear'), kinds = new Set(cl.map((e) => e.res));
  ok(dfRuns.length === 0, `GR-36 a defender never runs with it in his own half (${dfRuns.length} runs)`);
  ok(cl.length / sims.length > 5 && ['won', 'lost', 'touch'].every((k) => kinds.has(k)) && sims.every((m) => m.ev.filter((e) => e.act === 'clear').every((e) => roleOf(m, e.s0.team, e.s0.who) === 'df' && e.s0.x < T.clearLine)), `GR-36 defenders clear it: up the field, into touch, won or lost where it lands (${(cl.length / sims.length).toFixed(1)} a match)`);
  ok(sims.every((m) => m.ev.every((e, i) => e.act !== 'clear' || e.res !== 'touch' || (m.ev[i + 1]?.act === 'throwin' && m.ev[i + 1].s0.team !== e.s0.team) || m.ev[i + 1]?.act === 'whistle')), 'GR-36 a clearance into touch is the other side\'s throw-in');
  ok(G.clearTaste(10) > G.clearTaste(30) && G.clearTaste(30) > G.clearTaste(44) && G.clearTaste(T.clearLine) === 0, 'GR-36 the deeper the defender, the keener to clear'); }
// GR-37: lofted up a line or two, to a man free, and cut out less than along the grass
{ const lob = plays.filter((e) => e.loft), fw = plays.filter((e) => e.act === 'pass' && !e.loft && !e.quick && !e.cross && !e.recycle);
  const cutOf = (xs) => xs.filter((e) => e.res === 'intercept').length / Math.max(1, xs.length);
  ok(lob.length / sims.length > 5 && lob.every((e) => e.res !== 'pass' || (e.s1.x >= e.s0.x + 10 && e.s1.x <= e.s0.x + 47)), `GR-37 lofted passes go up a line or two (${(lob.length / sims.length).toFixed(1)} a match)`);
  ok(cutOf(lob) < cutOf(fw) * 0.7, `GR-37 a lofted pass is cut out less (${(cutOf(lob) * 100).toFixed(0)}% against ${(cutOf(fw) * 100).toFixed(0)}%)`); }
// GR-38: a pass takes longer the further it goes, and longer again through the air
{ const ps = plays.filter((e) => (e.act === 'pass' || e.act === 'back') && e.res === 'pass'), far = (e) => Math.hypot(e.s1.x - e.s0.x, (e.s1.y - e.s0.y) * 60);
  ok(ps.length > 100 && ps.every((e) => { const d = e.c1 - e.c0, f = G.flightOf(far(e), !!e.loft); return d >= f - 2 - 1e-9 && d <= f + 1.6; }), 'GR-38 a pass takes its time by how far it goes');
  ok(G.flightOf(30, true) > G.flightOf(30) && G.flightOf(30) > G.flightOf(10), 'GR-38 further takes longer, and in the air longer again'); }
// GR-39 … GR-41: fouls, free kicks at a wall, penalties
{ const fouls = sims.flatMap((m) => m.ev.map((e, i) => [e, m.ev[i + 1]]).filter(([e]) => e.act === 'foul' || e.act === 'card')), inBox = (e) => G.inBox(100 - e.s0.x, e.s0.y);
  ok(fouls.filter(([e]) => e.act === 'foul').length > fouls.filter(([e]) => e.act === 'card').length, `GR-39 most fouls are just fouls (${(fouls.length / sims.length).toFixed(1)} a match)`);
  ok(fouls.every(([e, nx]) => nx.act === 'whistle' || (inBox(e) ? nx.act === 'penalty' && nx.team === e.s0.team : nx.act !== 'penalty')), 'GR-39 a foul in the box is a penalty, anywhere else a free kick');
  const faces = plays.filter((e) => e.act === 'face'), boxShare = faces.filter(inBox).length / faces.length, foulShare = fouls.filter(([e]) => inBox(e)).length / fouls.length;
  ok(foulShare < boxShare * 0.4, `GR-39 defenders foul less in their own box (${(foulShare * 100).toFixed(0)}% of fouls there, ${(boxShare * 100).toFixed(0)}% of faceoffs)`);
  const fk = sims.flatMap((m) => m.ev.map((e, i) => [e, m.ev[i + 1]]).filter(([e]) => e.act === 'fk' || e.act === 'fkcross'));
  ok(fk.length > 0 && fk.every(([e, nx]) => e.wall >= 2 && e.wall <= 5 && 100 - e.s0.x <= T.fkRange && (e.act === 'fkcross' || (nx.act === 'shot' && nx.wall === e.wall && nx.s0.who === e.s0.who))), `GR-40 near the box a free kick is a set piece: a wall, struck at goal or crossed in (${(fk.length / sims.length).toFixed(1)} a match)`);
  ok(plays.some((e) => e.wallHit) && plays.filter((e) => e.act === 'shot' && e.wall).every((e) => !e.covered.length), 'GR-40 the wall stops some free kicks');
  const pens = sims.flatMap((m) => m.ev.map((e, i) => [e, m.ev[i + 1], m.ev[i + 2]]).filter(([e]) => e.act === 'penalty'));
  ok(pens.length > 0 && pens.every(([e, nx, nx2]) => e.s0.x === 89 && e.s0.y === 0.5 && ['goal', 'saved', 'miss'].includes(e.res) && (!nx || nx.act === 'whistle' || (e.res === 'goal' ? nx.act === 'kickoff' && nx.s0.team !== e.team : e.res === 'miss' ? nx.act === 'goalkick' : e.caught ? ['hold', 'punt'].includes(nx.act) : nx.act === 'corner'))), `GR-41 a penalty in play, then play on (${(pens.length / sims.length).toFixed(2)} a match)`); }
// GR-42: the goalkeeper's ball: held while the field resets, walked up to the edge of his box, then out; off a fast
// break now and then booted at once three quarters of the way up the field
{ const caught = sims.flatMap((m) => m.ev.map((e, i) => [e, m.ev[i + 1], m.ev[i + 2]]).filter(([e]) => e.act === 'shot' && e.res === 'caught'));
  ok(caught.every(([e, nx, nx2]) => !nx || nx.act === 'whistle' || (nx.act === 'hold' && nx.s1.who === 0 && nx.s1.x === G.HOLD_X && G.HOLD_X > 15 && G.HOLD_X < 16 && ['roll', 'punt'].includes(nx2?.act)) || (nx.act === 'punt' && nx.boot)), 'GR-42 a caught ball is held, walked up to the edge of the penalty box (then rolled or punted), or booted at once');
  ok(caught.filter(([, nx]) => nx?.act === 'hold').length > caught.length * 0.6 && plays.filter((e) => e.boot).every((e) => e.tx >= 70 && e.tx <= 80) && plays.some((e) => e.boot), 'GR-42 usually held; a quick boot goes three quarters of the way'); }
// GR-43: every restart has its taker and its time to set up; the goal kick is the goalkeeper's
{ const R = ['goalkick', 'throwin', 'free', 'corner', 'fk', 'fkcross', 'penalty', 'hold'];
  ok(plays.filter((e) => R.includes(e.act)).every((e) => e.set > 0 && e.c1 - e.c0 >= e.set - 1e-9) && plays.filter((e) => e.act === 'goalkick').every((e) => e.s0.who === 0), 'GR-43 every restart is set up before it is taken, the goal kick by the goalkeeper'); }
// GR-44: an unmarked carrier uses the space: with a defender closing he gives it to a man in space, or runs into the
// lane with the most room, the marker coming out to meet him
{ const sp = plays.filter((e) => e.space), runs = plays.filter((e) => e.act === 'run' && e.s0.mk < 0);
  ok(sp.length / sims.length > 3 && sp.every((e) => !e.cross && e.s0.mk < 0), `GR-44 with a defender closing, the ball to the man in space (${(sp.length / sims.length).toFixed(1)} a match)`);
  let roomy = 0, n = 0; for (const m of sims.slice(0, 20)) { const L = G.lineups(m); for (const e of m.ev) if (e.act === 'run' && e.s0.mk < 0) { n++; const A = L[e.s0.team], D = L[1 - e.s0.team], len = e.s1.x - e.s0.x;
    const took = G.roomAt(e.s0.x, e.s0.y, A, D, [e.s0.x + len, e.s1.y]), straight = G.roomAt(e.s0.x, e.s0.y, A, D, [e.s0.x + len, e.s0.y]); if (took >= straight - 2.5) roomy++; } }
  ok(runs.length > 0 && roomy > n * 0.85, `GR-44 a run goes into the room, not at a defender (${((roomy / n) * 100).toFixed(0)}% at least as much room as straight on)`); }
// GR-29: a carrier who beats their mark with a shot on hits it at once, in the same move: no cover gets across first
{ const snaps = sims.flatMap((m) => m.ev.map((e, i) => [e, m.ev[i - 1]]).filter(([e]) => e.act === 'shot' && e.snap));
  ok(snaps.length > 0 && snaps.every(([e, was]) => was.act === 'face' && was.res === 'dodged' && was.shoots && was.s1.mk === -1 && was.s1.who === e.who && e.c0 === was.c1), 'GR-29 a shot straight off a beaten mark follows the juke with nothing between');
  ok(snaps.every(([e, was]) => was.c1 - was.c0 <= 3 && e.c1 - e.c0 - e.rest < 12), 'GR-29 the juke is quick and the ball is on its way at once');
  ok(G.snapChance(20, 0.5, 'fw', 0) === G.shootChance(20, 0.5, 'fw') && G.snapChance(20, 0.5, 'fw', 2) < G.snapChance(20, 0.5, 'fw', 0) && G.snapChance(20, 0.5, 'fw', 2) > G.snapChance(20, 0.5, 'fw', 0) * 0.7 && G.snapChance(10, 0.5, 'fw', 5) === 1, 'GR-29 outside the box defenders in the way make it a little less likely, no more; in the box it is always a shot');
  ok(G.snapChance(12, 0.5, 'mf', 0) === 1 && withRules({ shootBox: 0.5 }, () => G.snapChance(12, 0.5, 'mf', 0)) === 0.5 && G.snapChance(40, 0.5, 'fw', 0) === 0, 'GR-29 a mark beaten in the box always shoots (the tuner can lower it); never from out of range');
  const dodgedInBox = faces.filter((e) => e.res === 'dodged' && 100 - e.s1.x <= 6), took = dodgedInBox.filter((e) => e.shoots).length / Math.max(1, dodgedInBox.length);
  ok(took > 0.5, `GR-29 a mark beaten in the goal box is nearly always a shot (${(took * 100).toFixed(0)}%)`); }
// GR-30: a poke knocks the ball away from the carrier; knocked over the touchline it is out of play: a throw-in
{ const pokes = sims.flatMap((m) => m.ev.map((e, i) => [e, m.ev[i + 1], m.ev[i + 2]]).filter(([e]) => e.act === 'face' && e.res === 'poked'));
  const far = (e, n) => { const to = n.act === 'out' ? [n.tx, n.ty] : n.s1.team === e.s0.team ? [n.s1.x, n.s1.y] : [100 - n.s1.x, 1 - n.s1.y]; return Math.hypot(to[0] - e.s0.x, (to[1] - e.s0.y) * 60); };
  ok(pokes.length > 0 && pokes.every(([e, n]) => (n.act === 'loose' && n.why === 'poke') || n.act === 'out'), 'GR-30 a poked ball is loose, or out of play');
  { const ds = pokes.map(([e, n]) => far(e, n)).sort((a, b) => a - b), mid = ds[Math.floor(ds.length / 2)], clear = ds.filter((d) => d > 3).length / ds.length;
    ok(mid >= T.pokeMin && clear > 0.95, `GR-30 a poke knocks the ball away from the carrier (${mid.toFixed(1)} units in the middle; ${(clear * 100).toFixed(0)}% over three)`); }
  const outs = pokes.filter(([, n]) => n.act === 'out'), share = outs.length / pokes.length;
  ok(share > 0.08 && share < 0.5, `GR-30 some pokes go out of play (${(share * 100).toFixed(0)}%)`);
  ok(outs.every(([e, n, th]) => (n.ty === 0 || n.ty === 1) && (th.act === 'whistle' || (th.act === 'throwin' && th.s0.team === e.s0.team && th.s1.team === e.s0.team && Math.abs(th.s0.x - n.tx) < 1e-9 && (th.s0.y < 0.05) === (n.ty === 0) && th.s1.who !== th.s0.who && th.s1.y > 0.05 && th.s1.y < 0.95))), 'GR-30 out over the touchline: a throw-in to the side that had it, from where it went out, to a teammate in the field');
  ok(outs.every(([e, n]) => (n.ty === 0) === (e.s0.y < 0.5)), 'GR-30 it goes out over the nearer touchline, never across the middle');
  ok(['tv.gl.call.out', 'tv.gl.call.throwin'].every(named), 'GR-30 out of play and the throw-in are called'); }
ok(plays.filter((e) => e.act === 'keeper').every((e) => (e.res === 'won') === (e.s1.who === 0 && e.s1.team !== e.s0.team)), 'GR-17 a goalkeeper coming out wins it, or is beaten');
ok(plays.filter((e) => e.act === 'shot' && e.open).every((e) => e.res !== 'caught' && e.res !== 'parried'), 'GR-17 an open goal cannot be saved');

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
ok(Math.abs(G.phaseLen(2) - G.phaseLen(0) / 2) < 1e-9, 'GR-21 a period of extra time is half a half');
// GR-22, GR-23, GR-24: the shootout
{ const pens = withRules({ missBase: 1, missPer: 0, keeperOut: 0, keeperRead: 1, foulTackle: 0, foulPoke: 0, yellowTackle: 0, yellowPoke: 0 }, () => G.simulate(4243)); // (nearly every shot missed (a miss is 92% at most): 0-0, to penalties)
  ok(pens.end === 'pens' && pens.kicks, 'GR-22 a 0-0 goes to penalties');
  const k = pens.kicks, n = [k[0].length, k[1].length], g = pens.pens;
  ok(n.every((x) => x >= 3) && g[0] !== g[1] && (n[0] <= 5 && n[1] <= 5 ? true : n[0] === n[1]), 'GR-22 five each, then one each until one leads');
  const kicks = pens.ev.filter((e) => e.act === 'pen');
  { const Lk = G.lineups(pens)[kicks[0].team], order = G.penOrder(Lk), mine = kicks.filter((e) => e.team === kicks[0].team).map((e) => e.who);
    ok(mine.every((w, n) => w === order[n % 11]) && Lk.roles[order[0]] === 'fw' && order.map((i) => Lk.roles[i]).join('').replace(/(fw)+(mf)+(df)+gk/, '') === '', 'GR-24 the forwards kick first, then the midfielders, in the side\'s own formation'); }
  ok(G.PEN_ORDER[10] === 0 && G.PEN_ORDER.slice(6, 10).every((i) => G.FORMATION[i] === 'df'), 'GR-24 the defenders, then the goalkeeper eleventh');
  ok(pens.winner === (g[0] > g[1] ? 0 : 1), 'GR-22 the shootout decides it'); }
{ let miss = 0, save = 0, n = 0; for (let s = 1; s < 400; s++) { const m = withRules({ missBase: 1, missPer: 0, keeperOut: 0, keeperRead: 1, foulTackle: 0, foulPoke: 0, yellowTackle: 0, yellowPoke: 0 }, () => G.simulate(s * 13)); for (const e of m.ev) if (e.act === 'pen') { n++; if (e.res === 'miss') miss++; if (e.res === 'saved') save++; } }
  ok(Math.abs(miss / n - 0.1) < 0.025 && Math.abs(save / (n - miss) - 1 / 6) < 0.03, `GR-23 penalties: ${(miss / n * 100).toFixed(1)}% missed, ${(save / (n - miss) * 100).toFixed(1)}% of the rest saved`); }

// GS-1: the same seed plays the same match
ok(JSON.stringify(G.simulate(777)) === JSON.stringify(G.simulate(777)), 'GS-1 the same seed plays the same match');
// GS-7 (as a check on the tuning): matches score like football
{ const goals = sims.reduce((a, m) => a + m.reg[0] + m.reg[1], 0) / sims.length, level = sims.filter((m) => m.reg[0] === m.reg[1]).length / sims.length;
  ok(goals > 1.8 && goals < 4, `GS-7 about ${goals.toFixed(2)} goals a match in normal time`); ok(level > 0.08 && level < 0.4, `GS-7 ${(level * 100).toFixed(0)}% level at full time`); }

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
  ok(G.simulate(ev.match.seed, ev.match.s, ev.match.formations).winner === ev.match.winner, 'GS-1 the kept match plays again from its seed');
  // GP-6: each club plays its own formation, kept with the match; the club's form (a number) is kept beside it, not over it
  ok(ev.match.formations.join() === ev.field.map((x) => CLUBS[x.club].formation).join() && ev.match.forms.every((f) => typeof f === 'number'), `GP-6 the match is played in the two clubs' formations (${ev.match.formations.join(' v ')})`);
  { const live = liveGame(ev, { name: 'Globall' }), scr2 = screen(TV_W, TV_H); let threw = null; try { for (let s2 = 0; s2 < live.total; s2 += 7.3) live.draw(scr2, s2); } catch (x) { threw = x.message; }
    ok(!threw, `GP-6 the Book's own match draws start to finish in its clubs' formations${threw ? ` (${threw})` : ''}`); }
  ok(ev.match.records.every((r, i) => r.join() === R.clubRecord(ev.field[i].name).join()), 'GC-3 the records as they stood when the bet went on');
  const before = run.purse, ticket = R.finishAndCheck(run, ev.key);
  ok(ticket && ev.done && ev.winner === ev.match.winner && run.purse === before + ticket.pay && R.finishAndCheck(run, ev.key) === null, 'TV-10 watched to the end and checked it settles once, with the TV\'s winner'); }
{ const field = [{ p: 0.5, win: 0.5 }, { p: 0.5, win: 0.5 }], want = (() => { const xs = [0x61c88647, 1, 2, 3].map((sd) => G.globChances(G.strengthsFor(0.5), sd)[0]); return Object.fromEntries(Object.keys(xs[0]).map((k) => [k, xs.reduce((a, x) => a + x[k], 0) / xs.length])); })(); // (each bet's chance as the Book samples it, at the strengths the match is played at: docs/BOOK.md BK-1)
  for (const [market, real] of [['win', 0.5], ['reg', want.reg], ['by2', want.by2]]) {
    let hits = 0; const N = 400; for (let s = 1; s <= N; s++) { const m = G.script(s * 7919, field, { pick: 0, market }); if (G.globHit(m, 0, market)) hits++; }
    ok(Math.abs(hits / N - real) < 0.09, `GS-3 ${market} comes in about as often as its odds say (${hits}/${N} against ${real})`);
  } }
// GS-4: the odds lean to form and the records; by default the match is a coin flip
{ const hot = CLUBS.find((c) => c.form === 2), cold = CLUBS.find((c) => c.form === -2);
  ok(R.globallPrice(hot.name, cold.name) > 0.6 && R.globallPrice(cold.name, hot.name) < 0.4, 'GS-4 the odds lean to the club in form');
  ok(T.trueOdds === 1 && R.globallChance(0.7) === 0.7, 'GS-4 by default a side wins as often as priced (docs/BOOK.md BK-1)'); }
// GC-3, GC-4: a settled match counts for both clubs, and the league plays too
{ const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const run = R.newRun('hustler', 'standard', 52); run.phase = 'floor'; R.enterFloor(run, 2); run.purse = 1e7;
  const ev = R.bookEvent(run, 'globall'); run.fs.book.events.push(ev);
  const before = ev.field.map((x) => R.clubStats(x.name)); R.placeBet(run, ev.key, 1, run.fs.book.min); R.settleWatched(run, ev.key);
  const after = ev.field.map((x) => R.clubStats(x.name)), w = ev.winner;
  ok(after[w].w === before[w].w + 1 && after[1 - w].l === before[1 - w].l + 1, 'GC-3 the winner gains a win, the loser a loss');
  ok(after[0].gf - before[0].gf === ev.match.score[0] && after[1].gf - before[1].gf === ev.match.score[1], 'GC-3 the goals count');
  // (GC-4 since the season's calendar (SL-1) the league plays by the day's games: the early ones as the day begins, the
  // rest on the Book's slates, played when a floor is left if nobody bet them)
  for (let fl = 1; fl <= 4; fl++) { const r2 = R.newRun('hustler', 'standard', 52), sl = R.slateFor(r2.day ?? 0, fl).filter((g) => g.sport === 'globall'); if (!sl.length) continue;
    r2.phase = 'floor'; R.enterFloor(r2, fl); const names = sl.flatMap((g) => g.pair), b4 = names.map((n) => R.clubStats(n)); R.closeSlate(r2); const af = names.map((n) => R.clubStats(n));
    ok(names.every((n, i) => af[i].w + af[i].l === b4[i].w + b4[i].l + 1), 'GC-4 the rest of the league played too: the slate\'s games nobody bet on, as the floor is left'); break; }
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
  // the channel draws every beat in the six tones, and uses them all over a match
  const ch = globallChannel(bc, { clubs: [0, 1], records: [[1, 2], [3, 4]], forms: [0, 1] }), scr = screen(TV_W, TV_H), tones = new Set();
  for (const b of bc.beats) { ch.draw(scr, b.t + b.dur / 2); ok(scr.px.every((c) => c >= 0 && c < 6), `TV-6 ${b.kind} drawn in the six tones`); for (const c of scr.px) tones.add(c); }
  ok(tones.size === 6, 'TV-6 a match uses all six tones'); }
// GB-29 … GB-34: restarts set up, the corner from behind the taker, the ball, the numbers, the breaks, home and away
{ const m = G.simulate(4), bc = G.broadcast(m), B = bc.beats, L = G.lineups(m);
  const setups = B.filter((b) => b.kind === 'setup'), kinds = new Set(setups.map((b) => b.set));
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
  { const et = G.simulate([...Array(400).keys()].find((k) => G.simulate(k + 1).end === 'pens') + 1), eb = G.broadcast(et).beats, titles = eb.filter((b) => b.kind === 'stats').map((b) => b.title);
    ok(titles.join() === 'ht,reg,aet,pens', `GB-32 numbers at half time, before extra time, before the penalties, at the end (${titles.join()})`);
    // GB-33: back from each break, the match's goals so far (or its chances), then the score
    const backs = eb.map((b, i) => [b, i]).filter(([b], n, all) => b.kind === 'ad' && n > 0).map(([, i]) => i);
    ok(backs.length === 3 && backs.every((i) => { let j = i + 1; while (eb[j].kind === 'recap') j++; return eb[j].kind === 'update' && j > i + 1 && eb[j + 1].scene !== 'ad'; }), 'GB-33 back from each break: this match again, then the score');
    ok(eb.filter((b) => b.kind === 'recap').every((b) => b.from < b.t && eb.some((x) => (x.kind === 'shot' || x.kind === 'spot') && x.t >= b.from && x.t < b.from + b.dur)), 'GB-33 the recap is of this match\'s own chances'); }
  { const gm = G.simulate(5), gb = G.broadcast(gm).beats, half = gb.findIndex((b) => b.kind === 'update'), before = gb.slice(0, half).filter((b) => b.kind === 'shot' && b.e.res === 'goal' || b.kind === 'spotRes' && b.e.res === 'goal').length, shown = gb.slice(0, half).filter((b) => b.kind === 'recap').length;
    ok(before === 0 || shown === Math.min(G.RECAP_MAX, before), `GB-33 the goals so far are all shown again (${shown} of ${before})`); }
  // GB-34: home and away: the first club's crowd cheers its side's steals and chances, jeers the visitors'
  const steals = B.filter((b) => b.e?.act === 'face' && ['tackled', 'poked'].includes(b.e.res) && b.scene === 'pitch');
  ok(steals.length > 0 && steals.every((b) => b.cheer === 1 - b.e.s0.team), 'GB-34 the crowd is up for a steal (the home end cheering, or jeering the visitors\')');
  // GB-16: the match display in the top left, LIVE in the top right; the period by the clock
  const ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H), mid = B.find((b) => b.kind === 'run' && b.ph === 1); ch.draw(scr, mid.t + 0.1);
  ok(scr.px[SAFE_Y * TV_W + SAFE_X - 2] === 3 && scr.px[SAFE_Y * TV_W + TV_W - 2] === 3 && scr.px[60 * TV_W + 3] !== 3, 'GB-16 the match display top left, LIVE top right');
  ok(['0', '1', '2', '3'].every((p) => named(`tv.gl.period.${p}`)), 'GB-16 each period has its name by the clock'); }
// GB-24 … GB-28: how the 22 move on the stadium camera, over a whole match (one with a man sent off)
{ let seed = 1, m = null; for (; seed < 400; seed++) { m = G.simulate(seed); if (m.off.some((o) => o.length)) break; }
  const bc = G.broadcast(m), mo = movement(bc), B = bc.beats, Y = SPEEDS.yu, sp = (a, b, dt) => Math.hypot(a.x - b.x, (a.y - b.y) * Y) / dt;
  let n = 0, quick = 0, jump = 0, angles = [], boxOut = 0, boxed = 0, through = [], goneSeen = false;
  const sentAt = B.findIndex((b) => b.e?.act === 'card' && b.e.card !== 'yellow'), sent = sentAt >= 0 ? B[sentAt].e : null;
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; if (b.scene !== 'pitch' || !b.ball || !b.e) continue;
    const N = Math.max(1, Math.ceil(b.dur * SPEEDS.fps)); let prev = mo.at(i, 0, b.t).ps;
    for (let f = 1; f <= N; f++) {
      const cur = mo.at(i, f / N, b.t + (f / N) * b.dur).ps, dt = b.dur / N;
      for (const p of cur) { const q = prev.find((x) => x.team === p.team && x.i === p.i); if (!q) continue; const v = sp(p, q, dt); n++; if (v > SPEEDS.sprint * 1.05) quick++; if (v > SPEEDS.sprint * 1.7) jump++; }
      if (sent && i > sentAt && cur.some((p) => p.team === sent.team && p.i === sent.by)) goneSeen = true;
      prev = cur;
    }
    const e = b.e;
    if (e.act === 'face' && e.s0.mk >= 0) { // (in the box-out: where the marker stands, and the ball against them both)
      const fr = mo.at(i, BOX_OUT * 0.6, b.t), c = fr.ps.find((p) => p.team === e.s0.team && p.i === e.s0.who), mk = fr.ps.find((p) => p.team !== e.s0.team && p.i === e.s0.mk);
      if (c && mk) {
        const fwd = G.attacksRight(e.s0.team, b.ph) ? 1 : -1, first = !(B[i - 1]?.e?.act === 'face' && B[i - 1].e.s1?.mk === e.s0.mk && B[i - 1].e.s1?.who === e.s0.who);
        if (first) angles.push(Math.atan2(Math.abs(mk.y - c.y) * Y, (mk.x - c.x) * fwd)); // (where the mark lands, at its first faceoff)
        const d = (a, z) => Math.hypot(a.x - z[0], (a.y - z[1]) * Y); boxed++; if (d(mk, fr.ball) > d(c, fr.ball)) boxOut++;
      }
      if (e.m === 'tackle' && e.res === 'pass') { const end = mo.at(i, 1, b.t + b.dur), tk = end.ps.find((p) => p.team !== e.s0.team && p.i === e.s0.mk); if (tk) through.push(Math.hypot(tk.x - end.ball[0], (tk.y - end.ball[1]) * Y)); }
    }
  }
  ok(jump === 0 && quick / n < 0.03, `GB-24 nobody moves faster than a flat-out sprint (${((quick / n) * 100).toFixed(2)}% of the time over it, ${jump} jumps)`);
  const ahead = angles.filter((a) => a < Math.PI / 3).length / angles.length, side = angles.filter((a) => a >= Math.PI / 3 && a <= (2 * Math.PI) / 3).length / angles.length, behind = 1 - ahead - side;
  ok(angles.length > 25 && side > 0.15 && behind > 0.15 && ahead > 0.15, `GB-25 marks come from every angle (${angles.length}: ahead ${(ahead * 100).toFixed(0)}%, beside ${(side * 100).toFixed(0)}%, behind ${(behind * 100).toFixed(0)}%)`);
  ok(boxed > 50 && boxOut / boxed > 0.9, `GB-26 in the box-out the carrier is between his marker and the ball (${((boxOut / boxed) * 100).toFixed(0)}%)`);
  for (let sd = 1; sd < 12 && !through.length; sd++) { const b2 = G.broadcast(G.simulate(sd)), m2 = movement(b2); b2.beats.forEach((b, i) => { const e = b.e; if (b.scene === 'pitch' && e?.act === 'face' && e.m === 'tackle' && e.res === 'pass') { const end = m2.at(i, 1, b.t + b.dur), tk = end.ps.find((p) => p.team !== e.s0.team && p.i === e.s0.mk); if (tk) through.push(Math.hypot(tk.x - end.ball[0], (tk.y - end.ball[1]) * Y)); } }); } // (none in that match: from others)
  ok(through.length > 0 && through.every((d) => d > 5), `GB-27 a tackle that misses the pass goes through where the ball was, not after it (${through.length} seen)`);
  ok(sent && !goneSeen, 'GB-28 a player sent off is gone from the pitch'); }
// GB-18: about 15 minutes on screen for a match settled in normal time
{ const lens = []; for (let s = 1; s < 30; s++) { const m = G.simulate(s * 31); if (m.end === 'reg') lens.push(G.broadcast(m).total / 60); }
  const avg = lens.reduce((a, b) => a + b, 0) / lens.length; ok(avg > 13 && avg < 20, `GB-18 a match runs about ${avg.toFixed(1)} minutes on screen`); }
// GB-9: before a bet, the studio show: goals from around the league, the desk, commercials
// every close-up, celebration and view draws right through, start to end (a pose a celebration reaches only in its last
// second stopped the set there: the arms-back sprint's turn to the stand), over enough matches to see every kind
{ const scr = screen(TV_W, TV_H), seen = new Set(); let threw = null;
  for (let seed = 1; seed <= 14 && !threw; seed++) { const bc = G.broadcast(G.simulate(seed * 131)), ch = globallChannel(bc, { clubs: [seed % CLUBS.length, (seed + 1) % CLUBS.length] });
    for (const b of bc.beats) { if (b.scene === 'pitch' || b.scene === 'ad') continue; seen.add(b.close || b.scene);
      for (let s = b.t; s < b.t + b.dur && !threw; s += 1 / 6) { try { ch.draw(scr, s); } catch (e) { threw = `${b.close || b.scene} at ${(s - b.t).toFixed(2)}s of ${b.dur.toFixed(2)}: ${e.message}`; } } } }
  ok(!threw, `GB-3 every close-up draws from its first frame to its last${threw ? ` (${threw})` : ''}`);
  ok(['naruto', 'gutted', 'strike', 'punt', 'net', 'kickoff', 'final', 'stats'].every((k) => seen.has(k)), `GB-3 the close-ups were all seen (${[...seen].join(' ')})`); }
// GB-19, GB-22: every kind of strike, and the net view of every kind of shot (in, off the woodwork, past it, with the
// goalkeeper's play or into an open goal), draws from its first frame to its last
{ const scr = screen(TV_W, TV_H), bc = G.broadcast(G.simulate(131)), ch = globallChannel(bc, { clubs: [2, 5] }); let threw = null;
  const run = (b, o, e = {}) => { const keep = { ...b }, was = { ...b.e }; Object.assign(b, o); Object.assign(b.e, e); try { for (let s = b.t; s < b.t + b.dur; s += 1 / 12) { ch.draw(scr, s); if (!scr.px.every((c) => c >= 0 && c < 6)) threw ||= 'a tone'; } } catch (x) { threw ||= `${JSON.stringify(o)} ${JSON.stringify(e)}: ${x.message}`; } Object.assign(b, keep); Object.assign(b.e, was); };
  const st = bc.beats.find((b) => b.kind === 'strike'), net = bc.beats.find((b) => b.kind === 'netcam' && b.e.res === 'goal'), miss = bc.beats.find((b) => b.kind === 'netcam' && b.e.res === 'miss');
  for (const how of ['shot', 'header', 'tap']) for (const fed of [null, 'pass', 'corner']) run(st, { how, fed });
  for (const target of G.TARGETS) for (const dive of [...G.TARGETS, null]) for (const side of [0, 1]) if (dive !== target) run(net, { side }, { target, dive, open: dive === null });
  for (const target of ['wide', 'over']) for (const bonk of [true, false]) for (const side of [0, 1]) run(miss, { bonk, side }, { target });
  ok(st && net && miss && !threw, `GB-19, GB-22 every strike and every net view draws${threw ? ` (${threw})` : ''}`); }
// GB-9: a studio show keeps the seconds of each match it replays, not the match; a clip cut out plays as it did in the whole
{ const scr = screen(TV_W, TV_H), scr2 = screen(TV_W, TV_H), bc = G.broadcast(G.script(977, [{ p: 0.5 }, { p: 0.5 }])), cs = G.highlights(bc).slice(0, 2), cut = cutTo(bc, cs);
  const full = globallChannel(bc, { clubs: [0, 3] }, { replay: true }), part = globallChannel(cut, { clubs: [0, 3] }, { replay: true }); let same = cs.length > 0;
  for (const c of cs) for (let s = c.t0; s < c.t1; s += 0.25) { full.draw(scr, s); part.draw(scr2, s); if (scr.px.some((v, i) => v !== scr2.px[i])) same = false; }
  ok(same, 'GB-9 a highlight cut from its match plays pixel for pixel as in the whole match');
  ok(cut.beats.length < bc.beats.length / 4 && !cut.match.ev, `GB-9 the studio keeps only the beats its clips play (${cut.beats.length} of ${bc.beats.length})`);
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
  // drawn from every side, and each animal's head in the round, in the six tones; a head has its two sides
  const scr = screen(TV_W, TV_H), look = { skin: 4, sleeve: 0, suit: 0, thigh: 3, legs: 0, shoes: 3 }; let drew = true, sizes = [];
  for (const [i, animal] of ANIMALS.entries()) for (const yaw of [0, 0.8, Math.PI / 2, 2.4, Math.PI, -Math.PI / 2]) { scr.fill(1); athlete(scr, POSES.r1, look, { x: 80, y: 100, z: 2.9, yaw, pitch: i % 2 ? 0.3 : 0, head3: head3(animal), pat: 'stripes', accent: 1, build: Object.values(BUILDS)[i % 2] });
    const inked = scr.px.reduce((a, c) => a + (c !== 1 ? 1 : 0), 0); if (!scr.px.every((c) => c >= 0 && c < 6) || inked < 400) drew = false; if (i === 0) sizes.push(inked); }
  ok(drew && ANIMALS.every((a) => HEADS3[a]?.length >= 3), 'TV-12 the athlete draws from every side, with each of the twelve heads in the round');
  ok(Math.max(...sizes) > Math.min(...sizes) * 1.15, 'TV-12 square on, the body is broader than side on'); }
// GB-23: a goal in the studio show is seen from another camera in the ground, drawn right through in the six tones;
// the live match keeps the stadium camera
{ const scr = screen(TV_W, TV_H), scr2 = screen(TV_W, TV_H); let threw = null, differ = 0, shots = 0;
  for (const seed of [977, 131, 262]) { const bc = G.broadcast(G.script(seed, [{ p: 0.5 }, { p: 0.5 }])), live = globallChannel(bc, { clubs: [0, 3] }), hl = globallChannel(bc, { clubs: [0, 3] }, { replay: true });
    for (const c of G.highlights(bc)) { shots++; for (let s = c.t0; s < c.t1 && !threw; s += 0.2) { try { hl.draw(scr, s); live.draw(scr2, s); } catch (e) { threw = e.message; } if (!scr.px.every((v) => v >= 0 && v < 6)) threw ||= 'a tone'; }
      hl.draw(scr, c.t0 + 0.1); live.draw(scr2, c.t0 + 0.1); if (scr.px.some((v, i) => v !== scr2.px[i])) differ++; } }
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
  for (const seed of [1, 4, 7, 9, 11]) { const m = G.simulate(seed), bc = G.broadcast(m), B = bc.beats, O = bc.overlays, ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H), scr2 = screen(TV_W, TV_H);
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
      for (const k of [0.1, 0.5, 0.9]) { try { ch.draw(scr, o.t0 + o.dur * k); } catch (e) { threw = e.message; } }
      // (the live picture in the corner is the match, under the replay)
      plain.draw(scr2, o.t0 + o.dur * 0.5); ch.draw(scr, o.t0 + o.dur * 0.5); if (scr.px.some((v, i) => v !== scr2.px[i])) inset++;
    }); }
  ok(saves > 0 && saveRp >= saves * 0.6, `GB-35 a save is shown again close up, the dive (${saveRp} of ${saves}; the rest found no calm moment in time)`);
  ok(cards > 0 && cardRp === cards && !threw, `GB-35 every booking's foul is shown again close up (${cardRp} of ${cards})${threw ? ` ${threw}` : ''}`);
  ok(all > 0 && placed === all && gap === all && !clash && inset === all, `GB-37 every replay plays over live play in a calm moment or its own restart's set-up, never straight after, one at a time (${placed} placed, ${gap} after a gap, ${clash} overlapping, of ${all})`); }
// GB-46, GB-47, BC-31: the close-ups are cameras on the game going on: the match's clock runs through every beat of it,
// no close-up is a beat of its own after a faceoff, the players carried on through every cut (nobody where the last
// play did not leave them when the picture comes back), and a close-up is drawn from a camera in the ground
{ let stopped = 0, duels = 0, jumps = 0, worst = 0, closes = 0, drawn = 0, threw = null;
  for (const seed of [2, 5, 8]) { const m = G.simulate(seed), bc = G.broadcast(m), B = bc.beats, mo = movement(bc), ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H);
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
  for (const seed of [1, 4, 5, 7]) { const bc = G.broadcast(G.simulate(seed)), at = (sec) => bc.beats.findLast((b) => b.t <= sec + 1e-9);
    for (const c of G.highlights(bc)) { kinds.add(c.kind); if (at(c.t0 + 0.05).scene !== 'pitch') onPitch = false; }
    for (const m of momentsOf('globall', bc)) mk.add(m.kind); }
  ok(['goal', 'card', 'freekick', 'corner'].every((k) => kinds.has(k)) && onPitch, `GB-9 the studio's clips: goals, bookings, free kicks and corners, each opening on the pitch (${[...kinds].join(' ')})`);
  ok(['card', 'freekick', 'corner'].every((k) => mk.has(k) && named(`tv.hl.kind.globall.${k}`)), 'HL-2 bookings, free kicks and corners are moments of a match'); }
// GR-18: a punt's scramble starts where it came down, not back at the goalkeeper
ok(sims.every((m) => m.ev.every((e, i) => e.act !== 'punt' || e.boot === undefined || !m.ev[i + 1] || m.ev[i + 1].act !== 'loose' || Math.abs(m.ev[i + 1].s0.x - e.tx) < 1e-9)), 'GR-18 a punt lands, and the scramble for it starts there');
// GB-19: a goal crosses the line between the posts (never in through the side netting); a miss wide goes past the post
// and away, clear of the net
{ let goals = 0, inside = 0, wides = 0, clear = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const b of G.broadcast(G.simulate(seed)).beats) {
    if (b.kind !== 'shot') continue; const [x0, y0, x1, y1] = b.ball, g = x1 > 50 ? 100 : 0, at = y0 + ((y1 - y0) * (g - x0)) / (x1 - x0);
    if (b.e.res === 'goal') { goals++; if (at > 0.444 && at < 0.556 && y1 > 0.44 && y1 < 0.56) inside++; }
    if (b.e.res === 'miss' && b.e.target === 'wide') { wides++; if ((at < 0.444 || at > 0.556) && (y1 < 0.444 || y1 > 0.556) && Math.abs(x1 - g) > 2) clear++; } }
  ok(goals > 0 && inside === goals, `GB-19 every goal goes in between the posts (${inside} of ${goals})`);
  ok(wides > 0 && clear === wides, `GB-19 every miss wide goes past the post and clear of the net (${clear} of ${wides})`); }
// GB-26, AN-28: a dribbled ball runs on ahead of its man, from one touch to the next, and never comes back to him on its own
{ let back = 0, n = 0;
  for (const seed of [4, 6, 8]) { const bc = G.broadcast(G.simulate(seed)), mo = movement(bc);
  bc.beats.forEach((b, i) => { if (b.kind !== 'run' || b.scene !== 'pitch') return; const dir = Math.sign(b.ball[2] - b.ball[0]) || 1; let prev = null;
    for (let k = 0.05; k < 0.95; k += 0.03) { const x = mo.at(i, k, b.t + k * b.dur).ball[0]; if (prev != null) { n++; if ((x - prev) * dir < -0.15) back++; } prev = x; } }); } // (the path itself may curve a touch where one run eases into the next)
  ok(n > 100 && back <= n * 0.005, `GB-26 a dribbled ball never runs back to the foot (${back} of ${n} steps)`); }
// GB-2: a goalkeeper stood is set, arms out wide (never the outfield stand, which reads as hands on head)
ok(SPR.set && SPR.set[2].startsWith('s') && SPR.set[2].endsWith('s'), 'GB-2 a goalkeeper stood is set, arms out wide');
// GB-36: a goal again, slowed: cued a moment before the shot in the play it came from, held, then slowly, marked Slow mo
{ const bc = G.broadcast(G.simulate(4)), B = bc.beats, sl = B.filter((b) => b.kind === 'slowmo'), goals = B.filter((b) => b.kind === 'shot' && b.e.res === 'goal');
  ok(sl.length === goals.length && sl.every((b) => b.replay && b.hold > 0 && b.speed < 0.6 && goals.some((g) => b.from < g.t && b.from >= g.t - G.SLOW.before - 1e-6) && B.findLast((x) => x.t <= b.from + 1e-9).scene === 'pitch'), `GB-36 every goal again, slowed, from a moment before the shot (${sl.length} of ${goals.length})`);
  // (looked at once the station's stinger has gone by, BR-2)
  const ch = globallChannel(bc, { clubs: [0, 1] }), a = screen(TV_W, TV_H), c = screen(TV_W, TV_H), b0 = sl[0]; ch.draw(a, b0.t + 0.45); ch.draw(c, b0.t + b0.hold * 0.95);
  ok(a.px.every((v, i) => v === c.px[i] || i < 12 * TV_W || i > 108 * TV_W), 'GB-36 the slowed replay holds on its cue before it moves');
  // HL-3: the post-game close-ups frame on the ball and the feet round it
  const sh = B.find((b) => b.kind === 'run'), f = ch.focus(sh.t + sh.dur / 2); ok(f && f[0] >= 0 && f[0] <= TV_W && f[1] > 20 && f[1] < 110, 'HL-3 the close-ups know where the ball is on the picture'); }
// GL-1: everyone tires (the busy and the midfield most), and tired players come off at a stoppage in the second half or
// extra time for a bench player of their place (or the next), never more than the side may make, nor at a penalty; the
// minutes add up: eleven on the pitch the whole match, a substitute's from when he came on
{ let ok1 = true, ok2 = true, ok3 = true, subs = 0, tiredLast = 0, n = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const m = G.simulate(seed, [0, 0], ['4-4-2', '3-5-2']), L = G.lineups(m), used = [0, 0], wins = [0, 0];
    for (const e of m.ev) for (const c of e.changes || []) {
      wins[c.team]++; if (e.ph < 1 || e.act === 'penalty' || e.act === 'pen') ok1 = false;
      for (const g of c.subs) { if (g.move) continue; used[c.team]++; subs++; const role = L[c.team].roles[g.slot], benchRole = G.BENCH_ROLES[g.on - 11]; if (g.on < 11 || role === 'gk' || ![role, ...({ fw: ['mf'], mf: ['fw', 'df'], df: ['mf'] }[role])].includes(benchRole)) ok2 = false; }
    }
    const et = m.end !== 'reg' ? 1 : 0; if (used.some((u) => u > T.subs + et) || wins.some((w) => w > T.subWindows + et)) ok1 = false;
    const sh = statsOf('globall', m, { clubs: [0, 10] }), expect = (G.phaseLen(0) * 2 + (m.end !== 'reg' ? G.phaseLen(2) * 2 : 0)) / 60;
    for (const t of [0, 1]) { const mins = sh.players[t].reduce((a, p) => a + p.line.min, 0), red = m.off[t].length; if (!red && Math.abs(mins - 11 * expect) > 11) ok3 = false; }
    n++; tiredLast += m.legs.flat().filter((v) => v < 0.75).length;
  }
  ok(subs / n / 2 > 1.5 && subs / n / 2 < 5.5 && ok1, `GL-1 tired players come off in the second half and extra time, within the side's subs and stoppages (${(subs / n / 2).toFixed(1)} a side a match)`);
  ok(ok2, 'GL-1 a substitute comes on for a man of his own place (or the next place up or back), never for the goalkeeper');
  ok(ok3, 'GL-1 the minutes add up: eleven men the whole match, a substitute\'s from when he came on');
  ok(tiredLast / n > 4, `GL-1 by the end, players are tiring (${(tiredLast / n).toFixed(1)} a match below three quarters)`); }
// GL-1: fresher legs win more faceoffs and tired legs miss more: the same match played with fatigue off and on differs
{ const was = { ...T }; Object.assign(T, { tireRate: 0, tireWork: 0 }); const a = G.simulate(77); Object.assign(T, was); const b = G.simulate(77);
  ok(a.ev.every((e) => !(e.changes || []).some((c) => !c.pulled)) && b.ev.some((e) => e.changes), 'GL-1 nobody comes off without tiring (a goalkeeper pulled for an attacker late on is not a tired man)'); }
// GL-1: on the broadcast, a change: the board up close by the touchline, then the swap; the names from then on are the substitute's
{ let seen = false, named = true; const m = G.simulate(3), bc = G.broadcast(m), ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H);
  bc.beats.forEach((b, i) => { if (b.kind !== 'sub') return; seen = true; if (b.scene !== 'close' || bc.beats[i + 1].kind !== 'subRun') named = false; ch.draw(scr, b.t + b.dur / 2);
    const after = bc.beats.slice(i + 2).find((x) => x.on); for (const g of b.subs) if (!b.pulled && after.on[b.team][g.slot] !== g.on) named = false; }); // (a goalkeeper pulled: the board shows him off and the forward on, GL-2; who takes which place is the change's own)
  ok(seen && named, 'GL-1 a substitution on the screen: the board, the swap, and the substitute in his place after'); }
// GL-2: all out: a goal down in the last minutes, a side may take its goalkeeper off for a forward; a defender goes in
// goal, the forward takes his place, and the board shows the keeper off and the forward on
{ let seen = 0, right = true, board = true;
  for (let seed = 1; seed <= 200 && seen < 4; seed++) {
    const m = G.simulate(seed), L = G.lineups(m), i = m.ev.findIndex((e) => e.changes?.some((c) => c.pulled)); if (i < 0) continue; seen++;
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
  const pic = (tt) => { const s = screen(TV_W, TV_H); FLAG.drawFlag(s, 30, 10, 96, 60, tt, { poleTo: 110 }); return s.px.join(); }, shots = [0, 1.3, 2.6, 3.9, 5.2, 6.5, 7.8, 9.1].map(pic);
  ok(new Set(shots).size === shots.length, 'GB-38 the flag moves and never repeats a frame');
  const wd = [0, 10, 20, 30, 40].map((tt) => FLAG.windAt(tt).gust); ok(Math.max(...wd) - Math.min(...wd) > 0.1, 'GB-38 the wind rises and falls on its own, not a loop'); }
// GB-39: the season before the House is real: every club played 22, its goals are its players' goals, its record is its
// matches'; the introductions read a player's own numbers
{ let agree = true;
  for (const c of CLUBS) { const P = SEASON0.players[c.name], r = SEASON0.clubs[c.name], goals = Object.values(P).reduce((a, x) => a + (x.goals || 0), 0), gk = P[c.squad[0].name];
    if (r.w + r.l !== 22 || c.w !== r.w || c.gf !== r.gf || goals !== r.gf || gk.gp !== 22 || gk.gc !== r.ga) agree = false; }
  ok(agree, 'GB-39 the season before the House: 22 matches a club, its goals its players\' goals, its goals against its keeper\'s');
  const x = SEASON0.players[CLUBS[1].name][CLUBS[1].squad[9].name], lines = introLines('fw', x);
  ok(lines[2][1] === x.goals && lines[0][1].startsWith(String(x.gp)) && lines[1][1] === x.min, 'GB-39 a forward introduced with his apps, minutes and goals first');
  const m = G.script(16, [{ p: 0.5, club: 0 }, { p: 0.5, club: 1 }]), bc = G.broadcast(m), ch = globallChannel(bc, { clubs: [0, 1] }), scr = screen(TV_W, TV_H); let drew = true;
  for (const b of bc.beats) if (['tunnel', 'anthem', 'formation', 'player', 'lineup'].includes(b.kind)) for (const k of [0.2, 0.8]) { try { ch.draw(scr, b.t + b.dur * k); } catch (e) { drew = e.message; } }
  ok(drew === true, `GB-38, GB-39 the walk-out, the anthems and the introductions draw${drew === true ? '' : ` (${drew})`}`); }

// GS-6: every number is in the tuner, with a hover
for (const k of Object.keys(T)) ok(named(`tuner.globall.${k}`) && named(`help.tuner.globall.${k}`), `GS-6 ${k} is in the tuner with a hover`);

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, Globall: the pitch, the clubs, the rules, the bets and the broadcast');
