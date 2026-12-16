// Kickball on the Sports Book's TV (docs/KICKBALL.md): the field and the teams, the roll and the kick, the ball in
// play, the innings, the bets and the broadcast's order. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as KB from '../js/sport/kickball.js';
import { LOSE, ESCAPE, COUNTER } from '../js/sport/kbplay.js';
import * as R from '../js/run.js';
import { playoffField, groupsOf } from '../js/content/conferences.js';
import * as D from '../js/data.js';
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import { kickballChannel, kickballStudio } from '../js/ui/channels/kickball.js';
import { kickerRoutine, KICK_END, MIN_T, spaced } from '../js/ui/kbplate.js';
import { TEAMS, ORDER } from '../js/content/teams.js';
import { MASCOT_ART } from '../js/content/logoart.js';
import { LOGOS, logoMask, logoSpec, HOUSES, houseOf } from '../js/content/gridlogos.js';
import { MORE_HOUSES } from '../js/content/markconcepts.js';
import { GRID } from '../js/content/gridteams.js';
import { KIT_PATTERNS } from '../js/content/clubs.js';
import { ANIMALS } from '../js/content/packers.js';
import { t } from '../js/text.js';
import { frameOf, sameFrame, tellsSomething } from './frames.mjs';
import { memStore } from './fixtures.mjs';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.kickball;
const named = (k) => !t(k).startsWith(k.split('.')[0] + '.');
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

// KU-0: Kickball is on the wall, with its bets on the board
ok(D.SPORTS.some((s) => s.id === 'kickball' && s.name === 'Kickball'), 'KU-0 the sport is named Kickball');
ok(R.tvGame('kickball') && R.marketsOf('kickball').join() === 'win,runs2,runs5,spread' && ['runs2', 'runs5'].every((m) => named(`floor.col.${m}`) && named(`run.market.${m}`)), 'KU-0 Kickball plays on the TV, with its three bets named, and the spread (docs/BOOK.md BK-10)');

// KF-1, KF-3, KP-1: the diamond, five lines with the middle three the zone, nine stations
ok(KB.BASES.length === 4 && KB.BASES.slice(1).every((b, i) => Math.abs(Math.hypot(b[0] - KB.BASES[i][0], b[1] - KB.BASES[i][1]) - KB.BASE) < 1e-6), 'KF-1 the bases a base path apart, round the diamond');
ok(KB.LINES.length === 5 && KB.SPEEDS.length === 3 && KB.DELIVERIES.join() === 'roll,spin,bounce,back,top,knuckle,change' && KB.INTENTS.join() === 'fly,liner,grounder,chop,bunt', 'KF-3 five lines, three speeds, seven deliveries, five kicks to mean');
// KF-4 the roller's approach is the situation's: ahead 0-2 they make them chase; three balls behind they attack; a big
// kicker with first open and a runner on second late and close is pitched around
{ const at = (count, o = {}) => KB.approachOf({ count, outs: 0, on: [-1, -1, -1], lead: 0, late: false, threat: 0.5, thief: 0, arm: 1, ...o }), top = (w) => Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
  ok(top(at([0, 2])) === 'chase' && top(at([3, 0])) === 'attack' && top(at([1, 1], { threat: 0.95, on: [-1, 3, -1], late: true })) === 'around' && at([1, 1], { on: [4, -1, -1] }).ground > 0 && at([1, 1]).ground === 0, 'KF-4 the approach follows the count, the runners and who is kicking');
  ok(KB.inZone({ line: 2, del: 2, speed: 2 }) === false && KB.inZone({ line: 2, del: 2, speed: 1 }) && !KB.inZone({ line: 0, del: 0, speed: 0 }), 'KF-4 a fast bouncy comes in over the foot: a ball wherever it crosses'); }
ok(ORDER.length === 9 && new Set(ORDER).size === 9 && ORDER.every((p) => KB.STATION[p]) && ['R', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'].every((p) => ORDER.includes(p)), 'KP-1 nine in the field, each with a station');

// KC-1, KC-2, KP-3: the league
ok(new Set(TEAMS.map((x) => x.squad.map((p) => p.pos).join())).size >= 10, 'KP-6 the sides do not all field their order the same way');
ok(TEAMS.every((x) => x.squad.slice(0, 2).every((p) => ['CF', 'SS', '2B', 'LF'].includes(p.pos)) && x.squad.slice(2, 5).every((p) => ['1B', '3B', 'LF', 'RF', 'C'].includes(p.pos))), 'KP-6 the quick kickers up the middle or in left, the boopers at the corners or catching');
ok(TEAMS.every((x, k) => ORDER.every((pos) => x.squad[KB.slotOf(k, pos)].pos === pos)), 'KP-6 every position is somebody\'s');
ok(TEAMS.length === 24 && new Set(TEAMS.map((x) => x.name)).size === 24 && new Set(TEAMS.map((x) => x.code)).size === 24 && TEAMS.every((x) => x.code.length === 3) && new Set(TEAMS.map((x) => x.mascot)).size === 24 && TEAMS.every((x) => MASCOT_ART[x.mascot] && LOGOS[x.key]?.layers?.some((L) => (L.k === 'art' && L.id.split('.')[0] === x.mascot) || (L.k === 'sym' && L.str === x.name[0] && L.treat?.length))) && !TEAMS.some((x) => GRID.some((g) => g.code === x.code || g.mascot === x.mascot || g.name.split(' ')[0] === x.name.split(' ')[0])), 'KC-1 twenty-four teams, each a place and its own mascot, none of Grid Iron\'s places, codes or mascots, its mark from the mark builder with its mascot in it');
for (const tm of TEAMS) {
  const all = [...tm.squad, ...tm.pen];
  ok(tm.squad.length === 9 && tm.pen.length === 2 && tm.squad.map((p) => p.pos).sort().join() === ORDER.slice().sort().join() && tm.squad[8].pos === 'R' && tm.pen.every((p) => p.pos === 'R'), `KC-1 ${tm.name}: a nine in kicking order and two relief rollers`);
  ok(all.every((p) => p.name && p.name.length <= 10 && ANIMALS.includes(p.animal) && Number.isFinite(p.num)) && new Set(all.map((p) => p.num)).size === 11, `KC-1 ${tm.name}: names, numbers and animals`);
  ok(all.every((p) => ['R', 'L'].includes(p.foot) && p.spd >= 0 && p.spd <= 1.1 && p.arm >= 0 && p.arm <= 1.1 && p.pow >= 0 && p.pow <= 1.2), `KP-3 ${tm.name}: everyone has a speed, an arm and a kicking foot`);
  ok(new Set(all.map((p) => p.animal)).size > 3 && ANIMALS.includes(tm.manager) && tm.coaches.length === 2 && tm.coaches.every((a) => ANIMALS.includes(a)), `KC-2 ${tm.name}: a mix of animals, a manager and two base coaches`);
  ok(['light', 'dark'].includes(tm.kit.shirt) && KIT_PATTERNS.includes(tm.kit.pattern) && tm.w + tm.l > 0, `KC-1 ${tm.name}: a uniform and a record`);
  ok(sum(tm.squad.slice(0, 2).map((p) => p.spd)) > sum(tm.squad.slice(2, 5).map((p) => p.spd)) * (2 / 3) && sum(tm.squad.slice(2, 5).map((p) => p.pow)) / 3 > sum(tm.squad.slice(0, 2).map((p) => p.pow)) / 2, `KP-5 ${tm.name}: quick at the top of the order, power at 3 to 5`);
}

// KR-1: the kick, by steps off
ok(KB.contact(0, 0).q === 'square' && KB.contact(1, 0).q === 'off' && KB.contact(1, 0).dir === 1 && KB.contact(-1, 0).dir === -1, 'KR-1 on time and on line, square; a step early, pulled; a step late, pushed');
ok(KB.contact(0, 1).dir === 1 && KB.contact(0, -1).dir === -1 && KB.contact(0, 1).q === 'off', 'KR-1 aimed a step outside the ball, pulled; inside it, pushed');
ok([[2, 0], [-2, 0], [0, 2], [0, -2], [1, 2], [0, 3]].every(([a, b]) => KB.contact(a, b).q === 'miss'), 'KR-1 two steps off on either is a miss');
ok(KB.contact(1, 1).q === 'hook' && KB.contact(-1, -1).q === 'hook' && KB.contact(1, -1).q === 'weak' && KB.contact(-1, 1).q === 'weak', 'KR-1 a step off on both: hooked the same way, weak contact opposite ways');
// KC-1 the mascots not the building's own animals, nor their near kin (the twelve heads everyone wears: packers.js)
const KIN = ['owl', 'hog', 'pig', 'boar', 'fox', 'wolf', 'dog', 'ant', 'bee', 'wasp', 'fly', 'yak', 'bison', 'bull', 'cow', 'goat', 'sheep', 'emu', 'ostrich', 'kiwi', 'rhea', 'olm', 'salamander', 'axolotl', 'newt', 'eel', 'cod', 'piranha', 'seahorse', 'fish', 'bat', 'asp', 'snake', 'viper', 'cobra'];
ok(ANIMALS.every((a) => KIN.includes(a)) && !TEAMS.some((x) => KIN.includes(x.mascot)), 'KC-1 no mascot is one of the building\'s twelve animals or its near kin');
// KC-1 each mascot three ways (its body side on, its head side on, its head face on), each drawn at the bug's size
ok(TEAMS.every((x) => ['', '.side', '.front'].every((v) => MASCOT_ART[x.mascot + v] && logoMask({ colours: {}, layers: [{ k: 'art', id: x.mascot + v, x: 0.5, y: 0.5, size: 0.9, fill: 'p' }] }, 24).some(Boolean))), 'KC-1 every mascot whole, its head side on and its head face on');
// KC-1 the marks each their own studio's: many concepts, many faces, the letters in most
{ const fonts = new Set(TEAMS.flatMap((x) => LOGOS[x.key].layers.filter((L) => L.k === 'text' || L.k === 'sym').map((L) => L.font))), kinds = new Set(TEAMS.flatMap((x) => LOGOS[x.key].layers.filter((L) => L.k === 'sym').flatMap((L) => L.treat.map((q) => q.t))));
  ok(fonts.size >= 7 && kinds.size >= 15 && TEAMS.every((x) => LOGOS[x.key].layers.some((L) => L.k === 'sym')), `KC-1 each club's own emblem: its letter with its animal built in (${kinds.size} ways), in ${fonts.size} faces`);
  ok(Object.keys(MORE_HOUSES).length >= 12 && Object.keys(MORE_HOUSES).every((k) => HOUSES[k]?.(TEAMS[0]).some((L) => (L.k === 'art' && L.id.startsWith(TEAMS[0].mascot)) || (L.k === 'sym' && L.treat.length))), 'KC-1 the houses that work letters in each make a mark with the animal in it'); }
// GT-6i the small versions leave out what is marked to be left out
{ const sp = { colours: {}, layers: [{ k: 'shape', id: 'circle', x: 0.5, y: 0.5, w: 1, r: 0, fill: 's' }, { k: 'shape', id: 'circle', x: 0.5, y: 0.5, w: 0.5, r: 0, fill: 'a', hide: [11] }] };
  ok(logoMask(sp, 11).every((c) => c !== 3) && logoMask(sp, 24).some((c) => c === 3) && TEAMS.every((x) => LOGOS[x.key].layers.every((L) => !L.hide && !L.from)), 'GT-6i a layer is turned off only at the sizes its owner turned it off at, and nothing is by default'); }
// KC-1 a club renamed in Build mode is renamed everywhere, its own emblem follows its letter, and back again
{ const tm = TEAMS[0], was = tm.name; D.setPath('CLUB_NAMES.BRN', { place: 'Tacoma', nick: 'Aardvarks' });
  const now = tm.name, sp = logoSpec(tm), sym = sp.layers.find((L) => L.k === 'sym'); D.setPath('CLUB_NAMES.BRN', null);
  ok(now === 'Tacoma Aardvarks' && sym?.str === 'T' && tm.name === was && tm.place === 'Burien' && tm.nick === 'Anteaters', 'KC-1 a club renamed: its name everywhere and its emblem\'s letter'); }
// KR-4: what the kicker means to do is a decision from the situation and who they are, never a draw
{ const big = TEAMS.flatMap((tm) => tm.squad).sort((a, b) => b.sk.kicking.pow - a.sk.kicking.pow)[0], quick = TEAMS.flatMap((tm) => tm.squad).sort((a, b) => b.sk.running.spd - b.sk.kicking.pow - (a.sk.running.spd - a.sk.kicking.pow))[0];
  const at = (count, o = {}) => ({ count, outs: 0, on: [-1, -1, -1], lead: 0, late: false, ...o });
  ok(KB.intentOf(big, at([2, 0])) === 'fly' && KB.intentOf(big, at([2, 0])) === KB.intentOf(big, at([2, 0])), 'KR-4 the big kicker ahead in the count means to go deep, every time');
  ok(TEAMS.flatMap((tm) => tm.squad).every((p) => KB.intentOf(p, at([0, 2])) !== 'bunt'), 'KR-4 nobody bunts with two strikes');
  ok(TEAMS.flatMap((tm) => tm.squad).filter((p) => KB.intentOf(p, at([1, 1], { on: [-1, -1, 7], outs: 1 })) === 'fly').length > TEAMS.flatMap((tm) => tm.squad).filter((p) => KB.intentOf(p, at([1, 1])) === 'fly').length, 'KR-4 a runner on third with one out: more kickers mean to lift it');
  ok(KB.intentOf(quick, at([0, 0])) !== 'fly' && ['grounder', 'chop', 'bunt'].includes(KB.intentOf(quick, at([0, 0]))), 'KR-4 the quickest with no power puts it on the ground'); }
// KR-5: a roll off the plate is never kicked square
ok([1, 2, 3].every((aim) => [0, 4].every((line) => KB.contact(0, aim - line).q !== 'square')), 'KR-5 a roll off the plate is never square');
// who covers a base, and the cut-off
ok(KB.coverOf(1, 'SS', 0) === '1B' && KB.coverOf(1, '1B', 0) === 'R' && KB.coverOf(4, 'LF', 0) === 'C' && KB.coverOf(2, 'LF', -40) === '2B' && KB.coverOf(2, 'RF', 40) === 'SS' && KB.cutOf(-40) === 'SS' && KB.cutOf(40) === '2B', 'KP-2 a fielder to each base, and the cut-off out toward the ball');

// ---- a season of matches, looked at every way ----
const N = 120, M = [];
for (let n = 1; n <= N; n++) M.push(KB.simulate(Math.imul(n, 7919) >>> 0, [0, 0], [n % 24, (n + 5) % 24]));
const rolls = M.flatMap((m) => m.ev.filter((e) => e.act === 'roll')), plays = rolls.filter((e) => e.res === 'play').map((e) => ({ e, p: e.play }));
const count = (f) => rolls.filter(f).length;
// KS-1: the seed
ok(JSON.stringify(KB.simulate(777, [0, 0], [2, 9])) === JSON.stringify(KB.simulate(777, [0, 0], [2, 9])), 'KS-1 the same seed plays the same match');
// KR-6, KR-7: takes are called by the zone; rolls drift
ok(rolls.filter((e) => e.take).every((e) => e.res === (KB.inZone(e) ? 'called' : 'ball')), 'KR-6 a roll taken: a strike in the zone, a ball off the plate');
ok(count((e) => e.line !== e.aimed) > 0 && rolls.every((e) => Math.abs(e.line - e.aimed) <= 1), 'KR-7 a roll can drift one line from where it was aimed');
ok(count((e) => e.take) > rolls.length * 0.15 && count((e) => !e.take) > rolls.length * 0.4 && [0, 1, 2].every((v) => count((e) => e.speed === v) > rolls.length * 0.15 && count((e) => e.del === v) > rolls.length * 0.052) && [0, 1, 2, 3, 4].every((l) => count((e) => e.line === l) > rolls.length * 0.05), 'KR-8 the picks vary: every line, speed and delivery, takes and kicks');
ok(count((e) => e.b === 3 && e.aimed >= 1 && e.aimed <= 3) / Math.max(1, count((e) => e.b === 3)) > count((e) => e.st === 2 && e.b === 0 && e.aimed >= 1 && e.aimed <= 3) / Math.max(1, count((e) => e.st === 2 && e.b === 0)), 'KR-8 the roller comes into the zone on three balls and wastes one when ahead');
// KR-1 in play: what a kicked roll was follows the steps
ok(rolls.filter((e) => !e.take && e.res === 'miss').every((e) => KB.contact(e.time - e.pace, e.aim - e.line).q === 'miss'), 'KR-1 only two steps off misses (against the pace it arrives at)');
// KR-4 the kick is the launch (the foot against the ball) and its flight: every kick had one; a kick won is the kind
// meant (a fly meant goes up, a grounder meant stays down); the dingers are kicks meant deep and not countered
{ const K2 = rolls.filter((e) => e.play);
  ok(K2.every((e) => e.q !== 'miss' && [LOSE, ESCAPE, COUNTER].includes(e.launch)), 'KR-4 every ball kicked had its launch');
  ok(K2.filter((e) => e.launch === LOSE && e.q === 'square' && e.guess === e.del).every((e) => (e.intent === 'grounder' || e.intent === 'chop' ? ['grounder', 'dribbler'] : e.intent === 'fly' ? ['fly', 'pop'] : e.intent === 'liner' ? ['liner', 'fly', 'grounder'] : ['bunt']).includes(e.play.kind)), 'KR-4 a kick won, met square and read, is the kind meant');
  { const D = K2.filter((e) => e.play.res === 'dinger'); ok(D.length && D.filter((e) => e.intent === 'fly').length >= D.length * 0.9 && D.filter((e) => e.launch === LOSE).length > D.length / 2, `KR-4 the dingers are kicks meant deep (${D.filter((e) => e.intent === 'fly').length} of ${D.length}), most of them the launch won`); }
  ok(K2.filter((e) => e.play.kind === 'pop').every((e) => e.launch !== LOSE || e.q !== 'square' || e.del === 2 || e.del === 3 || e.guess !== e.del), 'KR-4 a pop-up is the ball getting under the foot, never a clean kick'); }
// KR-2: square kicks are hits more often than kicks a step off, which go foul more
{ const sq = rolls.filter((e) => e.play && e.q === 'square'), off = rolls.filter((e) => e.play && (e.q === 'off' || e.q === 'hook'));
  ok(sq.filter((e) => e.play.foul).length / sq.length < 0.05 && off.filter((e) => e.play.foul).length / off.length > 0.25, 'KR-2 a kick a step off goes foul far more than a square one');
  const hit = (xs) => xs.filter((e) => !e.play.foul && e.play.took).length / Math.max(1, xs.filter((e) => !e.play.foul).length);
  ok(hit(sq) > hit(off) + 0.05, `KR-2 a square kick is a hit more often (${hit(sq).toFixed(2)} against ${hit(off).toFixed(2)})`); }
// KR-3: distance follows the roll's speed
{ const fair = plays.filter(({ p }) => ['fly', 'liner'].includes(p.kind)), d = (v) => { const xs = fair.filter(({ e }) => e.pace === v).map(({ p }) => p.d); return sum(xs) / xs.length; };
  ok(d(0) < d(1) && d(1) < d(2), 'KR-3 a kick carries further the faster the roll');
  ok(plays.filter(({ e, p }) => p.res === 'dinger' && e.pace === 0).length * 10 < plays.filter(({ e, p }) => p.res === 'dinger' && e.pace === 2).length && plays.filter(({ e, p }) => p.res === 'dinger' && e.pace === 2).length > plays.filter(({ e, p }) => p.res === 'dinger' && e.pace === 1).length, 'KR-3 a dinger off a slow roll is rare (a tenth of those off a fast one, the roller\'s own pace and a clean launch in it); most off a fast one'); }
// KR-9, KR-10, KR-11: the count
ok(rolls.every((e) => e.b <= 3 && e.st <= 2), 'KR-9 never more than three balls and two strikes before a roll');
ok(rolls.filter((e) => e.res === 'foul').every((e) => !e.end && e.after.st === Math.min(2, e.st + 1)), 'KR-9 a foul is a strike, but never the third');
ok(rolls.filter((e) => e.end === 'k').every((e) => e.st === 2 && ['miss', 'called'].includes(e.res)) && count((e) => e.end === 'k') > 0, 'KR-9 three strikes and out, on a miss or a called strike');
ok(rolls.filter((e) => e.end === 'walk').every((e) => e.b === 3 && e.res === 'ball' && e.after.on[0] === e.who && e.after.outs === e.outs) && count((e) => e.end === 'walk') > 0, 'KR-10 four balls: the kicker to first');
ok(rolls.filter((e) => e.end === 'walk').every((e) => { const forced = [e.on[0] >= 0, e.on[0] >= 0 && e.on[1] >= 0, e.on.every((x) => x >= 0)]; return (forced[0] ? e.after.on[1] === e.on[0] : e.after.on[1] === e.on[1]) && (forced[1] || e.after.on[2] === e.on[2]) && sum(e.after.score) - sum(e.score) === (forced[2] ? 1 : 0); }), 'KR-10 on a walk runners move up only if forced');
ok(rolls.filter((e) => e.res === 'foulout').every((e) => e.play.foul && e.after.outs === e.outs + 1), 'KR-11 a foul caught in the air is an out');
// KR-12 … KR-17: the ball in play
ok(plays.every(({ p }) => ['fly', 'liner', 'grounder', 'bunt', 'slice', 'pop', 'dribbler'].includes(p.kind) && Math.abs(p.th) <= 45 && p.end > 0 && p.ball.length > 0), 'KR-12 a ball in play has a kind, a place in fair ground and a path');
ok(plays.filter(({ p }) => p.res === 'caught').every(({ e, p }) => p.runners.find((r) => r.id === e.who && r.from === 0).out.how === 'caught' && p.took === 0), 'KR-13 caught in the air: the kicker is out');
ok(plays.filter(({ p }) => p.kind === 'grounder' && p.res === 'hit' && !p.took).length > 0 && plays.filter(({ p }) => p.kind === 'grounder' && p.took).length > 0, 'KR-14 grounders: some thrown out at first, some through');
ok(plays.filter(({ p }) => p.res === 'dinger').every(({ e, p }) => p.d >= T.fence && p.runs === 1 + e.on.filter((x) => x >= 0).length && p.outs === 0 && p.took === 4) && plays.some(({ p }) => p.res === 'dinger'), 'KR-15 a dinger clears the fence on the fly and scores everyone');
ok(plays.every(({ p }) => p.res !== 'gr2' || (p.took === 2 && p.outs === 0)), 'KR-15 a ball that bounces over is two bases');
ok(plays.some(({ p }) => p.err === 'bobble') && plays.filter(({ p }) => p.err).length < plays.length * 0.08, 'KR-16 errors, now and then');
ok(plays.every(({ p }) => p.runners.every((r) => r.end === -1 || r.end === -2 || r.end === 4 || (r.end >= 1 && r.end <= 3))) && plays.every(({ e }) => { const on = e.after.on.filter((x) => x >= 0); return new Set(on).size === on.length; }), 'KR-17 a play ends with every runner on a base of their own, home or out');
// KR-18 … KR-27: runners
ok(plays.every(({ p }) => p.runners.every((r) => r.legs.every((g) => g.b === g.a + 1 && g.t1 >= g.t0))), 'KR-18 runners go a base at a time, from the kick');
{ const outs = plays.flatMap(({ e, p }) => p.runners.filter((r) => r.out).map((r) => ({ e, p, r })));
  ok(outs.every(({ r }) => ['force', 'tag', 'caught', 'doubled'].includes(r.out.how)), 'KR-19 every out on the bases is a force, a tag, a catch or a runner doubled off');
  ok(outs.filter(({ r }) => r.out.how === 'force').every(({ e, r }) => r.from === 0 || [0, 1, 2].slice(0, r.from - 1).every((b) => e.on[b] >= 0)), 'KR-19 only a forced runner is out at the base');
  ok(outs.some(({ r }) => r.out.how === 'tag' && r.from > 0) && outs.some(({ r }) => r.out.how === 'force' && r.from > 0), 'KR-20 runners are forced out, and tagged out'); }
ok(plays.filter(({ p }) => p.dp).length > N * 0.3 && plays.filter(({ p }) => p.dp).every(({ p }) => p.outs >= 2), 'KR-21 double plays');
ok(plays.filter(({ e, p }) => p.res === 'caught' && e.outs < 2).every(({ p }) => p.runners.every((r) => r.from === 0 || !r.legs.length || r.legs[0].t0 >= p.hang - 1e-6)), 'KR-22 on a ball caught with fewer than two out, runners go only after the catch');
ok(plays.some(({ p }) => p.sac) && plays.filter(({ p }) => p.sac).every(({ p }) => p.res === 'caught' && p.runs > 0), 'KR-23 the sac fly: caught, and a runner tags up and scores');
{ const sig = plays.flatMap(({ p }) => p.sig);
  ok(sig.every((x) => x.coach === 1 || x.coach === 3) && sig.some((x) => x.go && x.coach === 1) && sig.some((x) => x.go && x.coach === 3) && sig.some((x) => !x.go), 'KR-24 the base coaches at first and third send and hold'); }
ok(plays.some(({ p }) => p.ball.some((g) => g.kind === 'throw' && g.to === 'cut')) && plays.some(({ p }) => p.ball.some((g) => g.kind === 'throw' && g.to === 4)), 'KR-25, KR-26 throws to the bases, the plate and the cut-off');
ok(plays.filter(({ e, p }) => e.outs + p.outs >= 3 && ['force', 'caught'].includes(p.calls.filter((c) => !c.safe).at(-1)?.how)).every(({ p }) => p.runs === 0), 'KR-27 nothing scores on a third out made by a force or a catch');
ok(rolls.every((e) => sum(e.after.score) >= sum(e.score) && e.after.outs <= 3), 'KR-27 runs only go up; never more than three out');
// KR-28, KR-29: the innings
for (const m of M.slice(0, 40)) {
  ok(m.score[0] !== m.score[1] && m.winner === (m.score[0] > m.score[1] ? 0 : 1) && m.innings >= T.innings, 'KR-28 nine innings at least, and somebody wins');
  const sides = m.ev.filter((e) => e.act === 'side'), last = sides.at(-1);
  ok(sides.every((e, i) => e.half === i % 2 && e.inn === Math.floor(i / 2) + 1), 'KR-28 the visitors kick first, then the home side, inning by inning');
  ok(last.half === 0 ? m.winner === 1 || m.innings > 0 : true, 'KR-28 the home side does not kick when ahead');
  ok(sides.filter((e) => e.inn > T.innings).every((e) => e.on[1] >= 0 && e.on[0] < 0 && e.on[2] < 0), 'KR-29 extra innings start with a runner on second');
  for (const kt of [0, 1]) { const turns = m.ev.filter((e) => e.act === 'roll' && e.kt === kt && e.b === 0 && e.st === 0 && (m.ev[m.ev.indexOf(e) - 1].act !== 'roll' || m.ev[m.ev.indexOf(e) - 1].end) && m.ev.slice(0, m.ev.indexOf(e)).findLast((x) => x.act === 'roll' && x.kt === kt)?.end !== 'cs'); ok(turns.every((e, i) => e.slot === i % 9), 'KP-4 the order comes round in turn'); }
}
ok(M.some((m) => m.innings > T.innings) && M.filter((m) => m.innings > T.innings).length < N * 0.3, 'KR-29 some matches go to extra innings');
ok(M.some((m) => m.ev.filter((e) => e.act === 'side').length % 2 === 1), 'KR-28 a home side ahead after the top of the ninth wins without kicking');
// KR-30 … KR-32: the arm, and relief
{ const m = M[0], rr = m.ev.filter((e) => e.act === 'roll' && e.kt === 0);
  ok(rr.every((e, i) => i === 0 || e.rl !== rr[i - 1].rl || e.arm < rr[i - 1].arm) && rr[0].arm < 1, 'KR-30 every roll costs the roller arm');
  const changes = M.flatMap((x) => x.ev.filter((e) => e.act === 'change'));
  ok(changes.length > N * 0.8 && M.every((x) => x.rollers.every((r) => r.length <= 3 && r.every((id, i) => id === 8 + i))), 'KR-32 managers go to the pen: two relief rollers a side at most, and nobody comes back');
  const first = (x) => x.rollers.map((_, team) => x.ev.filter((e) => e.act === 'change' && e.team === team).length);
  ok(new Set(M.map((x) => first(x).join())).size > 2, 'KR-32 relief is not on a fixed count');
  // (a small effect, a few points: measured over 480 matches, as the season's 120 hold too few tired rolls to show it past the noise)
  const big = rolls.concat(...Array.from({ length: 360 }, (_, i) => KB.simulate(Math.imul(i + 1000, 7919) >>> 0, [0, 0], [i % 24, (i + 5) % 24]).ev.filter((e) => e.act === 'roll')));
  const tired = big.filter((e) => e.arm < 0.3 && !e.take), fresh = big.filter((e) => e.arm > 0.7 && !e.take), sq = (xs) => xs.filter((e) => e.q === 'square').length / Math.max(1, xs.length);
  ok(sq(tired) > sq(fresh), `KR-31 a tired arm is squared up more (${sq(tired).toFixed(2)} against ${sq(fresh).toFixed(2)})`); }
// KP-5: the order (volume at the top, power at 3 to 5), KS-7: the numbers a match makes
// (KP-5 is what the order is for, not a number to reach: the report prints each spot's on-base, slugging, dingers and
// strikeouts. What is checked is that nothing is broken or exploited: no spot reaching base almost never or almost
// always, nobody kicking a dinger every few times up, the boopers the ones with the dingers, and no kind of ball in
// play a sure hit or a sure out)
{ const by = Array.from({ length: 9 }, () => ({ pa: 0, ob: 0, hr: 0, k: 0 }));
  for (const e of rolls) if (e.end) { const S = by[e.slot]; S.pa++; if (e.end === 'walk' || e.play?.took) S.ob++; if (e.play?.res === 'dinger') S.hr++; if (e.end === 'k') S.k++; }
  const rate = (a, b, k) => sum(by.slice(a, b).map((S) => S[k])) / sum(by.slice(a, b).map((S) => S.pa)), obs = by.map((S) => S.ob / S.pa), hrs = by.map((S) => S.hr / S.pa), ks = by.map((S) => S.k / S.pa);
  ok(obs.every((x) => x > 0.15 && x < 0.55) && hrs.every((x) => x < 0.2) && ks.every((x) => x < 0.45) && rate(2, 5, 'hr') > rate(0, 2, 'hr'), `KP-5 no spot in the order broken: on base ${obs.map((x) => x.toFixed(2)).join(' ')}; dingers a time up at most ${Math.max(...hrs).toFixed(2)}; strikeouts at most ${Math.max(...ks).toFixed(2)}`);
  const kinds = {}; for (const { p } of plays) if (!p.foul && p.res !== 'dinger') { const q = (kinds[p.kind] ||= [0, 0]); q[0]++; if (p.took > 0) q[1]++; }
  ok(Object.entries(kinds).filter(([, [n]]) => n > 40).every(([, [n, h]]) => h / n > 0.03 && h / n < 0.9), `KS-7 no kind of ball in play a sure hit or a sure out (${Object.entries(kinds).map(([k, [n, h]]) => `${k} ${(h / n).toFixed(2)}`).join(', ')})`);
  const runs = sum(M.map((m) => m.score[0] + m.score[1])) / N, per = rolls.length / N;
  ok(runs > 4 && runs < 12, `KS-7 about ${runs.toFixed(1)} runs a match`); ok(per > 130 && per < 260, `KS-7 about ${per.toFixed(0)} rolls a match`); }

// KS-2, KS-3: the ladder; the bet drawn from its odds and the match played to agree
{ const run = R.newRun('hustler', 'standard', 31); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 1e7;
  const ev = R.bookEvent(run, 'kickball'); run.fs.book.events.push(ev);
  ok(ev.field.length === 2 && ev.field[0].name !== ev.field[1].name && ev.field.every((x) => TEAMS[x.team]?.name === x.name), 'KC-3 two different teams');
  for (const x of ev.field) {
    ok(!x.mk.win.off, 'KS-3 the plain win always stands');
    ok(x.mk.runs2.p <= x.mk.win.p && x.mk.runs5.p <= x.mk.runs2.p, 'KS-2 each bet up the ladder is a longer price');
    ok(['runs2', 'runs5'].every((m) => x.mk[m].off || x.mk[m].pay > 1), 'KS-3 nothing up the ladder at even money or less');
  }
  ok(R.placeBet(run, ev.key, 0, run.fs.book.min, 'win') && ev.match && ev.match.kind === 'kickball' && !ev.match.ev, 'KS-3 a bet scripts the match (kept without its rolls)');
  const again = KB.simulate(ev.match.seed, ev.match.s, ev.match.teams);
  ok(again.winner === ev.match.winner && again.score.join() === ev.match.score.join() && ev.match.teams.join() === ev.field.map((x) => x.team).join(), 'KS-1 the kept match plays again from its seed, with its two teams');
  ok(ev.match.records.every((r, i) => r.join() === R.teamRecord(ev.field[i].name).join()), 'KC-3 the records as they stood when the bet went on');
  const before = run.purse, ticket = R.finishAndCheck(run, ev.key);
  ok(ticket && ev.done && ev.winner === ev.match.winner && run.purse === before + ticket.pay && R.finishAndCheck(run, ev.key) === null, 'TV-10 watched to the end and checked it settles once, with the TV\'s winner'); }
{ const field = [{ p: 0.5, win: 0.5, team: 3, mk: { runs2: { real: 0.3 }, runs5: { real: 0.08 } } }, { p: 0.5, win: 0.5, team: 8 }];
  const chances = KB.kickChances(field.map((x) => KB.strengthOf(x.win)), 99, 500, [3, 8])[0]; // (what the Book works its odds from: the same matches, sampled)
  for (const market of ['win', 'runs2', 'runs5']) {
    const real = chances[market]; let hits = 0; const n = 200; for (let s = 1; s <= n; s++) { const m = KB.script(s * 7919, field, { pick: 0, market }); if (KB.kickHit(m, 0, market)) hits++; }
    ok(Math.abs(hits / n - real) < 0.12, `KS-3 ${market} comes in about as often as its odds say (${hits}/${n} against ${real.toFixed(2)})`);
  }
  const ch = KB.kickChances([0, 0], 5, 120);
  ok(ch.every((c) => c.win >= c.runs2 && c.runs2 >= c.runs5 && c.runs5 > 0) && Math.abs(ch[0].win + ch[1].win - 1) < 1e-9, 'KS-2 to win, to win by two or more, to win by five or more: each rarer than the last'); }
// KS-3 played at even: a side's price never changes the game its seed plays
{ const f = (p) => [{ p, win: p, team: 3 }, { p: 1 - p, win: 1 - p, team: 8 }], a = KB.script(4242, f(0.9)), b = KB.script(4242, f(0.5)), c = KB.script(4242, f(0.1));
  ok(a.score.join() === b.score.join() && b.score.join() === c.score.join() && a.s.join() === '0,0', 'KS-3 every game played at even, whatever the price'); }
// KC-5 … KC-7, KS-2: a season played out (a hundred games each, every day), the table, the bracket and a champion, the
// annals, the next season from nothing; the line from the table
{ const mem = new Map(); globalThis.localStorage = memStore(mem);
  const CAL = await import('../js/content/calendar.js'), S0 = CAL.seasonStart('kickball', 1), regular = CAL.SEASONS.kickball.weeks * 5, post = CAL.SEASONS.kickball.post * 5;
  ok(CAL.phaseOf('kickball', 1).phase === 'season' && CAL.phaseOf('kickball', 1).day === 0 && R.gamesToday('kickball', 1).length === 12 && new Set(R.gamesToday('kickball', 1).flat()).size === 24, 'KC-4 the first run is the season\'s first day: every team plays, twelve games');
  R.catchUp('kickball', S0 + 40); const run = R.newRun('hustler', 'standard', 7); run.day = S0 + 40; run.phase = 'floor'; R.enterFloor(run, 1);
  const ev = R.bookEvent(run, 'kickball'), sp = ev.field.map((x) => x.mk.spread), tab0 = R.seasonTable('kickball');
  ok(R.boardMarkets('kickball').join() === 'spread' && sp[0].line === -sp[1].line && Math.abs(sp[0].line % 1) === 0.5 && sp[0].p === sp[1].p && ev.field.line && Number.isFinite(ev.field.line.margin), `KS-2 the board is the House's line, both sides even (${sp.map((x) => x.cell).join(' / ')})`);
  ok(tab0.every((x, i) => i === 0 || x.w / Math.max(1, x.w + x.l) <= tab0[i - 1].w / Math.max(1, tab0[i - 1].w + tab0[i - 1].l) + 1e-9) && tab0.every((x) => x.w + x.l === 40), 'KC-5 the table: forty days in, forty games each, best first');
  R.catchUp('kickball', S0 + regular + post + 1);
  const tab = R.seasonTable('kickball', 1), br = R.bracketOf('kickball'), need = (b) => Math.ceil(b / 2);
  ok(tab.every((x) => x.w + x.l === 100) && tab.reduce((a, x) => a + x.w, 0) === 1200, 'KC-4 a hundred games each over the regular season');
  { const meet = {}, home = {}; for (let d = 1; d < 101; d++) for (const [a, b] of R.gamesToday('kickball', d)) { const k = [a, b].sort().join('|'); meet[k] = (meet[k] || 0) + 1; home[a] = (home[a] || 0) + 1; }
    const m = Object.values(meet); ok(m.length === 276 && Math.min(...m) >= 4 && Math.max(...m) <= 5 && Object.values(home).every((n) => n === 50), 'KC-4 a round robin: every team meets every other four or five times, fifty games at home'); }
  const PF = playoffField('kickball', tab, TEAMS, 8), G = groupsOf('kickball', TEAMS), divLead = (d) => d.teams.slice().sort((a, b) => tab.findIndex((x) => x.name === a) - tab.findIndex((x) => x.name === b))[0];
  ok(br && br.seeds.join() === PF.seeds.join() && G.every((c, k) => c.divs.every((d) => br.seeds.slice(k * 4, k * 4 + 4).includes(divLead(d)))) && br.rounds.map((r) => r.series.length).join() === '4,2,1' && br.rounds.every((r) => r.series.every((x) => x.winner && Math.max(...x.wins) === need(r.best) && x.wins[0] + x.wins[1] <= r.best)) && br.champion === br.rounds[2].series[0].winner,
    `KC-6 SL-12 each league's three division winners and its wild card, three rounds best of three, five and seven, a champion (${br?.champion})`);
  R.catchUp('kickball', S0 + CAL.yearOf('kickball') + 2); const A = R.annals('kickball');
  ok(A.length === 1 && A[0].season === 1 && A[0].champion === br.champion && A[0].table.length === 24 && A[0].playoffs.length === 3 && A[0].leaders.homers?.n > 0, 'KC-7 the season into the annals: its table, its playoffs, its champion, its leaders');
  const next = R.seasonTable('kickball', 2), lead = A[0].leaders;
  ok(next.every((x) => x.w + x.l <= 2) && (R.season().kickball ? Object.values(R.season().kickball).every((P) => Object.values(P).every((x) => x.gp <= 2)) : true), 'KC-7 the next season from nothing');
  // (and nothing broken over a season: no team winning or losing almost every game, the leaders human)
  ok(tab[0].w < 92 && tab.at(-1).w > 8 && lead.homers.n < 100 && lead.hits.n < 250 /* (a hundred dingers in a hundred games is broken; about eighty today is found and left to the owner: docs/MATCHUPS.md) */, `KC-7 a season not broken: the best ${tab[0].w}-${tab[0].l}, the worst ${tab.at(-1).w}-${tab.at(-1).l}; the most dingers ${lead.homers.n}, hits ${lead.hits.n}`);
  delete globalThis.localStorage; }
// KC-3, KC-4: a settled match counts for both teams, and the league plays too
{ const mem = new Map(); globalThis.localStorage = memStore(mem);
  const run = R.newRun('hustler', 'standard', 52); run.phase = 'floor'; R.enterFloor(run, 2); run.purse = 1e7;
  const ev = R.bookEvent(run, 'kickball'); run.fs.book.events.push(ev);
  const was = TEAMS.map((x) => R.teamStats(x.name)), names = ev.field.map((x) => x.name);
  R.placeBet(run, ev.key, 1, run.fs.book.min, 'win'); R.settleWatched(run, ev.key);
  const now = TEAMS.map((x) => R.teamStats(x.name)), played = (i) => now[i].w + now[i].l - was[i].w - was[i].l;
  ok(names.every((n) => played(TEAMS.findIndex((x) => x.name === n)) === 1), 'KC-3 a settled match adds one to both teams\' records');
  const w = TEAMS.findIndex((x) => x.name === names[ev.winner]); ok(now[w].w === was[w].w + 1 && now[w].gf === was[w].gf + ev.match.score[ev.winner], 'KC-3 a win and its runs for the winner');
  // (KC-4 since the season's calendar (SL-1) the league plays by the day's games: the early ones as the day begins, the
  // rest on the Book's slates, played when a floor is left if nobody bet them)
  const today = R.dayGames(run.day ?? 0).filter((g) => g.sport === 'kickball'), early = new Set(today.filter((g) => g.early).flatMap((g) => g.pair));
  ok(today.length > 1 && early.size > 0 && [...early].every((n) => was[TEAMS.findIndex((x) => x.name === n)].w + was[TEAMS.findIndex((x) => x.name === n)].l >= 1), 'KC-4 the rest of the league plays that day too: the early games as the day begins');
  for (let fl = 1; fl <= 4; fl++) { const r2 = R.newRun('hustler', 'standard', 52), sl = R.slateFor(r2.day ?? 0, fl).filter((g) => g.sport === 'kickball'); if (!sl.length) continue;
    r2.phase = 'floor'; R.enterFloor(r2, fl); const b4 = TEAMS.map((x) => R.teamStats(x.name)); R.closeSlate(r2); const af = TEAMS.map((x) => R.teamStats(x.name));
    ok(sl.flatMap((g) => g.pair).every((n) => { const i = TEAMS.findIndex((x) => x.name === n); return af[i].w + af[i].l === b4[i].w + b4[i].l + 1; }), 'KC-4 … and the slate\'s games nobody bet on, played as the floor is left'); break; }
  delete globalThis.localStorage; }

// ---- the broadcast ----
{ const m = M.find((x) => x.rollers[0].length + x.rollers[1].length > 2 && x.ev.some((e) => e.play?.res === 'dinger') && x.ev.some((e) => e.end === 'walk')) || M[0], bc = KB.broadcast(m), B = bc.beats, kinds = B.map((b) => b.kind);
  // KB-18: the order from the bet
  ok(kinds.slice(0, 23).join() === ['ad', 'pre', ...Array(18).fill('lineup'), 'take', 'kickerup', 'up'].join() && B[0].ads.length === 3, 'KB-18 a break, the two sides, each kicking order, the home side takes the field, "Kicker up!"');
  ok(B.filter((b) => b.kind === 'lineup').every((b, i) => b.scene === 'field' && b.move === 'practice' && b.team === Math.floor(i / 9) && b.n === i % 9 && b.dur >= 3), 'KB-18, KB-51 each order one kicker at a time, a few seconds each, over the sides at practice (not a card)');
  ok(B.filter((b) => b.kind === 'up').every((b) => b.dur >= 2.5) && B.filter((b) => b.kind === 'up' && b.first).every((b) => b.dur >= 4), 'KB-50 a kicker coming up is not hurried: their introduction the longer the first time up');
  ok(kinds.at(-2) === 'final' && kinds.at(-1) === 'result' && B.at(-2).team === m.winner && bc.finale < bc.total && bc.finale > bc.total - 60, 'KB-23, KB-26 the last out, the winners, the result; a match settled while away picks up at the last roll');
  // KB-19: every half opens on "Kicker up!", every kicker is named
  ok(kinds.filter((k) => k === 'kickerup').length === m.ev.filter((e) => e.act === 'side').length && B.filter((b) => b.kind === 'kickerup').every((b) => b.call.key === 'tv.kb.call.kickerUp'), 'KB-19 every half inning opens on "Kicker up!"');
  ok(kinds.filter((k) => k === 'up').length === m.ev.filter((e) => e.act === 'roll' && e.end).length + (m.ev.filter((e) => e.act === 'roll').at(-1).end ? 0 : 1) && B.filter((b) => b.kind === 'up').every((b) => b.call.n === b.e.slot + 1), 'KB-19 each new kicker walks in and is named with their spot');
  // KB-1, KB-2, KB-3: every roll from behind the roller; a ball in play cuts to high home; fouls, misses and takes stay
  ok(B.filter((b) => b.kind === 'roll').every((b) => b.scene === 'roll' && b.wind >= T.windMin && b.wind <= T.windMax + 1.6 + 1e-9 && (!b.closeAt || b.closeAt.b <= b.wind - 1.0)) && B.some((b) => b.closeAt), 'KB-1, KB-47 every roll is seen from behind the roller; in the wait before it now and then the kicker or the roller close, the same moment (the wait a little longer for it), back on the roll camera before the approach');
  ok(B.every((b, i) => b.kind !== 'roll' || b.e.dash || (b.e.res === 'play' ? B[i + 1].kind === 'play' && B[i + 1].scene === 'field' && B[i + 1].pt[0] === KB.KICK_TAIL && Math.abs(b.dur - b.wind - b.travel - KB.KICK_TAIL) < 1e-9 : b.e.res.startsWith('foul') ? B[i + 1].kind === 'foulball' && B[i + 1].off === KB.KICK_TAIL && B[i + 2].kind === 'call' : B[i + 1].kind === 'call' && B[i + 1].scene === 'roll')), 'KB-2, KB-3, KB-48 a ball in play (and a foul) cuts to high behind home; the kick is seen out before it; a miss or a take never leaves the roll camera (but for a steal or a wild roll)');
  ok(B.every((b, i) => b.kind !== 'call' || (b.e.res.startsWith('foul') ? B[i - 1].kind === 'foulball' && b.seen && B.slice(i + 1).find((x) => x.kind === 'roll')?.newBall !== false : true)) && B.filter((b) => b.kind === 'roll' && b.newBall).length > 5 && B.every((b, i) => b.kind !== 'kback' || (B[i - 1].kind === 'call' && b.e.end === 'k' && b.e.after.outs < 3)) && B.some((b) => b.kind === 'kback'), 'KB-34, KB-35 a foul is followed out of the picture, and the umpire throws a new ball; a kicker struck out is seen back to the dugout');
  { const winds = B.filter((b) => b.kind === 'roll').map((b) => b.wind.toFixed(1)), travel = [0, 1, 2].map((v) => B.find((b) => b.kind === 'roll' && b.e.pace === v)?.travel);
    ok(new Set(winds).size > 8 && travel[0] > travel[1] && travel[1] > travel[2], 'KB-7, KB-8 rolls wait a varied time, and slow, moderate and fast take visibly different times'); }
  const close = B.filter((b) => b.scene === 'close');
  // (a dinger is cut up (docs/ANIMATION.md, "Kickball: the dinger, directed"): its close-ups can follow one another, and
  // the wall can come after 1.2 s of the flight for a low one)
  const dinger = (b) => b.e?.play?.res === 'dinger' && b.kind === 'play';
  ok(B.every((b, i) => b.scene !== 'close' || b.replay || (b.kind === 'ready' && b.cam === 'getball' && B[i - 1].dur >= 2 - 1e-6) || (B[i - 1].scene === 'field' && B[i - 1].dur >= (dinger(b) ? 1.2 : 2) - 1e-6) || (dinger(b) && B[i - 1].scene === 'close' && B[i - 1].dur >= 2 - 1e-6)) && close.every((b) => ['catch', 'base', 'fence', 'home', 'getball', 'nextup', 'trot', 'roller', 'fans', 'bench', 'benchOther'].includes(b.cam) && (b.replay || b.dur >= 2 - 1e-6)) && ['base', 'fence'].every((c) => close.some((b) => b.cam === c)), 'KB-3, KB-6 close cameras for a base and the fence, never a cut inside two seconds');
  ok(B.filter((b) => b.kind === 'play' && b.cam === 'fence').every((b) => b.e.play.res === 'dinger' || b.e.play.robbed) && /* (a dinger, or one taken back at the wall: its leap) */ B.filter((b) => b.kind === 'play' && b.cam === 'catch').every((b) => b.e.play.res === 'caught'), 'KB-3 the fence for a dinger, the outfield for a catch');
  // KB-20: commercials
  const ads = B.filter((b) => b.kind === 'ad'), all = ads.flatMap((b) => b.ads), sides = m.ev.filter((e) => e.act === 'side').length, changes = m.ev.filter((e) => e.act === 'change').length;
  ok(ads.length === 1 + (sides - 1) + changes && ads.filter((b) => b.ads.length === 3).length === (sides > 13 ? 2 : 1), `KB-20 a break before the match and at the stretch, an ad at each change of sides and each relief change (${ads.length})`);
  ok(all.every((a, i) => i === 0 || a !== all[i - 1]) && new Set(all.slice(0, 12)).size === 12, 'KB-20 no ad twice running, none again before the rest');
  { const i = B.findIndex((b) => b.kind === 'ad' && b.ads.length === 3 && b.t > 60); ok(i < 0 || (B[i + 1].inn === 7 && B[i + 1].half === 1), 'KB-20 the long break is the seventh-inning stretch'); }
  // KB-14, KB-21, KB-22: the relief change, the desk, the dugout, replays
  ok(B.filter((b) => b.kind === 'hook').length === changes && B.every((b, i) => b.kind !== 'hook' || (B[i + 1].kind === 'relief' && B[i + 1].scene === 'field' && B[i + 1].now === b.now && B[i + 2].kind === 'ad' && B[i + 3].kind === 'warm' && B[i + 3].call.key === 'tv.kb.call.rolling' && B[i + 3].now === b.now)), 'KB-14 a relief change: the manager out for a word, the relief in from the bullpen seen from high home, an ad, the new roller warming up');
  { const desks = B.filter((b) => b.scene === 'desk' && b.kind === 'desk' && b.hype !== 0.8), swaps = B.filter((b) => b.kind === 'swap').length;
    ok(B.every((b, i) => b.kind !== 'swap' || B[i + 1].kind === 'ad') && desks.length >= 1 && desks.length <= Math.ceil(swaps / 3) + 1, `KB-21 a break at each change of sides, the announcers back from it only every third time and after a dinger (${desks.length} desks, ${swaps} changes)`); }
  ok(B.every((b, i) => b.kind !== 'dugout' || B.slice(i + 1, i + 3).some((x) => x.replay)) && B.some((b) => b.kind === 'dugout') && B.filter((b) => b.replay).every((b) => b.e.play.res === 'dinger' || b.e.play.dp || b.e.play.calls.some((c) => c.base === 4) || b.e.play.took >= 2 || b.e.play.star) && B.every((b, i) => !(b.replay && !B[i - 1].replay) || (b.scene === 'roll' && b.src.e === b.e && B[i + 1].replay && B[i + 1].scene === 'field')), 'KB-22 a dinger, a double play, a play at the plate, an extra-base hit or a great catch is shown again, cut up: the kick, then the ball fielded');
  // KB-24, KB-25: the bar's game and the calls
  ok(B.every((b) => b.score.length === 2 && b.count.length === 2 && b.outs >= 0 && b.outs <= 3 && b.on.length === 3 && b.arm >= 0 && b.arm <= 1 && b.inn >= 1), 'KB-24 every beat carries the score, the inning, the bases, the count, the outs and the arm');
  ok(B.at(-1).score.join() === m.score.join(), 'KB-24 the bar ends on the final score');
  const keys = new Set(B.filter((b) => b.call).map((b) => b.call.key)); for (const b of B) if (b.said) keys.add(b.said.key);
  ok([...keys].every(named) && ['tv.kb.call.ball', 'tv.kb.call.strike', 'tv.kb.call.foul', 'tv.kb.call.k', 'tv.kb.call.walk', 'tv.kb.call.dinger', 'tv.kb.call.rolling', 'tv.kb.call.kickerUp', 'tv.kb.call.caught'].every((k) => keys.has(k)), 'KB-25 every call has words');
  ok(t('tv.kb.call.dinger', { name: 'Moxie', n: 3 }) === 'Dinger! Moxie, 3 runs' && t('tv.kb.call.dinger', { name: 'Moxie', n: 1 }) === 'Dinger! Moxie, 1 run', 'KB-25 "Dinger! Name, 3 runs"');
  // KB-27: the highlights
  ok(KB.highlights(bc).length > 0 && KB.highlights(bc).every((c) => c.t0 >= 0 && c.t1 > c.t0 && c.t1 <= bc.total && c.t1 - c.t0 < 40), 'KB-27 the highlights: each from the roll through the call');
  ok(KB.isHighlight({ res: 'dinger', calls: [] }) && KB.isHighlight({ res: 'hit', dp: true, calls: [] }) && KB.isHighlight({ res: 'hit', calls: [{ base: 4 }] }) && !KB.isHighlight({ res: 'hit', calls: [{ base: 1 }] }), 'KB-27 a dinger, a double play, a play at the plate');
  // every beat draws (TV-6's six tones are a Lab check, docs/TESTING.md TS-11)
  const ch = kickballChannel(bc, { teams: m.teams, records: [[1, 2], [3, 4]], forms: [0, 1] }), scr = screen(TV_W, TV_H); let threw = null;
  const one = new Set(); for (const b of B) { const kk = `${b.kind}:${b.scene}:${b.move ?? ''}`; if (one.has(kk)) continue; one.add(kk); for (const k of b.scene === 'roll' || b.scene === 'field' ? [0.5] : [0.25, 0.75]) { try { ch.draw(scr, b.t + b.dur * k); } catch (e) { threw ||= `${b.kind}: ${e.message}`; } } } /* (TS-12 crash-only: each kind of beat) */
  ok(!threw, `KB every kind of beat of a match draws${threw ? ` (${threw})` : ''}`); }
// (KB-26, how long a match runs on screen, is what the show comes to, not a requirement: docs/SPORTS-TV.md)
// KB-17: before a bet, the studio show
// KB-22: a replay of the field is from another camera (not high behind home: its own shot, by the frame's notes), drawn right through;
// and the whole match draws from those cameras (the TV lab's view)
{ const scr = screen(TV_W, TV_H), scr2 = screen(TV_W, TV_H); let threw = null, seen = 0, differ = 0;
  for (const seed of [5, 17, 29]) { const m = KB.simulate(seed * 71, [0, 0], [seed % 24, (seed + 3) % 24]), bc = KB.broadcast(m), ch = kickballChannel(bc, { teams: m.teams || [seed % 24, (seed + 3) % 24] }), all = kickballChannel(bc, { teams: m.teams || [seed % 24, (seed + 3) % 24] }, { cams: true });
    for (const b of bc.beats) { if (b.scene !== 'field' || !(b.kind === 'play' || b.kind === 'replay')) continue;
      for (const s of [b.t + 0.05, b.t + b.dur / 2, b.t + b.dur - 0.05]) { if (threw) break; try { all.draw(scr, s); } catch (e) { threw = `${b.kind}: ${e.message}`; } } // (crash-only: its start, middle and end)
      if (b.replay) { seen++; const still = { ...b, replay: false }; const live = kickballChannel({ ...bc, beats: bc.beats.map((x) => (x === b ? still : x)) }, { teams: [seed % 24, (seed + 3) % 24] }); const own = frameOf(ch, b.t + b.dur * 0.5), main = frameOf(live, b.t + b.dur * 0.5); if (tellsSomething(own) && !sameFrame(own, main)) differ++; /* (another camera: everything somewhere else in the frame) */ } } }
  ok(!threw && seen > 0 && differ === seen, `KB-22 a replay of the field is from its own camera, and every play draws from them${threw ? ` (${threw})` : ''} (${differ} of ${seen})`); }
// every beat draws right through, its first frame, its middle and its last (a pose reached only late in a beat would
// stop the set there): crash-only, two matches
{ const scr = screen(TV_W, TV_H); let threw = null;
  for (let seed = 1; seed <= 2 && !threw; seed++) { const teams = [seed % TEAMS.length, (seed + 1) % TEAMS.length], bc = KB.broadcast(KB.simulate(seed * 211, undefined, teams)), ch = kickballChannel(bc, { teams });
    const one = new Set(); for (const b of bc.beats) { const k = `${b.kind}:${b.scene}:${b.move ?? ''}`; if (b.scene === 'ad' || one.has(k)) continue; one.add(k); for (const s of [b.t, b.t + b.dur / 2, b.t + b.dur - 1 / 24]) { /* (TS-12 crash-only: the first beat of each kind, its first, middle and last frame) */ if (threw) break; try { ch.draw(scr, s); } catch (e) { threw = `${b.kind} at ${(s - b.t).toFixed(2)}s: ${e.message}`; } } } }
  ok(!threw, `KB every kind of beat draws from its first frame to its last${threw ? ` (${threw})` : ''}`); }
{ const st = kickballStudio(99), kinds = st.segs.map((g) => g.kind);
  ok(kinds.includes('hl') && kinds.includes('talk') && kinds.includes('ad') && st.total === Infinity && st.cast.every((a) => ANIMALS.includes(a)), 'KB-17 the studio show: highlights, the desk, a break');
  ok([0, 1, 2, 3].every((n) => named(`tv.kb.studio.${n}`)), 'KB-17 the desk\'s lines have words');
  const scr = screen(TV_W, TV_H); for (const g of st.segs.slice(0, 8)) st.draw(scr, g.t + 0.5); }
// KR-33 … KR-37: round the bases, through first and the plate, the charge at the catcher, the slides, the ball back
{ let jump = 0, off = 0, grass = 0, third = 0, through = 0, charges = 0, jars = 0, bad = 0, backs = 0, hows = new Set(), slides = new Set();
  for (const m of M.slice(0, 30)) for (const e of m.ev) { if (e.act !== 'roll' || e.res !== 'play') continue; const p = e.play;
    for (const c of p.calls) { if (c.charge) { charges++; if (c.base !== 4 || c.how === 'force') bad++; if (c.safe) { jars++; if (c.how !== 'jar' || !p.jar) bad++; } } else if (c.base > 1 && c.how !== 'caught') slides.add(KB.slideOf(c, c.id)); if (c.how === 'force' && c.base > 1 && KB.slideOf(c, c.id) !== 'hook') bad++; if (c.under && KB.slideOf(c, c.id) !== 'dive') bad++; }
    if (p.back.length) { backs++; const g = p.back.at(-1); if (g.to !== 'R' || g.b.join() !== KB.STATION.R.join() || p.back[0].a.join() !== p.held.at.join() || !p.back.every((x, i) => x.t1 > x.t0 && (!i || x.t0 > p.back[i - 1].t1) && [...x.a, ...x.b].every(Number.isFinite))) bad++; } else if (p.held.pos !== 'R') bad++;
    for (const r of p.runners) { if (r.end === 4) hows.add(KB.homeHow(p, r)); let prev = null;
      for (let tt = 0; tt < p.end + 5; tt += 0.05) { const w = KB.runnerAt(p, r, tt, KB.DUGOUTS[e.kt]); if (prev && Math.hypot(w.at[0] - prev[0], w.at[1] - prev[1]) > 2.2) jump++; prev = w.at;
        if (w.how !== 'run' && w.how !== 'trot') continue; const i = r.legs.findLastIndex((g) => g.t0 <= tt), g = r.legs[i]; if (!g) continue;
        if (g.b === 1 && r.from === 0 && Math.hypot(w.at[0] - KB.BASES[1][0], w.at[1] - KB.BASES[1][1]) > 5 && w.at[0] > KB.BASES[1][0]) through++;
        if (g.a === 3 && i > 0 && g.t0 - r.legs[i - 1].t1 < 0.25) { third++; if (!KB.onDirt(...w.at)) grass++; } else if (g.b < 4 && !KB.onDirt(...w.at)) off++; } } }
  ok(jump === 0, `KR-33 a runner's path never jumps (${jump})`);
  ok(off === 0 && grass > third * 0.1 && grass < third * 0.6, `KR-33 round the bases on the dirt, but for the bend out of third onto the grass (${off} off it; ${grass} of ${third} out of third)`);
  ok(through > 100, `KR-34 the kicker runs through first (${through})`);
  // (a runner into the catcher is rare (the lead runner is held, FR-1): looked for past this season when it is short)
  for (let n = 121; n <= 900 && (charges <= 10 || !jars || !hows.has('charge')); n++) for (const e of KB.simulate(Math.imul(n, 7919) >>> 0, [0, 0], [n % 24, (n + 5) % 24]).ev) { const p = e.play; if (!p?.calls) continue;
    for (const c of p.calls) if (c.charge) { charges++; if (c.base !== 4 || c.how === 'force') bad++; if (c.safe) { jars++; if (c.how !== 'jar' || !p.jar) bad++; } } for (const r of p.runners || []) if (r.end === 4) hows.add(KB.homeHow(p, r)); }
  ok(['trot', 'clear', 'slide', 'charge'].every((h) => hows.has(h)), `KR-35 home at a trot, at a run, sliding, or into the catcher (${[...hows]})`);
  ok(charges > 10 && jars > 0 && jars < charges * 0.4 && bad === 0, `KR-35 the catcher holding it and no force: the runner goes into them, and now and then it comes loose (${jars} of ${charges}; ${bad} wrong)`);
  ok(slides.has('hook') && slides.has('dive') && slides.size === 2, 'KR-36 slides are feet first or head first');
  ok(backs > 500, `KR-37 the ball goes back to the roller by hand, from whoever ended up with it (${backs})`); }
// KR-38 … KR-43: steals, wild rolls, two out, a hard catch, first to third, the fielders' reach
{ const R = M.flatMap((m) => m.ev.filter((e) => e.act === 'roll')), st = R.filter((e) => e.steal), rate = (v) => { const x = st.filter((e) => e.pace === v); return x.filter((e) => e.steal.safe).length / Math.max(1, x.length); };
  ok(st.length > M.length * 0.5 && st.every((e) => !e.play && e.on[e.steal.from - 1] === e.steal.id && e.on[e.steal.from] < 0 && e.steal.from < 3 && (e.steal.safe ? e.after.on[e.steal.from] === e.steal.id && e.after.outs === e.outs : e.after.outs === e.outs + 1 && !e.after.on.includes(e.steal.id))), `KR-38 a runner steals the open base ahead, never home: safe and on it, or out (${st.length})`);
  ok(rate(0) > rate(2) + 0.2 && st.some((e) => !e.steal.safe), `KR-38 a slow roll is the one to steal on, a fast one an easy throw (safe ${rate(0).toFixed(2)} slow, ${rate(2).toFixed(2)} fast)`);
  ok(M.every((m) => m.ev.every((e, i) => e.end !== 'cs' || (e.after.outs === 3 && m.ev.slice(i + 1).find((x) => x.act === 'roll' && x.kt === e.kt)?.slot === e.slot || !m.ev.slice(i + 1).some((x) => x.act === 'roll' && x.kt === e.kt)))), 'KR-38 caught stealing for the third out: the same kicker is up next time');
  const wr = R.filter((e) => e.wild);
  ok(wr.length > 10 && wr.every((e) => !e.play && e.after.on[0] < 0 && e.after.on[1] === e.on[0] && e.after.on[2] === e.on[1] && sum(e.after.score) === sum(e.score) + (e.on[2] >= 0 ? 1 : 0)) && wr.filter((e) => e.pace === 2 || e.line === 4).length > wr.length * 0.6, `KR-39 a wild roll moves everyone up a base; mostly fast ones and ones off the plate outside (${wr.length})`);
  const P = R.filter((e) => e.res === 'play').map((e) => ({ e, p: e.play }));
  ok(P.filter(({ e, p }) => e.outs === 2 && p.res !== 'dinger' && p.res !== 'gr2').every(({ p }) => p.runners.every((r) => r.from === 0 || (r.legs[0] && r.legs[0].t0 < 0.6))), 'KR-40 with two out the runners go on anything kicked');
  const trips = P.flatMap(({ p }) => p.runners.flatMap((r) => r.trips.map((x) => ({ p, r, x }))));
  ok(trips.length > 20 && trips.every(({ p, x }) => p.res === 'caught' && x.part <= 0.5 + 1e-6 && x.back > x.t1) && trips.some(({ r }) => r.out?.how === 'doubled'), `KR-41 a catch that looks hard sends the runners half-way; it is made, and they go back, now and then too late (${trips.length})`);
  const f2t = P.filter(({ p }) => p.took === 1 && !p.err && Math.hypot(...p.at) < T.deep && p.runners.some((r) => r.from === 1 && r.end >= 3));
  ok(f2t.length === 0, `KR-42 first to third on a single takes an error, or a ball deep (${f2t.length})`);
  // FS-1 fielded by where the ball is against the fielder: set early in front of it, a step to it, charged, ranged to, laid
  // out for; set is the surest (it almost never goes wrong), a range or a dive the likeliest to; FS-2 in the air: set
  // under it, on the run, going back, laid out
  const gp = P.filter(({ p }) => p.how && ['grounder', 'dribbler', 'bunt'].includes(p.kind)), how = (h) => gp.filter(({ p }) => p.how === h), errs = (xs) => xs.filter(({ p }) => p.err).length / Math.max(1, xs.length);
  const others = gp.filter(({ p }) => p.how !== 'set');
  ok(['set', 'step', 'charge', 'range', 'dive'].every((h) => how(h).length > 10) && errs(how('set')) < errs(others) && errs(how('set')) < 0.03, `FS-1 every way of fielding a ground ball turns up; set is the surest (errors: set ${errs(how('set')).toFixed(3)}, the rest ${errs(others).toFixed(3)})`);
  ok(['set', 'run', 'back', 'dive'].every((h) => P.some(({ p }) => p.res === 'caught' && p.how === h && ['fly', 'liner', 'pop', 'slice'].includes(p.kind))), 'FS-2 a ball in the air caught set under it, on the run, going back, laid out');
  // FR-1 the lead runner held: a runner on third, not forced, fewer than two out, on a ground ball fielded in the infield
  // and thrown to first, rarely scores on it (looked back, then the throw home from first beats them)
  const r3 = P.filter(({ e, p }) => e.on[2] >= 0 && !(e.on[0] >= 0 && e.on[1] >= 0) && e.outs < 2 && ['grounder', 'dribbler'].includes(p.kind) && Math.hypot(...p.at) < 100 && p.ball.find((g) => g.kind === 'throw')?.to === 1);
  const home3 = r3.filter(({ e, p }) => { const r = p.runners.find((x) => x.id === e.on[2]); return r && !r.out && r.legs.some((g) => g.b === 4 && g.t0 > p.tf); });
  ok(r3.length > 20 && home3.length / r3.length < 0.15, `FR-1 the runner on third looked back: few score on a ground ball thrown to first (${home3.length} of ${r3.length})`);
  // FR-2 every throw to a base backed up, by the one whose job it is, behind the bag on the throw's line
  const bt = P.flatMap(({ p }) => p.ball.filter((g) => g.kind === 'throw' && g.to !== 'cut' && g.to !== 'R').map((g) => ({ p, g })));
  const backed = bt.filter(({ p, g }) => Object.values(p.track).some((f) => f.acts.some((x) => x.act === 'back' && Math.abs(x.t - g.t1) < 1e-6)));
  ok(backed.length / bt.length > 0.9, `FR-2 a throw to a base is backed up (${backed.length} of ${bt.length})`);
  // FR-3 a throw away is an error: it runs on past the bag and has to be run down, never taken as if it got there
  const wildT = P.filter(({ p }) => p.err === 'wild');
  ok(wildT.length > 3 && wildT.every(({ p }) => { const i = p.ball.findIndex((g) => g.kind === 'throw' && p.ball[p.ball.indexOf(g) + 1]?.kind === 'bounce'); return i >= 0; }), `FR-3 a wild throw runs on past the bag and is run down (${wildT.length})`);
  // AN-12 down and up: a runner down in a slide or on their back gets up from it where they lie (the get-up, its own way,
  // never straight from the dirt to standing), without moving more than a stride could at any moment
  { let ups = 0, pop = 0, jump = 0; const downs = new Set(['hook', 'dive', 'down']);
    for (const { p } of P.slice(0, 400)) for (const r of p.runners) { let prev = null;
      for (let t = 0; t < p.end + 4; t += 0.05) { const w = KB.runnerAt(p, r, t, [60, 8]); if (w.how === 'gone') break;
        if (prev) { if (downs.has(prev.how) && !downs.has(w.how) && w.how !== 'getup') pop++; if (w.how === 'getup') ups++; if ((w.how === 'getup' || prev.how === 'getup') && Math.hypot(w.at[0] - prev.at[0], w.at[1] - prev.at[1]) > 0.6) jump++; }
        prev = w; } }
    ok(ups > 50 && pop === 0 && jump === 0, `AN-12 off the dirt by a get-up, where they lie (${ups} frames; ${pop} straight up, ${jump} moved)`); }
  ok(P.some(({ p }) => p.star) && P.filter(({ p }) => p.star).every(({ p }) => (p.dive || p.robbed || p.cut?.leap) && p.res === 'caught'), 'KR-43 a catch only a dive or a leap could reach');
// (a robbery is rare, a few in a thousand matches: looked for past this season if it has none)
{ const rob = P.filter(({ p }) => p.robbed); for (let n = 121; n <= 1200 && !rob.length; n++) for (const e of KB.simulate(Math.imul(n, 7919) >>> 0, [0, 0], [n % 24, (n + 5) % 24]).ev) if (e.play?.robbed) rob.push({ e, p: e.play });
  ok(rob.length && rob.every(({ p }) => p.res === 'caught' && Math.hypot(...p.land) < TUNING.kickball.fence), `AK-1 a fly only just over is now and then pulled back at the wall: a catch (${rob.length})`); }
  let jump = 0, bad = 0, dashes = 0;
  for (const m of M.slice(0, 30)) { for (const e of m.ev) if (e.dash) for (const r of e.dash.runners) { let prev = null; for (let tt = 0; tt < e.dash.end + 4; tt += 0.05) { const w = KB.runnerAt(e.dash, r, tt, KB.DUGOUTS[e.kt]); if (prev && Math.hypot(w.at[0] - prev[0], w.at[1] - prev[1]) > 2.2) jump++; prev = w.at; } }
    const B = KB.broadcast(m).beats; B.forEach((b, i) => { if (b.kind !== 'dash') return; dashes++; if (B[i - 1].kind !== 'roll' || B[i + 1].kind !== 'settle' || b.dur < 2 - 1e-6 || !b.call || b.p !== b.e.dash) bad++; }); }
  ok(jump === 0 && bad === 0 && dashes > 20, `KB-32 a steal or a wild roll is seen from high home, then the ball back (${dashes}; ${bad} wrong, ${jump} jumps)`);
  // the kicker seen waiting is the one who kicks next
  let stale = 0; for (const m of M.slice(0, 20)) { const B = KB.broadcast(m).beats; B.forEach((b, i) => { if (b.kind !== 'kickerup') return; const nx = B.slice(i).find((x) => x.kind === 'roll'); if (nx && (nx.e.who !== b.who || nx.e.kt !== b.kt)) stale++; }); }
  ok(stale === 0, `KB-33 at "Kicker up!" the kicker at the plate is the one about to kick (${stale} wrong)`); }
// KB-28 … KB-31: the run across the plate, the bench for the winning run, the ball back before the next roll
{ let bad = 0, homes = 0, readies = new Set(), lifts = new Set(), wins = 0, two = 0;
  // (a walk-off is rare: the season's matches looked through until one has been, past the first thirty if need be)
  for (const m of M.slice(0, 30).concat(M.slice(30).filter((x) => x.winner === 1 && x.ev.findLast((e) => e.act === 'roll')?.half === 1).slice(0, 12))) { const B = KB.broadcast(m).beats, last = m.ev.findLast((e) => e.act === 'roll');
    B.forEach((b, i) => {
      if (b.kind === 'play' && b.pt[0] === KB.KICK_TAIL) { const p = b.e.play; for (const v of Object.values(b.lifts)) lifts.add(v);
        const j = B.findIndex((x, n) => n > i && x.kind !== 'play'), shots = B.slice(i, j), nx = B[j]; if (shots.filter((x) => x.scene === 'close').length > (p.res === 'dinger' ? 7 : 2)) bad++; /* (a dinger's trot is cut up: the wall, four reactions, the trot, home) */ if (shots.filter((x) => x.scene === 'close').length >= 2) two++;
        if (Object.values(b.lifts).includes('win') !== !!b.win || (b.win && b.e !== last)) bad++;
        if (b.win) { wins++; const r = p.runners.find((x) => x.id === b.win.id); if (b.win.sure !== ['trot', 'clear'].includes(KB.homeHow(p, r)) || nx.kind !== 'final') bad++; }
        else if (nx.kind === 'ready' ? !(nx.cam === 'getball' && nx.w0 === shots.at(-1).pt[1]) : nx.kind !== 'settle' || nx.pt[0] !== shots.at(-1).pt[1]) bad++; } // (KB-49 or straight to the roller as the throw comes back, on the play's clock)
      if (b.cam === 'home') { homes++; const r = b.e.play.runners.find((x) => x.id === b.id); if (!r || r.end !== 4 || !['trot', 'clear'].includes(KB.homeHow(b.e.play, r))) bad++; }
      if (b.kind === 'settle' && !b.retire) { const nx = B.slice(i + 1, i + 3).find((x) => x.kind === 'replay' || x.kind === 'ready'); if (!nx || b.back0 == null || b.dur < 2 - 1e-6) bad++; if (nx?.kind === 'ready') { readies.add(nx.cam); if ((b.p || b.e.play).back.length && (b.p || b.e.play).back.at(-1).t1 > b.dur && nx.cam !== 'getball') bad++; } }
      if (b.kind === 'ready') readies.add(b.cam); // (KB-49 the roller taking it may come straight from the play)
      if (b.kind === 'settle' && b.retire && (b.back0 != null || B[i + 1].kind === 'ready')) bad++;
      if (b.kind === 'swap' && b.e && b.e.after.outs < 3) bad++; }); }
  ok(bad === 0 && homes > 20 && two > 0, `KB-28, KB-31 a run across the plate has its close-up, two close cameras a play at most (seven for a dinger's trot) (${bad} wrong, ${homes} at the plate)`);
  ok(['add', 'tie', 'lead'].every((v) => lifts.has(v)) && KB.liftOf(3, 2, false) === 'lead' && KB.liftOf(3, 2, true) === 'win' && KB.liftOf(2, 2, true) === 'tie' && KB.liftOf(4, 2, true) === 'add', `KB-28 a run adds on, ties it, takes the lead or wins it (${[...lifts]})`);
  ok(wins > 0, `KB-29 the winning run in the last of the ninth brings the bench out (${wins})`);
  ok(readies.has('getball') && readies.has('nextup'), 'KB-30 after a play the ball goes back: a replay, the roller taking it, or the next kicker, then the roll camera'); }
// KS-6: every number is in the tuner, with a hover
for (const k of Object.keys(T)) ok(named(`tuner.kickball.${k}`) && named(`help.tuner.kickball.${k}`), `KS-6 ${k} is in the tuner with a hover`);
ok(named('tuner.kickball') && named('tuner.kickball.about'), 'KS-6 the tuner has a Kickball section');

// KB-49 the live game is the base layer: after a play every shot (the field, the bench, a replay, the roller taking the
// ball back, the desk) is on the play's own clock, each picking up exactly where the one before left it; the bench is who
// is on it then (a runner home in it a few seconds after crossing)
{ let gaps = 0, live = 0, five = 0; const C = await import('../js/ui/channels/kickball.js');
  for (const m of M.slice(0, 12)) { const B = KB.broadcast(m).beats;
    B.forEach((b, i) => { if (b.w0 == null) return; live++; const pv = B[i - 1]; const end = pv.w0 != null ? pv.w0 + pv.dur : pv.pt ? pv.pt[1] : null; if (end == null || Math.abs(end - b.w0) > 1e-6) gaps++;
      if (b.scene === 'dugout' && b.e?.play?.res === 'dinger') { const n = C.benchNow(b, 1); if (n.five.size || !n.ids.includes(b.e.who)) five++; } }); }
  ok(live > 100 && gaps === 0 && five > 0, `KB-49 after a play every shot on the play's own clock (${live}, ${gaps} not picking up where the last left it); the kicker home and in the bench after a dinger (${five})`); }
// CC-7 directed as the reference broadcasts are (docs/KICKBALL.md KB-41 … KB-44): the play held wide, a double play
// wide through the turn; a reaction before a replay; replays slowed from other cameras; every field camera with the
// ground under the ball in the picture, never a frame of sky
{ let plays = 0, dpClose = 0, wideShort = 0, noReact = 0, fast = 0, replays = 0;
  for (const m of M.slice(0, 12)) { const B = KB.broadcast(m).beats;
    B.forEach((b, i) => { if (!(b.scene === 'roll' && b.kind === 'roll' && b.e?.play && !b.e.play.foul && b.e.res === 'play')) return; plays++; const p = b.e.play; let j = i + 1; const seq = []; while (j < B.length && !(B[j].scene === 'roll' && (B[j].kind === 'roll' || B[j].kind === 'up' || B[j].kind === 'kickerup'))) seq.push(B[j++]);
      const firstClose = seq.findIndex((x) => x.kind === 'play' && x.scene === 'close'); if (firstClose > 0 && seq.slice(0, firstClose).reduce((a, x) => a + x.dur, 0) < KB.WIDE_FIRST - 0.9 && p.res !== 'dinger') wideShort++;
      if (p.dp && seq.some((x) => x.kind === 'play' && x.scene === 'close' && x.cam === 'base')) dpClose++;
      const r = seq.findIndex((x) => x.replay); if (r >= 0) { if (seq[r - 1]?.scene !== 'dugout') noReact++; for (const x of seq.filter((y) => y.replay)) { replays++; const span = x.span ?? (x.pt ? x.pt[1] - x.pt[0] : x.dur); if (x.dur < span * 1.5 - 1e-6) fast++; } } }); }
  ok(plays > 100 && !wideShort && !dpClose, `KB-41 the play held wide (${KB.WIDE_FIRST} s at least before a close camera: ${wideShort} short of it); a double play wide through the turn (${dpClose} cut away)`);
  ok(replays > 10 && !noReact && !fast, `KB-43 every replay after a reaction (${noReact} without) and slowed (${fast} of ${replays} at speed)`); }
{ const { reframe } = await import('../js/ui/channels/kickball.js'), { camera } = await import('../js/ui/pix3d.js'); let bad = 0;
  for (const [at, look, ball] of [[[62, 6, 10], [150, 70, -200], [150, 70, -200]], [[0, 13, 30], [20, 60, -150], [20, 60, -150]], [[-14, 4, -280], [0, 40, -60], [0, 40, -60]], [[40, 12, -300], [0, 3, -100], [0, 3, -100]]]) {
    const c = reframe(camera(at, look, 0.62), ball), d = Math.hypot(c.f[0], c.f[2]), pitch = Math.atan2(c.f[1], d), fov = 2 * Math.atan(c.w / 2 / c.F), g = Math.atan2(-at[1], Math.max(15, Math.hypot(ball[0] - at[0], ball[2] - at[2])));
    if (pitch > g + fov * 0.1 + 0.005 || g < pitch - fov / 2) bad++; }
  ok(!bad, `KB-44 every field camera keeps the ground under the ball in the picture (${bad} looking at sky)`); }
// FR-4 every throw to first (or any bag) gets there with its cover on the bag; the first baseman stays home for the roller
{ const { fielderAt } = await import('../js/sport/kbplay.js'); let n = 0, empty = 0, worst = 0;
  for (let seed = 1; seed <= 25; seed++) for (const e of KB.simulate(seed).ev) { const p = e.play; if (!p?.ball || !p.track) continue;
    for (const b of p.ball) { if (b.kind !== 'throw' || !(b.to >= 1 && b.to <= 3) || !p.track[b.by]) continue; n++; const at = fielderAt(p.track[b.by], b.t1), d = Math.hypot(at[0] - KB.BASES[b.to][0], at[1] - KB.BASES[b.to][1]); worst = Math.max(worst, d); if (d > 4) empty++; } }
  ok(n > 300 && !empty, `FR-4 no throw to an empty bag (${empty} of ${n}; the cover at most ${worst.toFixed(1)} ft off it)`); }
// ---- KB-53, AN-0: the kicker between rolls walks every change of place, late in a broadcast too; nothing under eight frames ----
{ let worst = 0, low = Infinity, bare = 0;
  for (const [t0, dz, from] of [[20, 0, 'kick'], [300, 2.5, 'kick'], [900, -3, 'take'], [1500, 1.5, 'miss']]) {
    const f = kickerRoutine({ t0, t1: t0 + 4.2, foot: t0 % 2 ? 'L' : 'R', from, at: from === 'take' ? undefined : KICK_END.at, feet: from === 'take' ? undefined : { K: KICK_END.K, S: KICK_END.S }, off0: { dx: 0, dz: 0 }, off1: { dx: 0, dz }, seed: t0, out: true });
    let prev = null; for (let t = t0; t < t0 + 4.2; t += 1 / 48) { const o = f(t), r = o.rig.root; low = Math.min(low, r.y); if (!Object.keys(o.rig.downs || {}).length) bare++; if (prev) worst = Math.max(worst, Math.hypot(r.x - prev.x, r.z - prev.z)); prev = r; } }
  ok(worst < 0.6 && low > 7 && bare === 0, `KB-53 the kicker's routine stands on its feet and steps from place to place, at any time in the broadcast (hips ${worst.toFixed(2)} units a 48th at most, lowest ${low.toFixed(1)}, ${bare} moments with no foot down)`);
  const K = spaced([[0, 'a'], [0.1, 'b'], [0.2, 'c'], [0.5, 'd'], [1, 'e'], [1.1, 'f'], [1.15, 'g']], [[1, 1.2]]);
  ok(K.every(([t], i) => i === 0 || t - K[i - 1][0] >= MIN_T - 1e-6 || (t >= 1 && t <= 1.2)), 'AN-0 no change of pose in under eight frames but inside an action'); }
if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, Kickball: the field, the teams, the roll and the kick, the ball in play, the innings, the bets and the broadcast');
