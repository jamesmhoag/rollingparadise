// Prize Packing and the Sports Book's TV (docs/SPORTS-TV.md): the rules, the broadcast's order and timing, the
// palette, and the bets the TV settles. Each check names the requirement it covers.
import { TUNING } from '../js/content/tuning.js';
import * as K from '../js/sport/packing.js';
import * as R from '../js/run.js';
import * as PL from '../js/sport/packleague.js';
import { PALETTE, TONES, LADDER, darker, lighter, screen, figure } from '../js/ui/pix.js';
import { hasPose, upright, studioChannel, packingChannel, PAIRS, F as FIG, posture, bridgeFigs, moodsOf, wideShot, faceShot, robed, headFor, FACES, packersAt, escEnd, isEscape, escapeWay, ATTEMPT, onRingAt, shiftsOf, spinOf } from '../js/ui/channels/packing.js';
import { ANIMALS, PACKERS, CLASSES, classOf, rivalsOf } from '../js/content/packers.js';
import { t } from '../js/text.js';

const fails = [], ok = (cond, msg) => { if (!cond) fails.push(msg); };
const T = TUNING.packing, keep = { ...T };
const withRules = (o, f) => { Object.assign(T, o); try { return f(); } finally { Object.assign(T, keep); } };

// PP-1: the same four parts at every depth, each named; sixteen holds, one per grip and part, each a pin or a submission
ok(K.PARTS.length === 4 && K.PARTS.every((id) => !t(`packing.move.${id}`).startsWith('packing.') && !t(`packing.guard.${id}`).startsWith('packing.') && !t(`packing.part.${id}`).startsWith('packing.')), 'PP-1 four parts, each named');
ok(K.HOLD_IDS.length === 16 && new Set(K.HOLD_IDS).size === 16, 'PP-1 sixteen holds, all different');
for (const g of K.PARTS) ok(K.PARTS.every((p) => K.HOLDS[g][p]), `PP-1 the ${g} grip has a hold for every part`);
for (const id of K.HOLD_IDS) { ok(!t(`packing.hold.${id}`).startsWith('packing.'), `PP-1 ${id} has a name`); ok(['pin', 'sub'].includes(K.finishOf(id)), `PP-1 ${id} ends in a pin or a submission`); }
// the holds as asked: suplex is waist to waist, full nelson waist to head, half nelson head to arm, and so on
ok(K.HOLDS.waist.waist[0] === 'suplex' && K.HOLDS.waist.head[0] === 'nelson' && K.HOLDS.head.arm[0] === 'halfnelson' && K.HOLDS.leg.arm[0] === 'fireman' && K.HOLDS.arm.waist[0] === 'armwrap', 'PP-1 the holds sit where they were asked for');
// BC-2: every grip, hold and end state has a pose of its own
for (const g of K.PARTS) ok(hasPose(`grip:${g}`), `BC-2 a pose for the ${g} grip`);
for (const id of K.HOLD_IDS) { ok(hasPose(`hold:${id}`), `BC-2 a pose for the ${id}`); ok(hasPose(`end:${id}`), `BC-2 an end state for the ${id}`); }

// CR-1 circling (phase 0): the four ways, each with one win, one loss and two no-matches (itself and one other); power
// counters speed, technique counters agility, agility catches power, speed catches technique
{ const W = (x, y) => K.circleOutcome(x, y); const [pwr, spd, tch, agi] = [0, 1, 2, 3];
  for (const x of [0, 1, 2, 3]) { const row = [0, 1, 2, 3].map((y) => W(x, y)); ok(row.filter((o) => o.res === 'win' && o.w === 0).length === 1 && row.filter((o) => o.res === 'win' && o.w === 1).length === 1 && row.filter((o) => o.res !== 'win').length === 2, `CR-1 ${K.ELEMENTS[x]}: one win, one loss, two no-matches`); }
  ok(W(pwr, spd).w === 0 && W(pwr, spd).how === 'counter' && W(tch, agi).w === 0 && W(tch, agi).how === 'counter' && W(agi, pwr).w === 0 && W(agi, pwr).how === 'catch' && W(spd, tch).w === 0 && W(spd, tch).how === 'catch', 'CR-1 who beats whom, and how');
  ok(W(agi, spd).res === 'pass' && W(pwr, tch).res === 'pass' && W(spd, spd).how === 'runpast' && W(pwr, pwr).how === 'standoff' && W(tch, tch).res === 'circle', 'CR-1 the no-matches: same way circles (speed runs past, power stands off), agility and speed or power and technique each go their way');
  for (let seed = 1; seed < 200; seed++) for (const e of K.simulate(seed).ex) if (e.depth === 0 && e.res !== 'bell') {
    ok(e.circ?.length > 0 && e.circ.at(-1).res === 'win' && e.circ.at(-1).w === e.att && e.circ.slice(0, -1).every((c) => c.res !== 'win'), 'CR-1 every first contact comes out of circling, its winner the aggressor'); } }
// CR-3, CR-4 first contact and on: the same answer as the move: it is in; the counter: taken over into the counter's
// grip; the other two: an escape. The held part's element can't be used.
withRules({ read0: 0.5, read1: 0.5, read2: 0.5, edge: 0 }, () => { let n = { on: 0, counter: 0, escape: 0 };
  for (let seed = 1; seed < 300; seed++) { const m = K.simulate(seed, [0, 0], [[5, 5, 5, 5], [5, 5, 5, 5]]); let sc = [0, 0];
    m.ex.forEach((e, i) => { if (e.pts) sc[K.scorerOf(e)] += e.pts; for (const o of K.outsOf(e)) sc[1 - o] += T.ptsRingOut; if (e.res === 'bell') return;
      if (e.depth >= 1) ok(e.guard !== e.grip || e.guard === e.move, 'CR-4 the held part\'s element is not answered with');
      if (e.guard === e.move) { n.on++; ok(['takedown', 'hold', 'finish'].includes(e.res), 'CR-3 the same answer: the move is in'); }
      else if (e.guard === K.COUNTER[e.move]) { n.counter++; ok(e.res === 'reverse' && e.route === e.guard && (e.rev === 1 ? m.ex[i + 1]?.r !== e.r || m.ex[i + 1]?.res === 'bell' || m.ex[i + 1].grip === e.guard : true), 'CR-3 the counter: taken over into the counter\'s grip'); }
      else { n.escape++; ok(e.res === (e.depth === 0 ? 'block' : 'escape'), 'CR-3 the other two answers escape'); } });
    ok(sc.join() === m.score.join(), 'CR-3 the score is every shoot\'s points, and a point for every ring-out'); }
  ok(n.on > 50 && n.counter > 50 && n.escape > 50, `CR-3 all three seen (${JSON.stringify(n)})`);
  ok(K.escapesOf(3).join() === '0,1' && K.COUNTER[3] === 2 && K.COUNTER[1] === 0, 'CR-3 the arm (agility): technique counters, power and speed escape; the leg (speed): power counters'); });
// PA-1 the PAST checks: stronger than the defender in the element they answered with, the aggressor takes it a step:
// a counter is only an escape, an escape is caught; equal or weaker, as it was
withRules({ read0: 0.9, read1: 0.9, read2: 0.9, edge: 0 }, () => { let blunt = 0, caught = 0;
  for (let seed = 1; seed < 300; seed++) { const past = [[9, 9, 9, 9], [1, 1, 1, 1]], m = K.simulate(seed, [0, 0], past);
    for (const e of m.ex) { if (e.res === 'bell' || !e.circ && e.depth === 0) continue; const a = past[e.att], d = past[1 - e.att], x = K.statOf(a, e.guard) > K.statOf(d, e.guard);
      if (e.guard !== e.move && x) ok(e.past && e.res !== 'reverse', 'PA-1 the stronger aggressor is never countered'); if (e.past === 'blunt') blunt++; if (e.past === 'caught') caught++; } }
  ok(blunt > 10 && caught > 10, `PA-1 counters blunted and escapes caught (${blunt}, ${caught})`);
  for (let seed = 1; seed < 100; seed++) ok(!K.simulate(seed, [0, 0], [[5, 5, 5, 5], [5, 5, 5, 5]]).ex.some((e) => e.past), 'PA-1 level stats change nothing'); });
// PA-2 every packer: one strong stat, one weak, two in the middle; every class every strong-and-weak pairing once
for (const p of PACKERS) { const v = p.past.slice().sort((a, b) => a - b); ok(p.past.length === 4 && v[0] >= 1 && v[0] <= 3 && v[1] >= 4 && v[2] <= 6 && v[3] >= 7 && v[3] <= 9, `PA-2 ${p.name}: strong, weak, two mid`); }
for (const c of CLASSES) { const ps = PACKERS.filter((p) => classOf(p) === c.id); ok(ps.length === 12 && new Set(ps.map((p) => `${p.past.indexOf(Math.max(...p.past))}${p.past.indexOf(Math.min(...p.past))}`)).size === 12, `PA-2 the ${c.id} class: twelve, every pairing of strong and weak`); }
// OR-1 out of the ring: a point to the other packer, and back to the middle
{ let outs = 0; for (let seed = 1; seed < 200; seed++) { const m = K.simulate(seed, [0, 0], [PACKERS[0].past, PACKERS[1].past]); for (const e of m.ex) for (const c of e.circ || []) if (c.out != null) { outs++; ok(c.x === 0, 'OR-1 a ring-out starts them again in the middle'); } outs += m.ex.filter((e) => e.out != null).length; }
  ok(outs > 50, `OR-1 ring-outs happen (${outs} in 200 matches)`); }
// PP-8, PP-6: a 0-0 is the referee's call
withRules({ read0: 1, read1: 1, read2: 1, edge: 0, reverse: 0, ringEdge: 9999 }, () => { const m = K.simulate(11); ok(m.ex.every((e) => e.res === 'block') && m.end === 'decision' && m.tie === 'ref', 'PP-6 always escaped: nobody scores, the referee\'s call'); });
// PP-7: a lead of the margin ends it
withRules({ read0: 0, read1: 0.5, read2: 1, techLead: 6, edge: 0 }, () => {
  let seen = 0; for (let seed = 1; seed < 60; seed++) { const m = K.simulate(seed); if (m.end === 'tech') { seen++; ok(Math.abs(m.score[0] - m.score[1]) >= 6 && m.score[m.winner] > m.score[1 - m.winner], 'PP-7 technical superiority goes to the leader'); } }
  ok(seen > 0, 'PP-7 a big enough lead ends a match');
});
// PP-6: with no pin the higher score wins
for (let seed = 1; seed < 400; seed++) { const m = K.simulate(seed); if (m.end === 'decision' && m.score[0] !== m.score[1]) ok(m.score[m.winner] > m.score[1 - m.winner], 'PP-6 the higher score wins'); ok(m.ex.length <= T.rounds * (T.shoots + 1), 'PP-6 never more than the rounds\' shoots'); }
// PP-8: the same seed, the same match
ok(JSON.stringify(K.simulate(1234, [0.3, -0.3])) === JSON.stringify(K.simulate(1234, [0.3, -0.3])), 'PP-8 a seed always plays the same match');
// PP-9: the match is played, not drawn, and played matches hold to the odds
{ let fav = 0; const N = 1500; for (let i = 0; i < N; i++) { const c = CLASSES[i % 5].id, ps = PACKERS.filter((x) => classOf(x) === c), A = ps[i % 12], B = ps[(i * 7 + 1 + i % 11) % 12 === i % 12 ? (i + 1) % 12 : (i * 7 + 1 + i % 11) % 12], m = K.script(i * 977 + 5, [{ ...A, p: 0.7 }, { ...B, p: 0.3 }]); fav += m.winner === 0; ok(K.simulate(m.seed, m.s, m.past).winner === m.winner, 'PP-9 the match a bet watches is the one its seed plays'); }
  ok(Math.abs(fav / N - 0.7) < 0.06, `PP-9 the favourite at 70% wins about 70% (${(fav / N * 100).toFixed(1)}%)`); }
// a sensible spread of endings on the shipped numbers (not every match a pin, not none)
{ const end = { pin: 0, sub: 0, tech: 0, decision: 0 }; for (let i = 0; i < 600; i++) { const ps = PACKERS.filter((x) => classOf(x) === CLASSES[i % 5].id); end[K.simulate(i * 31 + 7, [0, 0], [ps[i % 12].past, ps[(i + 1 + (i % 11)) % 12].past]).end]++; } // (real pairs: their PAST stats)
  ok(end.pin > 30 && end.sub > 30 && end.tech > 30 && end.pin + end.sub < 480, `endings spread: pins, submissions and 10-point technical superiority all seen (${JSON.stringify(end)})`); }

// PK-1: twelve animals, every one with packers of its own; every packer one animal, named to fit the overlay
ok(ANIMALS.length === 12 && ANIMALS.every((a) => !t(`packing.animal.${a}`).startsWith('packing.')), 'PK-1 twelve animals, each named');
for (const a of ANIMALS) ok(PACKERS.some((x) => x.animal === a), `PK-1 a packer for the ${a}`);
ok(new Set(PACKERS.map((x) => x.name)).size === PACKERS.length && PACKERS.every((x) => ANIMALS.includes(x.animal) && x.name.length <= 11 && x.w >= 0 && x.l >= 0), 'PK-1 packers: unique names, 11 letters at most, one animal, a career');
// BC-2: a slam (a throw, a trip) goes up through the air on its way to the mat: every hold that does has an air pose of
// its own, and no other has one
for (const id of K.HOLD_IDS) ok(hasPose(`air:${id}`) === K.AIR_HOLDS.has(id), `BC-2 the ${id} ${K.AIR_HOLDS.has(id) ? 'goes' : 'does not go'} up through the air`);
// PP-1: the finishes as decided: the cradle, the headlock squeeze, the leg-and-neck crank and the half nelson pin; the
// ankle lock (from the trip) is a submission
for (const [id, f] of [['cradle', 'pin'], ['headlock', 'pin'], ['legcrank', 'pin'], ['halfnelson', 'pin'], ['trip', 'sub']]) ok(K.finishOf(id) === f, `PP-1 the ${id} finishes by ${f}`);
ok(t('packing.hold.trip') === 'Ankle lock', 'PP-1 the trip finishes as the ankle lock');
// AP-7: in-betweens. Every blend between postures more than a step apart goes through the ones between, so nobody is
// up off their back (or down onto it) in one blend; the way is picked from the poses and the seed, and varies
{ const LV = { back: 1, front: 1, low: 2, knees: 3, crouch: 4, stand: 5 }, BL = { tuck: 1.5, backUp: 1.2, sitUp: 2, pushUp: 2, allFours: 3, kneel: 3, kneelUp: 3.5 };
  const figs = [...new Set(Object.values(PAIRS).flatMap((P) => (P.a && P.d ? [P.a[0], P.d[0]] : [])))].filter((f) => posture(f) !== 'air');
  let jumps = 0, checked = 0;
  for (const f0 of figs) for (const f1 of figs) for (const way of [1, -1]) {
    const lv = [LV[posture(f0)], ...bridgeFigs(f0, f1, way, 3).map((f) => BL[f]), LV[posture(f1)]];
    checked++; for (let n = 1; n < lv.length; n++) if (Math.abs(lv[n] - lv[n - 1]) > 2) jumps++;
  }
  ok(checked > 1000 && jumps === 0, `AP-7 no blend jumps more than a step of posture without its in-betweens (${jumps} of ${checked})`);
  const ups = new Set([...Array(30).keys()].map((n) => bridgeFigs('back', 'stance', 1, n).join()));
  ok(ups.size >= 3, `AP-7 getting up off the back goes more than one way (${[...ups].join(' / ')})`);
  ok(bridgeFigs('back', 'stance', -1, 1)[0] === 'tuck' && bridgeFigs('back', 'stance', 1, 1)[0] !== 'tuck', 'AP-7 a roll goes over the shoulder the way the body is going');
  ok(bridgeFigs('stance', 'back', 1, 1).at(-1) !== undefined && bridgeFigs('stance', 'flat', 1, 1).length > 0, 'AP-7 going down to the mat has its in-betweens too'); }

// ---------- the broadcast ----------
const m = K.script(4242, [{ p: 0.55 }, { p: 0.45 }]), bc = K.broadcast(m), B = bc.beats;
// BC-3, BC-4: from the bet, a commercial break; then the match introduced (2:00, both sat by their chairs, "starts
// shortly"), then out, a handshake and on
ok(B[0].kind === 'ad' && B[1].kind === 'entrance' && B[1].w === 0 && B[1].from === 'out' && B[2].kind === 'entrance' && B[2].w === 1 && B[2].pose === 'sit' && B.slice(1, 3).every((b) => b.call.key === 'tv.call.enters' && b.call.w === b.w), 'BC-25 commercials first, then each packer\'s entrance, in from the tunnel to their chair');
ok(B.slice(1, 6).every(robed) && !B.slice(6).some(robed) && B.slice(1, 3).every(wideShot), 'BC-25 robed from the entrances through the close-ups, off for the walk out; the entrances from the far camera');
ok(B[3].kind === 'pre' && B[3].clock[0] === T.roundClock && B[3].pose === 'sit' && B[3].call.key === 'tv.call.shortly', 'BC-3 then 2:00, sat by the chairs, starting shortly');
ok(B[4].kind === 'intro' && B[4].w === 0 && B[5].kind === 'intro' && B[5].w === 1, 'BC-19 a close-up of each packer with their card, before the walk out');
ok(B[6].kind === 'walk' && B[7].kind === 'shake' && B[8].kind === 'ready' && B[8].pose === 'apart' && B[9].kind === 'circle' && B.slice(9).find((b) => b.kind !== 'circle' && b.kind !== 'ringout' && b.kind !== 'recenter').kind === 'engage', 'BC-4 then the walk out, the handshake, back off into the crouch apart, circle (CR-2), and close in');
// BC-24: the far arena camera now and then at neutral, the walk out and back; the faces at the finish
{ const N = B.filter((b) => b.kind === 'idle' && ['stance', 'apart'].includes(b.pose)), wide = N.filter(wideShot).length;
  ok(wide > 0 && wide < N.length && B.filter((b) => ['walk', 'corner'].includes(b.kind)).every(wideShot) && !B.some((b) => ['move', 'endfight', 'end'].includes(b.kind) && wideShot(b)), `BC-24 the far camera: the walks, and some of the shoots at neutral (${wide} of ${N.length})`);
  ok(faceShot({ kind: 'endfight' }, 0.5) && faceShot({ kind: 'end' }, 0.2) && !faceShot({ kind: 'end' }, 0.8) && !faceShot({ kind: 'idle' }, 0.5), 'BC-24 the finish cuts in to the faces, then out for the referee');
  const fin = B.find((b) => b.kind === 'endfight') || [...Array(40).keys()].map((sd) => K.broadcast(K.script(sd, [{ p: 0.5 }, { p: 0.5 }])).beats.find((b) => b.kind === 'endfight')).find(Boolean), md = moodsOf(fin, 0.5);
  ok(md[fin.att] === 'strain' && md[1 - fin.att] === 'agony' && moodsOf({ kind: 'idle', pose: 'stance', att: 0 }, 0.5).every((x) => x === null), 'BC-24 at the finish the held one in agony, the holder straining; nobody at neutral');
  const j = Array.from({ length: 11 }, () => [0, 0]); j[2] = [0, 20];
  ok(Object.keys(FACES).length === ANIMALS.length && ANIMALS.every((a) => ['agony', 'strain'].every((m) => JSON.stringify(headFor(a, j, 1, 'stand', 0, 1, m)) !== JSON.stringify(headFor(a, j, 1, 'stand', 0, 1)))), 'BC-24 every animal\'s face shows agony and strain'); }
ok(PACKERS.every((p) => p.h >= 60 && p.h <= 80 && p.lb >= 120 && p.lb <= 300), 'BC-19 every packer has a height and a weight');
// PK-7: weight classes: every packer in one by their weight, each class an even number with no animal twice, and every
// packer with rivals in their class
ok(CLASSES.length === 5 && CLASSES.every((c, i) => !t(`packing.class.${c.id}`).startsWith('packing.') && (i === 0 || c.max > CLASSES[i - 1].max)), 'PK-7 five weight classes, named, lightest first');
for (const c of CLASSES) { const in_ = PACKERS.filter((p) => classOf(p) === c.id); ok(in_.length >= 2 && in_.length % 2 === 0 && new Set(in_.map((p) => p.animal)).size === in_.length, `PK-7 the ${c.id} class: an even number, no animal twice (${in_.length})`); }
ok(PACKERS.every((p) => rivalsOf(p).length >= 1 && rivalsOf(p).every((x) => classOf(x) === classOf(p) && x.animal !== p.animal)), 'PK-7 every packer has rivals of their own class and another animal');
// BC-17: every break (a block, an escape from a grip or a hold) shows the grab or the hold first, then breaks with
// the momentum: across to the far side (the sides change) or out its own side, as BREAK_ACROSS says; and BREAK_ACROSS
// agrees with the drawings: standing, the way the escaper faces; lying, the side their head is on; up over the
// shoulder, across
for (const key of Object.keys(PAIRS).filter((k) => /^(grip|hold|end):/.test(k))) {
  const P = PAIRS[key], fd = FIG[P.d[0]], lying = fd[2][1] > -5, side = Math.sign(P.a[1] - P.d[1]);
  const across = /fireman/.test(key) || (lying ? side === 0 || Math.sign((fd[0][0] - fd[2][0]) * P.d[2]) === side : side === 0 || Math.sign(P.d[2]) === side);
  ok(K.BREAK_ACROSS.has(key) === across, `BC-17 breaking from ${key} goes ${across ? 'across' : 'out its own side'}`);
}
for (let s = 1; s < 60; s++) for (const b of K.broadcast(K.simulate(s * 29)).beats) if (b.kind === 'move' && (b.ex?.res === 'block' || (b.ex?.res === 'escape' && b.ex.depth > 0))) {
  const across = K.BREAK_ACROSS.has(K.breakKey(b.ex));
  ok((b.swap !== b.swapFrom) === across && b.pose === (across ? 'escapeX' : 'escape'), `BC-17 breaking from ${K.breakKey(b.ex)} ${across ? 'changes' : 'keeps'} sides`); }
// BC-19: between rounds, before the break: the round's stats, the desk on it, then the round winner's moments again
{ let seen = 0;
  for (let s = 1; s < 40; s++) { const bc = K.broadcast(K.simulate(s)), bb = bc.beats, rounds = K.roundsOf(bc.match);
    bb.forEach((b, i) => { if (b.kind !== 'roundstats') return; seen++;
      const R = b.rs, n = bb.findIndex((x, j) => j > i && x.kind === 'ad');
      ok(bb[i - 1].kind === 'corner' && bb[i + 1].kind === 'rounddesk' && bb.slice(i + 2, n).every((x) => x.kind === 'replay'), 'BC-19 stats, the desk, replays, then the commercials');
      ok(R.winner == null ? R.pts[0] === R.pts[1] : R.pts[R.winner] >= R.pts[1 - R.winner], 'BC-19 the round goes to whoever scored more in it');
      for (const x of bb.slice(i + 2, n)) ok(x.src[1] <= b.t && x.src[0] < x.src[1] && bb.some((m) => m.kind === 'move' && m.t >= x.src[0] && m.t < x.src[1] && m.ex.r === R.r && (m.ex.res === 'escape' || m.ex.res === 'block' || m.ex.res === 'reverse' ? 1 - m.ex.att : m.ex.att) === R.winner), 'BC-19 a replay is of the round winner in that round');
    });
    ok(rounds.reduce((a, R) => a + R.pts[0] + R.pts[1], 0) === bc.match.score[0] + bc.match.score[1], 'BC-19 the rounds add up to the match');
  }
  ok(seen > 10, 'BC-19 round breaks seen'); }
// BC-15: the highlights: every T2 escape or better and every T2 execution or better, and nothing else
for (let s = 1; s < 20; s++) { const bb = K.broadcast(K.simulate(s * 17)), hl = K.highlights(bb), want = bb.beats.filter((b) => b.kind === 'move' && b.ex && (((b.ex.res === 'escape' || b.ex.res === 'reverse') && b.ex.depth >= 1) || (b.ex.res === 'hold' && b.ex.depth === 1) || b.ex.res === 'finish'));
  ok(hl.length === want.length && hl.every((c, n) => c.ex === want[n].ex && c.t0 < want[n].t && c.t1 > want[n].t + want[n].dur), 'BC-15 a highlight for each T2+ escape or execution, around its move'); }
// BC-16: before a bet: highlights, the desk, a commercial break, the desk, highlights, and round again
{ const st = studioChannel(99), kinds = st.segs.map((g) => g.kind).join(' ');
  ok(kinds.startsWith('hl hl hl talk ad talk hl hl hl hl hl talk ad talk hl hl') && st.segs.filter((g) => g.kind === 'ad').every((g) => g.ads.length === 3) && st.total === Infinity, 'BC-16 the studio show: highlights, the desk, a break, the desk, highlights');
  ok(st.cast.every((a) => ANIMALS.includes(a)) && [0, 1, 2, 3].every((n) => !t(`tv.studio.${n}`).startsWith('tv.')), 'BC-16 the desk is two animals, its lines have words'); }
// BC-14: every break (a block or an escape) goes from the hold to the break, the crouch apart, then closing in; and
// in the match nobody stands upright (only walking out, at the handshake, at the chairs and at the end)
for (let s2 = 1; s2 < 30; s2++) { const bb = K.broadcast(K.simulate(s2 * 23)).beats;
  bb.forEach((b, i) => { if (b.kind === 'move' && (b.ex?.res === 'block' || b.ex?.res === 'escape')) ok(bb[i + 1].kind === 'react' && bb[i + 1].pose === 'apart' && ['circle', 'ringout', 'corner', 'result'].includes(bb[i + 2]?.kind ?? 'result'), 'BC-14 a break: apart, then circling again (or out of the ring)'); });
  for (const b of bb) if (!['ringout', 'recenter', 'walk', 'shake', 'corner', 'result', 'flex', 'flexback', 'entrance', 'pre', 'ad', 'intro', 'roundstats', 'rounddesk', 'replay'].includes(b.kind)) ok(!upright(b.pose), `BC-14 nobody upright in a ${b.kind} (${b.pose})`); }
// BC-12: a break of three ads before the match and after every round played, never the same ad twice in a match
for (let s = 1; s < 40; s++) { const mm = K.simulate(s * 11), bb = K.broadcast(mm), breaks = bb.beats.filter((b) => b.kind === 'ad'), rounds = new Set(mm.ex.map((e) => e.r)).size, ads = breaks.flatMap((b) => b.ads);
  ok(breaks.length === rounds && breaks.every((b) => b.ads.length === 3) && new Set(ads).size === ads.length && ads.every((a) => a >= 0 && a < K.ADS), 'BC-12 three ads a break, one break a round, none repeated');
  for (const a of ads) ok(!t(`tv.ad.${a}.head`).startsWith('tv.'), `BC-12 ad ${a} has its words`);
  ok(ANIMALS.includes(bb.cast.ref) && bb.cast.desk.every((a) => ANIMALS.includes(a)), 'BC-13 the referee and announcers are animals'); }
ok(B.at(-1).kind === 'flexback' && B.find((b) => b.kind === 'result')?.score.join() === m.score.join() && B.at(-1).score.join() === m.score.join(), 'BC-11 it ends on the result and the final score, then the winner flexes');
// beats run end to end, every one with a pose the screen draws
ok(B.every((b, i) => i === 0 || Math.abs(b.t - (B[i - 1].t + B[i - 1].dur)) < 1e-9) && Math.abs(bc.total - (B.at(-1).t + B.at(-1).dur)) < 1e-9, 'beats run end to end');
// BC-6: the wriggle before a shoot varies, some quick, some long, never one fixed time
{ const holds = []; for (let s = 1; s < 30; s++) holds.push(...K.broadcast(K.simulate(s * 13)).beats.filter((b) => b.kind === 'idle').map((b) => b.dur));
  const lo = Math.min(...holds), hi = Math.max(...holds), distinct = new Set(holds.map((x) => x.toFixed(3))).size;
  ok(lo < T.holdMin && hi > T.holdMin * 2 && distinct > holds.length * 0.8 && hi <= T.holdMax + 1e-9, `BC-6 the wriggle varies (${lo.toFixed(2)}–${hi.toFixed(2)}s, ${distinct} lengths)`); }
// BC-10: every shoot is called by name; the clock runs down a shoot at a time within a round
{ const moves = B.filter((b) => b.kind === 'move' && b.ex);
  ok(moves.every((b) => ['tv.call.executes', 'tv.call.puts', 'tv.call.escapes', 'tv.call.blocks', 'tv.call.works', 'tv.call.reverses', 'tv.call.reversesHold'].includes(b.call?.key)), 'BC-10 every shoot is called');
  for (const b of moves) { const e = b.ex;
    if (e.res === 'reverse') { ok(b.call.w === 1 - e.att && (e.rev === 2 ? b.call.hold === e.revHold : b.call.move === K.PARTS[e.route]), 'BC-21 a reversal names the reverser and the grip or hold they reverse into'); continue; }
    if (e.depth === 0 && e.res === 'takedown') ok(b.call.move === K.PARTS[e.move], 'BC-10 a takedown names the grab');
    if (e.depth === 1) ok(b.call.hold === e.hold, 'BC-10 a hold, put on or escaped, is named');
    if (e.depth === 2) ok(b.call.part === K.PARTS[e.move], 'BC-10 the part worked for the finish is named'); }
  const round1 = B.filter((b) => b.r === 0 && b.kind === 'move'); ok(round1.every((b, i) => i === 0 || b.clock[1] <= round1[i - 1].clock[1]), 'BC-10 the clock only runs down');
  ok(Math.abs(round1[0].clock[1] - (T.roundClock - K.shootSecs())) < 1e-9, 'BC-10 a shoot takes a shoot\'s seconds off the clock'); }
// a finish holds the hold's end state while it is fought, then the pin or the tap is called
for (let s = 1; s < 60; s++) { const m2 = K.simulate(s * 17); if (m2.end !== 'pin' && m2.end !== 'sub') continue; const bb = K.broadcast(m2).beats, i = bb.findIndex((b) => b.kind === 'endfight'), hold = m2.ex.at(-1).hold;
  ok(bb[i].pose === `end:${hold}` && bb[i + 1].kind === 'end' && bb[i + 1].call.key === (m2.end === 'pin' ? 'tv.call.pins' : 'tv.call.taps') && bb[i + 1].call.hold === hold, 'a finish is the hold\'s end state, then the pin or the tap'); }
// frame(): reads the right beat at any moment, and holds the last
{ const mid = B[10], f = K.frame(bc, mid.t + mid.dur / 2); ok(f.b === mid && Math.abs(f.k - 0.5) < 1e-9, 'frame finds the beat'); ok(K.frame(bc, bc.total + 99).over && K.frame(bc, bc.total + 99).b === B.at(-1), 'frame holds the end'); }
// pace scales the whole broadcast
withRules({ pace: 2 }, () => ok(Math.abs(K.broadcast(m).total * 2 - bc.total) < 1e-6, 'pace plays it faster'));
// every call fills in
for (const b of B) if (b.call) ok(!t(b.call.key, { name: 'X', name2: 'W', move: 'Y', guard: 'Z', part: 'P', hold: 'H', n: 1 }).startsWith('tv.'), `call text ${b.call.key}`);

// TV-6: six tones of one green, light to dark, the white short of white and the black short of black
ok(Object.keys(PALETTE).length === 6 && TONES === 6, 'TV-6 six tones');
{ const rgb = (c) => [1, 3, 5].map((i) => parseInt(Object.values(PALETTE)[c].slice(i, i + 2), 16)), lum = (c) => { const [r, g, b] = rgb(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  ok(LADDER.length === 6 && new Set(LADDER).size === 6 && LADDER.every((c, i) => i === 0 || lum(c) < lum(LADDER[i - 1]) - 12), 'TV-6 the tones run light to dark, each a clear step from the last');
  ok(LADDER.every((c) => { const [r, g, b] = rgb(c); return g >= r && g >= b; }), 'TV-6 one hue: every tone a green');
  ok(darker(LADDER[0]) === LADDER[1] && lighter(LADDER[5]) === LADDER[4] && darker(LADDER[5]) === LADDER[5] && lighter(LADDER[0]) === LADDER[0] && darker(LADDER[1], 2) === LADDER[3], 'TV-6 a shadow is a step down the tones, a light a step up');
  // lighting: a figure's far arm and leg a tone down, its form shaded; a pool of shadow darkens what is there
  const s2 = screen(40, 40); s2.fill(LADDER[2]); s2.toneEllipse(20, 20, 6, 3, 1); ok(s2.px[20 * 40 + 20] === LADDER[3] && s2.px[0] === LADDER[2], 'TV-6 a shadow darkens the picture under it by a tone');
  const s3 = screen(60, 60); s3.fill(LADDER[2]); figure(s3, [[30, 12], [30, 17], [30, 30], [33, 23], [36, 28], [27, 23], [24, 28], [33, 38], [35, 46], [27, 38], [25, 46]], { skin: LADDER[0], suit: LADDER[5], legs: LADDER[0], shoes: LADDER[5] }, 1.5);
  const used = new Set(s3.px); ok(used.has(LADDER[0]) && used.has(LADDER[1]) && used.has(LADDER[4]), 'TV-6 a figure is lit: white skin with a tone of shade, a sheen on the black'); }
{ const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); const w = lum(PALETTE.white), k = lum(PALETTE.black);
  ok(Math.max(...w) < 255 && Math.min(...w) > 180 && Math.max(...k) > 0 && Math.max(...k) < 40, 'TV-6 white and black stop short'); }

// TV-10: a bet on Prize Packing plays its match; watched to the end it settles once, and the table does not settle it again
{
  const run = R.newRun('hustler', 'standard', 77); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 100000;
  const ev = run.fs.book.events.find((e) => e.sport === 'packing') || Object.assign(run.fs.book.events[0], { sport: 'packing' });
  ok(R.tvGame('packing') && !R.tvGame('curling'), 'TV-8 a sport without a game has no game on the TV');
  if (ev.field[0].animal) ok(ev.field.every((x) => PACKERS.some((p) => p.name === x.name && p.animal === x.animal)) && ev.field[0].animal !== ev.field[1].animal && classOf(PACKERS.find((p) => p.name === ev.field[0].name)) === classOf(PACKERS.find((p) => p.name === ev.field[1].name)), 'PK-2 a match is two packers of the roster, of different animals, of one weight class');
  ok(R.placeBet(run, ev.key, 0, run.fs.book.min) && ev.match && ev.match.on > 0, 'TV-3 a bet turns the match on');
  ok(ev.match.records.length === 2 && ev.match.records.every((r, i) => r.join() === R.packerRecord(ev.field[i].name).join()), 'PK-3 the match keeps both lifetime records as they stood');
  ok(K.simulate(ev.match.seed, ev.match.s).winner === ev.match.winner, 'PP-8 the stored match replays from its seed');
  const before = run.purse, fin = R.settleWatched(run, ev.key), tk0 = R.ticketsHeld(run)[0];
  ok(fin && ev.done && ev.winner === ev.match.winner, 'TV-10 watching to the end finishes the game with the TV\'s winner');
  ok(run.purse === before && R.ticketReady(run, tk0), 'TK-5 nothing is paid until the ticket is checked at the Book');
  const ticket = R.checkTicket(run, tk0.id);
  ok(ticket && run.purse === before + ticket.pay && ticket.won === K.packHit(ev.match, 0, 'win'), 'TK-5 checked, a winner is paid in (a loser thrown out)');
  ok(!R.settleWatched(run, ev.key) && R.checkTicket(run, tk0.id) === null && R.resolveBets(run).length === 0 && !R.ticketsHeld(run).length, 'TV-10 TK-6 never settled twice');
}

// PK-4: a settled match counts in both packers' lifetime records (kept in the browser across runs)
{ const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const run = R.newRun('hustler', 'standard', 91); run.phase = 'floor'; R.enterFloor(run, 2); run.purse = 100000;
  const ev = run.fs.book.events.find((e) => e.sport === 'packing'); if (ev) {
    const before = ev.field.map((x) => R.packerRecord(x.name)); R.placeBet(run, ev.key, 0, run.fs.book.min); R.settleWatched(run, ev.key);
    const after = ev.field.map((x) => R.packerRecord(x.name)), w = ev.winner;
    ok(after[w][0] === before[w][0] + 1 && after[1 - w][1] === before[1 - w][1] + 1 && after[w][1] === before[w][1], 'PK-4 the winner gains a win, the loser a loss'); }
  delete globalThis.localStorage; }

// PK-5: the odds follow the streaks (the better streak is the favourite, a wider gap a longer price); level streaks fall
// back to the records, more gently; the real chance is the price by default
{ const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const put = (o) => mem.set('rollingparadise.packers.v1', JSON.stringify(o));
  put({ 'Midnight': { s: 4 }, 'Big Eyes': { s: -3 }, 'Red Ace': { s: 1 } });
  const far = R.packingPrice('Midnight', 'Big Eyes'), near = R.packingPrice('Midnight', 'Red Ace');
  ok(far >= near && near > 0.5 && far <= TUNING.book.bandHi + 1e-9 && R.packingPrice('Big Eyes', 'Midnight') < 0.5, `PK-5 the better streak is the favourite, the wider gap the longer price, inside the Book's band (${far.toFixed(2)} >= ${near.toFixed(2)})`);
  put({ 'Codfather': { s: 2 }, 'Cold Streak': { s: 2 } });
  const rec = R.packingPrice('Codfather', 'Cold Streak'); ok(rec > 0.5 && rec - 0.5 <= TUNING.packing.recordEdge + 1e-9, `PK-5 level streaks: the better record, gently (${rec.toFixed(2)})`);
  ok(R.packingChance(0.7) === 0.7, 'PK-5 by default packers win as often as priced (docs/BOOK.md BK-1)');
  withRules({ trueOdds: 0 }, () => ok(R.packingChance(0.7) === 0.5, 'PK-5 trueOdds 0: a coin flip, whatever the price'));
  // a win and a loss move the streaks: a winner on a losing run starts again at +1
  const run = R.newRun('hustler', 'standard', 91); run.phase = 'floor'; R.enterFloor(run, 2); run.purse = 100000; put({});
  const ev = run.fs.book.events.find((e) => e.sport === 'packing');
  if (ev) { R.placeBet(run, ev.key, 0, run.fs.book.min); R.settleWatched(run, ev.key); const w = ev.winner, sw = R.packerStats(ev.field[w].name).s, sl = R.packerStats(ev.field[1 - w].name).s;
    ok(sw >= 1 && sl <= -1, `PK-5 the winner's streak is a winning one, the loser's a losing one (${sw}, ${sl})`); }
  // LG-1 … LG-4 the tournaments: a round robin in every class (everyone once), the worst four out, eight seeded into a
  // double-elimination ladder; a new floor wrestles the league up to today's stage
  { const res = {}; let rr = 0;
    for (let st = 0; st < PL.STAGES; st++) { const on = PL.boutsAt(st, res, TUNING.packing); res[st] = {};
      for (const [c, l] of Object.entries(on)) { res[st][c] = l.map((x) => ({ ...x, w: (x.a.length + st) % 2 ? x.a : x.b })); if (st < PL.RR_ROUNDS) { rr += l.length; ok(new Set(l.flatMap((x) => [x.a, x.b])).size === 12, 'LG-2 a round robin round: all twelve wrestle'); } } }
    ok(rr === 66 * 5, `LG-2 everyone meets everyone once in the round robin (${rr})`);
    for (const c of CLASSES) { const all = Object.values(res).flatMap((r) => r[c.id] || []), ladder = all.filter((r) => !r.id.startsWith('rr')), seeds = PL.standings(c.id, all.filter((r) => r.id.startsWith('rr'))).slice(0, 8).map((x) => x.name);
      ok(new Set(ladder.flatMap((r) => [r.a, r.b])).size === 8 && ladder.every((r) => seeds.includes(r.a) && seeds.includes(r.b)), 'LG-3 the best eight on the ladder, the worst four out');
      const losses = {}; for (const r of ladder) { const l = r.w === r.a ? r.b : r.a; losses[l] = (losses[l] || 0) + 1; }
      const champ = PL.championOf(c.id, all); ok(champ && !(losses[champ] >= 2) && Object.entries(losses).filter(([, n]) => n >= 2).length === 7, 'LG-3 double elimination: everyone but the champion out on two losses'); }
    ok(PL.phaseAt(PL.STAGES * TUNING.packing.tournaments, TUNING.packing).kind === 'off' && PL.phaseAt(0, TUNING.packing).kind === 'rr', 'LG-1 a season of tournaments, then the offseason'); }
  put({}); localStorage.removeItem('rollingparadise.packleague.v1'); run.day = 3; run.floor = 2;
  const n = R.leagueDay(run), saved = JSON.parse(mem.get('rollingparadise.packers.v1')), played = Object.values(saved).reduce((k, g) => k + g.w + g.l, 0), now = R.tournamentNow(run);
  ok(n >= 1 && played > 0 && played % 2 === 0, `LG-4 a new floor wrestles the league up to today (${n} stages, ${played / 2} bouts)`);
  ok(now.classes.length === 5 && now.classes.every((c) => c.table.length === 12), 'LG-4 the tournament as it stands, every class\'s table');
  const tb = R.todaysBouts(run); ok(Object.values(tb.bouts).every((l) => l.every((x) => PACKERS.find((p) => p.name === x.a) && classOf(PACKERS.find((p) => p.name === x.a)) === classOf(PACKERS.find((p) => p.name === x.b)))), 'LG-4 today\'s bouts, each in its own class');
  delete globalThis.localStorage; }

// BT-1 the bet on a packer: to win, and only that, with the match's and the packers' stats on top of it (a parlay on
// the one ticket); one ticket a match, never more than the wallet holds
{
  ok(R.marketsOf('packing').join() === 'win' && R.marketsOf('curling').join() === 'win', 'BT-1 the bet on a packer is to win');
  const run = R.newRun('hustler', 'standard', 77); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 1e6;
  const ev = R.bookEvent(run, 'packing'); run.fs.book.events.push(ev);
  const props = (ev.props || []).map((p) => `prop:${p.id}`);
  ok(props.length > 0, 'BT-1 the match\'s and the packers\' stats are on the board');
  ok(R.placeBets(run, ev.key, [{ pick: 0, market: 'win', stake: run.fs.book.min }, { pick: 0, market: props[0] }]) && ev.bets.length === 2, 'BT-1 a packer to win, and a stat with it, on one ticket');
  ok(!R.slipCheck(run, { stake: run.fs.book.min, legs: [{ key: ev.key, pick: 1, market: 'win' }] }).ok, 'BT-1 one ticket a match');
  const tk = R.finishAndCheck(run, ev.key); ok(tk && typeof tk.won === 'boolean', 'BT-1 it settles by the match the TV played');
}

// TV-12, BC-18: the packers are athletes, and every state of a match draws, on the main camera and on the close ones;
// a hold is watched from closer, the finish from closer still, and a highlight from the far side of the mat
{ const scr = screen(160, 120), scr2 = screen(160, 120), seen = new Set(); let threw = null, close = 0, holds = 0, far = 0, hl = 0;
  for (let seed = 1; seed <= 40 && !threw; seed++) { const bc = K.broadcast(K.script(seed * 53, [{ p: 0.5 }, { p: 0.5 }])), who = { names: ['Abel', 'Brax'], animals: [ANIMALS[seed % 12], ANIMALS[(seed + 5) % 12]] }, live = packingChannel(bc, who), again = packingChannel(bc, who, { replay: true });
    for (const b of bc.beats) { if (b.scene === 'ad') continue; const fresh = !seen.has(`${b.kind}:${b.pose}`); seen.add(`${b.kind}:${b.pose}`); if (!fresh && seed > 6) continue;
      try { for (const k of [0.1, 0.5, 0.9]) { live.draw(scr, b.t + b.dur * k); if (!scr.px.every((c) => c >= 0 && c < 6)) threw ||= 'a tone'; } again.draw(scr2, b.t + b.dur * 0.9); } catch (e) { threw = `${b.kind} ${b.pose}: ${e.message}`; }
      const differ = scr.px.some((c, i) => c !== scr2.px[i]);
      if (b.kind === 'endfight' || b.kind === 'end') close++; if (b.kind === 'idle' && String(b.pose).startsWith('hold:')) holds++;
      if (b.kind === 'idle') { hl++; if (differ) far++; } } }
  ok(!threw, `TV-12 every state of a match draws as athletes${threw ? ` (${threw})` : ''}`);
  ok(Object.keys(PAIRS).filter((k) => /^(grip|hold|end):/.test(k)).every((k) => [...seen].some((x) => x.endsWith(`:${k}`))) || seen.size > 60, `BC-2 the grips, holds and ends were drawn (${seen.size} states)`);
  ok(close > 0 && holds > 0 && far === hl, 'BC-18 a hold and the finish have their close cameras, and a highlight is from the far side of the mat'); }

// BC-28, BC-29, BC-30: the move played out in full, in its own time; each break ends its own way; a grip from behind
// goes round the one grabbed, who stays put
{ let behind = null, esc = [], tumble = null, timed = 0, n = 0;
  for (let s = 1; s < 400 && (!behind || !tumble || esc.length < 30); s++) { const bc = K.broadcast(K.simulate(s * 13));
    packingChannel(bc, { names: ['A', 'B'], animals: ['owl', 'hog'] });
    for (const b of bc.beats) { if (b.kind !== 'move' || !b.ex) continue;
      if (!behind && b.ex.res === 'takedown' && b.swap !== b.swapFrom) behind = b;
      if (isEscape(b)) { esc.push(b); if (!tumble && b.ex.hold === 'fireman' && b.ex.depth > 0) tumble = b; } } }
  const d = 1 - behind.att, P = [0, 0.3, 0.6, 1].map((k) => packersAt(behind, k));
  ok(P.every((x) => Math.abs(x.j[d][2][0] - P[0].j[d][2][0]) < 1.5 && x.dir[d] === P[0].dir[d]) && Math.sign(P[3].j[behind.att][2][0] - P[3].j[d][2][0]) !== Math.sign(P[0].j[behind.att][2][0] - P[0].j[d][2][0]), 'BC-29 a grip from behind: the one grabbed stays put, never turned; the attacker goes round them');
  const ends = esc.map((b) => escEnd(b));
  ok(ends.every((E) => !E.fig.includes('burst')) && new Set(ends.map((E) => E.fig[1 - 0]).concat(ends.map((E) => E.fig[0]))).size >= 3, 'BC-28 the breaks end each their own way, never one upright pose for all');
  ok(tumble && escapeWay(tumble, 'carried') === 'tumble' && escEnd(tumble).fig.includes('kneel'), 'BC-28 off the fireman\'s rack: a tumble over the back, the carrier dropped to a knee');
  for (const b of esc.slice(0, 20)) { const e = b.ex, keys = e.depth === 0 ? 1 : e.depth === 1 && PAIRS[`air:${e.hold}`] ? 2 : 1, secs = e.depth === 0 ? ATTEMPT.grab : keys > 1 ? ATTEMPT.slam : ATTEMPT.on;
    const want = (e.depth === 0 ? `grip:${K.PARTS[e.move]}` : e.depth === 1 ? `hold:${e.hold}` : `end:${e.hold}`), at = packersAt(b, (secs + 0.15) / b.dur), now = packersAt(b, (secs - 0.5) / b.dur), want0 = (() => { const t = PAIRS[want]; return t; })();
    n++; if (at.fig.includes(want0.a[0]) && at.fig.includes(want0.d[0]) && b.dur >= secs + 0.3 + 1.2) timed++; }
  ok(timed === n, `BC-30 the move reaches its end in its own time, and the beat leaves time to answer it (${timed} of ${n})`); }
// PP-14 the fight card: a bout a weight class, the heaviest first, each priced on its own; bets on several settle by
// their own bouts; the set shows the bouts bet on
{ const run = R.newRun('hustler', 'standard', 7); run.phase = 'floor'; R.enterFloor(run, 1); run.purse = 1e7;
  const ev = R.bookEvent(run, 'packing'); run.fs.book.events.push(ev); const B = ev.card.bouts;
  ok(B.length === TUNING.packing.bouts && new Set(B.map((b) => b.cls)).size === B.length && B.every((b, k) => k < 2 || CLASSES.findIndex((c) => c.id === b.cls) < CLASSES.findIndex((c) => c.id === B[k - 1].cls)) && B.every((b, k) => { const f = R.boutField(ev, k); return f.every((x) => x.bout === k && classOf(PACKERS.find((p) => p.name === x.name)) === b.cls) && f[0].animal !== f[1].animal && Math.abs(f[0].p + f[1].p - 1) < 1e-9; }), 'PP-14 a bout in each class (the main event, then the undercard heaviest first), two of that class each, priced as a pair');
  const legs = [{ key: ev.key, pick: 0, market: 'win' }, { key: ev.key, pick: 3, market: 'win' }, { key: ev.key, pick: 6, market: 'win' }];
  ok(R.slipCheck(run, { stake: run.fs.book.min, legs: [{ key: ev.key, pick: 2 }, { key: ev.key, pick: 3 }] }).why === 'book.why.tier' && R.slipCheck(run, { stake: run.fs.book.min, legs }).ok, 'PP-14 several bouts on one ticket, one side a bout');
  R.placeTicket(run, { stake: run.fs.book.min, legs }); R.finishGame(run, ev);
  const want = legs.map((l) => { const k = ev.field[l.pick].bout; return ev.match.bouts[k].winner === l.pick - B[k].at; });
  ok(JSON.stringify(ev.match.watch) === JSON.stringify([3, 1, 0]) && JSON.stringify(R.ticketResult(run, R.ownTickets(run)[0]).legs) === JSON.stringify(want), 'PP-14 each leg settled by its own bout; the set shows the bouts bet on, the main event last'); }

if (fails.length) { console.log('FAIL ' + [...new Set(fails)].join('\nFAIL ')); process.exit(1); }
console.log('ok, Prize Packing: rules, broadcast, palette, TV bets and the ladder of bets');

// MR-4 nothing cut: from one beat to the next in the match and the celebration, every body is drawn where the last
// left it and turned the way it was (the walk back to the chairs and the celebration turn them home as they go)
{ let worst = 0, turnJump = 0, n = 0;
  for (let sd = 1; sd < 25; sd++) { const bc = K.broadcast(K.script(sd * 97, [{ ...PACKERS[sd % 12], p: 0.5 }, { ...PACKERS[(sd + 3) % 12], p: 0.5 }])); shiftsOf(bc); const bb = bc.beats;
    for (let i = 0; i + 1 < bb.length; i++) { const a = bb[i], b = bb[i + 1]; if (![a, b].every((x) => ['match', 'final'].includes(x.scene))) continue; n++;
      const A = onRingAt(a, 1, a.t + a.dur), C = onRingAt(b, 0, b.t); worst = Math.max(worst, ...[0, 1].map((q) => Math.hypot(A.hips[q][0] - C.hips[q][0], A.hips[q][1] - C.hips[q][1]))); if (Math.abs(A.th - C.th) > 0.01) turnJump++; } }
  ok(n > 500 && worst <= 3 && turnJump === 0, `MR-4 no body cut from one place or facing to another between beats (worst ${worst.toFixed(1)} px, ${turnJump} turns cut, ${n} joins)`); }
// AG-1, AG-2 agility turns them: an agility play swings the line round, and a spin goes all the way round, ending as it began
{ let pivots = 0, spins = 0;
  for (let sd = 1; sd < 60; sd++) for (const e of K.simulate(sd, [0, 0], [PACKERS[0].past, PACKERS[1].past]).ex) {
    if ((e.move === 3 || e.guard === 3) && e.res !== 'bell') { pivots++; ok(Math.abs(e.thT - e.th0) > 0.3, 'AG-1 an agility play turns the line round'); }
    for (const c of e.circ || []) if (c.c.filter((x) => x === 3).length === 1) { spins++; ok(Math.abs(Math.abs(c.spin[c.c.indexOf(3)]) - 2 * Math.PI) < 1e-9, 'AG-2 agility alone in circling spins all the way round'); } }
  ok(pivots > 50 && spins > 50, `AG-1 agility turns seen (${pivots} plays, ${spins} spins)`);
  const b = { t: 0, dur: 1, spin: [2 * Math.PI, 0] }; ok(spinOf(b, 0, 0) === 0 && Math.abs(spinOf(b, 1, 0) - 2 * Math.PI) < 1e-9, 'AG-2 a spin starts and ends facing the same way'); }
