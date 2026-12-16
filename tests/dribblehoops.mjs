// DribbleHoops on the Sports Book's TV (docs/DRIBBLEHOOPS.md): the court and the teams, the faceoff, shots, plays,
// the clocks, fouls, the coaches, the bets and the broadcast's order. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as DH from '../js/sport/dribblehoops.js';
import * as R from '../js/run.js';
import * as D from '../js/data.js';
import { screen, TV_W, TV_H, TONES } from '../js/ui/pix.js';
import { hoopsCards, hoopsCard, hoopsStats, addSeason } from '../js/sport/stats.js';
import { spinOf, BACKSPIN, MAX_ROLL } from '../js/ui/channels/dribblehoops.js';
import { dribblehoopsChannel, dribblehoopsStudio, flightOf, arcOf, APEX, RING_R, BALL_R, BLOCK_V } from '../js/ui/channels/dribblehoops.js';
import { HOOPS, POSITIONS, PLAYS } from '../js/content/hoopteams.js';
import { KIT_PATTERNS } from '../js/content/clubs.js';
import { ANIMALS } from '../js/content/packers.js';
import { t } from '../js/text.js';
import { memStore } from './fixtures.mjs';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.dribblehoops;
const named = (k) => !t(k).startsWith(k.split('.')[0] + '.');

// DH-0: DribbleHoops is on the wall, with its bets on the board
ok(D.SPORTS.some((s) => s.id === 'dribblehoops' && s.name === 'DribbleHoops'), 'DH-0 the sport is named DribbleHoops');
ok(R.tvGame('dribblehoops') && R.marketsOf('dribblehoops').join() === 'win,by6,by12,spread' && ['by6', 'by12'].every((m) => named(`floor.col.${m}`) && named(`run.market.${m}`)), 'DH-0 DribbleHoops plays on the TV, with its three bets named, and the spread (docs/BOOK.md BK-10)');

// DF-1, DF-2: the court, and a place's range from the basket being attacked
ok(DH.LEN === 94 && DH.WID === 50 && DH.hoopOf(0, 1)[0] === 94 - 5.25 && DH.hoopOf(1, 1)[0] === 5.25 && DH.hoopOf(0, 3)[0] === 5.25, 'DF-1 the court is 94 by 50, a basket 5.25 in from each baseline, the sides changing ends at half time');
{ const at = (out, across) => DH.rangeOf(DH.spotAt(0, 1, out, across), 0, 1);
  ok(at(2, 0) === 'rim' && at(8, 3) === 'close' && at(17, 12) === 'mid' && at(25, 0) === 'three' && at(2, 23) === 'three' && at(30, 0) === 'deep' && at(60, 0) === 'heave', 'DF-2 rim, close, mid-range, three (the corner too), deep, and the back court'); }

// DC-1, DC-2, DC-3, DP-1, DP-2: the league
ok(HOOPS.length === 12 && new Set(HOOPS.map((x) => x.name)).size === 12 && new Set(HOOPS.map((x) => x.code)).size === 12 && HOOPS.every((x) => x.code.length === 3), 'DC-1 twelve teams, each with a name and a code of its own');
for (const tm of HOOPS) {
  ok(tm.squad.length === 10 && tm.squad.every((p, i) => p.pos === POSITIONS[i % 5] && p.name.length <= 10 && ANIMALS.includes(p.animal)) && ANIMALS.includes(tm.coach), `DC-1 ${tm.name}: a five and a bench, a backup for each position, a coach; everyone an animal`);
  ok(new Set(tm.squad.map((p) => p.animal)).size > 3 && KIT_PATTERNS.includes(tm.kit.pattern) && ['light', 'dark'].includes(tm.kit.shirt), `DC-2 ${tm.name} mixes the animals, in a kit of the six tones`);
  const worth = (p) => p.spd + p.handle + p.pass + p.close + p.mid + p.three + p.hands + p.reb;
  ok([0, 1, 2, 3, 4].every((i) => worth(tm.squad[i]) > worth(tm.squad[i + 5])), `DP-1 ${tm.name}: the starting five are its five best`);
  ok(tm.squad[4].ft > tm.squad[0].ft + 0.5 && tm.squad[0].handle > tm.squad[4].handle && tm.squad[1].three > tm.squad[4].three && tm.squad[4].reb > tm.squad[0].reb, `DP-2 ${tm.name}: the positions are built as they play`);
  ok(['half', 'sit'].includes(tm.press) && ['man', 'zone'].includes(tm.def) && PLAYS.every((p) => tm.plays[p] > 0), `DC-3 ${tm.name} has its own way of playing`);
}
ok(['half', 'sit'].every((p) => HOOPS.some((x) => x.press === p)) && ['man', 'zone'].every((d) => HOOPS.some((x) => x.def === d)), 'DC-3 every way of playing has a team');
ok(DH.canDunk(HOOPS[0].squad[2]) && !DH.canDunk(HOOPS[0].squad[0]), 'DR-14 the hops or the height to dunk: a small forward can, a point guard cannot');

// DR-1: the faceoff's table
ok(DH.CARRIER.join() === 'run,juke,pass,shoot,play' && DH.MARKER.join() === 'steal,chase,block' && DH.BEATS.run === 'steal' && DH.BEATS.juke === 'chase' && DH.BEATS.pass === 'block' && DH.BEATS.shoot === 'block' && !DH.BEATS.play, 'DR-1 steal beats run, chase beats juke, block beats pass and spoils the shot; nothing beats the call');

// a run of matches, played out
const N = 10, got = {}, add = (k, v = 1) => { got[k] = (got[k] || 0) + v; };
const ACTS = new Set(['period', 'tip', 'fetch', 'carry', 'inb', 'adv', 'face', 'pass', 'shot', 'reb', 'loose', 'foul', 'ft', 'viol', 'play', 'screen', 'cut', 'to', 'sub', 'end', 'line']);
const FACE = { 'run:steal': 'strip|stop', 'run:chase': 'gain', 'run:block': 'by', 'juke:steal': 'dodge', 'juke:chase': 'stay', 'juke:block': 'dodge' }, LOOK = { steal: 'open', chase: 'covered', block: 'marked' };
let first = null;
for (let n = 1; n <= N; n++) {
  const teams = [n % 12, (n + 5) % 12], m = DH.simulate(Math.imul(n, 7919) >>> 0, [0, 0], teams); first ||= m;
  const pts = [0, 0], tos = [0, 0]; let q = 0, out = new Set();
  ok(m.periods >= 4 && m.score[0] !== m.score[1] && m.winner === (m.score[0] > m.score[1] ? 0 : 1), 'DR-34 four periods, then overtime until one side is ahead: never a draw');
  if (m.periods > 4) add('ot');
  m.ev.forEach((e, i) => {
    ok(ACTS.has(e.act), `the match is made of known events (${e.act})`); add(e.act);
    if (e.act === 'period') { q = e.q; if (q === 3) { tos[0] = 0; tos[1] = 0; } }
    ok(e.pos.length === 20 && e.pos.every((v, k) => v >= -0.01 && v <= (k % 2 ? DH.WID : DH.LEN) + 0.01), 'DF-1 everyone has a place on the court, through every event');
    ok(e.sc >= -6 && e.sc <= T.shotClock + T.holdMax * T.clockSet + 0.01 && e.rt >= 0 && e.dt >= 0, 'DR-21 the shot clock runs from 24');
    if (e.act === 'face') { if (e.dead && e.res !== 'foul') ok(false, 'DR-40 with the dribble picked up there is no run and no juke'); if (e.res !== 'foul') ok(FACE[`${e.pick}:${e.def}`].split('|').includes(e.res), `DR-1 ${e.pick} against ${e.def} is ${FACE[`${e.pick}:${e.def}`]}, not ${e.res}`); add(`face.${e.res}`); ok(e.hold >= 0 && e.hold <= T.holdMax + 1e-9, 'DR-2 the carrier sizes it up, then the move'); }
    if (e.act === 'viol' && e.kind === 'shot') { add('clock'); ok(m.ev[i - 1]?.act === 'loose', 'DR-21 the shot clock only runs out on a shot that was knocked down: otherwise the shot goes up'); }
    if (e.act === 'face' && (e.res === 'stay' || e.res === 'stop')) { const nx = m.ev[i + 1]; if (nx && nx.q === e.q && nx.off === e.off && nx.c === e.c && ['face', 'pass', 'shot', 'play'].includes(nx.act)) ok(nx.dead, 'DR-40 a carrier who was stopped has lost their dribble'); }
    if (e.act === 'face' && e.res === 'gain') { const nx = m.ev[i + 1]; if (nx && nx.c === e.c && nx.off === e.off) ok(!nx.dead, 'DR-40 a carrier who made ground still has their dribble'); }
    if (e.act === 'pass' && e.low) { add('lowpass'); ok(!e.open && e.len <= 20, 'DB-27 a bounce pass is a short one to a player with a defender on them'); }
    if (e.act === 'pass') { if (e.def === 'block') ok(e.res === 'tip' || e.open || !e.way, 'DR-1 raised hands tip a pass that goes past them, unless it goes to an open player'); if (e.res === 'tip') ok(e.way, 'DR-41 a pass that goes away from the marker is never tipped'); if (e.res === 'cut') ok(e.lane > 0, 'DR-41 a pass is only cut out by a defender in its way'); if (e.lane === 0 && e.res === 'ok') add('clearpass'); if (e.dead) add('deadpass'); if (e.res === 'tip') ok(!e.open, 'DR-40 a pass to an open player is never tipped'); if (e.safe) ok(e.res === 'ok', 'DR-18 the pass back is never cut out'); add(`pass.${e.res}`); }
    if (e.act === 'shot') {
      ok((e.pts === 3) === (e.kind === 'three' || e.kind === 'deep') && DH.KINDS.includes(e.kind) && DH.LOOKS.includes(e.look), 'DR-13 three from behind the arc, two inside it');
      if (e.act === 'shot' && e.pick === 'shoot') ok(e.look === LOOK[e.def], 'DR-1 a marked carrier\'s shot is open against a reach, covered against a chase, marked against raised hands');
      if (e.kind === 'dunk') ok(DH.canDunk(DH.playerOf(teams[e.off], e.on[e.off][e.who])), 'DR-14 only those with the hops or the height dunk');
      if (e.res === 'make' || e.res === 'and1') pts[e.off] += e.pts;
      if (e.res === 'foul' || e.res === 'and1') { const f = m.ev[i + 1]; ok(f.act === 'foul' && f.shots === (e.res === 'and1' ? 1 : e.pts), 'DR-30 a fouled shot: two free throws (three on a three), or the basket and one'); }
      if (e.res === 'charge') ok(m.ev[i + 1].act === 'foul' && m.ev[i + 1].kind === 'charge' && m.ev[i + 1].team === e.off && m.ev[i + 1].shots === 0, 'DR-16 a charge is the driver\'s foul and the defence\'s ball');
      if (e.sp) ok(['go', 'pull'].includes(e.sp) && ['set', 'jump'].includes(e.dp) && (e.sp !== 'pull' || e.kind === 'close'), 'DR-16 at the rim: go through or pull up, against set or jump');
      add(`shot.${e.res}`); add(`kind.${e.kind}`); add(`look.${e.look}`); if (e.step) add('step'); if (e.brk) add('brk'); if (e.buzzer) add('buzzer');
    }
    if (e.act === 'ft' && e.made) pts[e.team]++;
    if (e.act === 'foul') { ok(e.pf <= T.foulOut, 'DR-31 nobody plays on past their last foul'); if (e.out) out.add(`${e.team}:${e.id}`); if (e.kind === 'mark' && e.shots) ok(e.tf >= T.bonus, 'DR-30 a foul on the mark is free throws only in the bonus'); add(`foul.${e.kind}`); }
    if (e.act === 'sub') { ok((e.was % 5 === e.now % 5 || e.why === 'out') && e.was !== e.now, 'DP-8 a player comes off for the other in their position'); add(`sub.${e.why}`); if (e.why === 'rest') ok(e.q >= 4 && e.score[e.team] - e.score[1 - e.team] >= T.restLead, 'DP-8 the starters sit only when well ahead in the last period'); }
    for (const k of [0, 1]) for (const id of e.on[k]) if (!['foul', 'ft', 'shot', 'sub'].includes(e.act)) ok(!out.has(`${k}:${id}`) || m.ev[i - 1]?.act === 'foul' || m.ev[i - 1]?.act === 'ft', 'DR-31 a player who has fouled out is off the court');
    if (e.act === 'to') { tos[e.team]++; const left = DH.periodSecs(e.q) - e.t; ok(tos[e.team] <= Math.max(1, T.timeouts) && left <= T.toWindow + T.inbSecs + 1 && (e.q === 2 || e.q >= 4), 'DR-36 timeouts are called near the end of a half, no more than each coach has'); }
    if (e.act === 'inb' && e.kind === 'play') { ok(['shooter', 'rim', 'safe'].includes(e.tgt) && ['shooter', 'rim', 'safe'].includes(e.cov), 'DR-37 the inbounds play: the shooter, the rim or the safe man, against which one is covered'); add('inbplay'); if (e.last && e.res === 'ok') ok(m.ev[i + 1].act === 'shot', 'DR-38 with seconds left the catch is a shot'); }
    if (e.act === 'inb' && e.pick === 'full') { const d = 1 - e.off; ok(e.q >= 4 && DH.periodSecs(e.q) - e.t <= T.pressWindow + 30 && m.ev[i - 1].score[d] < m.ev[i - 1].score[e.off], 'DR-39 a side presses full court only when it is behind late'); }
    if (e.act === 'inb' && e.kind === 'base') add(`pick.${e.pick}`);
    if (e.act === 'viol') add(`viol.${e.kind}`);
    if (e.act === 'play') add(`play.${e.play}`);
    // DB-35: after every basket the referee picks the ball up under it, carries it out behind that baseline and hands it to the inbounder; the shot clock starts on the touch
    if (e.act === 'shot' && e.res === 'make' && i > 0 && m.ev[i - 1].act !== 'to') { const nx = m.ev.slice(i + 1).filter((x) => x.act !== 'sub'); if (nx[0].act !== 'to') { ok(nx[0].act === 'fetch' && nx[1].act === 'carry' && nx[2].act === 'inb' && nx[2].kind === 'base', 'DB-35 after a basket: the referee fetches the ball, carries it out, and it is thrown in'); add('fetched'); } }
    if (e.act === 'fetch') { ok(Math.hypot(e.ref[0] - e.at[0], e.ref[1] - e.at[1]) < 0.1, 'DB-35 the referee gets to the ball'); if (e.q >= 4 && DH.periodSecs(e.q) - e.t <= T.stopLast) { ok(e.dt === 0, 'DR-33 in the last two minutes the clock stops after a basket'); add('frozen'); } }
    if (e.act === 'carry') { const hp = DH.hoopOf(1 - e.off, e.q); ok((e.ref[0] < 0 || e.ref[0] > DH.LEN) && Math.abs(e.ref[0] - hp[0]) < 8, 'DB-35 … out of bounds behind the baseline of the basket it went through'); }
    if (e.act === 'inb' && e.kind === 'base' && e.res === 'ok') { const nx = m.ev[i + 1]; ok([3, 4].includes(e.who) && (!nx || nx.off !== e.off || Math.abs(nx.sc - T.shotClock) < 1e-6 || nx.q !== e.q), 'DB-35 a big throws it in, and the shot clock starts on the touch'); }
    if (e.act === 'line' && m.ev[i + 1]?.act === 'ft') { const sp = DH.ftSpot(m.ev[i + 1].team, e.q); ok(Math.hypot(e.ref[0] - sp[0], e.ref[1] - sp[1]) < 0.1 && e.walk >= 0, 'DB-29 the referee is at the baseline with the ball for free throws'); }
    if (i > 0 && e.ref && m.ev[i - 1].ref && !['line', 'tip'].includes(e.act) && m.ev[i - 1].act !== 'period') { const p = m.ev[i - 1].ref, gap = Math.hypot(e.ref[0] - p[0], e.ref[1] - p[1]); ok(gap <= T.refSpeed * (e.rt + (e.still || 0)) + 0.1, `DB-10 the referee never moves faster than he can jog (${gap.toFixed(1)} feet in ${e.rt.toFixed(2)}s, ${e.act})`); }
    if (e.act === 'shot' && (e.res === 'foul' || e.res === 'and1')) add(`fouled.${e.kind}`);
    if (e.act === 'reb') { if (e.offb) add('oreb'); if (e.bat) { add('bat'); ok(Math.hypot(e.land[0] - DH.hoopOf(m.ev[i - 1].off, e.q)[0], e.land[1] - 25) > 12, 'DR-47 a batted-out ball pops out to the perimeter'); } }
    if (e.act === 'shot') { const sc = Math.min(e.sc, DH.periodSecs(e.q) - e.t); add(sc >= 10 ? 'sc10' : sc <= 4 ? 'sc4' : 'scmid');
      const hp = DH.hoopOf(e.off, e.q), a = (Math.atan2(Math.abs(e.at[1] - hp[1]), Math.abs(hp[0] - e.at[0])) * 180) / Math.PI;
      if (e.kind === 'layup' && e.res !== 'charge' && Math.abs(a - 15) > 0.2) ok(e.bank === a > 15, 'DB-33 a layup from the side goes off the glass, one from straight on does not');
      if (e.bank) { ok(e.kind === 'layup' || (a >= 29.8 && a <= 60.2 && ['close', 'mid'].includes(e.kind)), 'DB-33 a shot banks only from the angle, and never from behind the arc'); add('bank'); } }
    // DB-38: a close shot near the rim is a hook, and nobody is moved while their shot is in the air
    if (e.act === 'shot' && e.at && e.pos && e.res !== 'charge') { const hp = DH.hoopOf(e.off, e.q), dd = Math.hypot(e.at[0] - hp[0], e.at[1] - hp[1]); if (e.kind === 'close' && !['fade', 'turn'].includes(e.post)) ok(!!e.hook === dd <= T.hookIn + 0.01, 'DB-38 a close shot near the rim goes up as a hook');
      const n = e.off * 10 + e.who * 2; ok(Math.hypot(e.pos[n] - e.at[0], e.pos[n + 1] - e.at[1]) < 0.1, `DB-38 the shooter lands where they went up (${e.kind})`); if (e.hook) add('hooks'); }
    if (e.act === 'face' && e.pick === 'juke' && e.res !== 'foul') { const big = e.who >= 3; ok(['cross', 'spin', 'side'].includes(e.jk) && (!big || e.jk === 'spin'), 'DB-36 a juke is a crossover, a spin or a side step; the bigs spin'); add(`jk.${e.jk}`); }
    if (e.act === 'adv' && e.step) ok(m.ev[i + 1].act === 'shot' && m.ev[i + 1].pts === 3 && m.ev[i + 1].step, 'DR-35 a step back is behind the arc, and a three');
  });
  ok(pts[0] === m.score[0] && pts[1] === m.score[1], 'DR-13 the score is the baskets and the free throws');
  ok(m.players.every((side, k) => side.reduce((a, p) => a + p.pts, 0) === m.score[k] && side.every((p) => p.pf <= T.foulOut)), 'DR-31 points and fouls are kept by player');
  ok(m.players.every((side, k) => side.slice(0, 5).reduce((a, p) => a + p.secs, 0) > side.slice(5).reduce((a, p) => a + p.secs, 0) || m.score[k] - m.score[1 - k] >= T.restLead), 'DP-8 the starters play most of the match (but one won by a distance, when they sit the last period)');
  ok(m.lines.every((l, k) => l.reduce((a, b) => a + (b || 0), 0) === m.score[k]), 'the points by period add up');
}
ok(['strip', 'gain', 'by', 'dodge', 'stay'].every((r) => got[`face.${r}`] > 0) && got['pass.tip'] > 0 && got['pass.cut'] > 0, 'DR-1 every outcome of the faceoff comes up');
ok(DH.KINDS.every((k) => got[`kind.${k}`] > 0) && DH.LOOKS.every((l) => got[`look.${l}`] > 0) && got['shot.block'] > 0 && got['shot.make'] > got['shot.block'], 'DR-12 every kind of shot and every look comes up');
ok(DH.PICKUPS.every((p) => got[`pick.${p}`] > 0) && got['pick.full'] < got['pick.half'] / 4, 'DR-22 the ball is picked up at half court and sat back, and full court by a side behind late');
ok(got.fetched > 50 && got.frozen > 0, 'DB-35 the referee brings the ball out after the baskets');
ok(['cross', 'spin', 'side'].every((k) => got[`jk.${k}`] > 0), 'DB-36 all three jukes are made');
ok(got.bank > 0, 'DB-33 shots go off the glass');
ok(got.hooks > 50, 'DB-38 hooks go up under the basket');
// DB-39: the ball's spin turns the way it goes: a loose ball rolls (its top going forward), a shot or a pass has backspin
{ const turn = (s, n, dt, rate) => { const a = s.a, th = rate * dt, an = a[0] * n[0] + a[1] * n[1] + a[2] * n[2], cr = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]; return [0, 1, 2].map((j) => n[j] * Math.cos(th) + cr[j] * Math.sin(th) + a[j] * an * (1 - Math.cos(th))); };
  let good = true; for (const v of [[10, 0, 0], [0, 0, -8], [-6, 2, 5]]) { const h = Math.hypot(v[0], v[2]), fwd = [v[0] / h, 0, v[2] / h];
    const r = spinOf({}, { kind: 'roll', v }, 0), b = spinOf({}, { kind: 'back', v }, 0), top = (s, rate) => { const p = turn(s, [0, 1, 0], 0.01, rate); return p[0] * fwd[0] + p[2] * fwd[2]; };
    good &&= top(r, 1) > 0 && top(b, -BACKSPIN) < 0 && Math.abs(Math.hypot(...r.a) - 1) < 1e-9 && Math.abs(r.a[1]) < 1e-9; }
  ok(good && spinOf({}, { kind: 'roll', v: [0, 5, 0] }, 0) === null && MAX_ROLL > BACKSPIN, 'DB-39 the ball spins the way it goes: rolling forward loose, backspin off the hand, about a level axis square to its path'); }
ok(got.bat > 0 && got.oreb > got.reb * 0.25, 'DR-47 the offence fights for rebounds too, and some are batted out to the perimeter');
{ const sh = got.sc10 + got.sc4 + got.scmid; ok(got.sc10 / sh > 0.45 && got.sc4 / sh < 0.16, `DR-44 the shot clock is not run down by waiting: ${((got.sc10 / sh) * 100).toFixed(0)}% of shots with 10 or more on it, ${((got.sc4 / sh) * 100).toFixed(0)}% with 4 or fewer`); }
{ const f3 = (got['fouled.three'] || 0) + (got['fouled.deep'] || 0), fr = (got['fouled.layup'] || 0) + (got['fouled.dunk'] || 0); ok(f3 / N < 1 && fr > f3 * 4 && f3 / ((got['kind.three'] || 0) + (got['kind.deep'] || 0)) < 0.02, `DR-29 a fouled three is rare (${(f3 / N).toFixed(2)} a match); most shot fouls are at the rim`); }
ok(got.deadpass > 10, 'DR-40 carriers pick up their dribble and have to pass');
ok(got.lowpass > 0, 'DB-27 bounce passes are thrown');
ok(got.clearpass > got['pass.ok'] * 0.5, 'DR-41 most passes are ones nobody is in the way of');
ok(['reset', ...PLAYS].every((p) => got[`play.${p}`] > 0) && got.screen > 0 && got.cut > 0, 'DR-17 every play is called');
ok(got.reb > 0 && got.loose > 0 && got.ft > 0 && got['foul.mark'] > 0 && got['foul.shot'] > 0 && got.brk > 0, 'rebounds, loose balls, fouls, free throws and fast breaks all happen');
ok(got['sub.wind'] > 0 && got['sub.back'] > 0 && got['sub.fouls'] > 0, 'DP-8 coaches rest the tired, bring them back, and sit a player in foul trouble');
{ const score = (got['shot.make'] + got['shot.and1']) / N; ok(score > 55 && score < 140, `DS-7 matches score like basketball (${score.toFixed(0)} baskets a match)`); }

// DS-1: the seed is the match
{ const a = DH.simulate(4242, [0, 0], [2, 9]), b = DH.simulate(4242, [0, 0], [2, 9]), c = DH.simulate(4242, [0, 0], [2, 9], true);
  ok(a.score.join() === b.score.join() && a.ev.length === b.ev.length && c.score.join() === a.score.join() && c.ev.length === a.ev.length && !c.ev[5].pos, 'DS-1 the same seed plays the same match, watched or not'); }
// DS-2, DS-3: the ladder
{ const m = { score: [100, 91], winner: 0 }; ok(DH.hoopHit(m, 0) && DH.hoopHit(m, 0, 'by6') && !DH.hoopHit(m, 0, 'by12') && !DH.hoopHit(m, 1), 'DS-2 to win, by 6 or more, by 12 or more');
  const was = T.byLow; T.byLow = 10; ok(!DH.hoopHit(m, 0, 'by6'), 'SB-9 the margins are the tuned ones'); T.byLow = was;
  const ch = DH.hoopChances([0, 0], 5, 12); ok(ch.every((c) => c.win >= c.by6 && c.by6 >= c.by12) && Math.abs(ch[0].win + ch[1].win - 1) < 1e-9, 'DS-3 each bet up the ladder lands less often');
  const sc = DH.script(99, [{ p: 0.5, team: 1 }, { p: 0.5, team: 4 }]); ok(sc.teams.join() === '1,4' && sc.ev.length > 500, 'DS-3 the match a bet watches is played from its seed'); }

// the broadcast
{ const teams = first.teams, bc = DH.broadcast(first), B = bc.beats, ch = dribblehoopsChannel(bc, { teams }), scr = screen(TV_W, TV_H);
  { const order = B.slice(0, 17).map((b) => (b.kind === 'intro' ? `${b.scene}${b.who}` : b.kind)).join(' ');
    ok(order === 'ad pre warm0 warm1 warm2 warm3 warm4 clear ad lights0 lights1 lights2 lights3 lights4 anthem ad tip' && B.slice(2, 7).every((b) => b.team === 0) && B.slice(9, 14).every((b) => b.team === 1), `DB-17 DB-37 commercials, the matchup, the visitors introduced at their shootaround, the floor cleared, a commercial, the home side in the dark, the anthem, a commercial, the tip-off (${order})`); }
  ok(B.at(-2).scene === 'final' && B.at(-1).card === 'result', 'DB-19 the winners, then the result');
  ok(B.some((b) => b.card === 'half' && b.tops.length === 2) && B.some((b) => b.scene === 'desk'), 'DB-18 at half time: the desk and the half\'s numbers');
  ok(B.every((b, i) => i === 0 || Math.abs(B[i - 1].t + B[i - 1].dur - b.t) < 1e-6) && Math.abs(bc.total - (B.at(-1).t + B.at(-1).dur)) < 1e-6, 'the beats run end to end');
  ok(bc.total > 15 * 60 && bc.total < 55 * 60, `DB-20 a match is about three quarters of an hour on screen (${(bc.total / 60).toFixed(1)} minutes)`);
  const over = B.filter((b) => b.rp), made = (b) => first.ev[b.rp.i].act === 'shot' && first.ev[b.rp.i].res === 'make', baskets = over.filter(made);
  ok(baskets.length > 10 && baskets.every((b) => ['fetch', 'carry', 'inb', 'adv'].includes(b.kind)), 'DB-4 a basket is shown again only over the referee bringing the ball out, the throw-in and the walk up: never over a faceoff');
  ok(baskets.every((b) => b.e.pick !== 'full'), 'DB-4 … and not against a full-court press');
  ok(over.some((b) => !made(b)) && over.filter((b) => !made(b)).every((b) => ['lineup', 'timeout', 'huddle', 'break', 'fetch', 'carry', 'inb', 'whistle', 'buzzer', 'adv'].includes(b.kind)) && !B.some((b) => b.kind === 'replay'), 'DB-4, BC-31 a great defensive play is shown again at a break in play, over it: the game goes on under it, never stopped for it');
  const livePlay = B.filter((b) => b.scene === 'court' && b.e && b.kind === b.e.act && !['ft', 'sub'].includes(b.kind));
  ok(livePlay.length > 500 && livePlay.every((b) => b.cam === 'court' || (['fetch', 'carry', 'inb', 'adv'].includes(b.kind) && ['coach', 'bench'].includes(b.cam))), 'DB-3, BC-31 live play never leaves the centre-court camera: the close ones are for the ball dead (a coach, a change) and replays, cameras on the game going on');
  ok(!B.some((b) => b.kind === 'coach' || b.kind === 'sub') && B.some((b) => b.cam === 'coach' && b.e) && B.some((b) => b.cam === 'bench' && b.change), 'BC-31 a coach or a change is a camera on the game going on, never a beat taken out of it');
  // DB-9: nobody covers the floor faster than a player can run, in any beat of play
  { let worst = 0; for (const b of livePlay) for (let n = 0; n < 20; n += 2) worst = Math.max(worst, (Math.hypot(b.p1[n] - b.p0[n], b.p1[n + 1] - b.p0[n + 1]) - 1.5) / b.dur); ok(worst <= (T.speed + T.speedSpan) * T.sprint + 2, `DB-9 everyone moves at a speed they can run (a fast break all out) (${worst.toFixed(1)} feet a second at most)`); }
  ok(livePlay.every((b) => Math.abs(b.dur - Math.max(b.dur - (b.e.still || 0), 0) - (b.e.still || 0)) < 1e-9 && b.dur + 1e-9 >= b.e.rt), 'DB-20 play is shown as long as it takes: only the clock is quick');
  ok(B.filter((b) => b.kind === 'ft' || (b.kind === 'lineup' && !b.change)).every((b) => b.cam === 'court') && B.some((b) => b.kind === 'lineup') && B.filter((b) => b.kind === 'timeout' || b.kind === 'sub').every((b) => b.cam === 'bench'), 'DB-3 free throws are seen from centre court, the walk to the line with them; the benches have their own camera');
  for (const b of B) if (b.call) ok(named(b.call.key), `DB-22 the call ${b.call.key} is written`);
  ok(B.every((b) => !b.call || !/givego|triangle|tv\.dh\.call\.wing$|^tv\.dh\.call\.play/.test(b.call.key) || b.call.who >= 0) && B.filter((b) => b.kind === 'play').every((b) => b.call === B[B.indexOf(b) - 1]?.call), 'DB-22 the announcers call what players do, never a team\'s play');
  // DB-10: the referee is never moved faster than he can jog, and never jumps from one place to another while the
  // centre-court camera is on him: only across a cut away (the benches, the ads, a card)
  { let worst = 0, jumps = 0; B.forEach((b, i) => { if (!b.r0) return; worst = Math.max(worst, Math.hypot(b.r1[0] - b.r0[0], b.r1[1] - b.r0[1]) / b.dur); const a = B[i - 1];
      if (a?.r1 && Math.hypot(b.r0[0] - a.r1[0], b.r0[1] - a.r1[1]) > 0.05 && a.scene === 'court' && a.cam === 'court' && b.scene === 'court' && b.cam === 'court') jumps++; });
    ok(worst <= T.refSpeed + 0.05 && jumps === 0, `DB-10 the referee jogs at his own speed and never jumps (${worst.toFixed(1)} feet a second at most, ${jumps} jumps)`); }
  ok(B.every((b) => b.tf.every((n) => n >= 0) && b.tos.every((n) => n >= 0 && n <= Math.max(1, T.timeouts)) && b.q >= 1), 'DB-21 the bar has each side\'s fouls and timeouts');
  { // DB-21 the visitors' code left of the home side's, in the first half and the second alike (no swap at half time)
    const xsAt = (b) => { const xs = {}, txt = scr.text.bind(scr); scr.text = (str, x, y, ...r) => { if (y > TV_H - 24 && !(str in xs)) xs[str] = x; return txt(str, x, y, ...r); }; ch.draw(scr, b.t + b.dur * 0.5); scr.text = txt; return xs; };
    const codes = teams.map((i) => HOOPS[i].code), live = (q) => B.find((b) => b.q === q && b.scene === 'court' && !b.replay && !b.card);
    const sides = [1, 3].map((q) => live(q)).filter(Boolean).map((b) => { const xs = xsAt(b); return xs[codes[0]] != null && xs[codes[1]] != null ? xs[codes[0]] < xs[codes[1]] : null; });
    ok(sides.length === 2 && sides.every((v) => v === true), `DB-21 the score bar keeps the visitors left and the home side right all game (${JSON.stringify(sides)})`); }
  // every kind of beat draws (TV-6's six tones are a Lab check, docs/TESTING.md TS-11)
  const seen = new Set(); let drawn = 0;
  for (const b of B) { const key = `${b.kind}:${b.cam}:${b.card || ''}:${b.rp ? 'rp' : ''}:${b.e?.kind || b.e?.res || ''}`; if (seen.has(key)) continue; seen.add(key); for (const k of [0.1, 0.5, 0.9]) { try { ch.draw(scr, b.t + b.dur * k); drawn++; } catch (e) { ok(false, `DB-5 ${key} draws (${e.message})`); } } }
  ok(drawn > 100 && ['court', 'bench'].every((c) => B.some((b) => b.cam === c)), 'DB-5 every camera draws');
  ok(bc.clips.length > 5 && bc.clips.every((c) => c.t1 > c.t0 && DH.isHighlight(first.ev[c.i])), 'DB-16 the highlights: dunks, threes, blocks, baskets through a foul, shots at the buzzer');
  ok(bc.cast.desk.length === 2 && ANIMALS.includes(bc.cast.ref), 'DB-14 a referee and two announcers, drawn each match');
  ok(bc.finale > 0 && bc.finale < bc.total, 'DB-20 a match settled while you were away picks up in its last minute'); }
// DB-32, DB-33, DR-45: every shot's flight goes up over the rim and comes down into it from above; nothing crosses the ring
{ const rim = [88.75, 25, 10]; let bad = [], n = 0;
  for (const kind of ['ft', 'close', 'mid', 'three', 'deep', 'layup', 'dunk']) for (const ang of [0, 20, 45, 75]) for (const made of [true, false]) for (const bank of [false, true]) {
    if (bank && !(['layup', 'close', 'mid'].includes(kind) && ang >= 20)) continue;
    const far = { ft: 13.75, close: 7, mid: 16, three: 24, deep: 29, layup: 3, dunk: 1.5 }[kind], a = (ang * Math.PI) / 180, from = [rim[0] - Math.cos(a) * far, rim[1] + Math.sin(a) * far, kind === 'ft' ? 8.3 : kind === 'layup' ? 10.6 : kind === 'dunk' ? 10.9 : 9];
    const f = flightOf(kind, from, rim, bank, made, n++); let top = 0, prev = null, steep = 90;
    for (let v = 0; v <= 1.0001; v += 0.002) { const p = f.fly(v), dh = Math.hypot(p[0] - rim[0], p[1] - rim[1]); top = Math.max(top, p[2]);
      if (Math.abs(dh - RING_R) < BALL_R - 0.05 && p[2] - BALL_R < 10 - 0.02 && !(v > 0.999)) bad.push(`${kind} ${ang}° ${made ? 'in' : 'out'}${bank ? ' bank' : ''}: through the ring at v ${v.toFixed(3)}`);
      if (prev && v > 0.95) { const run = Math.hypot(p[0] - prev[0], p[1] - prev[1]), drop = prev[2] - p[2]; if (run > 1e-6) steep = Math.min(steep, (Math.atan2(drop, run) * 180) / Math.PI); }
      prev = p; }
    if (kind !== 'dunk' && !bank && made && top - 10 < (APEX[kind] ?? 4) - 0.05 && kind !== 'layup') bad.push(`${kind} ${ang}°: the top of the arc only ${(top - 10).toFixed(1)} over the rim`);
    if (['ft', 'close', 'mid', 'three', 'deep'].includes(kind) && !bank && made && (steep < 35 || steep > (kind === "close" ? 70 : 60))) bad.push(`${kind} ${ang}°: comes into the ring at ${steep.toFixed(0)}°`);
    if (kind === 'dunk') { if (f.fly(0.999)[2] < 10) bad.push('a dunk comes up into the ring'); }
  }
  ok(!bad.length, `DB-32 every shot arcs over the rim and drops into it from above${bad.length ? `: ${bad.slice(0, 4).join('; ')}` : ''}`);
  // DR-45: a blocked jump shot is met still rising, short of the top of its arc and far from the rim
  const f = flightOf('mid', [72, 30, 9], rim, false, false, 1), a = f.fly(BLOCK_V), b2 = f.fly(BLOCK_V + 0.01);
  ok(b2[2] > a[2] && Math.hypot(a[0] - rim[0], a[1] - rim[1]) > 10, 'DR-45 a block is on the way up, never a ball coming down to the basket');
  const g = flightOf('layup', [86.5, 21, 10.6], rim, true, true, 2); ok(g.glass && Math.abs(g.glass[0] - (rim[0] + 1.25)) < 1e-9 && g.glass[2] > 10 && g.glass[2] < 11.5 && Math.abs(g.fly(0.8)[2] - g.glass[2]) < 1e-9, 'DB-33 off the glass: the top of the square, on the shooter\'s side, then down into the ring'); }

// DB-37 the players' cards: their season per game, only the numbers they have, and how they have done against tonight's side
{ const C2 = hoopsCards([7, 0]); const labels = (c) => c.stats.map((x) => x[0]);
  ok(C2.every((side) => side.length === 5 && side.every((c) => c.name && c.num != null && c.vs && c.vs.w + c.vs.l > 0 && labels(c).includes('PTS'))), 'DB-37 every starter has a card: name, number, season, and a record against tonight\'s side');
  ok(!labels(C2[0][4]).includes('3P%') && labels(C2[0][0]).includes('3P%') && labels(C2[0][4]).includes('BLK') && !labels(C2[0][0]).includes('BLK'), 'DB-37 a number a player hardly has is left off: a centre\'s threes, a point guard\'s blocks');
  const order = ['FG%', '3P%', 'PTS', 'AST', 'STL', 'REB', 'BLK']; ok(C2.flat().every((c) => labels(c).every((l, n, a) => !n || order.indexOf(a[n - 1]) < order.indexOf(l))), 'DB-37 … in the order FG%, 3P%, PTS, AST, STL, REB, BLK');
  // the season keeps each player's record against each side
  const sheet = hoopsStats(first), seasonAfter = addSeason({}, 'dribblehoops', ['A', 'B'], sheet), any = Object.values(seasonAfter.dribblehoops.A)[0];
  ok(any.vs?.B?.gp === 1 && (any.w || 0) + (any.l || 0) === 1 && sheet.players[0].every((p) => p.line.fga >= p.line.fgm && p.line.tpa >= p.line.tpm), 'DB-37 the season keeps shots tried and made, a record, and the numbers against each side');
  const led = { dribblehoops: { A: { [HOOPS[7].squad[0].name]: { gp: 10, pts: 400, fgm: 160, fga: 300, tpm: 0, tpa: 0, ast: 0, reb: 0, stl: 0, blk: 0, vs: { B: { gp: 3, w: 3, l: 0, pts: 120 } } } } } };
  const c3 = hoopsCard(7, 0, 0, led, ['A', 'B']), c0 = hoopsCard(7, 0, 0, {}, ['A', 'B']); ok(parseFloat(c3.stats.find((x) => x[0] === 'PTS')[1]) > parseFloat(c0.stats.find((x) => x[0] === 'PTS')[1]) && c3.vs.w === c0.vs.w + 3, 'DB-37 the games since are added to the season and the head to head'); }

// DB-40 the arena's lights: four shadows from each foot, one away from each bank; and the light set back after a draw,
// so the other sports' suns are untouched.
{ const { LIGHT, setLight, shadowsOf } = await import('../js/ui/fieldcam.js'), C3 = await import('../js/ui/channels/dribblehoops.js');
  setLight({ banks: C3.BANKS }); const sh = shadowsOf(0, 0, 6); setLight(null);
  ok(sh.length === 4 && new Set(sh.map(([dx, dz]) => `${Math.sign(dx)},${Math.sign(dz)}`)).size === 4, 'DB-40 under the arena lights a body throws four shadows, one away from each bank');
  const teams = [7, 0], bc3 = DH.broadcast(DH.script(7, teams.map((team, i) => ({ p: i ? 0.4 : 0.6, team })))), ch3 = C3.dribblehoopsChannel(bc3, { teams }), s3 = screen(TV_W, TV_H);
  ch3.draw(s3, bc3.beats.find((b) => b.kind === 'face' && b.cam === 'court').t);
  ok(LIGHT.banks === null, 'DB-40 the arena lights are put back after the picture is drawn'); }

// the studio show
(await import('../js/ui/channels/labgame.js')).labDay(['dribblehoops'], 3); // (today's games for the studio show to cut from: SIM, js/today.js; its own sport's, three, TS-12)
{ const st = dribblehoopsStudio(77), scr = screen(TV_W, TV_H); let hl = 0;
  for (const g of st.segs.slice(0, 14)) { try { st.draw(scr, g.t + g.dur / 2); } catch (e) { ok(false, `DB-15 the studio show draws (${g.kind}: ${e.message})`); } if (g.kind === 'hl') hl++; }
  ok(hl > 0 && st.cast.length === 2, 'DB-15 highlights from around the league, and the desk'); }

// the Book
{ const store = new Map(); globalThis.localStorage = memStore(store);
  const st = R.hoopStats(HOOPS[0].name); ok(st.w === 0 && st.l === 0 && st.d === 0 && R.hoopRecord(HOOPS[0].name).join() === '0,0', 'DC-4 BW-2 a team\'s record is this season\'s only: a new season starts it at 0-0 (nothing carried over)');
  ok(R.hoopsPrice(HOOPS[1].name, HOOPS[10].name) > 0.5 && R.hoopsChance(0.8) === 0.5 + 0.3 * (T.trueOdds ?? 0), 'DS-4 the odds lean to form and the records'); }

// DS-6: every number is in the tuner, with a hover
for (const k of Object.keys(T)) ok(named(`tuner.dribblehoops.${k}`) && named(`help.tuner.dribblehoops.${k}`), `DS-6 ${k} is in the tuner with a hover`);
ok(named('tuner.dribblehoops') && named('tuner.dribblehoops.about'), 'DS-6 the tuner has a DribbleHoops section');

// DB-23 to DB-26: the hooper: every player their own body, bones that keep their length, the ball in the hands
{
  const { bodyOf, rigOf, move, ballIn, RELEASE, rimUp, TALL } = await import('../js/ui/hooper.js');
  const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), all = HOOPS.flatMap((tm) => tm.squad), bodies = all.map(bodyOf);
  const span = (B) => (2 * (B.shW + B.upper + B.fore + B.hand * 0.75 + B.handR)) / TALL, by = (pos, f) => { const xs = all.filter((p) => p.pos === pos).map((p) => f(bodyOf(p))); return xs.reduce((a, b) => a + b, 0) / xs.length; };
  ok(bodies.every((B, n) => Math.abs(B.unit * TALL - all[n].ft) < 1e-9 && span(B) > 1 && span(B) < 1.12), 'DB-23 every player stands their own height, with a wingspan a little over it');
  ok(by('C', (B) => B.chestR) > by('PG', (B) => B.chestR) * 1.08 && by('C', (B) => B.thigh + B.shin) > by('PG', (B) => B.thigh + B.shin) && by('PG', (B) => B.headSize) > by('C', (B) => B.headSize), 'DB-23 a centre is heavier and longer in the leg than a point guard, with a smaller head for their size');
  ok(new Set(bodies.map((B) => `${B.chestR.toFixed(2)}|${B.shW.toFixed(2)}|${(B.thigh / B.torso).toFixed(2)}`)).size > all.length * 0.9 && bodies.some((B) => B.left) && bodies.some((B) => !B.left), 'DB-23 no two bodies alike, and some are left handed');
  const MOVES = ['spin', 'sidestep', 'bite', 'jumpstop', 'shot', 'ft', 'layup', 'dunk', 'pass', 'over', 'rebound', 'run', 'dribble', 'drive', 'protect', 'juke', 'slide', 'idle', 'triple', 'stance', 'reach', 'hand', 'wall', 'screen', 'box', 'down', 'stumble', 'chin', 'catch', 'call', 'knees', 'held', 'bounce', 'sit', 'towel', 'drink', 'leanin', 'kneel', 'slap', 'cheer', 'wide', 'head', 'point', 'sigTwo', 'sigThree', 'sigFoul', 'sigCharge', 'sigBlock', 'sigTime', 'sigClock', 'sigEight'];
  let bones = true, floor = true, held = true, wide = true;
  for (const p of [all[0], all[4], all[12], all[23]]) { const B = bodyOf(p);
    for (const name of MOVES) for (let u = 0; u <= 1; u += 0.125) { const m = move(B, name, { u, sec: u * 0.7, v: 14 }), sk = rigOf(B, m.pose);
      for (const g of sk.legs) { if (Math.abs(dist3(g.root, g.knee) - B.thigh) > 1e-6 || Math.abs(dist3(g.knee, g.ankle) - B.shin) > 1e-6) bones = false; if (g.ankle[1] < -1e-6) floor = false; }
      for (const g of sk.arms) if (Math.abs(dist3(g.root, g.elbow) - B.upper) > 1e-6 || Math.abs(dist3(g.elbow, g.wrist) - B.fore) > 1e-6) bones = false;
      if (m.ball && m.ball.on !== 'R') { const q = ballIn(sk, m.ball); if (Math.min(...sk.arms.map((g) => dist3(g.hand, q))) > B.ballR * 2.6) held = false; }
      if (m.ball && m.ball.on === 'R') { const q = ballIn(sk, m.ball); if (q[1] < B.ballR - 1e-6 || q[1] > sk.arms[B.left ? 0 : 1].hand[1] + 1e-6) held = false; }
    }
    const st = rigOf(B, move(B, 'stance').pose), sd = rigOf(B, move(B, 'stand').pose); if (Math.abs(st.legs[0].ankle[2] - st.legs[1].ankle[2]) < 2.2 * Math.abs(sd.legs[0].ankle[2] - sd.legs[1].ankle[2]) || st.pelvis[1] > sd.pelvis[1] * 0.85) wide = false;
    const shot = (u) => rigOf(B, move(B, 'shot', { u }).pose).arms[B.left ? 0 : 1];
    ok(shot(RELEASE.shot).hand[1] > rigOf(B, move(B, 'shot', { u: RELEASE.shot }).pose).head[1] && move(B, 'shot', { u: RELEASE.shot + 0.01 }).ball === null && move(B, 'shot', { u: RELEASE.shot - 0.02 }).ball, 'DB-25 a jump shot is let go over the head, at the release');
    ok(move(B, 'shot', { u: RELEASE.shot }).up > 0 && move(B, 'shot', { u: RELEASE.shot }).up < move(B, 'shot', { u: 0.45 }).up, 'DB-25 … on the way up, not at the top of the jump');
    const d = move(B, 'dunk', { u: RELEASE.dunk }), dk = rigOf(B, d.pose); ok(Math.abs(d.up - rimUp(B) * Math.sin(Math.PI * (RELEASE.dunk - 0.38) / 0.52)) < 1e-9 && rimUp(B) + dk.arms[B.left ? 0 : 1].hand[1] * B.unit > 9.6, 'DB-25 a dunk gets the hand to the rim, however tall the dunker');
  }
  { // the crossover: the ball starts under one hand, touches the floor in front and ends in the other
    const B = bodyOf(all[0]), at = (u) => { const m = move(B, 'juke', { u, sec: 0 }), sk = rigOf(B, m.pose); return { q: ballIn(sk, m.ball), R: sk.arms[B.left ? 0 : 1].hand, L: sk.arms[B.left ? 1 : 0].hand }; }, a = at(0.1), mid2 = at(0.475), z = at(0.9);
    ok(Math.abs(a.q[2] - a.R[2]) < 0.01 && dist3(z.q, z.L) < B.ballR * 1.2 && mid2.q[1] < B.ballR * 1.3, 'DB-27 a juke crosses the ball over, off the floor, from one hand to the other');
    const plain = bodyOf({ name: 'referee', num: 0, ft: 6.2, pos: 'SF' }, true); ok(plain.shorts === 1 && bodyOf(all[0]).shorts < 1, 'DB-28 someone not in kit wears long trousers on the same body');
  }
  ok(bones, 'DB-24 no bone changes length, in any move'); ok(floor, 'DB-24 no foot goes through the floor'); ok(held, 'DB-26 the ball is in the hands that have it, and a dribble is between the hand and the floor'); ok(wide, 'DB-25 a defender\'s stance is wide and low');
  ok(bodyOf(all[4]).jump < bodyOf(all[2]).jump && rimUp(bodyOf(all[4])) < rimUp(bodyOf(all[0])), 'DB-23 hops decide how high they get, and a taller player needs less of it at the rim');
}

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, DribbleHoops: the court, the teams, the faceoff, shots, plays, the clocks, fouls, the coaches, the bets and the broadcast');
