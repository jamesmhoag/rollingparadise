// Grid Iron on the Sports Book's TV (docs/GRIDIRON.md): the field and the teams, the kickoff, downs and distance, the
// calls and the conflicts, scoring, the clock, the bets and the broadcast's order. Each check names the requirement it
// covers.
import { MORE_HOUSES } from '../js/content/markconcepts.js';
import { TUNING } from '../js/content/tuning.js';
import * as GI from '../js/sport/gridiron.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import { screen, TV_W, TV_H, TONES } from '../js/ui/pix.js';
import { gridStats } from '../js/sport/stats.js';
import { momentsOf, gridCutOf, CUT_BAR, CUT_MAX } from '../js/sport/highlights.js';
import { wpaOf, statesOf } from '../js/sport/gridepa.js';
import { gridironChannel, gridironStudio, formation, _between, _playAt } from '../js/ui/channels/gridiron.js';
import { GRID, OFFENCE, DEFENCE, SQUAD, SKILLS } from '../js/content/gridteams.js';
import { KINDS as BEASTS } from '../js/content/beasts.js';
import { MASCOT_ART } from '../js/content/logoart.js';
import { KIT_PATTERNS } from '../js/content/clubs.js';
import { ANIMALS } from '../js/content/packers.js';
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.gridiron;
const named = (k) => !t(k).startsWith(k.split('.')[0] + '.');

// GI-0: on the wall, with its game and its bets
ok(D.SPORTS.some((s) => s.id === 'gridiron' && s.name === 'Grid Iron'), 'GI-0 the sport is named Grid Iron');
ok(R.tvGame('gridiron'), 'GI-0 Grid Iron has its game on the TV (its test card replaced)');
ok(R.marketsOf('gridiron').join() === 'win,by7,by14,spread', 'GS-2 the bets: to win, by 7, by 14, the spread');

// ---------- the field and the teams (Stage 20) ----------
ok(GI.LEN === 100 && Math.abs(GI.WID - 160 / 3) < 1e-9 && GI.END === 10, 'GF-1 the field: 100 yards by 53 1/3, end zones 10 deep');
ok(GI.dirOf(0, 1) === -GI.dirOf(0, 2) && GI.dirOf(0, 1) === -GI.dirOf(1, 1), 'GR-15 the sides attack opposite goals and change ends each quarter');
ok(GRID.length === 24 && new Set(GRID.map((x) => x.code)).size === 24, 'GT-3 GT-7 twenty-four teams, each its own code');
ok(GRID.every((x) => ['', '.side', '.front'].every((v) => MASCOT_ART[x.mascot + v]?.parts?.length)) && new Set(GRID.map((x) => x.mascot)).size === GRID.length && GRID.filter((x) => BEASTS[x.mascot]).length >= 4, 'GT-6f GT-7 every mascot its own, drawn in action, its head side on and face on; the ones that are Beast Racing\'s beasts run the half-time race');
ok(GRID.every((x) => x.stadium && KIT_PATTERNS.includes(x.kit.pattern) && ['light', 'dark'].includes(x.kit.shirt)), 'GF-2 every team has a stadium and a kit');
ok(GRID.every((x) => x.squad.length === 24 && x.squad.map((p) => p.pos).join() === SQUAD.join()), 'GT-1 a squad of 24: the offence, the defence, a kicker and a punter');
ok(OFFENCE.length === 11 && DEFENCE.length === 11, 'GT-1 eleven a side');
ok(GRID.every((x) => x.squad.every((p) => ANIMALS.includes(p.animal) && p.name.length <= 10 && p.num > 0)) && GRID.every((x) => new Set(x.squad.map((p) => p.animal)).size > 3), 'GT-1 every player one of the twelve animals, named and numbered; a squad mixes them');
ok(GRID.every((x) => x.squad.every((p) => ['spd', 'str', 'agi', 'hands', 'blk', 'rush', 'cov', 'tkl', 'arm', 'acc', 'leg', 'aim', 'disc', 'stam'].every((k) => p[k] > 0 && p[k] < 1))), 'GT-1 every player has his numbers');
ok(GRID.every((x) => x.squad[0].arm > x.squad[6].arm && x.squad[6].blk > x.squad[2].blk && x.squad[18].cov > x.squad[11].cov), 'GT-1 a position\'s numbers lean its way');
ok(GRID.every((x) => [x.run, x.aggr, x.blitz].every((v) => v >= 0 && v <= 1) && ANIMALS.includes(x.coach) && ANIMALS.includes(x.oc)), 'GT-2 GT-4 a way of playing, a head coach and a coordinator');

// ---------- the games ----------
const N = 80, games = Array.from({ length: N }, (_, n) => GI.simulate(Math.imul(n + 1, 7919) >>> 0, [0, 0], [n % 12, (n + 5) % 12]));
const all = games.flatMap((m) => m.ev), snaps = all.filter((e) => e.act === 'snap' && !e.try && e.o !== 'kneel');
const again = GI.simulate(7919, [0, 0], [0, 5]), lite = GI.simulate(7919, [0, 0], [0, 5], true);
ok(JSON.stringify(again.score) === JSON.stringify(games[0].score) && again.ev.length === games[0].ev.length, 'GS-1 the same seed plays the same game');
ok(JSON.stringify(lite.score) === JSON.stringify(again.score) && lite.winner === again.winner, 'GS-1 watching and not watching agree');
ok(games.every((m) => m.ev[0].act === 'toss'), 'GR-1 every game opens with the coin toss');
ok(games.every((m) => { const k = m.ev.find((e) => e.act === 'kick'); return k && k.rec === m.ev[0].rec; }), 'GR-1 the side the toss gives the ball receives the opening kickoff');
ok(games.filter((m) => m.ev[0].defer).length > N * 0.6, 'GR-1 the winner of the toss usually defers');
// GR-2 the kickoff
const kicks = all.filter((e) => e.act === 'kick' && e.kind === 'kick');
ok(kicks.length > N * 6, 'GR-2 kickoffs to open each half and after every score');
ok(kicks.filter((e) => e.res === 'tb').every((e) => e.spot === T.touchback), 'GR-2 into the end zone: a touchback to the 35');
ok(kicks.filter((e) => e.res === 'short').every((e) => e.land > 20 && e.spot === T.shortSpot) && kicks.filter((e) => e.res === 'oob').every((e) => e.spot === T.shortSpot), 'GR-2 short of the landing zone or out of bounds: the ball at the 40');
ok(kicks.filter((e) => e.res === 'ret').every((e) => e.land > -10 && e.land <= 20 && e.ret?.length), 'GR-2 a kick in the landing zone is returned (no fair catch there); one down in the end zone that comes back out is live (GR-2c)');
ok(kicks.some((e) => e.res === 'ret') && kicks.some((e) => e.res === 'tb'), 'GR-2 kicks are returned and taken for touchbacks');
ok(all.filter((e) => e.act === 'kick' && e.kind === 'free').length > 0 || all.filter((e) => e.safety).length === 0, 'GR-2b a safety is followed by a free kick');
const onside = all.filter((e) => e.act === 'kick' && e.kind === 'onside');
ok(onside.every((e) => typeof e.got === 'boolean'), 'GR-2a an onside kick is recovered by one side or the other');
// GR-3 GR-4 the calls
const by = (f) => { const o = {}; for (const e of snaps) { const k = f(e); if (k) o[k] = (o[k] || 0) + 1; } return o; };
const calls = by((e) => e.o), defs = by((e) => e.def);
ok(GI.PLAYS.filter((p) => p !== 'screen').every((p) => calls[p] > 0) && GI.DEFS.every((d) => defs[d] > 0), 'GR-3 GR-4 every play and every defence is called'); // (PC-1 the screen is an outside run's family now)
const passShare = (f) => { const x = snaps.filter(f); return x.filter((e) => !GI.RUNS.has(e.o)).length / Math.max(1, x.length); };
// (GR-3's lean by down and distance withdrawn with GK-2: the calls are what works against what is expected, GK-40; the split is the report's)
// Stage 24 the situation: down and distance, the field, the score and the time
{ const ctx = new Map(); for (const m of games) { let sc = [0, 0]; for (const e of m.ev) { if (e.act === 'snap') ctx.set(e, { lead: sc[e.off] - sc[1 - e.off], left: GI.quarterSecs(e.q) - e.t }); if (e.score) sc = e.score; } }
  const ps = passShare, late = (e) => e.q === 4 && ctx.get(e).left < 300;
  // GK-40 GK-43 (replacing GK-2's split) what is expected follows the film and today's calls over the situation's say, and the sheet is the four best, each its own concept
  { const SR = await import('../js/sport/gridread.js'), prior = { box: 1, zone: 1, man: 1, blitz: 1, prevent: 0 }, cls = '3:l:f';
    const P0 = SR.expected(null, null, prior, cls), P1 = SR.expected({ [cls]: { zone: 12 } }, { [cls]: { blitz: 3 } }, prior, cls), top = SR.bestFour([['a', 0.9, 'x'], ['b', 0.8, 'x'], ['c', 0.7, 'y'], ['d', 0.6, 'z'], ['e', 0.5, 'w'], ['f', 0.4, 'v']]);
    ok(Math.abs(P0.zone - 0.25) < 1e-9 && P0.prevent === undefined && P1.zone > 0.5 && P1.blitz > P1.man && top.map((x) => x[0]).join('') === 'acde', 'GK-40 GK-43 the expected calls follow their film and today\'s over the situation, and the sheet is the four best, each its own concept'); }
  const deepOf = (f) => { const x = snaps.filter((e) => f(e) && !GI.RUNS.has(e.o)); return x.filter((e) => e.o === 'deep').length / Math.max(1, x.length); };
  { const { playOf: PO } = await import('../js/content/gridplaybook.js'), rz = snaps.filter((e) => e.yl >= 80 && e.o === 'deep' && e.pid && !e.hail); ok(rz.every((e) => (PO(e.pid)?.room ?? 0) <= 100 - e.yl + 8) && deepOf((e) => e.yl >= 10 && e.yl < 40) > 0, `GK-3 GK-44 the red zone: no deep route needing more room than there is behind the defence (${rz.length} deep calls there, all with room); the rest of the field is the calls' own (GK-40)`); }
  ok(snaps.some((e) => e.play === 'draw') && snaps.filter((e) => e.play === 'draw').every((e) => e.o === 'in'), 'GK-1 a draw on a passing down'); }
// GR-6 the conflicts
const moves = snaps.flatMap((e) => e.moves || []);
ok(['cut', 'spin', 'stiff', 'sprint', 'tackle'].every((k) => moves.some((m) => m.kind === k)), 'GR-6 GM-10 runners cut, spin, stiff arm and outrun a tackler; and are tackled');
{ const T = snaps.filter((e) => e.thr && e.thr.tgt >= 0);
  ok(T.length && T.every((e) => e.thr.from[0] < 0), `GM-13l a passer throws only from behind the line (${T.filter((e) => e.thr.from[0] >= 0).length} thrown from past it)`);
  ok(T.every((e) => !(e.moves || []).some((m) => m.kind === 'scramble' && m.tt <= e.thr.t)), 'GM-13l a passer who has become a runner does not throw');
  ok(T.every((e) => e.thr.mv >= 0 && typeof e.thr.moving === 'boolean') && T.some((e) => e.thr.moving) && T.some((e) => !e.thr.moving), 'GM-28f every throw carries the passer\'s speed and whether he threw on the move: some set, some moving');
  ok(T.some((e) => e.thr.planted) && T.every((e) => !e.thr.planted || !e.thr.moving), `GM-28g a passer sets his feet before he throws when nobody would be on him first: a planted throw is a set one (${T.filter((e) => e.thr.planted).length} of ${T.length} planted)`); }
ok(snaps.some((e) => e.res === 'sack') && snaps.some((e) => e.kind === 'scramble') && snaps.some((e) => e.thr?.res === 'tip') && snaps.some((e) => e.thr?.res === 'away'), 'GR-6 sacks, scrambles, passes tipped at the line and thrown away');
ok(snaps.filter((e) => e.path).every((e) => e.path.every((p, i) => i === 0 || p[0] >= e.path[i - 1][0] - 1e-9)), 'GB-3 a carrier\'s path runs forward in time');
ok(snaps.filter((e) => e.res === 'tackle' && !e.pen).every((e) => e.moves?.some((m) => m.kind === 'tackle')), 'GR-6 a play that ends in a tackle names the tackler');
// GK-7 … GK-9, GM-22, GM-23: the checks at the line, the hot read, the help over the top and the green dog, the spike,
// the last play
{ const chk = snaps.flatMap((e) => (e.pre || []).filter((x) => x.kind === 'check')), left = (e) => GI.quarterSecs(e.q) - e.t;
  ok(chk.length > 0 && chk.every((x) => GI.callCountered(x.fromP, x.thinks) && x.toP !== x.fromP) && chk.filter((x) => !GI.callCountered(x.toP, x.thinks)).length > chk.length * 0.7, 'GK-7 the passer checks out of a call that will not work against what he reads (the call\'s table counters it) into one that will');
  ok(snaps.some((e) => e.dchk), 'GK-7 the defence checks again to meet it');
  // GK-10 at the line: the look, the shifts and the motion (one man at a time, never a lineman; the motion last, going
  // at the snap), the centre's slide, the defence's checks, the quick snap; man coverage shown only by a man defence
  // (or one that turned the read round)
  const pre = snaps.flatMap((e) => (e.pre || []).map((x) => ({ ...x, e })));
  ok(['look', 'shift', 'motion', 'check', 'dcheck', 'slide', 'quick'].every((k) => pre.some((x) => x.kind === k)), 'GK-10 the look, shifts, motion, checks both ways, the slide and the quick snap at the line');
  ok(pre.filter((x) => x.kind === 'shift' || x.kind === 'motion').every((x) => [1, 2, 3, 4, 5].includes(x.who)) && snaps.every((e) => (e.pre || []).filter((x) => x.kind === 'motion').length <= 1 && (!(e.pre || []).some((x) => x.kind === 'motion') || e.pre.filter((x) => x.kind !== 'quick').at(-1).kind === 'motion')), 'GK-10 only a back, a receiver or the end moves, one at a time, the motion last');
  ok(pre.filter((x) => x.kind === 'motion').every((x) => x.s <= 6 + 1e-9 && (!x.path || Math.hypot(x.path.at(-1) - x.path.at(-3), x.path.at(-2) - x.path.at(-4)) > 0.15)), 'GK-10 the man in motion is going at the snap (GK-10b: his own run, still moving as the ball is snapped)');
  ok(pre.filter((x) => (x.kind === 'shift' || x.kind === 'motion') && x.shows === true && x.res !== 'rev').every((x) => ['box', 'man', 'blitz'].includes(x.e.def) || pre.some((y) => y.e === x.e && y.kind === 'dcheck' && y.s < x.s)), 'GK-10 a man going with the shift shows man coverage');
  ok(pre.filter((x) => x.kind === 'quick').every((x) => x.e.tempo === 'hurry' || x.e.tempo === 'nohuddle'), 'GK-10 the quick snap, without a huddle');
  // GK-11 the huddle breaks with about 20 on the play clock; without one, they are set long before
  const hud = snaps.filter((e) => e.tempo === 'huddle'), nh = snaps.filter((e) => e.tempo === 'hurry' || e.tempo === 'nohuddle');
  ok(hud.length && hud.filter((e) => !e.newPers).every((e) => Math.abs(e.setPc + T.walkUp - T.huddleBreak) <= T.breakSpread + 1e-6 && e.pc < e.setPc), 'GK-11 a huddle breaks with about 20 on the play clock, the snap after they are set');
  ok(nh.length && nh.filter((e) => !e.newPers).every((e) => e.setPc >= Math.min((e.pc0 ?? 40) - 2, 40 - T.hurrySet - 3) - 1e-6 && e.pc > (e.pc0 ?? 40) / 2), 'GK-11 with no huddle they are set and snap it with most of the play clock left (25 after a flag, GR-10b)');
  ok(moves.some((m) => m.kind === 'hot') && snaps.filter((e) => e.moves?.some((m) => m.kind === 'hot')).every((e) => e.def === 'blitz'), 'GM-23 the hot read, against the blitz only');
  ok(moves.some((m) => m.kind === 'greendog'), 'GM-22 a man-coverage defender whose man stays in to block comes after the passer');
  const spikes = snaps.filter((e) => e.o === 'spike'), hails = snaps.filter((e) => e.hail);
  ok(spikes.length > 0 && spikes.every((e) => e.res === 'inc' && e.down <= 2 && left(e) <= T.spikeSecs && (e.q === 2 || e.q === 4)), 'GK-8 the spike: chasing late, on first or second down');
  ok(hails.every((e) => left(e) <= T.lastPlay && (e.q === 2 || e.q === 4) && e.yl >= 40 && e.def === 'prevent'), 'GK-9 the heave only on the last play, against the prevent (when one comes up: a few in two hundred games)');
  ok(all.some((e) => e.act === 'fg' && (e.q === 2 || e.q === 4) && GI.quarterSecs(e.q) - e.t <= T.lastPlay && e.down < 4), 'GK-9 the last play in range: the kick, on any down'); }
// Stage 23: the matchups
{ const sq = GRID.flatMap((tm) => tm.squad), M4 = ['pow', 'agi', 'spd', 'tec'], all = (p, sk) => M4.reduce((a, m) => a + p.sk[sk][m], 0) / 4, avg = (pos, sk) => { const x = sq.filter((p) => pos.includes(p.pos)); return x.reduce((a, p) => a + all(p, sk), 0) / x.length; };
  ok(sq.every((p) => SKILLS.every((sk) => M4.every((m) => p.sk[sk][m] >= 0 && p.sk[sk][m] <= 1))), 'MX-2 every player has PAST in each of the ten skills');
  ok(sq.every((p) => new Set(SKILLS.map((sk) => all(p, sk).toFixed(2))).size >= 6) && new Set(sq.map((p) => JSON.stringify(p.sk.running))).size === sq.length, 'MX-2 a man differs from skill to skill, and no two men are alike');
  ok(avg(['LT', 'LG', 'C', 'RG', 'RT'], 'blocking') > avg(['DE', 'DT'], 'blocking') && avg(['DE', 'DT'], 'defending') > avg(['LT', 'LG', 'C', 'RG', 'RT'], 'defending') && avg(['RB', 'WR'], 'carrying') > avg(['CB', 'FS', 'SS'], 'carrying') && avg(['CB', 'FS', 'SS'], 'tackling') > avg(['RB', 'WR'], 'tackling') && avg(['K', 'P'], 'tackling') < avg(['WR'], 'tackling') && avg(['K', 'P'], 'kicking') > avg(['QB', 'WR', 'DE'], 'kicking') && avg(['QB'], 'passing') > avg(['WR', 'TE'], 'passing') && avg(['QB'], 'reading') > avg(['LT', 'RT'], 'reading'), 'MX-2 each position trained in its own skills: the offence better at the offence\'s, the defence at the defence\'s, the kickers at kicking'); }
// MX-4 … MX-10 the roll itself (js/sport/matchup.js), the same for every sport
{ const MX = await import('../js/sport/matchup.js'), { RNG } = await import('../js/util.js'), ph = MX.basicPhase();
  const rels = ph.plays.flatMap((p) => ph.counters.map((c) => MX.basicRel(p, c))), cnt = (r) => rels.filter((x) => x === r).length;
  ok(ph.plays.length <= 4 && cnt(MX.LOSE) === 4 && cnt(MX.ESCAPE) === 8 && cnt(MX.COUNTER) === 4 && ph.plays.every((p) => MX.basicRel(p, { m: p.m }) === MX.LOSE && MX.basicRel(p, { m: MX.OPPOSITE[p.m] }) === MX.COUNTER), 'MX-6 MX-7 the basic pattern: the matching counter loses, the opposite counters, the other two escape (a quarter, a half, a quarter)');
  const even = { pow: 0.5, agi: 0.5, spd: 0.5, tec: 0.5 }, man = (v, n = 1) => ({ val: v, lead: v, n }), rng = new RNG(5), N = 4000, tally = (f) => { const o = { lose: 0, escape: 0, counter: 0 }; for (let i = 0; i < N; i++) o[f().rel]++; return o; };
  const e0 = tally(() => MX.roll(rng, ph, man(even), man(even), { shift: 1 }));
  ok(Math.abs(e0.lose / N - 0.25) < 0.04 && Math.abs(e0.escape / N - 0.5) < 0.04 && Math.abs(e0.counter / N - 0.25) < 0.04, `MX-7 even men: a quarter won, a half escaped, a quarter countered (${e0.lose}/${e0.escape}/${e0.counter})`);
  ok(tally(() => MX.roll(rng, ph, man(even), null)).lose === N, 'MX-4 an engaged that cannot answer (a route, a spot): the play goes through');
  const strong = { pow: 0.9, agi: 0.9, spd: 0.9, tec: 0.9 }, weak = { pow: 0.2, agi: 0.2, spd: 0.2, tec: 0.2 }, s1 = tally(() => MX.roll(rng, ph, man(strong), man(weak), { shift: 1 }));
  ok(s1.counter < e0.counter * 0.5, `MX-9 the stronger in opposite traits moves the outcome his way (${s1.lose}/${s1.escape}/${s1.counter})`);
  let same = 0; for (let i = 0; i < N; i++) { const r = MX.roll(rng, ph, man(strong), man(weak), { shift: 1 }); if (r.play.m === r.counter.m && (r.shifted || r.rel !== MX.LOSE) || (r.play.m !== r.counter.m && MX.OPPOSITE[r.play.m] !== r.counter.m && r.shifted)) same++; }
  ok(same === 0, 'MX-9 the same or unrelated traits: the written outcome stands');
  const powMan = { pow: 0.95, agi: 0.1, spd: 0.1, tec: 0.6 }, picks = { pow: 0, agi: 0, spd: 0, tec: 0 }, ctrs = { pow: 0, agi: 0, spd: 0, tec: 0 }; for (let i = 0; i < N; i++) { const r = MX.roll(rng, ph, man(powMan), man(powMan)); picks[r.play.m]++; ctrs[r.counter.m]++; }
  ok(Object.values(picks).every((v) => Math.abs(v / N - 0.25) < 0.04) && Object.values(ctrs).every((v) => Math.abs(v / N - 0.25) < 0.04), `MX-7 every option as likely, whatever his numbers: no lean on the pick (${Object.values(picks).join('/')} and ${Object.values(ctrs).join('/')})`);
  const outs = { pow: 0, agi: 0, spd: 0, tec: 0 }; for (let i = 0; i < N; i++) outs[MX.roll(rng, ph, man(even), man(even), { out: ['pow', 'spd'] }).play.m]++;
  ok(outs.pow === 0 && outs.spd === 0 && Math.abs(outs.agi / N - 0.5) < 0.05, `MX-7 an option not open to him: evenly from the rest (${Object.values(outs).join('/')})`);
  ok(tally(() => MX.roll(rng, ph, man(even, 2), man(even, 1), { shift: 1 })).counter === 0, 'MX-10 one man against two cannot counter-punch them');
  ok(MX.sideValue([0.6, 0.5], 0.5) > MX.sideValue([0.6], 0.5) && MX.sideValue([0.6, 0.5], 0.5) === 0.85, 'MX-10 each extra man raises his side\'s number');
  { const { pastOf } = await import('../js/sport/gridsim.js'), mk = (ps, rn) => ({ sk: { passing: { pow: ps, agi: ps, spd: ps, tec: 0 }, running: { pow: rn, agi: rn, spd: rn, tec: 0 } } }), v = (pl) => pastOf(pl, 'throwOnRun', T).agi;
    ok(v(mk(0.8, 0.8)) > v(mk(0.8, 0.3)) && v(mk(0.8, 0.3)) > v(mk(0.3, 0.3)) && v(mk(0.8, 0.3)) < pastOf(mk(0.8, 0.3), 'passing', T).agi, 'GM-28g throwing on the run is his passing and running together: a good passer who runs well throws on the run best, a good passer who runs poorly worse than he throws set, a poor passer worst'); }
  const GM = TUNING.gridMatch, TR4 = ['pow', 'agi', 'spd', 'tec'];
  ok(Object.values(GM).every((tb) => TR4.every((m) => tb.plays[m]?.name && tb.plays[m]?.does && tb.counters[m]?.name && tb.counters[m]?.does && /^[LEC]{4}$/.test(tb.rel[m] ?? '')) && tb.phases >= 1 && tb.a && tb.b), 'MX-21 every Grid Iron matchup has four plays and four counters, each named and saying what it does, and every counter set against every play (L, E or C)');
  const tp = MX.tablePhase(GM.runblock); ok(tp.plays.length === 4 && tp.counters.length === 4 && tp.rel({ m: 'spd' }, { m: 'tec' }) === MX.COUNTER && tp.rel({ m: 'pow' }, { m: 'pow' }) === MX.LOSE, 'MX-21 a phase made from its table: its relations are the table\'s'); }
ok(moves.some((m) => m.kind === 'tackle' && m.n > 1) && moves.some((m) => m.kn === 'passrush' && m.n > 2), 'GM-5 matchups of more than two: gang tackles and double teams');
ok(['pancake', 'shed', 'beat', 'stoned', 'open', 'jumped'].every((k) => moves.some((m) => m.kind === k)), 'GM-6 GM-8 GM-14 blocks driven, shed, beaten and stoned; routes open and jumped');
ok(['fake', 'route', 'block', 'pump'].every((oi) => moves.some((m) => m.kind === 'check' && m.oi === oi)) && moves.some((m) => m.kind === 'check' && m.res === 'win') && moves.some((m) => m.kind === 'check' && (m.res === 'hold' || m.res === 'rev')), 'GM-20 reads at a distance: fakes, stems, blitz pickups and pump fakes, bitten on and read');
ok(moves.some((m) => m.kind === 'sack' && m.all?.length > 1) && moves.some((m) => m.kind === 'escape' || m.kind === 'stepup') && moves.some((m) => m.kind === 'slide'), 'GM-13 a gang sack goes down as one; a passer escapes the rush; a running passer slides');
ok(moves.some((m) => m.kind === 'adjust' && m.res === 'win') && moves.some((m) => m.kind === 'adjust' && m.res !== 'win') && snaps.some((e) => e.thr?.res === 'pbu'), 'GM-14 an off-target ball is a receiver against the throw; a defender off him must close the gap to play the ball');
ok(snaps.filter((e) => e.res === 'slide').every((e) => e.kind === 'scramble' || e.car === 0), 'GM-13 only a running passer slides');
ok(moves.some((m) => m.kind === 'slip') && moves.some((m) => m.kind === 'cut' && m.miss), 'GM-21 elusive men slip blocks and make tacklers miss in space');
{ const sq = GRID.flatMap((tm) => tm.squad), el = (pos) => { const x = sq.filter((p) => pos.includes(p.pos)); return x.reduce((a, p) => a + p.el, 0) / x.length; };
  ok(sq.every((p) => p.el >= 0 && p.el <= 1) && el(['WR', 'CB']) > el(['LT', 'LG', 'C', 'RG', 'RT', 'DT']) + 0.3, 'GM-21 receivers and corners elusive, linemen aggressive, each his own'); }
ok(snaps.filter((e) => e.o !== 'kneel' && e.tracks).length > snaps.length * 0.9 && snaps.filter((e) => e.tracks).every((e) => e.tracks.length === 22 && e.states.length === 22 && e.ball.length / 3 === e.tracks[0].length / 2), 'GM-18 every snap keeps where all twenty-two and the ball were, every tenth of a second');
{ const rets = games.flatMap((m) => m.ev.filter((e) => (e.act === 'kick' || e.act === 'punt') && e.res === 'ret'));
  ok(rets.length > 0 && rets.every((e) => e.kt?.tracks?.length === 22 && e.kt.kix.slice(11).includes(e.who) && e.kt.tracks[0].length / 2 > e.kt.n1), 'GM-19 KP-10 a returned kick is the kick\'s play carried on: the returner one of the receiving eleven, the record running on past the catch'); }
// GR-7 downs
let downsOk = true;
for (const m of games) for (let i = 1; i < m.ev.length; i++) { const e = m.ev[i]; if (e.act === 'snap' && !e.try && (e.down < 1 || e.down > 4 || e.togo < 1)) downsOk = false; }
ok(downsOk, 'GR-7 every snap is first to fourth down with yards to go');
ok(snaps.filter((e) => e.first).every((e) => e.down1 === 1), 'GR-7 a gain past the line to gain is a new first down');
ok(all.some((e) => e.downs), 'GR-7 a side short on fourth down turns it over');
// GR-8 fourth down
const fourth = all.filter((e) => e.down === 4 && ['snap', 'punt', 'fg'].includes(e.act) && !e.try && e.kind !== 'pat');
ok(['snap', 'punt', 'fg'].every((a) => fourth.some((e) => e.act === a)), 'GR-8 on fourth down: punt, field goal or go for it');
ok(fourth.filter((e) => e.act === 'fg').every((e) => e.dist <= T.fgRange + 8 + 1e-9), 'GR-8 a field goal only in the kicker\'s range');
// GR-9 GR-10 turnovers and flags
ok(snaps.some((e) => e.res === 'int') && snaps.some((e) => e.res === 'fum' && e.lost) && snaps.some((e) => e.res === 'fum' && !e.lost), 'GR-9 interceptions; fumbles lost and kept');
const pens = [...all.filter((e) => e.act === 'flag').map((e) => e.pen), ...snaps.filter((e) => e.pen).map((e) => e.pen)];
ok(Object.keys(GI.PENALTIES).filter((k) => k !== 'delay').every((k) => pens.some((p) => p.kind === k)), 'GR-10 every kind of flag is thrown');
ok(pens.filter((p) => GI.PENALTIES[p.kind].on === 'o').every((p) => p.yds <= 0) && pens.filter((p) => GI.PENALTIES[p.kind].on === 'd').every((p) => p.yds >= 0), 'GR-10 the offence\'s flags cost it yards, the defence\'s give them');
// GR-11 … GR-14 scoring
let scoreOk = true;
for (const m of games) { let s = [0, 0];
  for (const e of m.ev) { if (!e.score) continue; for (const k of [0, 1]) { const d = e.score[k] - s[k]; if (d && ![1, 2, 3, 6].includes(d)) scoreOk = false; } s = e.score.slice(); }
  if (s.join() !== m.score.join()) scoreOk = false; }
ok(scoreOk, 'GR-11 GR-12 GR-13 points come as 6, 1 or 2 (the try or a safety) and 3, and add up to the score');
ok(all.filter((e) => e.td && e.act === 'snap' && !e.try).length > N * 2, 'GR-11 touchdowns');
{ let two = all.some((e) => e.act === 'snap' && e.try); for (let n = N; !two && n < N + 80; n++) two = GI.simulate(Math.imul(n + 1, 7919) >>> 0, [0, 0], [n % 12, (n + 5) % 12]).ev.some((e) => e.act === 'snap' && e.try); /* (more games till a side goes for two: when it does is the game's, GR-11) */
  ok(all.some((e) => e.act === 'fg' && e.kind === 'pat') && two, 'GR-11 the try: a kick for one or a play for two'); }
{ const down = all.filter((e) => e.act === 'punt' && ['tb', 'oob', 'down'].includes(e.res) && !e.block); ok(down.length > 10 && down.every((e) => e.bounce && e.roll != null && e.rw != null), `GR-14c every punt that comes down bounces on to where it stops (${down.filter((e) => !e.bounce).length} of ${down.length} did not)`); }
ok(all.filter((e) => e.act === 'punt').some((e) => e.res === 'fc') && all.filter((e) => e.act === 'punt').some((e) => e.res === 'ret') && all.filter((e) => e.act === 'punt').some((e) => e.res === 'tb'), 'GR-14 punts fair caught, returned and into the end zone');
// GR-15 … GR-19 the clock
ok(games.every((m) => m.ev.filter((e) => e.act === 'end').length >= 4), 'GR-15 four quarters');
ok(all.every((e) => e.q > 4 || (e.t >= 0 && e.t <= GI.quarterSecs(e.q) + 1e-9)), 'GR-15 the clock stays within the quarter');
ok(games.every((m) => m.ev.filter((e) => e.act === 'warn').length === 2 || m.ev.filter((e) => e.act === 'warn').length === 2 + (m.periods > 4 ? 0 : 0)), 'GR-16 the two-minute warning in each half');
ok(games.every((m) => { let used = [0, 0], q = 1; for (const e of m.ev) { if (e.act === 'period' && (e.q === 3 || e.q >= 5)) used = [0, 0]; if (e.act === 'to') used[e.team]++; if (used[0] > 3 || used[1] > 3) return false; } return true; }), 'GR-18 three timeouts a side a half');
ok(all.some((e) => e.act === 'to' && e.why === 'clock'), 'GR-18 timeouts to stop the clock');
ok(!all.some((e) => e.act === 'to' && e.why === 'call') && all.filter((e) => e.act === 'to' && e.why === 'clock').every((e) => e.q === 2 || e.q >= 4), 'GR-18a no timeout to get out of a call; the clock\'s only late in a half');
ok(snaps.some((e) => e.hurry) && all.some((e) => e.o === 'kneel'), 'GR-17 the no huddle when behind late; a knee to run it out');
ok(games.every((m) => m.score[0] !== m.score[1] ? m.winner === (m.score[0] > m.score[1] ? 0 : 1) : m.periods === 5 && m.winner === -1), 'GR-19 GR-19a a game level after four goes to one overtime, and level after it is a tie');
ok(games.every((m) => m.winner === 0 || m.winner === 1 || (m.winner === -1 && m.score[0] === m.score[1])), 'GS-3 GR-19a every game has a winner, or is a tie level after overtime');

// ---------- the bets (GS-2 … GS-4) ----------
const m0 = games[0];
{ const mw = games.find((m) => m.winner >= 0), mt = { ...mw, score: [17, 17], winner: -1 }; ok(GI.gridHit(mw, mw.winner) && !GI.gridHit(mw, 1 - mw.winner) && !GI.gridHit(mt, 0) && !GI.gridHit(mt, 1), 'GS-2 to win: the winner (a tie wins neither: the Book gives the stake back, GR-19a)'); }
ok(games.every((m) => GI.gridHit(m, 0, 'by14') ? GI.gridHit(m, 0, 'by7') : true), 'GS-2 to win by 14 is to win by 7 too');
ok(['by7', 'by14'].every((m) => R.marketN('gridiron', m) === (m === 'by7' ? T.byLow : T.byHigh)), 'GS-2 the margins are the tuner\'s');
// GS-5 every number is in the tuner, labelled and explained
ok(Object.keys(T).every((k) => named(`tuner.gridiron.${k}`) && named(`help.tuner.gridiron.${k}`)), 'GS-5 every tuning number has a label and a hover');
// GB-12 the box score
{ const st = gridStats(m0); ok(st.rows[0][1] === m0.score[0] && st.rows.some((r) => r[0] === 'Rushing') && st.mvp?.name, 'GB-12 the box score and the player of the game'); }

// ---------- the broadcast (Stage 22) ----------
const bc = GI.broadcast(GI.script(11, [{ team: 2, p: 0.5 }, { team: 7, p: 0.5 }])), B = bc.beats, kinds = B.map((b) => b.kind);
// WN-8 the win probability: each state's chance a number between 0 and 1, each play's after the next one's before, the
// last the result; the full-game highlights in game order, each a swing at the bar but the game winner, no more than
// CUT_MAX and the winner; no side kneels to end the first half in the other side's half
{ const W = wpaOf(bc.match), S = statesOf(bc.match.ev).map((x) => W.get(x.e)), m = bc.match, end = m.score[0] === m.score[1] ? 0.5 : m.winner === 0 ? 1 : 0;
  ok(S.length > 60 && S.every((w) => w.w0 > 0 && w.w0 < 1) && S.every((w, i) => i + 1 >= S.length || Math.abs(w.w1 - S[i + 1].w0) < 1e-12) && S.at(-1).w1 === end, 'WN-8 the win probability runs play to play to the result');
  const mo = momentsOf('gridiron', bc), P = gridCutOf(bc, mo), win = mo.find((x) => x.kind === 'winner');
  ok(P.length > 3 && P.length <= CUT_MAX + 1 && P.every((x, i) => i === 0 || x.tk >= P[i - 1].tk) && P.every((x) => x.kind === 'winner' || x.wp >= CUT_BAR) && (!win || P.some((x) => x.kind === 'winner')), `WN-8 the full-game highlights: ${P.length} plays by their swing, in order, the winner in`);
  const kneels = [11, 12, 13, 14].flatMap((n) => GI.simulate(n, [0, 0], [n % 24, (n + 5) % 24]).ev.filter((e) => e.res === 'kneel' && e.q === 2 && e.yl >= 60));
  ok(!kneels.length, `WN-8 no kneel to end the first half in the other side's half (${kneels.length})`); }
// GM-30 bodies: nobody through anybody (two standing within half a yard of each other who are not in a matchup
// together, hardly ever); those in one together a body apart; the meetings: rams, a runner into a block, hand-fights
{ const M = bc.match ?? GI.script(11, [{ team: 2, p: 0.5 }, { team: 7, p: 0.5 }]); let fr = 0, close = 0, pairs = 0, pd = 0;
  for (const e of M.ev) { if (e.act !== 'snap' || !e.tracks || !e.links) continue; const n = e.tracks[0].length / 2;
    for (let i = 1; i < n; i++) { fr++; const P = e.tracks.map((tr) => [tr[i * 2], tr[i * 2 + 1]]), st = e.states.map((x) => x[i]), lk = e.links.map((l) => l[i] - 1);
      const g = lk.map((_, j) => j), root = (j) => (g[j] === j ? j : (g[j] = root(g[j]))); lk.forEach((q, j) => { if (q >= 0) g[root(j)] = root(q); }); // (one group: everyone in contact with one another)
      for (let a = 0; a < 22; a++) for (let b = a + 1; b < 22; b++) { if (st[a] === 'd' || st[b] === 'd') continue; const l = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
        if (lk[a] === b || lk[b] === a) { pairs++; pd += l; } else if (l < 0.5 && root(a) !== root(b)) close++; } } }
  ok(fr > 1000 && close / fr < 0.03, `GM-30 nobody goes through anybody (${(close / fr).toFixed(3)} close a tenth)`);
  ok(pairs > 0 && pd / pairs > 0.5 && pd / pairs < 2.2, 'GM-30 men in a matchup together are a body apart');
  const mv = M.ev.flatMap((e) => e.moves || []);
  ok(['ram', 'bump'].every((k) => mv.some((m) => m.kind === k)), 'GM-30 rams and hand-fights happen'); ok(mv.filter((m) => m.kind === 'pileup').length < mv.filter((m) => m.kind === 'ram').length, 'GM-9f a runner into a man in a block is a tackle only when that man has just turned the block round'); }
const first = (k) => kinds.indexOf(k);
ok(first('pre') < first('runout') && first('runout') < first('toss') && first('toss') < first('kick'), 'GB-9 the pre-game: the card, the run-out, the coin toss, the kickoff');
ok(B.filter((b) => b.kind === 'snap').every((b) => { const n = B.indexOf(b); return B[n - 1].kind === 'line'; }), 'GB-2 every snap is lined up first');
ok(kinds.includes('huddle') && kinds.includes('caller'), 'GB-2 the huddle and the play caller between plays');
ok(kinds.includes('replay') && B.filter((b) => b.kind === 'replay').every((b) => b.rp && (b.cam === 'endzone' || (b.cam === 'low' && (b.slow || b.earlier || b.drive)) || (b.cam === 'feet' && b.slow))), 'GB-4 replays from the end zone (their moments slowed, and earlier plays, from the field\'s level)');
// GB-4h WN-3 a replay covers the whole play: none starts before its window (the snap, but for a very long one), and slow motion is the smaller part of them
{ const R = B.filter((b) => b.kind === 'replay' && b.rp && b.e?.act === 'snap' && !b.slow && !b.earlier && !b.drive), early = R.filter((b) => b.rp.from < GI.replayWindow(b.e)[0] - 1e-6), rs = B.filter((b) => b.kind === 'replay').reduce((a, b) => a + b.dur, 0), sl = B.filter((b) => b.kind === 'replay' && b.slow).reduce((a, b) => a + b.dur, 0);
  ok(R.length > 5 && !early.length && sl < rs * 0.3, `GB-4h WN-3 replays the whole play, from the snap to its end, slow motion under a third (${early.length} early of ${R.length}; slow ${sl.toFixed(0)} of ${rs.toFixed(0)} s)`); }
// GB-4b after every play worth it: again at speed, then its moment slowed (from the field's level, at 0.4); after a
// lesser one, a recent play worth it again, or a cut away (the stand, the other sideline); nothing shown again twice
{ const GIs = await import('../js/sport/gridiron.js'), bad = [], seenEarlier = new Set(); let slowed = 0, earlier = 0, away = 0;
  B.forEach((b, n) => { if (b.kind === 'replay' && !b.slow && !b.earlier && !b.again && !b.drive && b.e?.act !== 'fg' && GIs.playValue(b.e) >= GIs.REPLAY_BAR) { if (!B[n + 1]?.slow || B[n + 1].rp.i !== b.rp.i) bad.push(`no slow mo after ${b.rp.i}`); else slowed++; }
    if (b.slow && Math.abs((b.rp.to - b.rp.from) / b.dur - GIs.SLOW_SPEED) > 1e-6) bad.push(`slow mo at ${((b.rp.to - b.rp.from) / b.dur).toFixed(2)}`);
    if (b.earlier) { earlier++; if (seenEarlier.has(b.rp.i)) bad.push(`play ${b.rp.i} shown earlier twice`); seenEarlier.add(b.rp.i); if (GIs.playValue(b.e) < GIs.EARLIER_BAR) bad.push(`earlier play ${b.rp.i} under the bar`); }
    if (b.kind === 'after' && (B[n + 1]?.kind === 'crowd' || (B[n + 1]?.kind === 'caller' && B[n + 2]?.kind === 'back'))) away++; });
  for (let n = 12; away === 0 && n < 18; n++) { const B2 = GI.broadcast(GI.script(n, [{ team: n % 12, p: 0.5 }, { team: (n + 5) % 12, p: 0.5 }])).beats; B2.forEach((b, j) => { if (b.kind === 'after' && (B2[j + 1]?.kind === 'crowd' || (B2[j + 1]?.kind === 'caller' && B2[j + 2]?.kind === 'back'))) away++; }); } // (a cut away needs a quiet stretch: not every game has one)
  ok(!bad.length && slowed > 0 && earlier > 0 && away > 0, `GB-4b after each play: slowed ${slowed}, an earlier play ${earlier}, a cut away ${away} (${bad.slice(0, 3).join('; ') || 'all sound'})`); }
{ const h = first('locker'); ok(h > 0 && kinds.indexOf('desk', h) > h && kinds.indexOf('fankick', h) > h && kinds.indexOf('race', h) > kinds.indexOf('fankick', h), 'GB-10 half time: the locker rooms, the desk, the fan\'s kick, the mascot race'); }
ok(B.filter((b) => b.e?.td && b.kind === b.e.act).every((b) => B[B.indexOf(b) + 1].kind === 'celebrate'), 'GB-6 a touchdown, then the celebration');
ok(kinds.at(-2) === 'final' && kinds.at(-1) === 'result', 'GB-11 the end: the winners, then the result');
ok(B.every((b, i) => i === 0 || b.t >= B[i - 1].t), 'GB- the beats run in order');
ok(bc.total > 0 && Number.isFinite(bc.total), `GB-15 a game comes to some minutes on screen, its length not a requirement (${(bc.total / 60).toFixed(1)})`);
// BC-26 the breaks: whole ones (the card and three spots), only in Grid Iron's windows, never two in a row in play
{ const ads = B.filter((b) => b.scene === 'ad'), WHY = ['pre', 'half', 'overtime', 'quarter', 'warning', 'timeout', 'injury', 'score', 'punt'];
  ok(ads.every((b) => b.ads.length === 3 && WHY.includes(b.why)), 'BC-26 every break is whole, and in a window');
  ok(ads.filter((b) => b.why === 'half').length === 2 && ads[0].why === 'pre', 'BC-26 a break before the game; the half-time show in parts round two');
  const inGame = ads.filter((b) => !['pre', 'half', 'overtime'].includes(b.why)); ok(inGame.every((b, n) => n === 0 || b.t - (inGame[n - 1].t + inGame[n - 1].dur) >= T.breakMust - 1e-6), 'BC-26 breaks in play are spaced out');
  const all = ads.flatMap((b) => b.ads); ok(ads.every((b) => new Set(b.ads).size === b.ads.length) && all.every((x, n) => all.slice(Math.max(0, n - 11), n).every((y) => y !== x)), 'BC-26 no spot twice in a break, nor again till the rest have aired'); }
// GB-3 every play is seen to its end; GB-7 the clocks run on between plays
ok(B.filter((b) => b.kind === 'snap' && b.e.res !== 'kneel').every((b) => b.dur >= b.e.rt - 1e-6 && b.e.rt > 0), 'GB-3 every play is on screen until it is over');
{ let back = 0; for (let n = 1; n < B.length; n++) { const a = B[n - 1], b = B[n]; if (a.q === b.q && b.scene === 'field' && a.scene === 'field' && b.clock[0] < a.clock[1] - 1e-6 && !b.rp && !a.rp) back++; } ok(back === 0, `GB-7 the game clock never runs backwards between beats (${back})`); }
ok(B.filter((b) => b.kind === 'line' && b.e?.act === 'snap' && b.e.ran).every((b) => b.clock[1] > b.clock[0] && b.pcl && b.pcl[0] > b.pcl[1]), 'GB-7 the game clock and the play clock count down through the line-up');
ok(B.filter((b, n) => b.kind === 'line' && b.e?.act === 'snap' && !(B[n + 1]?.kind === 'line' && B[n + 1].e === b.e)).every((b) => !b.pcl || Math.abs(b.pcl[1] - b.e.pc) < 1e-6), 'GB-7 the play clock reaches its number at the snap');
// GR-20 injuries: the man down, a break when it can, helped off and his backup on; back in after a few snaps
{ const inj = all.filter((e) => e.act === 'inj'); ok(inj.length > 0, 'GR-20 injuries happen');
  const more = inj.some((e) => e.sev !== 'plays') ? [] : Array.from({ length: 80 }, (_, n) => GI.simulate(Math.imul(n + 81, 7919) >>> 0, [0, 0], [n % 12, (n + 5) % 12])).flatMap((m) => m.ev.filter((e) => e.act === 'inj')); // (a knee or an ankle is rare: a few a season, so looked for over more games when the first lot has none)
  ok([...inj, ...more].every((e) => e.sub >= 0 && e.sub !== e.who && ['plays', 'game', 'weeks'].includes(e.sev)) && inj.some((e) => e.sev === 'plays') && [...inj, ...more].some((e) => e.sev !== 'plays'), 'GR-20 a backup comes on: for a few snaps, the game, or weeks');
  ok(all.filter((e) => e.act === 'back').every((e) => inj.some((x) => x.who === e.who && x.team === e.team && x.sev === 'plays')), 'GR-20 a man off for a few snaps comes back'); // (PU-1 anyone can be hurt and anyone of his group come on, the squad's or the bench's)
  const withInj = Array.from({ length: 40 }, (_, n) => GI.broadcast(GI.script(n + 1, [{ team: n % 12, p: 0.5 }, { team: (n + 3) % 12, p: 0.5 }]))).find((x) => x.beats.some((b) => b.kind === 'injury'));
  if (withInj) { const BB = withInj.beats, n = BB.findIndex((b) => b.kind === 'injury'); ok(BB.slice(n, n + 3).map((b) => b.kind).join() === 'injury,ad,helped' || BB.slice(n, n + 2).map((b) => b.kind).join() === 'injury,helped', 'GR-20 the man down, a break, then helped off');
    const hb = BB.find((b) => b.kind === 'helped'), h = BB[BB.indexOf(hb) + 1], lu0 = BB[BB.indexOf(hb) - 1]?.lu?.[hb.e.team] ?? hb.lu?.[hb.e.team]; // (the man hurt is off from then on; his place is his backup's, or another man's when the next call's personnel fills it from elsewhere)
    ok(h && !h.lu[hb.e.team].includes(lu0?.[hb.e.who] ?? hb.e.who) && (h.lu[hb.e.team].includes(hb.e.sub) || h.lu[hb.e.team][hb.e.who] !== (lu0?.[hb.e.who] ?? hb.e.who)), 'GR-20 from then on the man hurt is off, his place filled'); } }
// GB-3 the tackle seen: the tackler goes in off his feet and the two go down together
ok(B.filter((b) => b.call).every((b) => named(b.call.key)), 'GB-8 every call has its words');
{ let sd = 11, mt; do mt = GI.script(sd++, [{ team: 2, p: 0.5 }, { team: 7, p: 0.5 }]); while (!mt.ev.some((e) => e.td) && sd < 40); // (a game with a touchdown in it: a 6-3 game has none)
  ok(momentsOf('gridiron', GI.broadcast(mt)).some((x) => x.kind === 'td'), 'GB-13 the touchdowns are highlights'); }
ok(formation({ w: GI.MID, form: 'gun', d: 'zone' }).length === 22, 'GB-2 twenty-two in the formation');
{ const play = B.find((b) => b.kind === 'snap' && b.e.kind === 'run' && b.e.res === 'tackle' && b.e.moves?.some((m) => m.kind === 'tackle' && m.tt > 1));
  ok(play, 'GB-3 a run brought down by a tackle'); }
// every scene draws, in the six tones, without throwing
{ const ch = gridironChannel(bc, { teams: [2, 7], records: [[9, 8], [8, 9]], forms: [0, 0] }); let threw = null, tones = true; const seen = new Set();
  for (const b of B) { const key = `${b.scene}:${b.kind}:${b.cam}`; if (seen.has(key)) continue; seen.add(key);
    for (const k of [0.1, 0.6]) { const s = screen(TV_W, TV_H); try { ch.draw(s, b.t + b.dur * k); } catch (e) { threw = `${key}: ${e.message}`; } if (s.px.some((c) => c >= TONES)) tones = false; } }
  ok(!threw, `GB- every scene draws (${threw})`); ok(tones, 'GB- every picture is in the six tones'); }
(await import('../js/ui/channels/labgame.js')).labDay(); // (today's games for the studio shows to cut from: SIM, js/today.js)
{ const st = gridironStudio(5); const s = screen(TV_W, TV_H); let threw = null; try { for (const x of [1, 30, 90]) st.draw(s, x); } catch (e) { threw = e.message; } ok(!threw, `GB-13 the studio show draws (${threw})`); }

// Stage 31: the flag (GR-10b, GB-23, GB-7d)
{ const after = []; for (const m of games.slice(0, 30)) m.ev.forEach((e, j) => { if (e.pen) { const nx = m.ev.slice(j + 1).find((x) => x.act === 'snap' || x.act === 'fg' || x.act === 'punt'); if (nx && nx.q === e.q && nx.pc0 != null) after.push(nx); } });
  ok(after.length > 10 && after.every((x) => x.pc0 === 25 && x.pc <= 25), 'GR-10b after a flag is enforced the play clock runs from 25');
  const drawn = all.filter((e) => e.act === 'snap' && e.pen && ['hold', 'dpi', 'mask', 'dhold'].includes(e.pen.kind));
  ok(drawn.length > 5 && drawn.every((e) => e.pen.ref >= 0 && e.pen.ref <= 4 && e.pen.ft >= 0 && e.pen.ft <= (e.rt ?? 9)), 'GB-23 a flag the matchups drew says which official saw it and when');
  const bc = GI.broadcast(games.find((m) => m.ev.some((e) => e.act === 'snap' && e.pen))), B = bc.beats, j = B.findIndex((b) => b.kind === 'snap' && b.e?.pen), seq = B.slice(j + 1, j + 4);
  ok(j >= 0 && seq.map((b) => b.kind).join() === 'after,confer,signal' && seq.every((b) => b.flag && b.clock[0] === b.clock[1] && b.down === B[j].down && b.togo === B[j].togo && b.yl === B[j].yl), 'GB-23 after a flagged play: the flag on the grass, the officials together, the white cap\'s signal; both clocks stopped, the old down and distance till then');
  ok(B[j].call?.key === 'tv.gi.call.flagdown' && seq[2].call?.key?.startsWith('tv.gi.pen.'), 'GB-23 the flag seen on the play, the call made by the white cap');
  const ch = gridironChannel(bc, { teams: [0, 4], records: [[9, 8], [7, 10]], forms: [1, -1] }), s = screen(TV_W, TV_H); let threw = null; try { for (const b of seq) ch.draw(s, b.t + b.dur * 0.5); } catch (e) { threw = e.message; } ok(!threw, `GB-23 the conference and the signal draw (${threw})`); }

// Stage 31: the marks as vector art (GT-6b … GT-6e)
{ const LG = await import('../js/content/gridlogos.js'), V = await import('../js/content/vector.js'), { LOGO_FACES } = await import('../js/content/logofonts.js');
  const specs = GRID.map((tm) => LG.logoSpec(tm));
  ok(specs.every((sp) => sp.layers.some((L) => L.k === 'art')) && GRID.every((tm, n) => specs[n].layers.find((L) => L.k === 'art').id.split('.')[0] === tm.mascot), 'GT-6c every team\'s own mark is its mascot');
  ok(LG.HOUSE_IDS.length >= 8 && LG.HOUSE_IDS.filter((k) => !(k in MORE_HOUSES)).every((k) => GRID.filter((tm) => LG.houseOf(tm.code) === k).length >= 2) /* (the nine; the houses that work letters in are Kickball's, GT-6h) */ && LG.MARKED.every((tm) => LG.HOUSE_IDS.includes(LG.houseOf(tm.code))) && GRID.every((tm, n) => n === 0 || LG.houseOf(tm.code) !== LG.houseOf(GRID[n - 1].code)), 'GT-6g every mark drawn by one of the design houses (both leagues), each house with clubs of its own, no two clubs in a row from one house');
  ok(specs.every((sp) => [6, 11, 24].every((n) => LG.logoMask(sp, n).some((c) => c > 0)) && LG.logoMask(sp, 6, { bare: true }).some((c) => c > 0)), 'GT-6b every mark draws at the bug\'s six pixels, at eleven and on a card');
  ok(specs.every((sp) => sp.layers.every((L) => { const S = LG.layerShape(L), b = V.bounds([...S.polys, ...S.detail]); return b[0] >= -1e-3 && b[1] >= -1e-3 && b[2] <= 1.001 && b[3] <= 1.001; })), 'GT-6e nothing in a team\'s own mark is cut off by its square');
  ok(Object.values(LOGO_FACES).every((F) => [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].every((ch) => F.g[ch])), 'GT-6b every display face has its capitals and figures');
  const txt = { colours: { p: '#ffffff', s: '#000000', a: '#888888' }, layers: [{ k: 'text', str: 'GO', font: 'graduate', x: 0.5, y: 0.5, size: 0.5, fill: 'p' }] }, m = LG.logoMask(txt, 32), lit = m.reduce((a, c) => a + (c ? 1 : 0), 0);
  ok(lit > 60 && lit < 700, `GT-6b words are drawn from the face's outlines (${lit} of 1024 lit)`);
  ok(specs.every((sp) => !/NaN/.test(LG.logoSvg(sp, 40))), 'GT-6b the marks as vectors for the gear'); }

// Stage 31: the plays drawn up (GK-17)
{ const { DESIGNS, engineOf } = await import('../js/content/griddesigns.js'), { playbook } = await import('../js/content/gridplaybook.js'), { playSnap } = await import('../js/sport/gridsim.js'), { RNG } = await import('../js/util.js');
  ok(Object.keys(DESIGNS).filter((k) => DESIGNS[k].side === 'off').every((k) => playbook().some((p) => p.id === `dz/${k}`)), 'GK-17 every designed offence is in the book every team runs');
  const dzSnaps = snaps.filter((e) => e.dz), ddSnaps = snaps.filter((e) => e.dplay);
  ok(dzSnaps.length > 20 && ddSnaps.length > 100, `GK-17 the designed plays are called in games (${dzSnaps.length} offence, ${ddSnaps.length} defence)`);
  const snapOf = (dz, dd, k, o = {}) => playSnap({ rng: new RNG(k * 31 + 7), T, play: 'dive', design: dz, ddesign: dd, def: dd?.call ?? 'zone', yl: 35, w0: GI.MID, form: dz.form, pers: dz.pers, dir: 1, down: 1, togo: 10, off: Array.from({ length: 11 }, (_, i) => GI.playerOf(k % 12, i)), dfn: Array.from({ length: 11 }, (_, i) => GI.playerOf((k + 5) % 12, 11 + i)), num: () => 1, ...o });
  // (the carrier through the gap drawn: where he crosses the line, across from the ball by about the gap's width, to the play's side)
  let near = 0; const N3 = 40; for (let k = 0; k < N3; k++) { const r = snapOf(DESIGNS.powerO, null, k), tr = r.tracks[1]; let w = null; for (let j = 0; j < tr.length; j += 2) if (tr[j] >= 0) { w = tr[j + 1]; break; } if (w != null && w - GI.MID > 0.5 && w - GI.MID < 7) near++; }
  ok(near / N3 > 0.6, `GK-17 a designed run goes through its gap, to its side (${near} of ${N3})`);
  // (a pass only ever goes to a man running a route in it)
  const rt = (dz) => Object.entries(dz.jobs).filter(([, j]) => j.job === 'route' || j.job === 'check').map(([n]) => +n); let bad = 0, thrown = 0;
  for (const name of ['smash', 'mesh', 'fourVerts']) for (let k = 0; k < 40; k++) { const r = snapOf(DESIGNS[name], DESIGNS.cover3, k, { lite: true }); if (r.thr?.tgt >= 0) { thrown++; if (!rt(DESIGNS[name]).includes(r.thr.tgt)) bad++; } }
  ok(thrown > 40 && bad === 0, `GK-17 the passer throws only to his receivers on their routes (${thrown} throws, ${bad} elsewhere)`);
  // (a defence as drawn: Cover 2's corners sit in the flats, Cover 3's bail to deep thirds)
  const cbDepth = (dd) => { let s2 = 0; for (let k = 0; k < 20; k++) { const r = snapOf(DESIGNS.smash, dd, k), tr = r.tracks[18], j = Math.min(tr.length - 2, 24); s2 += tr[j]; } return s2 / 20; };
  ok(cbDepth(DESIGNS.cover3) > cbDepth(DESIGNS.cover2) + 3, 'GK-17 a designed defence plays its zones: Cover 3\'s corners deep, Cover 2\'s in the flats');
  ok(engineOf(DESIGNS.smash).P.reads.join() === '4,2' && engineOf(DESIGNS.powerO).P.hole === 2.3, 'GK-17 a design becomes the engine\'s play: its reads, its gap'); }

// Stage 32: the playbook as a staff uses one (GK-20 … GK-28)
{ const GB = await import('../js/content/gridbook.js'), { playbook, playOf } = await import('../js/content/gridplaybook.js');
  const O = GB.offenceBook(), Dd = GB.defenceBook(), uniq = (a) => new Set(a).size;
  ok(O.length >= 300 && Dd.length >= 250 && uniq(O.map((p) => p.pers)) >= 12 && uniq(O.map((p) => p.formation)) >= 40 && uniq(Dd.map((d) => d.front)) >= 15 && uniq(Dd.map((d) => d.pkg)) >= 12, `GK-20 GK-21 GK-24 GK-25 GK-30 GK-31 the book: ${O.length} offensive plays from ${uniq(O.map((p) => p.formation))} formations in ${uniq(O.map((p) => p.pers))} personnel groups, ${Dd.length} defensive calls from ${uniq(Dd.map((d) => d.front))} fronts in ${uniq(Dd.map((d) => d.pkg))} packages`);
  ok([...O, ...Dd].every((p) => p.for && p.beats?.length && p.beatenBy?.length), 'GK-22 every play says what it is for, what it beats and what beats it');
  const corner = (id) => { const p = O.find((x) => x.id === id), dz = GB.sided(p.design, 1); return Object.entries(dz.jobs).filter(([, j]) => j.route === 'corner').map(([n]) => +n); };
  ok(corner('bk/smash/gunDoubles').join() === '4,5' && corner('bk/smash/gunTrips').join() === '4', 'GK-23 a concept\'s routes go by where each man lines up: smash\'s corner is the #2 on each side, the end and the slot from doubles, the slot alone from trips');
  const sd = (dir) => GB.sided(O.find((x) => x.id === 'bk/power/iform').design, dir).jobs, pullL = sd(1)[7]?.job, pullR = sd(-1)[9]?.job;
  ok(pullL === 'pull-lead' && pullR === 'pull-lead', 'GK-23 a run\'s line is sided: power\'s back side guard pulls whichever way it goes');
  const gen = snaps.filter((e) => e.concept), share = (f) => gen.filter(f).length / Math.max(1, gen.length);
  ok(uniq(gen.map((e) => e.concept)) >= 25 && uniq(gen.map((e) => e.formation)) >= 20 && uniq(gen.map((e) => e.pers)) >= 6, `GK-26 the sheets vary: ${uniq(gen.map((e) => e.concept))} concepts, ${uniq(gen.map((e) => e.formation))} formations, ${uniq(gen.map((e) => e.pers))} personnel groups called`);
  const light = (e) => /^(nickel|dime|quarter)/.test(e.dpers), nick = snaps.filter((e) => ['00', '01', '10', '11', '20'].includes(e.pers) && e.dpers), base = snaps.filter((e) => ['12', '21', '22'].includes(e.pers) && e.dpers);
  { const PF = GB.packagesFor, lightOnly = (L) => L.every((x) => /^(nickel|dime|quarter)/.test(x)); ok(lightOnly(PF('10', { down: 1, togo: 10 })) && lightOnly(PF('11', { down: 3, togo: 8 })) && PF('11', { down: 1, togo: 10 }).includes('base43') && PF('11', { down: 1, togo: 10 }).some((x) => /^nickel/.test(x)) && !PF('21', { down: 1, togo: 10 }).some((x) => /^(nickel|dime)/.test(x)) && nick.some(light) && base.some((e) => !light(e)), 'GK-27 GK-32 GK-46 the defence matches the personnel: nickel and dime against the spread groups (and against three wide on a running down the base too), base and the big fronts against the big ones'); }
  const GS = await import('../js/sport/gridstaff.js'), P2 = await import('../js/content/gridplaybook.js'), bk = GS.teamBook(0), I2 = P2.sitIndex(), thin = [...I2].filter(([, l]) => l.some((p) => p.gen) && !l.some((p) => bk.off.has(p.id))).length;
  ok(bk.off.size <= GS.BOOK_MAX && bk.def.size <= GS.DEF_MAX && bk.off.size > 150 && thin === 0, `GK-33 GK-34 a team's own book: ${bk.off.size} plays and ${bk.def.size} defensive calls, every situation covered (${thin} not)`);
  GS.tagAll(); ok(P2.playbook().find((p) => p.id === 'bk/power/iform')?.tags?.includes('short') && P2.playbook().some((p) => p.books?.includes(GRID[0].code)), 'GK-33 GK-34 every play carries its situation tags and the books it is in');
  // GT-8 GT-9 the full roster, the depth chart, the practice squad
  ok(GRID.every((t) => t.squad.length + t.bench.length === 53 && t.ps.length === 16 && new Set([...t.squad, ...t.bench, ...t.ps].map((p) => p.num)).size === 69), 'GT-8 every team has 53 on its roster, each his own number, and 16 on its practice squad');
  ok(new Set(snaps.map((e) => e.pers).filter(Boolean)).size >= 6 && snaps.some((e) => ['13', '22', '30', '31'].includes(e.pers)) && snaps.some((e) => ['dime416', 'dime326', 'quarter317'].includes(e.dpers)) && snaps.some((e) => ['base34', 'fiveTwo', 'goal623', 'goal533'].includes(e.dpers)), 'GK-30 GK-31 the personnel the calls want (six groups and more, the big ones among them), the dime and the big fronts all come on from the depth chart');
  // GK-35 the special teams book in play
  const sts = new Set(all.flatMap((e) => [e.st, e.rst]).filter(Boolean)), SP = await import('../js/content/gridspecial.js');
  ok(['koDeep', 'koSky', 'krReverse', 'ptRugby', 'ptDirectional', 'prWall', 'fgKick', 'fgbEdge', 'fgbSafe'].every((x) => sts.has(x)) && Object.keys(SP.SPECIAL).length >= 30, `GK-35 the special teams calls are made (${sts.size} of ${Object.keys(SP.SPECIAL).length} seen)`);
  // GL-1 … GL-3, GL-5 the off-season: the same seasons on every run; older, retired, drafted; 53 and 16 again
  const Y = await import('../js/sport/gridyear.js'), y1 = Y.rostersFor(1), y1b = Y.rostersFor(1), y2 = Y.rostersFor(2);
  const ages0 = GRID[0].squad.map((p) => p.age), kept = y1[0].squad.filter((p) => GRID[0].squad.some((q) => q.name === p.name && q.age + 1 === p.age));
  ok(y1 === y1b && y1.every((t) => t.squad.length + t.bench.length === 53 && t.ps.length === 16) && kept.length > 12 && y2.some((t) => [...t.squad, ...t.bench].some((p) => p.drafted?.season === 2)) && ages0.length === 24, 'GL-1 GL-2 GL-3 GL-5 a season later: a year older, some gone, rookies drafted, rosters full again, the same every time');
  const vet = Y.rostersFor(4).flatMap((t) => [...t.squad, ...t.bench]); ok(vet.every((p) => p.age <= 41) && vet.some((p) => p.steady > 0.2), 'GL-2 nobody plays past his position\'s age; the veterans steadier');
  // OS-1 … OS-11 the off-season as a market: every place covered on every 53 (no fixed counts), each man his own id, the
  // off-season written down (seven rounds, the cutdown from camp's 90, the pool left), a team reading the season wants
  // what its winners did better
  { const L = Y.offseasonLog(2) || Y.offseasonLog(1), R2 = Y.rostersFor(2), olk = (p) => (['LT', 'LG', 'C', 'RG', 'RT'].includes(p.pos) ? 'OL' : p.pos), ids = R2.flatMap((t) => [...t.squad, ...t.bench, ...t.ps].map((p) => p.id));
    const covered = R2.every((t) => { const c = {}; for (const p of [...t.squad, ...t.bench]) c[olk(p)] = (c[olk(p)] || 0) + 1; return c.QB >= 2 && c.OL >= 7 && c.LS >= 1 && c.K >= 1 && c.P >= 1 && t.squad.every((p, i) => p && p.pos); });
    ok(covered && new Set(ids).size === ids.length && ids.every(Boolean), 'OS-4 OS-11 every 53 covers its places (two passers, seven linemen, a snapper, the kickers), each man his own id');
    ok(L && L.picks.length === 7 * 24 && L.cut.length === 24 * ((T.campN ?? 90) - 53) && Object.values(L.poolEnd).every((c) => c <= (T.poolPer ?? 10) + 4) && L.boards && Object.keys(L.boards).length === 24, `OS-5 OS-6 OS-7 OS-11 the off-season written down: seven rounds (${L?.picks.length} picks), cut from ${T.campN ?? 90} to 53 (${L?.cut.length}), the pool left about ${T.poolPer ?? 10} a position`);
    // (a season in men's lines: the winners' passers were in on plays worth more (EPA), every other line alike)
    const R0 = Y.rostersFor(0), PP = {}, TB = {}; for (let k = 0; k < 24; k++) { const win = k % 4 === 0; PP[k] = {}; [...R0[k].squad, ...R0[k].bench].forEach((p, w) => { PP[k][w] = p.pos === 'QB' && w === 0 ? { g: 14, epa: win ? 60 : 10 + (k % 3), epaN: 500 } : { g: 14, epa: (w % 5) - 2, epaN: 60 }; }); TB[k] = { w: win ? 11 : 6, l: win ? 3 : 8, pf: 300, pa: 300, t: 0 }; }
    // OS-13 … OS-16 the front offices (three skills, PAST as a man's, rolled through the matchup), the cap (no team's
    // 53 paid past it; every man paid), the class in the league's range
    const o = Y.orgOf(3, 2), RG = {}; for (const t of Y.rostersFor(0)) for (const p of [...t.squad, ...t.bench, ...t.ps]) { const kk = olk(p), v = Y.valueOf(p), x = (RG[kk] ||= [v, v]); x[0] = Math.min(x[0], v); x[1] = Math.max(x[1], v); }
    ok(['scouting', 'planning', 'dealing'].every((sk) => ['pow', 'agi', 'spd', 'tec'].every((m) => o.sk[sk][m] >= 0.3 && o.sk[sk][m] <= 0.9)) && L.orgs.length === 24 && L.trades.every((t) => ['win', 'hold', 'nil'].includes(t.res)), 'OS-13 each front office its PAST in scouting, planning and dealing; a trade closes only on a roll its office did not lose');
    ok(L.cap > 0 && L.payroll.every((x) => x <= L.cap + (T.payMin ?? 0.8)) && R2.every((t) => [...t.squad, ...t.bench].every((p) => p.pay > 0)), `OS-14 every 53 within the cap (${L.cap}: ${Math.min(...L.payroll).toFixed(0)}–${Math.max(...L.payroll).toFixed(0)}), every man paid`);
    const rookies = R2.flatMap((t) => [...t.squad, ...t.bench, ...t.ps]).filter((p) => p.drafted?.season === 2);
    ok(rookies.length && rookies.every((p) => { const x = RG[olk(p)]; return !x || (Y.valueOf(p) <= x[1] + 0.03); }), 'OS-16 no young man drafted above the league\'s own range at his place (within what his number moves him: skillsOf seeds by it)');
    const rd = Y.readSeason(0, PP, TB, R0, null), loser = rd.find((r) => r.wp < 0.5);
    ok(rd.length === 24 && rd.league.QB > 0.5 && loser.wants.QB > 0 && Object.keys(loser.wants)[0] === 'QB' && Object.keys(loser.wants).every((m) => m === 'QB'), 'OS-1r OS-3r WN-7 importance from what the men\'s plays were worth: the winners\' passers added more, so the passer matters, and a loser wants him first and nothing it was level on');
    // (WN-8 the same read by wins: every man's EPA alike, the winners' passers in on plays worth more in wins (WPA))
    const PW = {}; for (let k = 0; k < 24; k++) { const win = k % 4 === 0; PW[k] = {}; [...R0[k].squad, ...R0[k].bench].forEach((p, w) => { PW[k][w] = p.pos === 'QB' && w === 0 ? { g: 14, epa: 20, epaN: 500, wpa: win ? 3 : 0.5 + (k % 3) * 0.1 } : { g: 14, epa: (w % 5) - 2, epaN: 60, wpa: ((w % 5) - 2) * 0.01 }; }); }
    const rw = Y.readSeason(0, PW, TB, R0, null), lw = rw.find((r) => r.wp < 0.5);
    ok(rw.league.QB > 0.4 && Object.keys(lw.wants)[0] === 'QB' && rw[0].wpa.QB > 0, `WN-8 the read weighs a place by its wins (WPA) too: QB ${rw.league.QB}`); }
  // GL-4 practice: camp chooses the book from the reps, the preseason swaps only a few
  const PR = await import('../js/sport/gridpractice.js'), b0 = new Set(GS.teamBook(3).off); PR.runWhole(PR.camp(3, 2)); const b1 = new Set(GS.teamBook(3).off); PR.runWhole(PR.preseason(3, 1)); const b2 = GS.teamBook(3);
  ok([...b1].some((x) => !b0.has(x)) && [...b2.off].filter((x) => !b1.has(x)).length <= T.preSwaps && b2.off.size <= GS.BOOK_MAX, 'GL-4 camp reshapes the book from its reps; the preseason changes only a few plays');
  const plan = PR.runWhole(PR.weekPractice(3, 8, 1, 1)); ok(Object.keys(plan.off).length > 10 && Object.keys(plan.def).length > 10, 'GL-4 the week\'s practice against the next opponent\'s tape makes a plan for both sides of the ball');
  const chk = snaps.flatMap((e) => (e.pre || []).filter((x) => x.kind === 'check' && playOf(x.fromP)?.formation && playOf(x.toP)?.formation));
  ok(chk.length > 20 && chk.every((x) => playOf(x.fromP).formation === playOf(x.toP).formation), `GK-28 the audible stays in the formation (${chk.length} checks)`);
  ok(snaps.some((e) => e.concept === 'jetSweep' && e.pre?.some((x) => x.kind === 'motion')), 'GK-28 the play\'s own motion: the jet sweep goes in motion'); }
// GL-6 … GL-9 the save: the rosters and tables kept, every game kept and played again exactly, its calls, the tape
{ const Y = await import('../js/sport/gridyear.js'), SV = await import('../js/sport/gridsave.js'), GS = await import('../js/sport/gridstaff.js'), PR = await import('../js/sport/gridpractice.js');
  const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((q) => [q, v[q]])) : v));
  SV.resetSave(); Y.forgetRosters(); const y1 = Y.rostersFor(1), kept = SV.savedRosters(1);
  ok(kept && canon(kept) === canon(y1), 'GL-6 a season\'s rosters kept in the save, exactly');
  const men = y1.map((t) => [...t.squad, ...t.bench]), T = Object.fromEntries(men.map((_, k) => [k, { w: k === 7 ? 1 : 10, l: k === 7 ? 13 : 4, pf: 300, pa: 200 }]));
  ok(Y.draftOrder(men, T)[0] === 7 && Y.draftOrder(men, null)[0] !== undefined, 'GL-6 the worst record drafts first');
  const blind = PR.scoutTeam(2, 9, 'def'), own2 = GS.teamBook(2).def; // (GL-9 no film yet: the week built off scouting itself, nothing of theirs)
  ok(blind.share === 0 && blind.list.length > 20 && blind.list.every((d) => own2.has(d.id)), 'GL-9 no film of the opponent: the scout team runs the team\'s own calls (self-scouting), never the opponent\'s book');
  const m = GI.script(11, [{ team: 2, p: 0.5 }, { team: 9, p: 0.5 }], false, true), key = SV.logGame(m, [2, 9], 4, true), T0 = SV.tableOf(0);
  ok(T0[2].w + T0[2].l === 1 && T0[9].pf === m.score[1], 'GL-6 the season table from the games kept');
  Y.forgetRosters(); const a = Y.rostersFor(1); ok(canon(a) === canon(y1), 'GL-6 the next season read back from the save, not made again');
  const b2 = GS.teamBook(2); GS.setBook(2, { off: new Set([...b2.off].slice(0, 30)), def: b2.def }, false);
  const rg = GI.reelGame(key), m2 = GI.replayGame(key);
  ok(rg.length >= 3 && rg.every((x) => x.ok) && canon(m2.ev) === canon(m.ev), `GL-7 the game played again exactly from its pin (${rg.length} on the reel: ${rg.map((x) => x.kind)})`);
  const C = SV.callsKept(key), snaps = C.filter((c) => c.act === 'snap' && c.call?.startsWith('bk/'));
  ok(C.length > 100 && snaps.every((c) => c.formation && c.pers && c.dpkg && c.down >= 1 && c.togo >= 0) && C.some((c) => c.act === 'punt' && c.call) && C.some((c) => c.act === 'kick' && c.dcall), 'GL-8 the calls kept: situation, play, formation, personnel, package, special teams');
  const tape = SV.tapeOf(9); ok(tape.games === 1 && Object.keys(tape.off).length > 20, 'GL-9 the tape from the calls kept');
  const seen = PR.scoutTeam(2, 9, 'off'), filmIds = new Set(Object.keys(tape.off)), fromFilm = seen.list.filter((p) => filmIds.has(p.id)).length / seen.list.length;
  ok(seen.share > 0.2 && seen.share < 1 && fromFilm > seen.share - 0.25, `GL-9 one game of film: the scout team runs their film in its share (${seen.share.toFixed(2)}, ${fromFilm.toFixed(2)} of the list on their film: their share, and any of the team's own plays that are on it too), the rest self-scouting`);
  const plan = PR.runWhole(PR.weekPractice(2, 9, 1, 1)); ok(Object.keys(plan.def).length > 5 && plan.scout?.length === 2, 'GL-9 practice against what the scout team knows');
  SV.resetSave(); Y.forgetRosters(); GS.setBook(2, b2, false); }
// GA-8 weight in every pose (js/ui/weight.js): athletic is the whole body loaded; in contact the weight is never one
// height or one way; down on the grass he squashes, rebounds and settles rather than freezing; a big man's flesh and
// weight are his own. GM-31e the dive grows with his pace, and a chaser lays out from it
{ const { weighted, heftBody } = await import('../js/ui/weight.js'), { gridPose } = await import('../js/ui/gridmoves.js'), BD = await import('../js/ui/body.js'), { sited } = await import('../js/ui/bodyanim.js');
  const body = BD.bodyOf('gridiron'), hipY = (P) => { const Q = sited(P, body); return BD.fk(Q, body).joints.pelvis[1] + Q.root.y; };
  const sq = gridPose('square'), ath = weighted(sq, { m: 0.5, ath: 1 }, body);
  ok(hipY(ath) < hipY(sq) * 0.88, `GA-8 athletic is the whole body loaded: the hips down ${(100 * (1 - hipY(ath) / hipY(sq))).toFixed(0)}%`);
  const hs = [], rl = []; for (let t2 = 0; t2 < 2; t2 += 0.05) { const P = weighted(gridPose('drive'), { m: 0.9, push: { f: 0, ph: t2, n: 3, d: 1 } }, body); hs.push(hipY(P)); rl.push(P.root.roll); }
  ok(Math.max(...hs) - Math.min(...hs) > 1 && Math.max(...rl) - Math.min(...rl) > 6, `GA-8 in a block the weight goes foot to foot and up and down (hips ${(Math.max(...hs) - Math.min(...hs)).toFixed(1)} units, roll ${(Math.max(...rl) - Math.min(...rl)).toFixed(0)}°)`);
  const dd = (A, B) => Object.keys(A).reduce((a2, k) => a2 + (A[k] && typeof A[k] === 'object' && B[k] ? Object.keys(A[k]).reduce((u, q) => u + (typeof A[k][q] === 'number' && q !== 'y' ? Math.abs(A[k][q] - (B[k][q] ?? 0)) : 0), 0) : 0), 0), rest = weighted(sq, { m: 0.9 }, body);
  const at1 = dd(weighted(sq, { m: 0.9, land: { t: 0.1, v: 7 } }, body), rest), at9 = dd(weighted(sq, { m: 0.9, land: { t: 0.95, v: 7 } }, body), rest);
  ok(at1 > 60 && at9 < 1, `GA-8 down on the grass: squashed and following through (${at1.toFixed(0)}° off the pose a tenth after), settled by under a second`);
  ok(heftBody(body, 1).F.chestW > 1.3 * heftBody(body, 0).F.chestW, 'GA-8 a big man is built big: his flesh by his heft');
  // GA-10 the principles in every pose: anticipation loads before the action and releases into it; follow-through
  // settles back to the pose; a hold is never still; no two men in a pile lie alike
  const deep = (u, k) => hipY(weighted(sq, { m: 0.5, ant: { k, u } }, body));
  ok(['go', 'leap', 'hit'].every((k) => deep(0.7, k) < hipY(sq) * 0.95 && Math.abs(deep(1, k) - hipY(sq)) < 0.2), 'GA-10 anticipation: each wind-up loads before the action (the hips down) and releases into it');
  const ftAt = (t2) => dd(weighted(sq, { m: 0.5, ft: { k: 'stop', t: t2 } }, body), weighted(sq, { m: 0.5 }, body));
  ok(ftAt(0.06) > 30 && ftAt(0.68) < 3, `GA-10 follow-through: past the pose and back (${ftAt(0.06).toFixed(0)}° off it just after the stop, settled by 0.7 s)`);
  const holds = [0, 0.7, 1.4, 2.1].map((t2) => weighted(sq, { m: 0.5, breath: t2 }, body)); ok(holds.every((P, i) => i === 0 || dd(P, holds[i - 1]) > 1), 'GA-10 a moving hold: nobody is ever still');
  const piles = [0, 1, 2, 3].map((n2) => weighted(gridPose('square'), { m: 0.8, lie: n2 }, body)); ok(piles.every((P, i) => piles.every((Q, j) => i === j || dd(P, Q) > 10)), 'GA-10 no two in a pile lie alike');
  let lunges = 0, far = 0; for (let sd2 = 1; sd2 <= 6; sd2++) { const m = GI.script(sd2, [{ team: sd2 % 12, p: 0.5 }, { team: (sd2 + 5) % 12, p: 0.5 }]); for (const e of m.ev) { for (const x of e.moves || []) if (x.kind === 'lunge') lunges++; if (e.rings) far = Math.max(far, ...e.rings.map((R) => (R[6] ?? 0) * 8)); } }
  ok(lunges >= 5 && far >= 1.5, `GM-31e the dive: ${lunges} chasers laid out past their arms in six games; flat out, a dive of ${far.toFixed(1)} yards`); }
// GA-7 nobody pops up: every man down comes up through the get-up, often helped up by a team-mate
{ const LY = new Set(['down', 'pile', 'tumble', 'sprawl', 'dive', 'kneel']), m = GI.script(7, [{ team: 0, p: 0.55 }, { team: 4, p: 0.45 }]), bc = GI.broadcast(m); let pops = 0, ups = 0, helped = 0;
  for (const b of bc.beats) { if (!b.chor) continue; const plan = { p: m.ev[b.chor.p], e: b.next ?? b.e, after: b.chor.after, brk: b.chor.brk, line: b.chor.line }; let prev = null;
    for (let tb = 0; tb < b.chor.line; tb += 0.1) { const L = _between(plan, tb).list; if (prev) L.forEach((x, n) => { const w = prev[n]; if (!w) return; if (LY.has(w.key) && !LY.has(x.key) && x.key !== 'getup') pops++; if (x.key === 'getup' && w.key !== 'getup') { ups++; if (x.pair != null) helped++; } }); prev = L; } }
  ok(pops === 0 && ups > 50 && helped > ups * 0.3 && helped < ups, `GA-7 nobody pops up: ${pops} popped, ${ups} got up, ${helped} helped up by a team-mate`); }
{ // GM-40 the measure of a man: calibrated to the combine (the 40 at 4.2 s best and 6.0 s slowest; the three-cone at 6.28 s best), nobody past the best however built
  const GB = await import('../js/sport/gridbody.js'), best = { spd: 1, pow: 1, agi: 1, tec: 1 }, worst = { spd: 0, pow: 0, agi: 0, tec: 0 }, fr = [0, 0.5, 1];
  let b40 = 99, bc = 99, w40 = 0; for (const h of fr) for (const w of fr) { const mb = GB.motionOf(best, h, w), mw = GB.motionOf(worst, h, w); b40 = Math.min(b40, GB.forty(mb)); bc = Math.min(bc, GB.threeCone(mb)); w40 = Math.max(w40, GB.forty(mw)); }
  ok(b40 >= 4.2 && b40 < 4.3 && w40 > 5.9 && w40 < 6.1 && bc >= 6.28 && bc < 6.5, `GM-40 the drills: the best 40 ${b40.toFixed(2)} s (4.2), the slowest ${w40.toFixed(2)} s (6.0), the best three-cone ${bc.toFixed(2)} s (6.28)`);
  const by = {}; for (const team of GRID) for (const p of team.squad) { const [h, w] = GB.frameShare(p), mo = GB.motionOf({ spd: p.sk?.running?.spd ?? p.spd, pow: p.sk?.running?.pow ?? p.str, agi: p.sk?.running?.agi ?? p.agi, tec: p.sk?.running?.tec ?? p.tec }, h, w); (by[p.pos] ||= []).push(GB.forty(mo)); }
  const av = (k) => by[k].reduce((a, b) => a + b, 0) / by[k].length;
  ok(av('WR') < av('TE') && av('TE') < av('DE') && av('DE') < av('LG') && av('CB') < av('MLB'), `GM-40 by position: WR ${av('WR').toFixed(2)}, CB ${av('CB').toFixed(2)}, TE ${av('TE').toFixed(2)}, MLB ${av('MLB').toFixed(2)}, DE ${av('DE').toFixed(2)}, LG ${av('LG').toFixed(2)}`);
  const lt = GB.capOf({ spd: 0.6, pow: 0.6, agi: 0.6, tec: 0.2 }, 0, 0), hv = GB.capOf({ spd: 0.6, pow: 0.6, agi: 0.6, tec: 0.2 }, 1, 1), hvT = GB.capOf({ spd: 0.6, pow: 0.6, agi: 0.6, tec: 0.9 }, 1, 1);
  ok(lt.agi > hv.agi && hv.pow > lt.pow * 0.95 && hv.spd > lt.spd && hvT.agi > hv.agi, 'GM-40 the frame: tall and heavy faster and stronger in a line, short and light the more agile; technique takes back what the frame costs'); }
// GB-3d GB-3f a dive is a flight: drawn diving, a man covers ground (he launched from a run); in place he drives, wraps
// or goes down, never dives where he stands
{ let dives = 0, still = 0; for (let sd = 1001; sd < 1040 && dives <= 40; sd++) { const m = GI.script(sd, [{ p: 0.5, team: 1 }, { p: 0.5, team: 6 }]); /* (games until there are dives enough to judge) */
  for (const e of m.ev.filter((x) => x.act === 'snap' && x.tracks && (x.moves || []).some((y) => y.kind === 'tackle'))) { const fin = e.moves.find((y) => y.kind === 'tackle');
    for (let tt = Math.max(0.2, fin.tt - 0.3); tt < fin.tt + 0.6; tt += 0.1) { const A = _playAt(e, tt).list, B = _playAt(e, tt - 0.1).list;
      for (const a of A) { const b = B.find((x) => x.team === a.team && x.i === a.i); if (a.key === 'dive' && b?.key === 'dive') { dives++; if (Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) / 0.1 < 1.5) still++; } } } } }
  ok(dives > 40 && still <= dives * 0.1, `GB-3f a dive covers ground, none from where he stands (${still} of ${dives} frames diving in place)`); }
if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, Grid Iron: the field, the teams, the kickoff, downs, the calls, the conflicts, scoring, the clock, the bets and the broadcast');
